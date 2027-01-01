"""
स्वरवाणी (SwarVaani) — Hardened AI Character Voiceover, Cloning & Multi-Format Audio Server

Supports:
- GET  /health                    -> live server health, honest provider capability matrix & 22 emotions
- GET  /api/capabilities          -> honest provider/ffmpeg/edge-tts capability matrix (zero secrets)
- GET  /api/profiles              -> list saved cloned/custom voice profiles
- POST /api/profiles              -> save profile metadata for an existing provider voice_id
- DELETE /api/profiles/<id>       -> delete saved profile
- POST /api/clone                 -> backend-proxied ElevenLabs voice cloning (reads ELEVENLABS_API_KEY)
- POST /api/analyze               -> real context-aware script analyzer (Gemini / OpenAI / rule-context)
- POST /api/synthesize-line       -> cached single-dialogue real TTS synthesis (ElevenLabs / OpenAI / Edge-TTS)
- POST /api/export-mix            -> mix ordered clips with pause/volume/background silence -> WAV or MP3
- GET  /api/audio/<clip_id>       -> safely serve cached audio clips (regex-validated, zero path traversal)
- POST /tts                       -> legacy ₹0 Edge-TTS endpoint (100% backwards-compatible)

Security:
- ALL third-party API keys (ELEVENLABS_API_KEY, OPENAI_API_KEY, GEMINI_API_KEY) live strictly in backend env vars.
- Never exposes secret keys to the browser.
- Optional server access key SWARVAANI_API_KEY protects mutating endpoints with X-API-Key or Bearer token.

Quick local run:
    pip install -r requirements.txt    # optional for edge-tts; server also runs on Python stdlib alone
    python server.py
"""

from collections import defaultdict, deque
import base64
from email.parser import BytesParser
from email.policy import default as email_default_policy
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
import urllib.parse

import ai_engine
import auth_db

# Optional edge-tts for legacy /tts endpoint
edge_tts = ai_engine.edge_tts

VOICE_MAP = ai_engine.EDGE_VOICE_MAP

ALLOWED_FORMATS = {"mp3", "wav", "ogg", "m4a", "webm"}
MIME_MAP = {
    "mp3": "audio/mpeg",
    "wav": "audio/wav",
    "ogg": "audio/ogg",
    "m4a": "audio/mp4",
    "webm": "audio/webm",
}

API_KEY = os.environ.get("SWARVAANI_API_KEY", "").strip()
REQUIRE_USER_AUTH = os.environ.get("SWARVAANI_REQUIRE_AUTH", "0").strip() in ("1", "true", "yes")
CORS_ORIGINS_RAW = os.environ.get("SWARVAANI_CORS_ORIGINS", "*").strip()
CORS_ALLOWLIST = [o.strip() for o in CORS_ORIGINS_RAW.split(",") if o.strip()]
RATE_LIMIT_PER_MIN = max(0, int(os.environ.get("SWARVAANI_RATE_LIMIT", "60")))
MAX_TEXT_CHARS = max(500, int(os.environ.get("SWARVAANI_MAX_TEXT_CHARS", "120000")))
CHUNK_CHARS = max(300, int(os.environ.get("SWARVAANI_CHUNK_CHARS", "1800")))
MAX_BODY_BYTES = max(2 * 1024 * 1024, 30 * 1024 * 1024)  # allow up to 30 MB for voice-clone audio upload

PROFILE_STORE = ai_engine.ProfileStore()
AUTH_DB = auth_db.AuthDB()

_rate_lock = threading.Lock()
_rate_hits: dict[str, deque[float]] = defaultdict(deque)


def check_rate_limit(client_ip: str, limit: int = RATE_LIMIT_PER_MIN, now: float | None = None) -> tuple[bool, int]:
    """Sliding 60-second per-IP rate limiter with stale-key pruning. Returns (allowed, retry_after_sec)."""
    if limit <= 0:
        return True, 0
    ts = time.monotonic() if now is None else now
    cutoff = ts - 60.0
    with _rate_lock:
        if len(_rate_hits) > 512:
            stale = [ip for ip, dq in _rate_hits.items() if not dq or dq[-1] <= cutoff]
            for ip in stale:
                del _rate_hits[ip]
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


