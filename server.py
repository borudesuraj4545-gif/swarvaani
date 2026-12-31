"""
स्वरवाणी (SwarVaani) — Hardened ₹0 Neural TTS & Multi-Format Audio Server
Uses Microsoft Edge Neural voices via `edge-tts` (NO API KEY REQUIRED locally)
and optional `ffmpeg` to convert/merge into MP3, WAV, OGG, M4A, or WebM.

Quick local run:
    pip install -r requirements.txt
    python server.py

Recommended environment variables for public/HTTPS deployment (Render, Railway, Hugging Face Spaces):
    PORT=8000
    SWARVAANI_HOST=0.0.0.0
    SWARVAANI_API_KEY=your-secret-key          # optional; protects POST /tts with X-API-Key or Bearer token
    SWARVAANI_CORS_ORIGINS=https://your-site   # comma-separated allowlist (default: "*" for local dev)
    SWARVAANI_RATE_LIMIT=30                    # max requests/minute per IP (0 disables)
    SWARVAANI_MAX_TEXT_CHARS=120000            # safety ceiling per request
    SWARVAANI_CHUNK_CHARS=1800                 # long-script sentence chunk size
"""

from collections import defaultdict, deque
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import asyncio
import hmac
import json
import os
import re
import shutil
import subprocess
import tempfile
import threading
import time
import edge_tts

# Verified Indian Neural Voices per language (female, male)
VOICE_MAP = {
    "hi-IN": ["hi-IN-SwaraNeural", "hi-IN-MadhurNeural"],
    "mr-IN": ["mr-IN-AarohiNeural", "mr-IN-ManoharNeural"],
    "en-IN": ["en-IN-NeerjaExpressiveNeural", "en-IN-PrabhatNeural"],
    "bn-IN": ["bn-IN-TanishaaNeural", "bn-IN-BashkarNeural"],
    "ta-IN": ["ta-IN-PallaviNeural", "ta-IN-ValluvarNeural"],
    "te-IN": ["te-IN-ShrutiNeural", "te-IN-MohanNeural"],
    "gu-IN": ["gu-IN-DhwaniNeural", "gu-IN-NiranjanNeural"],
    "kn-IN": ["kn-IN-SapnaNeural", "kn-IN-GaganNeural"],
    "ml-IN": ["ml-IN-SobhanaNeural", "ml-IN-MidhunNeural"],
    "pa-IN": ["pa-IN-OjasNeural", "pa-IN-VaaniNeural"],
    "ur-IN": ["ur-IN-GulNeural", "ur-IN-SalmanNeural"],
    "ne-NP": ["ne-NP-HemkalaNeural", "ne-NP-SagarNeural"],
    "ne-IN": ["ne-NP-HemkalaNeural", "ne-NP-SagarNeural"],
}

ALLOWED_FORMATS = {"mp3", "wav", "ogg", "m4a", "webm"}
MIME_MAP = {
    "mp3": "audio/mpeg",
    "wav": "audio/wav",
    "ogg": "audio/ogg",
    "m4a": "audio/mp4",
    "webm": "audio/webm",
}

API_KEY = os.environ.get("SWARVAANI_API_KEY", "").strip()
CORS_ORIGINS_RAW = os.environ.get("SWARVAANI_CORS_ORIGINS", "*").strip()
CORS_ALLOWLIST = [o.strip() for o in CORS_ORIGINS_RAW.split(",") if o.strip()]
RATE_LIMIT_PER_MIN = max(0, int(os.environ.get("SWARVAANI_RATE_LIMIT", "30")))
MAX_TEXT_CHARS = max(500, int(os.environ.get("SWARVAANI_MAX_TEXT_CHARS", "120000")))
CHUNK_CHARS = max(300, int(os.environ.get("SWARVAANI_CHUNK_CHARS", "1800")))
MAX_BODY_BYTES = max(65536, MAX_TEXT_CHARS * 6)

_rate_lock = threading.Lock()
_rate_hits: dict[str, deque[float]] = defaultdict(deque)


def check_rate_limit(client_ip: str, limit: int = RATE_LIMIT_PER_MIN, now: float | None = None) -> tuple[bool, int]:
    """Sliding 60-second per-IP rate limiter. Returns (allowed, retry_after_sec)."""
    if limit <= 0:
        return True, 0
    ts = time.monotonic() if now is None else now
    cutoff = ts - 60.0
    with _rate_lock:
        q = _rate_hits[client_ip]
        while q and q[0] <= cutoff:
            q.popleft()
        if len(q) >= limit:
            retry_after = max(1, int(60.0 - (ts - q[0])))
            return False, retry_after
        q.append(ts)
        return True, 0