def _parse_multipart(raw_body: bytes, content_type: str) -> tuple[dict[str, str], dict[str, tuple[str, str, bytes]]]:
    """Parse multipart/form-data safely using Python stdlib email.parser (no deprecated cgi)."""
    fields: dict[str, str] = {}
    files: dict[str, tuple[str, str, bytes]] = {}
    header_bytes = f"Content-Type: {content_type}\r\nMIME-Version: 1.0\r\n\r\n".encode("utf-8")
    msg = BytesParser(policy=email_default_policy).parsebytes(header_bytes + raw_body)
    if not msg.is_multipart():
        raise ai_engine.EngineError("Invalid multipart upload", 400, "invalid_multipart")
    for part in msg.iter_parts():
        cd = part.get("Content-Disposition", "")
        if "form-data" not in cd:
            continue
        name = part.get_param("name", header="Content-Disposition")
        if not name:
            continue
        filename = part.get_filename()
        payload = part.get_payload(decode=True) or b""
        if filename:
            files[name] = (filename, part.get_content_type() or "application/octet-stream", payload)
        else:
            fields[name] = payload.decode("utf-8", errors="replace")
    return fields, files


async def synthesize_mp3_chunked(chunks: list[str], voice: str, rate_pct: int, pitch_hz: int, tmp_dir: str) -> list[str]:
    if edge_tts is None:
        raise ai_engine.ProviderNotConfiguredError(
            "edge-tts is not installed on the server. Run: pip install edge-tts"
        )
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
        print(f"[SwarVaani] {self.client_address[0]} - {format % args}")

    def _cors(self):
        origin = _pick_cors_origin(self.headers.get("Origin", ""))
        self.send_header("Access-Control-Allow-Origin", origin)
        if origin != "*":
            self.send_header("Vary", "Origin")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-API-Key, Authorization, X-Session-Token")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
        self.send_header("Access-Control-Expose-Headers", "Content-Disposition, X-SwarVaani-Duration-Ms, X-SwarVaani-Chunks, X-SwarVaani-Fallback, X-SwarVaani-Warning, Retry-After")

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

    def _send_bytes(self, status: int, data: bytes, mime: str, extra_headers: dict | None = None):
        self.send_response(status)
        self._cors()
        if extra_headers:
            for k, v in extra_headers.items():
                self.send_header(k, v)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def _read_body(self) -> bytes:
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            raise ai_engine.EngineError("Invalid Content-Length", 400, "invalid_length")
        if length <= 0:
            raise ai_engine.EngineError("Empty request body", 400, "empty_body")
        if length > MAX_BODY_BYTES:
            raise ai_engine.EngineError("Request body too large", 413, "body_too_large")
        return self.rfile.read(length)

    def _read_json(self) -> dict:
        raw = self._read_body()
        try:
            data = json.loads(raw.decode("utf-8"))
        except Exception as exc:
            raise ai_engine.EngineError("Invalid JSON payload", 400, "invalid_json") from exc
        if not isinstance(data, dict):
            raise ai_engine.EngineError("JSON payload must be an object", 400, "invalid_json")
        return data

    def _guard_write(self) -> bool:
        if not _is_authorized(self.headers):
            self._send_json(401, {"error": "Invalid or missing API key"})
            return False
        client_ip = (self.headers.get("X-Forwarded-For", "").split(",")[0].strip()) or self.client_address[0]
        allowed, retry_after = check_rate_limit(client_ip)
        if not allowed:
            self._send_json(
                429,
                {"error": "Rate limit exceeded. Please wait before retrying."},
                extra_headers={"Retry-After": str(retry_after)},
            )
            return False
        return True

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.end_headers()

    def _get_session_token(self) -> str:
        tok = (self.headers.get("X-Session-Token") or "").strip()
        if not tok:
            auth = (self.headers.get("Authorization") or "").strip()
            if auth.lower().startswith("bearer "):
                tok = auth[7:].strip()
        return tok

    def _current_user(self) -> dict | None:
        return AUTH_DB.get_user_by_token(self._get_session_token())

    def do_GET(self):
        path = urllib.parse.urlparse(self.path).path

        if path == "/health":
            caps = ai_engine.get_capabilities()
            auth_stats = AUTH_DB.stats()
            self._send_json(200, {
                "ok": True,
                "ffmpeg": caps["ffmpeg"],
                "edge_tts": caps["edge_tts_installed"],
                "formats": ["mp3", "wav", "ogg", "m4a", "webm"] if caps["ffmpeg"] else ["wav", "mp3"],
                "supported_langs": sorted(VOICE_MAP.keys()),
                "auth_required": bool(API_KEY),
                "user_login_required": REQUIRE_USER_AUTH,
                "auth_storage": auth_stats,
                "rate_limit_per_min": RATE_LIMIT_PER_MIN,
                "max_text_chars": MAX_TEXT_CHARS,
                "chunk_chars": CHUNK_CHARS,
                "voice_profiles_count": len(PROFILE_STORE.list()),
                "supported_emotions": ai_engine.EMOTION_IDS,
                "capabilities": caps,
                "note": "API keys live strictly on the backend. Unconfigured providers honestly return HTTP 501.",
            })
            return

        if path == "/api/auth/info":
            self._send_json(200, {
                **AUTH_DB.stats(),
                "require_login": REQUIRE_USER_AUTH,
            })
            return

        if path == "/api/auth/me":
            user = self._current_user()
            if not user:
                self._send_json(401, {"error": "Not signed in"})
                return
            self._send_json(200, {"user": user})
            return

        if path == "/api/capabilities":
            self._send_json(200, {
                **ai_engine.get_capabilities(),
                "emotions": ai_engine.EMOTIONS,
            })
            return

        if path == "/api/profiles":
            user = self._current_user()
            if REQUIRE_USER_AUTH and not user:
                self._send_json(401, {"error": "Please sign in with your email first"})
                return
            uid = user["id"] if user else None
            self._send_json(200, {"profiles": PROFILE_STORE.list(owner_user_id=uid)})
            return

        if path.startswith("/api/audio/"):
            clip_id = path[len("/api/audio/"):].strip()
            try:
                full = ai_engine._safe_clip_path(clip_id)
            except ai_engine.EngineError as exc:
                self._send_json(exc.status, {"error": exc.message, "code": exc.code})
                return
            if not os.path.exists(full):
                self._send_json(404, {"error": "Audio clip not found"})
                return
            ext = os.path.splitext(full)[1].lstrip(".").lower()
            with open(full, "rb") as f:
                data = f.read()
            self._send_bytes(200, data, MIME_MAP.get(ext, "application/octet-stream"), {
                "Cache-Control": "public, max-age=3600",
            })
            return

        self._send_json(404, {"error": "Not found"})

    def do_DELETE(self):
        path = urllib.parse.urlparse(self.path).path
        if not self._guard_write():
            return
        user = self._current_user()
        if REQUIRE_USER_AUTH and not user:
            self._send_json(401, {"error": "Please sign in with your email first"})
            return
        if path.startswith("/api/profiles/"):
            pid = path[len("/api/profiles/"):].strip()
            if not re.match(r"^[a-zA-Z0-9_-]{3,64}$", pid):
                self._send_json(400, {"error": "Invalid profile id"})
                return
            deleted = PROFILE_STORE.delete(pid, owner_user_id=(user["id"] if user else None))
            if not deleted:
                self._send_json(404, {"error": "Profile not found"})
                return
            self._send_json(200, {"ok": True, "deleted": pid})
            return
        self._send_json(404, {"error": "Not found"})

    def do_POST(self):
        path = urllib.parse.urlparse(self.path).path
        if path not in (
            "/tts", "/api/analyze", "/api/clone", "/api/profiles", "/api/synthesize-line", "/api/export-mix",
            "/api/auth/register", "/api/auth/login", "/api/auth/logout",
        ):
            self._send_json(404, {"error": "Not found"})
            return

        # Rate limit all POST routes; skip API_KEY check for email login/signup/logout
        client_ip = (self.headers.get("X-Forwarded-For", "").split(",")[0].strip()) or self.client_address[0]
        if path in ("/api/auth/register", "/api/auth/login", "/api/auth/logout"):
            allowed, retry_after = check_rate_limit(client_ip)
            if not allowed:
                self._send_json(429, {"error": "Rate limit exceeded. Please wait before retrying."}, extra_headers={"Retry-After": str(retry_after)})
                return
            try:
                if path == "/api/auth/register":
                    body = self._read_json()
                    user, token = AUTH_DB.register(
                        email=str(body.get("email") or ""),
                        password=str(body.get("password") or ""),
                        full_name=str(body.get("name") or ""),
                    )
                    self._send_json(201, {"user": user, "token": token})
                    return
                if path == "/api/auth/login":
                    body = self._read_json()
                    user, token = AUTH_DB.login(
                        email=str(body.get("email") or ""),
                        password=str(body.get("password") or ""),
                    )
                    self._send_json(200, {"user": user, "token": token})
                    return
                # /api/auth/logout
                AUTH_DB.logout(self._get_session_token())
                self._send_json(200, {"ok": True})
                return
            except auth_db.AuthError as exc:
                self._send_json(exc.status, {"error": exc.message, "code": exc.code})
                return
            except ai_engine.EngineError as exc:
                self._send_json(exc.status, {"error": exc.message, "code": exc.code})
                return

        if not self._guard_write():
            return

        current_user = self._current_user()
        if REQUIRE_USER_AUTH and not current_user:
            self._send_json(401, {"error": "Please sign in with your email first"})
            return
        owner_uid = current_user["id"] if current_user else ""

        try:
            if path == "/api/analyze":
                body = self._read_json()
                script_text = str(body.get("script") or body.get("text") or "").strip()
                if len(script_text) > MAX_TEXT_CHARS:
                    self._send_json(413, {"error": f"Script exceeds max limit of {MAX_TEXT_CHARS} characters"})
                    return
                result = ai_engine.analyze_script(
                    script_text,
                    default_lang=body.get("language") or None,
                    preferred_engine=str(body.get("engine") or "auto").lower(),
                )
                self._send_json(200, result)
                return

            if path == "/api/profiles":
                body = self._read_json()
                body["owner_user_id"] = owner_uid
                prof = PROFILE_STORE.upsert(body)
                self._send_json(201, {"profile": prof, "profiles": PROFILE_STORE.list(owner_user_id=owner_uid or None)})
                return

            if path == "/api/clone":
                ct = self.headers.get("Content-Type", "")
                if "multipart/form-data" in ct:
                    raw = self._read_body()
                    fields, files = _parse_multipart(raw, ct)
                    file_entry = files.get("file") or files.get("files") or (next(iter(files.values())) if files else None)
                    if not file_entry:
                        raise ai_engine.EngineError("Missing audio file upload", 400, "missing_audio")
                    fname, fmime, fbytes = file_entry
                    try:
                        f0_val = float(fields.get("f0_hz") or 0)
                    except (TypeError, ValueError) as exc:
                        raise ai_engine.EngineError("Invalid f0_hz value", 400, "invalid_f0") from exc
                    prof = ai_engine.create_elevenlabs_clone(
                        name=fields.get("name", "My Cloned Voice"),
                        audio_bytes=fbytes,
                        filename=fname,
                        content_type=fmime,
                        source_lang=fields.get("source_lang", "hi-IN"),
                        target_lang=fields.get("target_lang", "hi-IN"),
                        f0_hz=f0_val,
                        gender_hint=fields.get("gender_hint", "male"),
                        profile_store=PROFILE_STORE,
                    )
                else:
                    body = self._read_json()
                    b64 = str(body.get("audio_base64") or "").strip()
                    if not b64:
                        raise ai_engine.EngineError("Missing audio_base64 or multipart file", 400, "missing_audio")
                    if "," in b64 and b64.startswith("data:"):
                        b64 = b64.split(",", 1)[1]
                    try:
                        audio_bytes = base64.b64decode(b64, validate=True)
                    except Exception as exc:
                        raise ai_engine.EngineError("Invalid base64 audio payload", 400, "invalid_base64") from exc
                    try:
                        f0_val = float(body.get("f0_hz") or 0)
                    except (TypeError, ValueError) as exc:
                        raise ai_engine.EngineError("Invalid f0_hz value", 400, "invalid_f0") from exc
                    prof = ai_engine.create_elevenlabs_clone(
                        name=str(body.get("name") or "My Cloned Voice"),
                        audio_bytes=audio_bytes,
                        filename=str(body.get("filename") or "voice.wav"),
                        content_type=str(body.get("content_type") or "audio/wav"),
                        source_lang=str(body.get("source_lang") or "hi-IN"),
                        target_lang=str(body.get("target_lang") or "hi-IN"),
                        f0_hz=f0_val,
                        gender_hint=str(body.get("gender_hint") or "male"),
                        profile_store=PROFILE_STORE,
                    )
                if owner_uid:
                    prof["owner_user_id"] = owner_uid
                    prof = PROFILE_STORE.upsert(prof)
                self._send_json(201, {"profile": prof, "profiles": PROFILE_STORE.list(owner_user_id=owner_uid or None)})
                return

            if path == "/api/synthesize-line":
                body = self._read_json()
                res = ai_engine.synthesize_line(body, PROFILE_STORE)
                self._send_json(200, res)
                return

            if path == "/api/export-mix":
                body = self._read_json()
                items = body.get("items") or []
                if not isinstance(items, list):
                    raise ai_engine.EngineError("items must be an array", 400, "invalid_items")
                fmt = str(body.get("format") or "wav").lower()
                try:
                    raw_bg = body.get("background_silence_ms")
                    bg_silence_ms = 0 if raw_bg is None else int(raw_bg)
                    raw_mv = body.get("master_volume")
                    master_vol = 1.0 if raw_mv is None else float(raw_mv)
                except (TypeError, ValueError) as exc:
                    raise ai_engine.EngineError("Invalid background_silence_ms or master_volume", 400, "invalid_number") from exc
                safe_name = re.sub(r"[^a-zA-Z0-9_-]", "", str(body.get("filename") or "swarvaani-story")) or "swarvaani-story"
                data, mime, ext, dur_ms = ai_engine.export_mix(items, fmt, bg_silence_ms, master_vol)
                hdrs = {
                    "Content-Disposition": f'attachment; filename="{safe_name}.{ext}"',
                    "X-SwarVaani-Duration-Ms": str(dur_ms if dur_ms is not None else ""),
                }
                if ext == "mp3" and not shutil.which("ffmpeg"):
                    hdrs["X-SwarVaani-Warning"] = "Raw MP3 concat without ffmpeg skips pause and volume adjustments."
                self._send_bytes(200, data, mime, hdrs)
                return

            # Legacy POST /tts (backwards-compatible)
            body = self._read_json()
            text = (body.get("text") or "").strip()
            if not text:
                raise ai_engine.EngineError("Missing text", 400, "missing_text")
            if len(text) > MAX_TEXT_CHARS:
                raise ai_engine.EngineError(f"Text exceeds max limit of {MAX_TEXT_CHARS} characters", 413, "text_too_long")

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

            with tempfile.TemporaryDirectory() as tmp:
                chunk_paths = asyncio.run(synthesize_mp3_chunked(chunks, voice, rate_pct, pitch_hz, tmp))
                final_path, mime = merge_and_convert(chunk_paths, fmt, tmp)
                ext = os.path.splitext(final_path)[1].lstrip(".")
                with open(final_path, "rb") as f:
                    data = f.read()

            safe_lang = re.sub(r"[^a-zA-Z0-9_-]", "", lang) or "hi-IN"
            self._send_bytes(200, data, mime, {
                "Content-Disposition": f'attachment; filename="swarvaani-{safe_lang}.{ext}"',
                "X-SwarVaani-Chunks": str(len(chunks)),
                "X-SwarVaani-Fallback": "1" if fallback_used else "0",
            })

        except ai_engine.EngineError as exc:
            self._send_json(exc.status, {"error": exc.message, "code": exc.code})
        except subprocess.TimeoutExpired:
            self._send_json(504, {"error": "Audio conversion timed out"})
        except Exception as exc:
            self._send_json(502, {"error": f"Server error: {exc}"})


if __name__ == "__main__":
    host = os.environ.get("SWARVAANI_HOST", "0.0.0.0")
    port = int(os.environ.get("PORT", "8000"))
    caps = ai_engine.get_capabilities()
    print(f"SwarVaani AI Character Voice Server listening on http://{host}:{port}")
    print(f"  Analyzer: {caps['preferred_analyzer']} | TTS: {caps['preferred_tts']} | ffmpeg: {caps['ffmpeg']} | edge-tts: {caps['edge_tts_installed']}")
    if not API_KEY and "*" in CORS_ALLOWLIST:
        print("Notice: Running in open local-dev mode. Set SWARVAANI_API_KEY and SWARVAANI_CORS_ORIGINS before public hosting.")
    ThreadingHTTPServer((host, port), Handler).serve_forever()