def split_text_chunks(text: str, max_chars: int = CHUNK_CHARS) -> list[str]:
    """Split long scripts into natural sentence chunks without breaking words."""
    clean = re.sub(r"\r\n?", "\n", text).strip()
    if not clean:
        return []
    if len(clean) <= max_chars:
        return [clean]

    pieces = re.split(r"(?<=[।.!?؟\n])\s+", clean)
    chunks: list[str] = []
    current = ""
    for part in pieces:
        part = part.strip()
        if not part:
            continue
        if len(part) > max_chars:
            # Flush current buffer, then split oversized sentence on word boundaries
            if current:
                chunks.append(current)
                current = ""
            words = part.split()
            buf = ""
            for w in words:
                candidate = f"{buf} {w}".strip() if buf else w
                if len(candidate) <= max_chars:
                    buf = candidate
                else:
                    if buf:
                        chunks.append(buf)
                    # Hard-slice single absurdly long token
                    while len(w) > max_chars:
                        chunks.append(w[:max_chars])
                        w = w[max_chars:]
                    buf = w
            if buf:
                current = buf
            continue
        candidate = f"{current} {part}".strip() if current else part
        if len(candidate) <= max_chars:
            current = candidate
        else:
            chunks.append(current)
            current = part
    if current:
        chunks.append(current)
    return chunks


def _pick_cors_origin(request_origin: str) -> str:
    if "*" in CORS_ALLOWLIST or not CORS_ALLOWLIST:
        return "*"
    if request_origin and request_origin in CORS_ALLOWLIST:
        return request_origin
    return CORS_ALLOWLIST[0]


def _is_authorized(headers) -> bool:
    if not API_KEY:
        return True
    provided = (headers.get("X-API-Key") or "").strip()
    if not provided:
        auth = (headers.get("Authorization") or "").strip()
        if auth.lower().startswith("bearer "):
            provided = auth[7:].strip()
    return bool(provided) and hmac.compare_digest(provided, API_KEY)


async def synthesize_mp3_chunked(chunks: list[str], voice: str, rate_pct: int, pitch_hz: int, tmp_dir: str) -> list[str]:
    rate_str = f"{rate_pct:+d}%"
    pitch_str = f"{pitch_hz:+d}Hz"
    paths: list[str] = []
    for idx, chunk in enumerate(chunks):
        out_path = os.path.join(tmp_dir, f"chunk_{idx:04d}.mp3")
        communicate = edge_tts.Communicate(text=chunk, voice=voice, rate=rate_str, pitch=pitch_str)
        await communicate.save(out_path)
        paths.append(out_path)
    return paths


def merge_and_convert(chunk_paths: list[str], target_fmt: str, tmp_dir: str) -> tuple[str, str]:
    target_fmt = target_fmt if target_fmt in ALLOWED_FORMATS else "mp3"
    ffmpeg = shutil.which("ffmpeg")
    merged_mp3 = os.path.join(tmp_dir, "merged.mp3")

    if len(chunk_paths) == 1:
        merged_mp3 = chunk_paths[0]
    elif ffmpeg:
        list_file = os.path.join(tmp_dir, "concat.txt")
        with open(list_file, "w", encoding="utf-8") as f:
            for p in chunk_paths:
                escaped = p.replace("'", "'\\''")
                f.write(f"file '{escaped}'\n")
        subprocess.run(
            [ffmpeg, "-y", "-f", "concat", "-safe", "0", "-i", list_file, "-c", "copy", merged_mp3],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            check=True,
            timeout=120,
        )
    else:
        # Raw MP3 concatenation fallback when ffmpeg is absent
        with open(merged_mp3, "wb") as out_f:
            for p in chunk_paths:
                with open(p, "rb") as in_f:
                    shutil.copyfileobj(in_f, out_f)

    if target_fmt == "mp3" or not ffmpeg:
        return merged_mp3, MIME_MAP["mp3"]

    out_path = os.path.join(tmp_dir, f"out.{target_fmt}")
    subprocess.run(
        [ffmpeg, "-y", "-i", merged_mp3, out_path],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        check=True,
        timeout=120,
    )
    return out_path, MIME_MAP.get(target_fmt, "application/octet-stream")


class Handler(BaseHTTPRequestHandler):
    def log_message(self, format: str, *args):
        # Keep logs concise without dumping request payloads
        print(f"[SwarVaani] {self.client_address[0]} - {format % args}")

    def _cors(self):
        origin = _pick_cors_origin(self.headers.get("Origin", ""))
        self.send_header("Access-Control-Allow-Origin", origin)
        if origin != "*":
            self.send_header("Vary", "Origin")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-API-Key, Authorization")
        self.send_header("Access-Control-Allow-Methods", "POST, GET, OPTIONS")

    def _send_json(self, status: int, payload: dict, extra_headers: dict | None = None):
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self._cors()
        if extra_headers:
            for k, v in extra_headers.items():
                self.send_header(k, v)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_GET(self):
        if self.path == "/health":
            has_ffmpeg = bool(shutil.which("ffmpeg"))
            self._send_json(200, {
                "ok": True,
                "ffmpeg": has_ffmpeg,
                "formats": ["mp3", "wav", "ogg", "m4a", "webm"] if has_ffmpeg else ["mp3"],
                "supported_langs": sorted(VOICE_MAP.keys()),
                "auth_required": bool(API_KEY),
                "rate_limit_per_min": RATE_LIMIT_PER_MIN,
                "max_text_chars": MAX_TEXT_CHARS,
                "chunk_chars": CHUNK_CHARS,
                "note": "Regional languages outside supported_langs fall back to hi-IN unless a voice is explicitly specified.",
            })
            return
        self._send_json(404, {"error": "Not found"})

    def do_POST(self):
        if self.path != "/tts":
            self._send_json(404, {"error": "Not found"})
            return

        if not _is_authorized(self.headers):
            self._send_json(401, {"error": "Invalid or missing API key"})
            return

        client_ip = (self.headers.get("X-Forwarded-For", "").split(",")[0].strip()) or self.client_address[0]
        allowed, retry_after = check_rate_limit(client_ip)
        if not allowed:
            self._send_json(
                429,
                {"error": "Rate limit exceeded. Please wait before retrying."},
                extra_headers={"Retry-After": str(retry_after)},
            )
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            self._send_json(400, {"error": "Invalid Content-Length"})
            return

        if length <= 0:
            self._send_json(400, {"error": "Empty request body"})
            return
        if length > MAX_BODY_BYTES:
            self._send_json(413, {"error": "Request body too large"})
            return

        try:
            body = json.loads(self.rfile.read(length).decode("utf-8"))
        except Exception:
            self._send_json(400, {"error": "Invalid JSON payload"})
            return

        text = (body.get("text") or "").strip()
        if not text:
            self._send_json(400, {"error": "Missing text"})
            return
        if len(text) > MAX_TEXT_CHARS:
            self._send_json(413, {"error": f"Text exceeds max limit of {MAX_TEXT_CHARS} characters"})
            return

        lang = str(body.get("lang") or "hi-IN")
        fallback_used = lang not in VOICE_MAP and not body.get("voice")
        fmt = str(body.get("format") or "mp3").lower()
        if fmt not in ALLOWED_FORMATS:
            fmt = "mp3"
        voice = str(body.get("voice") or VOICE_MAP.get(lang, VOICE_MAP["hi-IN"])[0])
        try:
            rate = float(body.get("rate", 1.0))
            pitch = float(body.get("pitch", 1.0))
        except (TypeError, ValueError):
            rate, pitch = 1.0, 1.0
        rate_pct = max(-50, min(100, int(round((rate - 1.0) * 100))))
        pitch_hz = max(-50, min(50, int(round((pitch - 1.0) * 40))))
        chunks = split_text_chunks(text, CHUNK_CHARS)

        try:
            with tempfile.TemporaryDirectory() as tmp:
                chunk_paths = asyncio.run(synthesize_mp3_chunked(chunks, voice, rate_pct, pitch_hz, tmp))
                final_path, mime = merge_and_convert(chunk_paths, fmt, tmp)
                ext = os.path.splitext(final_path)[1].lstrip(".")
                with open(final_path, "rb") as f:
                    data = f.read()
        except subprocess.TimeoutExpired:
            self._send_json(504, {"error": "Audio conversion timed out"})
            return
        except Exception as exc:
            self._send_json(502, {"error": f"TTS synthesis failed: {exc}"})
            return

        safe_lang = re.sub(r"[^a-zA-Z0-9_-]", "", lang) or "hi-IN"
        self.send_response(200)
        self._cors()
        self.send_header("Content-Type", mime)
        self.send_header("Content-Disposition", f'attachment; filename="swarvaani-{safe_lang}.{ext}"')
        self.send_header("X-SwarVaani-Chunks", str(len(chunks)))
        self.send_header("X-SwarVaani-Fallback", "1" if fallback_used else "0")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


if __name__ == "__main__":
    host = os.environ.get("SWARVAANI_HOST", "0.0.0.0")
    port = int(os.environ.get("PORT", "8000"))
    print(f"SwarVaani Neural TTS Server listening on http://{host}:{port}")
    if not API_KEY and "*" in CORS_ALLOWLIST:
        print("Notice: Running in open local-dev mode. Set SWARVAANI_API_KEY and SWARVAANI_CORS_ORIGINS before public hosting.")
    ThreadingHTTPServer((host, port), Handler).serve_forever()
