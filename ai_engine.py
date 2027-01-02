"""
स्वरवाणी (SwarVaani) — Advanced AI Emotion-Based Character Voiceover Engine

Provides:
- Canonical registry of all 22 required emotions with real provider tuning metadata
- Honest runtime capability detection (no secrets returned, no fake providers)
- Real context-aware script analysis pipeline:
    1) Gemini API (`GEMINI_API_KEY`) structured JSON analysis
    2) OpenAI API (`OPENAI_API_KEY`) structured JSON analysis
    3) Rich multi-language deterministic NLP/context fallback (`rule-context`)
       optimized for Hindi Devanagari, Hinglish, English, and Marathi
- Persistent server-side voice profile store (`profiles.json`)
- Secure backend-proxied ElevenLabs voice cloning (`/v1/voices/add`)
- Real per-line synthesis adapters (`elevenlabs`, `openai`, `edgetts`) with disk caching
  so regenerating ONE dialogue line never regenerates the entire story
- Real audio mixing & export (`ffmpeg` multi-format MP3/WAV + pure-Python PCM WAV mixer)

Security:
- All provider API keys are read strictly from backend environment variables.
- Secret keys are NEVER returned in responses or logs.
- Audio clip IDs are validated against strict regexes to prevent path traversal.
"""

from __future__ import annotations

import asyncio
from dataclasses import dataclass
import hashlib
import json
import math
import os
import re
import shutil
import struct
import subprocess
import tempfile
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
import wave

# Optional edge-tts import so server runs cleanly even before pip install edge-tts
try:
    import edge_tts  # type: ignore
except ImportError:
    edge_tts = None

# ---------------------------------------------------------------------------
# Errors
# ---------------------------------------------------------------------------


class EngineError(Exception):
    """Base error with explicit HTTP status code for honest API responses."""

    def __init__(self, message: str, status: int = 400, code: str = "engine_error"):
        super().__init__(message)
        self.message = message
        self.status = status
        self.code = code


class ProviderNotConfiguredError(EngineError):
    def __init__(self, message: str, code: str = "provider_not_configured"):
        super().__init__(message, status=501, code=code)


class UpstreamProviderError(EngineError):
    def __init__(self, message: str, status: int = 502, code: str = "upstream_error"):
        super().__init__(message, status=status, code=code)


# ---------------------------------------------------------------------------
# 22 Required Emotions Registry
# ---------------------------------------------------------------------------

EMOTIONS: list[dict] = [
    {
        "id": "happy",
        "label_en": "Happy",
        "label_hi": "खुश",
        "label_mr": "आनंदी",
        "eleven_tag": "[happily]",
        "eleven_settings": {"stability": 0.42, "similarity_boost": 0.80, "style": 0.55, "use_speaker_boost": True},
        "openai_instruction": "Speak warmly and happily with a gentle smile in the voice and bright natural pacing.",
        "edge_rate_delta": 8,
        "edge_pitch_delta": 10,
        "edge_vol_delta": 4,
        "pause_after_ms": 280,
        "intensity_default": 0.70,
    },
    {
        "id": "sad",
        "label_en": "Sad",
        "label_hi": "दुखी",
        "label_mr": "दुःखी",
        "eleven_tag": "[sadly]",
        "eleven_settings": {"stability": 0.55, "similarity_boost": 0.82, "style": 0.48, "use_speaker_boost": True},
        "openai_instruction": "Speak softly and sorrowfully, slower tempo, heavy emotional weight, and natural trailing pauses.",
        "edge_rate_delta": -16,
        "edge_pitch_delta": -10,
        "edge_vol_delta": -10,
        "pause_after_ms": 580,
        "intensity_default": 0.72,
    },
    {
        "id": "crying",
        "label_en": "Crying",
        "label_hi": "रोते हुए",
        "label_mr": "रडत",
        "eleven_tag": "[crying]",
        "eleven_settings": {"stability": 0.28, "similarity_boost": 0.85, "style": 0.78, "use_speaker_boost": True},
        "openai_instruction": "Deliver with a trembling, tearful, choked-up voice, shaky breaths, broken rhythm, and heartfelt grief.",
        "edge_rate_delta": -22,
        "edge_pitch_delta": -12,
        "edge_vol_delta": -14,
        "pause_after_ms": 720,
        "intensity_default": 0.88,
    },
    {
        "id": "angry",
        "label_en": "Angry",
        "label_hi": "गुस्सा",
        "label_mr": "रागावलेला",
        "eleven_tag": "[angrily]",
        "eleven_settings": {"stability": 0.34, "similarity_boost": 0.82, "style": 0.72, "use_speaker_boost": True},
        "openai_instruction": "Speak with firm controlled anger, sharp consonant emphasis, brisk tension, and intense delivery.",
        "edge_rate_delta": 14,
        "edge_pitch_delta": 12,
        "edge_vol_delta": 12,
        "pause_after_ms": 280,
        "intensity_default": 0.78,
    },
    {
        "id": "extremely_angry",
        "label_en": "Extremely Angry",
        "label_hi": "बेहद गुस्सा",
        "label_mr": "अत्यंत राग",
        "eleven_tag": "[furiously]",
        "eleven_settings": {"stability": 0.24, "similarity_boost": 0.80, "style": 0.90, "use_speaker_boost": True},
        "openai_instruction": "Deliver with explosive fury, high intensity, forceful punch on key words, intense urgency, and tight breaths.",
        "edge_rate_delta": 22,
        "edge_pitch_delta": 20,
        "edge_vol_delta": 20,
        "pause_after_ms": 240,
        "intensity_default": 0.95,
    },
    {
        "id": "fear",
        "label_en": "Fear",
        "label_hi": "भय",
        "label_mr": "भीती",
        "eleven_tag": "[fearfully]",
        "eleven_settings": {"stability": 0.35, "similarity_boost": 0.80, "style": 0.65, "use_speaker_boost": True},
        "openai_instruction": "Speak with quiet dread and uneasy tension, slight breathiness, and hesitant phrasing.",
        "edge_rate_delta": 4,
        "edge_pitch_delta": 6,
        "edge_vol_delta": -10,
        "pause_after_ms": 480,
        "intensity_default": 0.74,
    },
    {
        "id": "scared",
        "label_en": "Scared",
        "label_hi": "डरा हुआ",
        "label_mr": "घाबरलेला",
        "eleven_tag": "[scared]",
        "eleven_settings": {"stability": 0.28, "similarity_boost": 0.80, "style": 0.75, "use_speaker_boost": True},
        "openai_instruction": "Sound genuinely frightened and breathless, faster shaky cadence with anxious pauses.",
        "edge_rate_delta": 12,
        "edge_pitch_delta": 14,
        "edge_vol_delta": -8,
        "pause_after_ms": 420,
        "intensity_default": 0.82,
    },
    {
        "id": "shocked",
        "label_en": "Shocked",
        "label_hi": "स्तब्ध",
        "label_mr": "धक्का बसलेला",
        "eleven_tag": "[gasps]",
        "eleven_settings": {"stability": 0.30, "similarity_boost": 0.82, "style": 0.76, "use_speaker_boost": True},
        "openai_instruction": "Speak as if stunned and in disbelief, brief intake of breath, sudden halt and emphasized key words.",
        "edge_rate_delta": 6,
        "edge_pitch_delta": 18,
        "edge_vol_delta": 6,
        "pause_after_ms": 500,
        "intensity_default": 0.85,
    },
    {
        "id": "surprised",
        "label_en": "Surprised",
        "label_hi": "आश्चर्य",
        "label_mr": "आश्चर्यचकित",
        "eleven_tag": "[surprised]",
        "eleven_settings": {"stability": 0.36, "similarity_boost": 0.80, "style": 0.68, "use_speaker_boost": True},
        "openai_instruction": "Speak with raised inquisitive pitch and sudden genuine surprise, energetic and natural.",
        "edge_rate_delta": 10,
        "edge_pitch_delta": 20,
        "edge_vol_delta": 6,
        "pause_after_ms": 340,
        "intensity_default": 0.72,
    },
    {
        "id": "emotional",
        "label_en": "Emotional",
        "label_hi": "भावुक",
        "label_mr": "भावनिक",
        "eleven_tag": "[emotionally]",
        "eleven_settings": {"stability": 0.38, "similarity_boost": 0.85, "style": 0.66, "use_speaker_boost": True},
        "openai_instruction": "Speak deeply from the heart with tender vulnerability, gentle pauses, and resonant sincerity.",
        "edge_rate_delta": -14,
        "edge_pitch_delta": -5,
        "edge_vol_delta": -6,
        "pause_after_ms": 600,
        "intensity_default": 0.78,
    },
    {
        "id": "romantic",
        "label_en": "Romantic",
        "label_hi": "रोमांटिक",
        "label_mr": "रोमँटिक",
        "eleven_tag": "[tenderly]",
        "eleven_settings": {"stability": 0.48, "similarity_boost": 0.84, "style": 0.56, "use_speaker_boost": True},
        "openai_instruction": "Speak warmly, softly, and affectionately with gentle intimacy and smooth slow cadence.",
        "edge_rate_delta": -12,
        "edge_pitch_delta": -6,
        "edge_vol_delta": -10,
        "pause_after_ms": 500,
        "intensity_default": 0.66,
    },
    {
        "id": "whispering",
        "label_en": "Whispering",
        "label_hi": "फुसफुसाहट",
        "label_mr": "कुजबुज",
        "eleven_tag": "[whispers]",
        "eleven_settings": {"stability": 0.44, "similarity_boost": 0.78, "style": 0.62, "use_speaker_boost": True},
        "openai_instruction": "Whisper quietly and closely, breathy hushed tone as if sharing an urgent secret.",
        "edge_rate_delta": -14,
        "edge_pitch_delta": -8,
        "edge_vol_delta": -32,
        "pause_after_ms": 460,
        "intensity_default": 0.70,
    },
    {
        "id": "shouting",
        "label_en": "Shouting",
        "label_hi": "चिल्लाना",
        "label_mr": "ओरडून",
        "eleven_tag": "[shouts]",
        "eleven_settings": {"stability": 0.25, "similarity_boost": 0.78, "style": 0.88, "use_speaker_boost": True},
        "openai_instruction": "Project loudly as if calling across a room or warning someone urgently, high volume and strong energy.",
        "edge_rate_delta": 14,
        "edge_pitch_delta": 22,
        "edge_vol_delta": 24,
        "pause_after_ms": 260,
        "intensity_default": 0.92,
    },
    {
        "id": "nervous",
        "label_en": "Nervous",
        "label_hi": "घबराहट",
        "label_mr": "अस्वस्थ",
        "eleven_tag": "[nervously]",
        "eleven_settings": {"stability": 0.32, "similarity_boost": 0.80, "style": 0.60, "use_speaker_boost": True},
        "openai_instruction": "Speak nervously with hesitant pacing, slight tension in the throat, and cautious tone.",
        "edge_rate_delta": 8,
        "edge_pitch_delta": 8,
        "edge_vol_delta": -8,
        "pause_after_ms": 420,
        "intensity_default": 0.68,
    },
    {
        "id": "confident",
        "label_en": "Confident",
        "label_hi": "आत्मविश्वासी",
        "label_mr": "आत्मविश्वासू",
        "eleven_tag": "[confidently]",
        "eleven_settings": {"stability": 0.62, "similarity_boost": 0.84, "style": 0.45, "use_speaker_boost": True},
        "openai_instruction": "Speak with calm authority, crisp articulation, grounded pitch, and assured steady pacing.",
        "edge_rate_delta": 2,
        "edge_pitch_delta": -4,
        "edge_vol_delta": 8,
        "pause_after_ms": 340,
        "intensity_default": 0.72,
    },
    {
        "id": "suspenseful",
        "label_en": "Suspenseful",
        "label_hi": "सस्पेंस",
        "label_mr": "रहस्यमय",
        "eleven_tag": "[suspensefully]",
        "eleven_settings": {"stability": 0.56, "similarity_boost": 0.82, "style": 0.62, "use_speaker_boost": True},
        "openai_instruction": "Speak slowly with eerie restraint, deliberate pauses that build tension, and a low hushed undertone.",
        "edge_rate_delta": -18,
        "edge_pitch_delta": -12,
        "edge_vol_delta": -6,
        "pause_after_ms": 680,
        "intensity_default": 0.80,
    },
    {
        "id": "serious",
        "label_en": "Serious",
        "label_hi": "गंभीर",
        "label_mr": "गंभीर",
        "eleven_tag": "[seriously]",
        "eleven_settings": {"stability": 0.66, "similarity_boost": 0.84, "style": 0.35, "use_speaker_boost": True},
        "openai_instruction": "Speak in a measured, grave, grounded tone with clear emphasis and no unnecessary inflection.",
        "edge_rate_delta": -8,
        "edge_pitch_delta": -8,
        "edge_vol_delta": 2,
        "pause_after_ms": 420,
        "intensity_default": 0.65,
    },
    {
        "id": "sarcastic",
        "label_en": "Sarcastic",
        "label_hi": "व्यंग्यात्मक",
        "label_mr": "उपरोधिक",
        "eleven_tag": "[sarcastically]",
        "eleven_settings": {"stability": 0.42, "similarity_boost": 0.80, "style": 0.68, "use_speaker_boost": True},
        "openai_instruction": "Deliver with dry ironic wit, exaggerated stress on the mock-praise words, and a knowing pause.",
        "edge_rate_delta": -4,
        "edge_pitch_delta": 6,
        "edge_vol_delta": 0,
        "pause_after_ms": 380,
        "intensity_default": 0.68,
    },
    {
        "id": "laughing",
        "label_en": "Laughing",
        "label_hi": "हँसते हुए",
        "label_mr": "हसत",
        "eleven_tag": "[laughs]",
        "eleven_settings": {"stability": 0.30, "similarity_boost": 0.78, "style": 0.80, "use_speaker_boost": True},
        "openai_instruction": "Speak while laughing lightly with genuine joyful chuckles and breezy buoyant rhythm.",
        "edge_rate_delta": 14,
        "edge_pitch_delta": 18,
        "edge_vol_delta": 6,
        "pause_after_ms": 320,
        "intensity_default": 0.82,
    },
    {
        "id": "disappointed",
        "label_en": "Disappointed",
        "label_hi": "निराश",
        "label_mr": "निराश",
        "eleven_tag": "[sighs]",
        "eleven_settings": {"stability": 0.54, "similarity_boost": 0.82, "style": 0.46, "use_speaker_boost": True},
        "openai_instruction": "Speak with quiet letdown and a subtle tired sigh, falling intonation at the end of phrases.",
        "edge_rate_delta": -12,
        "edge_pitch_delta": -9,
        "edge_vol_delta": -8,
        "pause_after_ms": 540,
        "intensity_default": 0.66,
    },
    {
        "id": "excited",
        "label_en": "Excited",
        "label_hi": "उत्साहित",
        "label_mr": "उत्साही",
        "eleven_tag": "[excitedly]",
        "eleven_settings": {"stability": 0.30, "similarity_boost": 0.80, "style": 0.82, "use_speaker_boost": True},
        "openai_instruction": "Speak eagerly and enthusiastically, vibrant upbeat pace, lively pitch jumps, sparkling energy.",
        "edge_rate_delta": 18,
        "edge_pitch_delta": 18,
        "edge_vol_delta": 10,
        "pause_after_ms": 220,
        "intensity_default": 0.84,
    },
    {
        "id": "normal_conversation",
        "label_en": "Normal Conversation",
        "label_hi": "सामान्य बातचीत",
        "label_mr": "सामान्य संभाषण",
        "eleven_tag": "",
        "eleven_settings": {"stability": 0.58, "similarity_boost": 0.82, "style": 0.25, "use_speaker_boost": True},
        "openai_instruction": "Speak naturally like a real human in everyday conversation, relaxed rhythm and clear pronunciation.",
        "edge_rate_delta": 0,
        "edge_pitch_delta": 0,
        "edge_vol_delta": 0,
        "pause_after_ms": 320,
        "intensity_default": 0.50,
    },
]

EMOTION_MAP: dict[str, dict] = {e["id"]: e for e in EMOTIONS}
EMOTION_IDS: list[str] = [e["id"] for e in EMOTIONS]

# Verified Edge Neural Indian voices (female, male)
EDGE_VOICE_MAP: dict[str, list[str]] = {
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

OPENAI_VOICES = ["alloy", "ash", "ballad", "coral", "echo", "fable", "nova", "onyx", "sage", "shimmer", "verse"]

CLIP_ID_RE = re.compile(r"^[a-f0-9]{12,40}\.(mp3|wav|ogg|m4a|webm)$")


# ---------------------------------------------------------------------------
# Runtime Configuration & Honest Capability Matrix
# ---------------------------------------------------------------------------

def get_data_dir() -> str:
    d = os.environ.get("SWARVAANI_DATA_DIR", "").strip()
    if not d:
        d = os.path.dirname(os.path.abspath(__file__))
    os.makedirs(d, exist_ok=True)
    return d


def get_cache_dir() -> str:
    d = os.environ.get("SWARVAANI_CACHE_DIR", "").strip()
    if not d:
        d = os.path.join(get_data_dir(), "audio_cache")
    os.makedirs(d, exist_ok=True)
    return d


def get_profiles_path() -> str:
    return os.path.join(get_data_dir(), "profiles.json")


def _env_present(name: str) -> bool:
    return bool(os.environ.get(name, "").strip())


def get_capabilities() -> dict:
    """Return honest live capabilities without ever exposing secret values."""
    has_eleven = _env_present("ELEVENLABS_API_KEY")
    has_openai = _env_present("OPENAI_API_KEY")
    has_gemini = _env_present("GEMINI_API_KEY")
    has_edge = edge_tts is not None
    has_ffmpeg = bool(shutil.which("ffmpeg"))
    eleven_model = os.environ.get("ELEVENLABS_MODEL", "eleven_multilingual_v2").strip() or "eleven_multilingual_v2"
    openai_tts_model = os.environ.get("OPENAI_TTS_MODEL", "gpt-4o-mini-tts").strip() or "gpt-4o-mini-tts"

    preferred_tts = (
        "elevenlabs" if has_eleven else
        "openai" if has_openai else
        "edgetts" if has_edge else
        "none"
    )
    preferred_analyzer = (
        "gemini" if has_gemini else
        "openai" if has_openai else
        "rule-context"
    )

    return {
        "providers": {
            "elevenlabs": {
                "configured": has_eleven,
                "model": eleven_model,
                "voice_cloning": True,
                "expressive_controls": ["stability", "similarity_boost", "style", "use_speaker_boost"],
                "audio_tags_supported": "v3" in eleven_model.lower(),
                "hindi_support": True,
                "formats": ["mp3", "wav"] if has_ffmpeg else ["mp3"],
                "limitations": (
                    "Best option for cloned voice acting & Hindi/Marathi cross-lingual output. "
                    "Inline tags like [crying]/[laughs] need ELEVENLABS_MODEL=eleven_v3."
                ),
            },
            "openai": {
                "configured": has_openai,
                "model": openai_tts_model,
                "voice_cloning": False,
                "expressive_controls": ["instructions", "speed"],
                "audio_tags_supported": False,
                "hindi_support": True,
                "formats": ["mp3", "wav"],
                "limitations": (
                    "Supports natural emotion & delivery acting via gpt-4o-mini-tts instructions, "
                    "but does NOT support custom voice cloning."
                ),
            },
            "edgetts": {
                "configured": has_edge,
                "installed": has_edge,
                "voice_cloning": False,
                "expressive_controls": ["rate", "pitch", "volume"],
                "audio_tags_supported": False,
                "hindi_support": True,
                "formats": ["mp3", "wav", "ogg", "m4a", "webm"] if has_ffmpeg else ["mp3"],
                "limitations": (
                    "Free ₹0 neural voices (2 per major Indian language). "
                    "Does NOT support voice cloning, real crying/laughing, or non-listed regional dialects."
                ),
            },
            "gemini": {
                "configured": has_gemini,
                "model": os.environ.get("GEMINI_MODEL", "gemini-2.0-flash").strip() or "gemini-2.0-flash",
                "role": "script_analysis",
            },
        },
        "preferred_tts": preferred_tts,
        "preferred_analyzer": preferred_analyzer,
        "ffmpeg": has_ffmpeg,
        "edge_tts_installed": has_edge,
        "voice_cloning_available": has_eleven,
        "export_formats": ["mp3", "wav"] if has_ffmpeg else ["wav", "mp3"],
        "wav_mixing_available": True,  # pure-Python PCM WAV mixer always available
        "mp3_encode_from_wav": has_ffmpeg,
        "supported_emotions_count": len(EMOTIONS),
    }


# ---------------------------------------------------------------------------
# Persistent Server-Side Voice Profiles Store
# ---------------------------------------------------------------------------

class ProfileStore:
    """Thread-safe JSON persistence for saved cloned/custom voice profiles."""

    def __init__(self, path: str | None = None):
        self._lock = threading.Lock()
        self.path = path or get_profiles_path()

    def _load(self) -> list[dict]:
        if not os.path.exists(self.path):
            return []
        try:
            with open(self.path, "r", encoding="utf-8") as f:
                data = json.load(f)
            return data if isinstance(data, list) else []
        except Exception:
            return []

    def _save(self, items: list[dict]) -> None:
        os.makedirs(os.path.dirname(os.path.abspath(self.path)), exist_ok=True)
        tmp = f"{self.path}.tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(items, f, ensure_ascii=False, indent=2)
        os.replace(tmp, self.path)

    def list(self, owner_user_id: str | None = None) -> list[dict]:
        with self._lock:
            items = self._load()
            if owner_user_id:
                return [x for x in items if x.get("owner_user_id") in (owner_user_id, "", None)]
            return items

    def get(self, profile_id: str, owner_user_id: str | None = None) -> dict | None:
        with self._lock:
            for item in self._load():
                if item.get("id") == profile_id:
                    if owner_user_id and item.get("owner_user_id") not in (owner_user_id, "", None):
                        return None
                    return item
        return None

    def upsert(self, profile: dict) -> dict:
        with self._lock:
            items = self._load()
            pid = str(profile.get("id") or f"prof_{uuid.uuid4().hex[:10]}")
            clean = {
                "id": pid,
                "name": str(profile.get("name") or "My Cloned Voice").strip()[:80],
                "provider": str(profile.get("provider") or "elevenlabs").strip().lower(),
                "voice_id": str(profile.get("voice_id") or "").strip(),
                "source_lang": str(profile.get("source_lang") or "hi-IN").strip(),
                "target_lang": str(profile.get("target_lang") or "hi-IN").strip(),
                "gender_hint": "female" if str(profile.get("gender_hint", "")).lower() == "female" else "male",
                "f0_hz": float(profile.get("f0_hz") or 0),
                "is_cloned": bool(profile.get("is_cloned", True)),
                "owner_user_id": str(profile.get("owner_user_id") or "").strip(),
                "notes": str(profile.get("notes") or "").strip()[:240],
                "created_at": profile.get("created_at") or time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            }
            if not clean["voice_id"]:
                raise EngineError("voice_id is required to save a voice profile", 400, "missing_voice_id")
            idx = next((i for i, x in enumerate(items) if x.get("id") == pid or (x.get("voice_id") == clean["voice_id"] and x.get("provider") == clean["provider"] and x.get("owner_user_id", "") == clean["owner_user_id"])), None)
            if idx is not None:
                clean["id"] = items[idx]["id"]
                items[idx] = clean
            else:
                items.insert(0, clean)
            self._save(items)
            return clean

    def delete(self, profile_id: str, owner_user_id: str | None = None) -> bool:
        with self._lock:
            items = self._load()
            new_items = []
            deleted = False
            for x in items:
                if x.get("id") == profile_id and (not owner_user_id or x.get("owner_user_id") in (owner_user_id, "", None)):
                    deleted = True
                    continue
                new_items.append(x)
            if not deleted:
                return False
            self._save(new_items)
            return True


# ---------------------------------------------------------------------------
# Role & Context Helpers for Multi-Language Script Analysis
# ---------------------------------------------------------------------------

NARRATOR_NAMES = {
    "narrator", "narration", "storyteller", "voiceover", "vo", "announcer",
    "कथावाचक", "सूत्रधार", "नेरेटर", "नॅरेटर", "वर्णनकर्ता", "नैरेटर", "आवाज़", "कहानीकार",
    "কথক", "கதைசொல்லி", "కథకుడు", "વાચક", "ನಿರೂಪಕ", "വിവരണക്കാരൻ", "راوی",
}

FEMALE_ROLE_HINTS = {
    "माँ", "माता", "मम्मी", "दादी", "नानी", "दीदी", "बहन", "बेटी", "पत्नी", "बीवी", "भाभी", "चाची", "मामी", "बुआ", "मौसी",
    "राधा", "सीता", "प्रिया", "नेहा", "रिया", "अंजलि", "पूजा", "काव्या", "दीया", "मीरा", "आरती", "भावना", "तान्या", "सुधा", "गौरी", "कविता",
    "mother", "mom", "mum", "sister", "daughter", "wife", "grandma", "grandmother", "aunt", "girl", "woman", "lady", "queen", "princess", "priya", "neha", "sita", "radha", "meera", "anjali",
    "आई", "बहीण", "मुलगी", "आजी", "बायको", "maa", "mummy", "didi", "behen", "beti", "dadi", "nani", "aai",
}

SENIOR_ROLE_HINTS = {
    "दादा", "दादी", "नाना", "नानी", "बाबा", "अम्मा", "बूढ़ा", "बुज़ुर्ग", "गुरु", "पंडित", "महाराज",
    "grandfather", "grandpa", "grandmother", "grandma", "elder", "old", "guru", "आजोबा", "आजी", "dada", "dadi", "nana", "nani", "baba",
}

CHILD_ROLE_HINTS = {
    "बच्चा", "बच्ची", "बेटा", "छोटू", "मुन्ना", "गुड़िया", "पप्पू", "kid", "child", "boy", "baby", "मुलगा", "chotu", "munna",
}

VILLAIN_ROLE_HINTS = {
    "विलेन", "डाकू", "राक्षस", "शैतान", "खलनायक", "राजा", "सम्राट", "भोज", "भूत", "villain", "demon", "ghost", "boss", "monster", "evil", "bad",
}

# Stage direction / inline emotion keywords → canonical emotion ID
INLINE_STAGE_MAP: dict[str, str] = {
    # English
    "happy": "happy", "happily": "happy", "joy": "happy", "joyful": "happy", "smile": "happy", "smiling": "happy", "cheerful": "happy",
    "sad": "sad", "sadly": "sad", "sorrow": "sad", "grief": "sad", "heartbroken": "sad",
    "cry": "crying", "cries": "crying", "crying": "crying", "sobs": "crying", "sobbing": "crying", "tears": "crying", "tearfully": "crying", "weeping": "crying",
    "angry": "angry", "angrily": "angry", "mad": "angry", "annoyed": "angry", "irritated": "angry",
    "furious": "extremely_angry", "furiously": "extremely_angry", "rage": "extremely_angry", "enraged": "extremely_angry", "extremely angry": "extremely_angry",
    "fear": "fear", "fearful": "fear", "fearfully": "fear", "dread": "fear", "afraid": "fear",
    "scared": "scared", "terrified": "scared", "panicked": "scared", "frightened": "scared",
    "shock": "shocked", "shocked": "shocked", "gasps": "shocked", "gasp": "shocked", "stunned": "shocked", "disbelief": "shocked",
    "surprise": "surprised", "surprised": "surprised", "amazed": "surprised", "astonished": "surprised",
    "emotional": "emotional", "emotionally": "emotional", "touched": "emotional", "moved": "emotional", "tender": "emotional",
    "romantic": "romantic", "love": "romantic", "lovingly": "romantic", "affectionate": "romantic", "tenderly": "romantic",
    "whisper": "whispering", "whispers": "whispering", "whispering": "whispering", "hushed": "whispering", "softly": "whispering",
    "shout": "shouting", "shouts": "shouting", "shouting": "shouting", "yell": "shouting", "yells": "shouting", "scream": "shouting", "screaming": "shouting",
    "nervous": "nervous", "nervously": "nervous", "anxious": "nervous", "hesitant": "nervous", "trembling": "nervous",
    "confident": "confident", "confidently": "confident", "bold": "confident", "proud": "confident", "firm": "confident",
    "suspense": "suspenseful", "suspenseful": "suspenseful", "eerie": "suspenseful", "mysterious": "suspenseful", "tense": "suspenseful", "menacingly": "suspenseful",
    "serious": "serious", "seriously": "serious", "grave": "serious", "stern": "serious",
    "sarcastic": "sarcastic", "sarcastically": "sarcastic", "ironic": "sarcastic", "mocking": "sarcastic", "taunting": "sarcastic",
    "laugh": "laughing", "laughs": "laughing", "laughing": "laughing", "chuckle": "laughing", "giggle": "laughing", "haha": "laughing",
    "disappointed": "disappointed", "sigh": "disappointed", "sighs": "disappointed", "letdown": "disappointed", "regret": "disappointed",
    "excited": "excited", "excitedly": "excited", "thrilled": "excited", "eager": "excited", "energetic": "excited",
    "normal": "normal_conversation", "calm": "normal_conversation", "neutral": "normal_conversation", "narrates": "serious",
    # Hindi / Marathi
    "खुश": "happy", "प्रसन्न": "happy", "आनंदी": "happy", "मुस्कुराते": "happy", "हँसकर": "happy",
    "दुख": "sad", "दुखी": "sad", "उदास": "sad", "दुःखी": "sad", "गम": "sad", "शोक": "sad",
    "रोना": "crying", "रोते": "crying", "सिसकते": "crying", "आँसू": "crying", "रोकर": "crying", "रडत": "crying",
    "गुस्सा": "angry", "क्रोध": "angry", "गुस्से": "angry", "नाराज़": "angry", "राग": "angry", "रागाने": "angry",
    "बेहद गुस्सा": "extremely_angry", "आगबबूला": "extremely_angry", "भयंकर गुस्सा": "extremely_angry",
    "भय": "fear", "डरते": "fear", "भीती": "fear", "खौफ": "fear",
    "डर": "scared", "डरा": "scared", "घबराकर": "scared", "कांपते": "scared", "घाबरून": "scared", "घाबरलेला": "scared",
    "स्तब्ध": "shocked", "सदमा": "shocked", "धक्का": "shocked", "चौंका": "shocked", "चौंककर": "shocked",
    "आश्चर्य": "surprised", "हैरान": "surprised", "चमत्कार": "surprised", "अचरज": "surprised",
    "इमोशनल": "emotional", "भावुक": "emotional", "भावनिक": "emotional", "दिल से": "emotional", "गला भरकर": "emotional",
    "रोमांटिक": "romantic", "प्यार से": "romantic", "प्रेम": "romantic", "रोमँटिक": "romantic",
    "फुसफुसाना": "whispering", "फुसफुसाते": "whispering", "धीमे से": "whispering", "धीरे से": "whispering", "कुजबुजत": "whispering", "चुपके से": "whispering",
    "चिल्लाना": "shouting", "चिल्लाकर": "shouting", "चीखकर": "shouting", "जोर से": "shouting", "ओरडून": "shouting",
    "घबराहट": "nervous", "अस्वस्थ": "nervous", "बेचैन": "nervous", "हिचकिचाते": "nervous",
    "आत्मविश्वास": "confident", "आत्मविश्वासी": "confident", "दमदार": "confident", "गर्व से": "confident",
    "सस्पेंस": "suspenseful", "रहस्य": "suspenseful", "रहस्यमय": "suspenseful", "डरावना": "suspenseful", "विलेन": "suspenseful",
    "गंभीर": "serious", "संजीदा": "serious", "शांति से": "serious",
    "व्यंग्य": "sarcastic", "ताना": "sarcastic", "व्यंग्यात्मक": "sarcastic", "उपरोधिक": "sarcastic",
    "हँसी": "laughing", "हंसते": "laughing", "ठहाका": "laughing", "हसत": "laughing",
    "निराश": "disappointed", "अफसोस": "disappointed", "आह भरकर": "disappointed", "थककर": "disappointed",
    "उत्साहित": "excited", "जोश": "excited", "उत्साही": "excited", "बेसब्री": "excited",
    "सामान्य": "normal_conversation", "नरेशन": "serious", "धीमे": "serious", "आवाज़ नीचे": "whispering", "आवाज़ ऊपर": "shouting",
}

# Weighted lexical/phrase patterns across Hindi Devanagari, Hinglish, Marathi, English
EMOTION_PATTERNS: dict[str, list[tuple[str, float]]] = {
    "crying": [
        (r"रोने|रो\s+रहा|रो\s+रही|आँसू|सिसक|मत\s+जाओ|छोड़\s+के\s+मत|टूट\s+गया|टूट\s+गई|रडत|अश्रू|माझं\s+हृदय", 3.2),
        (r"ro\s+raha|ro\s+rahi|aansu|sisak|mat\s+jao|toot\s+gaya|tuta\s+dil", 3.0),
        (r"\b(cry|crying|sobbing|tears?|weeping|please\s+don't\s+leave|i\s+can't\s+take\s+it)\b", 3.0),
    ],
    "extremely_angry": [
        (r"दफ़ा\s+हो|बर्बाद\s+कर|मार\s+डालूँगा|मार\s+डालूंगी|चुप\s+रहो!|बकवास\s+बंद|हिम्मत\s+कैसे|निघून\s+जा|मारून\s+टाकीन", 3.8),
        (r"dafa\s+ho|bakwas\s+band|maar\s+dalunga|himmat\s+kaise|shut\s+up!", 3.6),
        (r"\b(get\s+out|shut\s+up|damn\s+you|i\s+hate\s+you|how\s+dare\s+you|destroy\s+you)\b", 3.6),
    ],
    "angry": [
        (r"गुस्सा|नाराज़|बकवास|गलत\s+किया|बर्दाश्त|खबरदार|धोखा|झूठ|कसम\s+से|शर्म|राग|खोटं|फसवणूक", 2.6),
        (r"gussa|naraz|bakwas|dhokha|jhooth|jhoot|sharam|khabardar|pagal\s+ho", 2.4),
        (r"\b(angry|mad|liar|betrayed?|enough|stop\s+lying|ridiculous|unbelievable)\b", 2.4),
    ],
    "shouting": [
        (r"रुको!|बचाओ!|भागो!|हटो!|सुनो!|दरवाज़ा\s+मत\s+खोलना!|दरवाजा\s+मत\s+खोलना!|थांबा!|वाचवा!|पळा!|उघडू\s+नको", 3.4),
        (r"ruko!|bachao!|bhago!|hato!|suno!|darwaza\s+mat\s+kholna!", 3.2),
        (r"\b(run!|stop!|help!|watch\s+out!|don't\s+open|move!|freeze!|fire!)\b", 3.2),
    ],
    "scared": [
        (r"बचाओ|डर\s+लग|खतरा|कोई\s+आ\s+रहा|काँप|कांप|भयभीत|मत\s+खोलना|मदद\s+माँग|पीछे\s+देखो|घाबरलो|वाचवा|उघडू\s+नको", 2.8),
        (r"dar\s+lag|bachao|khatra|mat\s+kholna|peeche\s+dekho|madad\s+maang|ghabra", 2.6),
        (r"\b(scared|terrified|frightened|horror|behind\s+you|don't\s+open|trapped|monster)\b", 2.6),
    ],
    "fear": [
        (r"अँधेरा|अंधेरा|सन्नाटा|डर|परछाईं|खौफ़|खौफ|अजीब\s+आवाज़|आहट|दहशत|भीती|अंधार|सावली", 2.2),
        (r"andhera|sannata|khauf|aahat|parchai|ajeeb\s+awaz|dahshat", 2.0),
        (r"\b(afraid|fear|dread|creepy|shadow|footsteps|darkness|haunted|uneasy)\b", 2.2),
    ],
    "suspenseful": [
        (r"रात\s+के\s+बारह|अचानक|दस्तक|रहस्य|सन्नाटे|चुपचाप|तभी|कहानी\s+यहीं|कोई\s+नहीं\s+जानता|रात्रीचे\s+बारा|अचानक\s+दार|गुप्त|काळोख", 2.8),
        (r"raat\s+ke\s+barah|achanak|dastak|rahasya|tabhi|koi\s+nahi\s+janta|khamoshi", 2.6),
        (r"\b(midnight|suddenly|knock|mystery|secret|silence|little\s+did\s+he\s+know|shadowy|creaked)\b", 2.6),
    ],
    "shocked": [
        (r"ये\s+क्या|क्या\s+कहा\?!|असंभव|नामुमकिन|हे\s+भगवान!|ओह\s+माय\s+गॉड|यक़ीन\s+नहीं|यकीन\s+नहीं|अशक्य!|काय\s+म्हणालास", 3.2),
        (r"kya\s+kaha|asambhav|namumkin|yakeen\s+nahi|hey\s+bhagwan|oh\s+my\s+god|wtf", 3.0),
        (r"\b(what\?!|impossible!|no\s+way!|oh\s+my\s+god|shocked|can't\s+believe\s+it|stunned)\b", 3.0),
    ],
    "surprised": [
        (r"वाकई\?|सच\s+में\?|अरे\s+वाह|ओह!|तुम\s+यहाँ\?|कमाल\s+है|खरंच\?|अरे\s+बापरे|तुम्ही\s+इथे", 2.5),
        (r"sach\s+mein\?|wakai\?|are\s+wah|tum\s+yahan\?|kamaal\s+hai|really\?", 2.4),
        (r"\b(really\?|seriously\?|no\s+kidding|wow|oh!|surprise|you're\s+here\?)\b", 2.3),
    ],
    "whispering": [
        (r"चुपचाप|धीरे\s+बोलो|कोई\s+सुन\s+लेगा|फुसफुस|राज़|सीक्रेट|हळू\s+बोल|कोणी\s+ऐकेल", 3.0),
        (r"dheere\s+bolo|koi\s+sun\s+lega|chupchap|secret|raaz", 2.8),
        (r"\b(quietly|whisper|shh+|don't\s+make\s+a\s+sound|someone\s+might\s+hear|psst)\b", 3.0),
    ],
    "emotional": [
        (r"दिल|याद\s+आ|माफ़\s+कर|ज़िंदगी|जिंदगी|भरोसा|रिश्ता|अपना|प्यार\s+करता|माँ\s+बाप|अंतर्मन|हृदय|आठवण|माफ\s+कर|आयुष्य", 2.1),
        (r"dil\s+se|yaad\s+aa|maaf\s+kar|bharosa|rishta|zindagi|apna\s+hi", 2.0),
        (r"\b(heart|forgive|promise|always\s+remember|means\s+everything|proud\s+of\s+you|soul)\b", 2.1),
    ],
    "sad": [
        (r"दुखी|उदास|अकेला|अकेली|खो\s+दिया|अलविदा|बिछड़|दर्द|गम|टूट|दुःखी|एकटा|हरवून", 2.5),
        (r"udas|akela|akeli|kho\s+diya|alvida|dard|gham|dukh", 2.3),
        (r"\b(sad|lonely|lost\s+everything|goodbye|hurt|pain|miss\s+you|gone\s+forever|sorry)\b", 2.4),
    ],
    "disappointed": [
        (r"उम्मीद\s+नहीं\s+थी|निराश|बेकार|अफसोस|थक\s+गया|थक\s+गई|काश|अपेक्षा\s+नव्हती|वाईट\s+वाटलं|कशाला", 2.9),
        (r"umeed\s+nahi\s+thi|nirash|afsos|bekar|thak\s+gaya|kaash|disappoint", 2.8),
        (r"\b(disappointed|expected\s+better|sigh|let\s+me\s+down|what\s+a\s+waste|unfortunately)\b", 2.8),
    ],
    "romantic": [
        (r"इश्क़|मोहब्बत|तुम्हारे\s+बिना|हाथ\s+थाम|चाँदनी|धड़कन|प्यार|प्रेम|तुझ्याशिवाय|माया", 2.6),
        (r"ishq|mohabbat|tumhare\s+bina|dhadkan|pyaar|pyar\s+karta|pyar\s+karti|jaan\s+ho", 2.5),
        (r"\b(love\s+you|my\s+love|darling|sweetheart|forever\s+yours|heart\s+beats|kiss)\b", 2.6),
    ],
    "nervous": [
        (r"उम्म|पता\s+नहीं|शायद|अगर\s+वो|मेरा\s+मतलब|घबरा|चिंता|कहीं\s+ऐसा|काळजी|माहित\s+नाही", 2.2),
        (r"umm+|pata\s+nahi|shayad|chinta|ghabra|i\s+mean", 2.0),
        (r"\b(uh+|um+|maybe|nervous|worried|what\s+if|not\s+sure|i\s+guess)\b", 2.1),
    ],
    "confident": [
        (r"यकीनन|फ़ैसला|मैं\s+कर\s+दिखाऊँगा|ज़िम्मेदारी|तैयार\s+हूँ|हार\s+नहीं|निश्चित|मी\s+करून\s+दाखवेन|खात्री|तयार\s+आहे", 2.5),
        (r"main\s+kar\s+dunga|haar\s+nahi|taiyar\s+hoon|zimmedari|faisla|definitely", 2.4),
        (r"\b(trust\s+me|i\s+will\s+win|guaranteed|ready|certain|no\s+doubt|i\s+promise\s+you)\b", 2.4),
    ],
    "sarcastic": [
        (r"वाह\s+भाई\s+वाह|बहुत\s+बढ़िया\s+किया|तुमसे\s+अच्छा\s+कौन|जैसे\s+मुझे\s+पता\s+ही\s+नहीं|शाबाश\s+बेटा|छान\s+केलंस|किती\s+हुशार", 3.2),
        (r"wah\s+bhai\s+wah|bahut\s+badhiya\s+kiya|shabash|oh\s+really\s+genius|right\s+sure", 3.0),
        (r"\b(oh\s+great|yeah\s+right|sure\s+you\s+did|brilliant\s+idea|thanks\s+a\s+lot|genius)\b", 2.8),
    ],
    "laughing": [
        (r"हाहा|हा\s+हा|हीही|हँसते|मज़ाक|हंसी\s+आ|ठहाका|हसू\s+आलं|हाहाहा", 3.4),
        (r"ha\s*ha+|hehe+|lol|lmao|mazak|hansi\s+aa", 3.2),
        (r"\b(haha+|hehe+|hilarious|cracking\s+up|just\s+kidding|funny)\b", 3.2),
    ],
    "happy": [
        (r"खुश|स्वागत|धन्यवाद|मुबारक|अच्छा\s+हुआ|मज़ा|मुस्कान|शुक्रिया|आनंद|छान|धन्यवाद|खूप\s+चांगलं", 2.4),
        (r"khush|swagat|shukriya|mubarak|mazaa|maza|bahut\s+accha|dhanyawad", 2.2),
        (r"\b(happy|welcome|congratulations|thank\s+you|awesome|wonderful|glad|smile|great\s+day)\b", 2.3),
    ],
    "excited": [
        (r"वाह!|कमाल!|चलो\s+चलते|आख़िरकार|जीत\s+गए|शुरू\s+करते|बधाई!|धमाका|चला\s+तर|जिंकलो!", 2.8),
        (r"wah!|kamaal!|jeet\s+gaye|aakhirkar|let's\s+go!|dhamaka|chalo\s+shuru", 2.7),
        (r"\b(excited|can't\s+wait|we\s+won|let's\s+go|amazing!|incredible!|finally!|woohoo)\b", 2.8),
    ],
    "serious": [
        (r"सच|गंभीर|फ़ैसला|वक्त|ज़िंदगी\s+का|हकीकत|ध्यान\s+से\s+सुनो|नियम|खबर|महत्वपूर्ण|सत्य|लक्ष\s+देऊन\s+ऐक", 1.9),
        (r"dhyaan\s+se\s+suno|hakikat|sach\s+hai|gambhir|important|news", 1.8),
        (r"\b(listen\s+carefully|truth\s+is|important|serious|matter|fact|warning|remember)\b", 1.9),
    ],
}

# Pre-compile emotion regexes for speed on long scripts
_COMPILED_EMOTION_PATTERNS: list[tuple[str, re.Pattern[str], float]] = [
    (eid, re.compile(pat, re.IGNORECASE), weight)
    for eid, rules in EMOTION_PATTERNS.items()
    for pat, weight in rules
]

SCENE_HEADER_RE = re.compile(
    r"^\s*(?:---+|===+|\[?\s*(?:scene|दृश्य|act|अंक)\s*[-:#]?\s*[^\]]*\]?)\s*$",
    re.IGNORECASE,
)

# Speaker line: allows Devanagari, Latin, Bengali, Tamil, Telugu, Gujarati, Kannada, Malayalam, Gurmukhi, Odia, Urdu
SPEAKER_RE = re.compile(
    r"^\s*([\w\u0900-\u0D7F\u0600-\u06FF.\- ]{1,32}?)\s*[:：]\s*(.+?)\s*$"
)
INLINE_TAG_RE = re.compile(r"\[([^\[\]]{1,32})\]|\(([^()]{1,36})\)")
TIME_PREFIX_RE = re.compile(r"^\d{1,2}$")
URL_PREFIX_RE = re.compile(r"^https?$", re.IGNORECASE)


def _guess_speaker_traits(name: str, idx: int) -> dict:
    """Assign a distinct human-like voice personality per character."""
    low = name.strip().lower()
    tokens = set(re.split(r"[\s_\-]+", low))
    is_narrator = low in NARRATOR_NAMES or any(tok in NARRATOR_NAMES for tok in tokens)
    is_female = any(h in low for h in FEMALE_ROLE_HINTS)
    is_senior = any(h in low for h in SENIOR_ROLE_HINTS)
    is_child = any(h in low for h in CHILD_ROLE_HINTS)
    is_villain = any(h in low for h in VILLAIN_ROLE_HINTS)

    # Distinct offsets so even 4–8 characters sharing ONE cloned base voice sound clearly differentiated
    pitch_presets = [1.00, 1.07, 0.93, 1.13, 0.89, 1.04, 0.96, 1.10]
    speed_presets = [0.94, 1.02, 0.96, 1.05, 0.91, 1.00, 0.98, 1.03]

    if is_narrator:
        role = "narrator"
        pitch, speed, intensity, expr = 0.95, 0.92, 0.65, 0.75
        delivery = "cinematic storytelling"
        personality = "Grounded, atmospheric narrator with deliberate dramatic pauses"
        accent = "clear neutral"
    elif is_villain:
        role = "character"
        pitch, speed, intensity, expr = 0.86, 0.88, 0.85, 0.88
        delivery = "menacing deliberate"
        personality = "Deep, intimidating antagonist with calculated rhythm"
        accent = "crisp commanding"
    elif is_child:
        role = "character"
        pitch, speed, intensity, expr = 1.20, 1.07, 0.75, 0.85
        delivery = "bright youthful"
        personality = "Energetic, expressive young voice with lively cadence"
        accent = "natural conversational"
    elif is_senior:
        role = "character"
        pitch, speed, intensity, expr = (0.94 if is_female else 0.88), 0.88, 0.72, 0.78
        delivery = "warm wise"
        personality = "Experienced elder tone with steady thoughtful pacing"
        accent = "traditional warm"
    else:
        role = "character"
        male_pitches = [0.99, 0.92, 1.03, 0.89, 0.96, 1.01]
        female_pitches = [1.10, 1.15, 1.06, 1.18, 1.12, 1.08]
        pitch = female_pitches[idx % len(female_pitches)] if is_female else male_pitches[idx % len(male_pitches)]
        speed = speed_presets[idx % len(speed_presets)]
        intensity = 0.74
        expr = 0.82
        delivery = "warm expressive" if is_female else "natural dramatic"
        personality = "Expressive emotional character voice responding naturally to context"
        accent = "natural conversational"

    return {
        "id": f"char_{idx + 1}",
        "name": name.strip(),
        "role": role,
        "gender_hint": "female" if is_female else "male",
        "voice_id": "",          # filled by user or linked saved profile
        "profile_id": "",        # saved cloned profile ID if linked
        "provider": "auto",
        "pitch": round(pitch, 2),
        "speed": round(speed, 2),
        "intensity": round(intensity, 2),
        "volume": 1.0,
        "emotional_expression": round(expr, 2),
        "accent_pronunciation": accent,
        "vocal_delivery": delivery,
        "personality": personality,
    }


def _detect_script_language(text: str) -> str:
    """Detect dominant language/script for pronunciation defaults."""
    if re.search(r"[\u0600-\u06FF]", text):
        return "ur-IN"
    if re.search(r"[\u0980-\u09FF]", text):
        return "bn-IN"
    if re.search(r"[\u0B80-\u0BFF]", text):
        return "ta-IN"
    if re.search(r"[\u0C00-\u0C7F]", text):
        return "te-IN"
    if re.search(r"[\u0A80-\u0AFF]", text):
        return "gu-IN"
    if re.search(r"[\u0C80-\u0CFF]", text):
        return "kn-IN"
    if re.search(r"[\u0D00-\u0D7F]", text):
        return "ml-IN"
    if re.search(r"[\u0A00-\u0A7F]", text):
        return "pa-IN"
    if re.search(r"[\u0900-\u097F]", text):
        # Differentiate Marathi vs Hindi using common Devanagari markers
        mr_hits = len(re.findall(r"आहे|नाही|माझं|माझा|तुझं|तुम्ही|काय|मला|असं|होतं|पण|आणि|नाहीत|ळ", text))
        hi_hits = len(re.findall(r"है|हैं|नहीं|मेरा|मेरी|तुम|क्या|मुझे|लेकिन|और|था|थी|हूँ|किया", text))
        return "mr-IN" if mr_hits > hi_hits else "hi-IN"
    # Detect Hinglish (hi-en) code-switching in Latin script
    hinglish_hits = len(re.findall(r"\b(hai|hain|nahi|nhi|mera|meri|tum|kya|mujhe|lekin|aur|yaar|bhai|raat|darwaza|kholna|achanak|gussa|pyar|dil|kaise|kyun|accha|bahut|baat|mat|kuch|log|apna|hum|karo|raha|rahi|hoon)\b", text, re.IGNORECASE))
    if hinglish_hits >= 2:
        return "hi-en"
    return "en-IN"


def _extract_inline_cues(raw_text: str) -> tuple[str, list[str]]:
    """Strip inline [emotion]/(stage direction) tags and return (clean_text, emotion_ids)."""
    cues: list[str] = []

    def _repl(m: re.Match[str]) -> str:
        inner = (m.group(1) or m.group(2) or "").strip().lower()
        # Check exact match first, then substring match
        if inner in INLINE_STAGE_MAP:
            cues.append(INLINE_STAGE_MAP[inner])
            return " "
        for kw, eid in INLINE_STAGE_MAP.items():
            if kw in inner:
                cues.append(eid)
                return " "
        # Remove pause hints like [विराम 0.5s] or [pause 1s] from spoken text
        if any(p in inner for p in ("pause", "विराम", "beat", "silence", "বিরতি", "இடை", "విరామం", "વિરામ")):
            return " "
        return m.group(0)

    cleaned = INLINE_TAG_RE.sub(_repl, raw_text)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned, cues


def _classify_emotion_contextual(text: str, prev_text: str, next_text: str, role: str, stage_cues: list[str]) -> tuple[str, float, str]:
    """
    Context-aware emotion classifier supporting all 22 emotions.
    Uses surrounding sentences (e.g. 'तुमने मेरे साथ ऐसा क्यों किया?' shifts between
    angry / crying / disappointed / shocked depending on context!).
    """
    if stage_cues:
        eid = stage_cues[0]
        return eid, EMOTION_MAP[eid]["intensity_default"], f"Explicit stage cue ({eid})"

    scores: dict[str, float] = {eid: 0.0 for eid in EMOTION_IDS}
    context_blob = f"{prev_text} {next_text}".strip()

    for eid, pat, weight in _COMPILED_EMOTION_PATTERNS:
        hits = len(pat.findall(text))
        if hits:
            scores[eid] += weight * min(2.0, 1.0 + 0.35 * (hits - 1))
        # Carry lighter contextual bleed from adjacent dialogue lines
        if context_blob:
            ctx_hits = len(pat.findall(context_blob))
            if ctx_hits:
                scores[eid] += weight * 0.32 * min(1.5, ctx_hits)

    # Disambiguate ambiguous betrayal/confrontation questions like:
    # "तुमने मेरे साथ ऐसा क्यों किया?" / "Why did you do this to me?"
    if re.search(r"ऐसा\s+क्यों\s+किया|धोखा\s+क्यों|मेरे\s+साथ\s+ऐसा|why\s+did\s+you\s+do\s+this|का\s+केलंस\s+असं", text, re.IGNORECASE):
        if re.search(r"रो|आँसू|दर्द|टूट|अकेल|cry|tears|heartbroken|sorry|hurt|माफ़", context_blob, re.IGNORECASE):
            scores["crying"] += 2.6
            scores["emotional"] += 2.0
        elif re.search(r"गुस्सा|चिल्ला|बर्बाद|धोखा|झूठ|angry|shout|liar|hate|betray|rage", context_blob, re.IGNORECASE):
            scores["angry"] += 2.8
        elif re.search(r"उम्मीद|भरोसा|दोस्त|अफसोस|trust|friend|disappoint|expected", context_blob, re.IGNORECASE):
            scores["disappointed"] += 2.8
        else:
            scores["emotional"] += 2.2
            scores["sad"] += 1.6

    # Punctuation & prosody signals
    excl = text.count("!")
    ques = text.count("?") + text.count("؟")
    ellip = text.count("...") + text.count("…")
    if excl >= 2:
        scores["extremely_angry"] += 1.2
        scores["shouting"] += 1.1
        scores["excited"] += 0.9
    elif excl == 1:
        scores["excited"] += 0.45
        scores["angry"] += 0.4
        scores["shouting"] += 0.45
        scores["shocked"] += 0.35
    if "?!" in text or "!?" in text:
        scores["shocked"] += 2.2
        scores["surprised"] += 1.2
    elif ques >= 1 and scores["angry"] < 1.5 and scores["scared"] < 1.5:
        scores["surprised"] += 0.55
        scores["nervous"] += 0.45
    if ellip >= 1:
        scores["suspenseful"] += 0.85
        scores["emotional"] += 0.60
        scores["sad"] += 0.45
        scores["nervous"] += 0.40

    # Narrator baseline favors storytelling suspense/seriousness over shouting unless cue says so
    if role == "narrator" and max(scores.values()) < 2.2:
        scores["serious"] += 0.8
        if re.search(r"रात|अचानक|दरवाज|अंधेर|खामोश|midnight|suddenly|dark|door|knock", text, re.IGNORECASE):
            scores["suspenseful"] += 1.4

    best_eid = max(EMOTION_IDS, key=lambda k: scores[k])
    best_score = scores[best_eid]
    if best_score < 0.95:
        return "normal_conversation", 0.50, "Natural conversational tone"

    intensity = min(1.0, max(0.35, 0.48 + (best_score / 6.0) * 0.50))
    reason = f"Context & wording match ({best_eid}, score={best_score:.1f})"
    return best_eid, round(intensity, 2), reason


def _detect_intra_sentence_shifts(text: str, base_emotion: str) -> list[dict]:
    """Identify sentence-internal emotion shifts split at dramatic pivots (—, …, लेकिन/but)."""
    parts = [p.strip() for p in re.split(r"(?<=[।.!?؟…—])\s+|(?=\b(?:लेकिन|पर|मगर|परंतु|but|however|पण)\b)", text, flags=re.IGNORECASE) if p.strip()]
    if len(parts) <= 1:
        return [{"text": text, "emotion": base_emotion}]

    segments: list[dict] = []
    for p in parts:
        sub_emo, _, _ = _classify_emotion_contextual(p, "", "", "character", [])
        emo = sub_emo if sub_emo != "normal_conversation" else base_emotion
        segments.append({"text": p, "emotion": emo})
    # Collapse adjacent identical emotions to keep timeline clean
    merged: list[dict] = []
    for seg in segments:
        if merged and merged[-1]["emotion"] == seg["emotion"]:
            merged[-1]["text"] = f"{merged[-1]['text']} {seg['text']}".strip()
        else:
            merged.append(seg)
    return merged


def _compute_pause_ms(text: str, emotion: str, next_speaker_diff: bool, is_scene_end: bool) -> int:
    base = EMOTION_MAP.get(emotion, EMOTION_MAP["normal_conversation"])["pause_after_ms"]
    if text.endswith(("...", "…")):
        base += 260
    elif text.endswith("!"):
        base = max(220, base - 40)
    elif text.endswith(("?", "؟")):
        base += 140
    if next_speaker_diff:
        base += 120
    if is_scene_end:
        base += 550
    return int(min(2200, max(180, base)))


def parse_script_structure(raw_script: str) -> tuple[list[dict], list[dict]]:
    """Split raw script into scenes and ordered speaker lines without losing any text."""
    lines_raw = re.sub(r"\r\n?", "\n", raw_script or "").split("\n")
    scenes: list[dict] = [{"id": "scene_1", "title": "Scene 1"}]
    current_scene = scenes[0]
    entries: list[dict] = []
    chars_by_key: dict[str, dict] = {}
    last_speaker = "Narrator"

    def _get_or_add_char(name: str) -> dict:
        clean_name = name.strip()
        key = clean_name.lower()
        if key not in chars_by_key:
            chars_by_key[key] = _guess_speaker_traits(clean_name, len(chars_by_key))
        return chars_by_key[key]

    for raw in lines_raw:
        stripped = raw.strip()
        if not stripped:
            continue
        if SCENE_HEADER_RE.match(stripped):
            # Only open a new scene if previous scene already has lines
            if any(e["scene_id"] == current_scene["id"] for e in entries):
                sc_num = len(scenes) + 1
                title = stripped.strip("-= []") or f"Scene {sc_num}"
                current_scene = {"id": f"scene_{sc_num}", "title": title}
                scenes.append(current_scene)
            else:
                title = stripped.strip("-= []")
                if title:
                    current_scene["title"] = title
            continue

        m = SPEAKER_RE.match(stripped)
        speaker_name = None
        spoken_raw = stripped
        if m:
            cand = m.group(1).strip()
            rest = m.group(2).strip()
            if not TIME_PREFIX_RE.match(cand) and not URL_PREFIX_RE.match(cand) and rest:
                speaker_name = cand
                spoken_raw = rest

        if speaker_name:
            last_speaker = speaker_name
        else:
            # Unlabeled narrative lines default to Narrator (or keep Narrator role distinct)
            speaker_name = "Narrator" if "narrator" in chars_by_key or len(chars_by_key) == 0 else last_speaker

        clean_text, stage_cues = _extract_inline_cues(spoken_raw)
        if not clean_text:
            continue
        char = _get_or_add_char(speaker_name)
        entries.append({
            "id": f"line_{len(entries) + 1}",
            "scene_id": current_scene["id"],
            "scene_title": current_scene["title"],
            "character_id": char["id"],
            "speaker": char["name"],
            "role": char["role"],
            "text": clean_text,
            "stage_cues": stage_cues,
        })

    return scenes, entries, list(chars_by_key.values())  # type: ignore[return-value]


def _analyze_with_rules(raw_script: str, default_lang: str | None = None) -> dict:
    scenes, entries, characters = parse_script_structure(raw_script)
    lang = default_lang or _detect_script_language(raw_script)
    lines_out: list[dict] = []

    for i, entry in enumerate(entries):
        prev_text = entries[i - 1]["text"] if i > 0 and entries[i - 1]["scene_id"] == entry["scene_id"] else ""
        next_text = entries[i + 1]["text"] if i + 1 < len(entries) and entries[i + 1]["scene_id"] == entry["scene_id"] else ""
        emo, intensity, reason = _classify_emotion_contextual(
            entry["text"], prev_text, next_text, entry["role"], entry["stage_cues"]
        )
        next_speaker_diff = i + 1 < len(entries) and entries[i + 1]["speaker"] != entry["speaker"]
        is_scene_end = i + 1 < len(entries) and entries[i + 1]["scene_id"] != entry["scene_id"]
        shifts = _detect_intra_sentence_shifts(entry["text"], emo)
        pause_after = _compute_pause_ms(entry["text"], emo, next_speaker_diff, is_scene_end)
        breath_before = 180 if emo in ("crying", "scared", "shocked", "emotional", "suspenseful", "whispering") else 0

        lines_out.append({
            "id": entry["id"],
            "index": i + 1,
            "scene_id": entry["scene_id"],
            "scene_title": entry["scene_title"],
            "character_id": entry["character_id"],
            "speaker": entry["speaker"],
            "role": entry["role"],
            "text": entry["text"],
            "emotion": emo,
            "intensity": intensity,
            "delivery_style": EMOTION_MAP[emo]["label_en"],
            "reason": reason,
            "intra_sentence_shifts": shifts,
            "pause_after_ms": pause_after,
            "breath_before_ms": breath_before,
            "volume": 1.0,
            "clip_id": "",
            "audio_url": "",
            "duration_ms": None,
            "provider_used": "",
        })

    return {
        "analysis_engine": "rule-context",
        "language": lang,
        "scenes": scenes,
        "characters": characters,
        "lines": lines_out,
        "note": (
            "Analyzed with built-in multi-language context rules (Hindi/Hinglish/English/Marathi). "
            "Set GEMINI_API_KEY or OPENAI_API_KEY on the backend server for deep LLM narrative analysis."
        ),
    }


def _http_json(url: str, payload: dict, headers: dict[str, str], timeout: int = 45) -> dict:
    data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json", **headers}, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8", errors="ignore")[:300]
        raise UpstreamProviderError(f"Upstream HTTP {e.code}: {body}", status=502) from e
    except Exception as e:
        raise UpstreamProviderError(f"Upstream request failed: {e}", status=502) from e


def _build_llm_analysis_prompt(raw_script: str) -> str:
    emo_list = ", ".join(EMOTION_IDS)
    return (
        "You are an expert Hindi/Marathi/English voice acting director. Analyze the story/script below.\n"
        "Return STRICT JSON ONLY (no markdown fences) with this schema:\n"
        '{"language":"hi-IN|mr-IN|en-IN|...","scenes":[{"id":"scene_1","title":"Scene 1"}],'
        '"characters":[{"name":"...","role":"narrator|character","gender_hint":"male|female",'
        '"pitch":0.95,"speed":0.96,"intensity":0.75,"emotional_expression":0.82,'
        '"accent_pronunciation":"...","vocal_delivery":"...","personality":"..."}],'
        '"lines":[{"scene_id":"scene_1","speaker":"...","text":"clean spoken dialogue without stage tags",'
        '"emotion":"ONE_OF_ALLOWED","intensity":0.0_to_1.0,"delivery_style":"...",'
        '"reason":"brief context reason","pause_after_ms":350,"breath_before_ms":0,'
        '"intra_sentence_shifts":[{"text":"...","emotion":"ONE_OF_ALLOWED"}]}]}\n'
        f"ALLOWED emotions: {emo_list}\n"
        "Rules: Detect every speaker and narrator automatically. Understand context across neighboring lines "
        "(e.g. 'तुमने मेरे साथ ऐसा क्यों किया?' could be angry, crying, sad, or disappointed depending on context). "
        "Keep every line in its original language.\n\n"
        f"SCRIPT:\n{raw_script[:30000]}"
    )


def _normalize_llm_analysis(parsed: dict, engine_name: str, fallback_lang: str) -> dict:
    raw_lines = parsed.get("lines") or []
    if not raw_lines:
        raise ValueError("LLM returned empty lines array")

    scenes = parsed.get("scenes") or [{"id": "scene_1", "title": "Scene 1"}]
    chars_in = parsed.get("characters") or []
    chars_out: list[dict] = []
    char_by_name: dict[str, dict] = {}
    for idx, c in enumerate(chars_in):
        cname = str(c.get("name") or f"Speaker {idx + 1}").strip()
        base = _guess_speaker_traits(cname, idx)
        base["role"] = "narrator" if str(c.get("role", "")).lower() == "narrator" else base["role"]
        base["gender_hint"] = "female" if str(c.get("gender_hint", "")).lower() == "female" else base["gender_hint"]
        for k, lo, hi in (("pitch", 0.6, 1.5), ("speed", 0.6, 1.5), ("intensity", 0.1, 1.0), ("emotional_expression", 0.1, 1.0)):
            try:
                base[k] = round(max(lo, min(hi, float(c.get(k, base[k])))), 2)
            except (TypeError, ValueError):
                pass
        for k in ("accent_pronunciation", "vocal_delivery", "personality"):
            if c.get(k):
                base[k] = str(c[k])[:140]
        chars_out.append(base)
        char_by_name[cname.lower()] = base

    lines_out: list[dict] = []
    for i, ln in enumerate(raw_lines):
        speaker = str(ln.get("speaker") or "Narrator").strip()
        text = str(ln.get("text") or "").strip()
        if not text:
            continue
        if speaker.lower() not in char_by_name:
            ch = _guess_speaker_traits(speaker, len(chars_out))
            chars_out.append(ch)
            char_by_name[speaker.lower()] = ch
        ch = char_by_name[speaker.lower()]
        emo = str(ln.get("emotion") or "normal_conversation").strip().lower().replace(" ", "_")
        if emo not in EMOTION_MAP:
            emo = "normal_conversation"
        try:
            intensity = round(max(0.1, min(1.0, float(ln.get("intensity", EMOTION_MAP[emo]["intensity_default"])))), 2)
        except (TypeError, ValueError):
            intensity = EMOTION_MAP[emo]["intensity_default"]
        try:
            pause_ms = int(max(120, min(2500, int(ln.get("pause_after_ms", EMOTION_MAP[emo]["pause_after_ms"])))))
        except (TypeError, ValueError):
            pause_ms = EMOTION_MAP[emo]["pause_after_ms"]
        try:
            breath_ms = int(max(0, min(800, int(ln.get("breath_before_ms", 0)))))
        except (TypeError, ValueError):
            breath_ms = 0
        shifts = ln.get("intra_sentence_shifts") or [{"text": text, "emotion": emo}]
        clean_shifts = [
            {
                "text": str(s.get("text") or "").strip(),
                "emotion": s.get("emotion") if s.get("emotion") in EMOTION_MAP else emo,
            }
            for s in shifts if isinstance(s, dict) and str(s.get("text") or "").strip()
        ] or [{"text": text, "emotion": emo}]
        sid = str(ln.get("scene_id") or scenes[0]["id"])
        stitle = next((s["title"] for s in scenes if s.get("id") == sid), sid)
        lines_out.append({
            "id": f"line_{len(lines_out) + 1}",
            "index": len(lines_out) + 1,
            "scene_id": sid,
            "scene_title": stitle,
            "character_id": ch["id"],
            "speaker": ch["name"],
            "role": ch["role"],
            "text": text,
            "emotion": emo,
            "intensity": intensity,
            "delivery_style": str(ln.get("delivery_style") or EMOTION_MAP[emo]["label_en"]),
            "reason": str(ln.get("reason") or f"AI context analysis ({engine_name})"),
            "intra_sentence_shifts": clean_shifts,
            "pause_after_ms": pause_ms,
            "breath_before_ms": breath_ms,
            "volume": 1.0,
            "clip_id": "",
            "audio_url": "",
            "duration_ms": None,
            "provider_used": "",
        })

    return {
        "analysis_engine": engine_name,
        "language": str(parsed.get("language") or fallback_lang),
        "scenes": scenes,
        "characters": chars_out,
        "lines": lines_out,
        "note": f"Analyzed using {engine_name} LLM context understanding.",
    }


def _extract_json_object(raw: str) -> dict:
    s = raw.strip()
    s = re.sub(r"^```(?:json)?\s*", "", s)
    s = re.sub(r"\s*```$", "", s)
    start = s.find("{")
    end = s.rfind("}")
    if start == -1 or end == -1:
        raise ValueError("No JSON object found in LLM response")
    return json.loads(s[start : end + 1])


def analyze_script(raw_script: str, default_lang: str | None = None, preferred_engine: str = "auto") -> dict:
    """Analyze a full multi-character script with LLM if configured, else rich context rules."""
    text = (raw_script or "").strip()
    if not text:
        raise EngineError("Script text is required", 400, "empty_script")
    detected_lang = default_lang or _detect_script_language(text)
    gemini_key = os.environ.get("GEMINI_API_KEY", "").strip()
    openai_key = os.environ.get("OPENAI_API_KEY", "").strip()

    prompt = _build_llm_analysis_prompt(text)

    if preferred_engine in ("auto", "gemini") and gemini_key:
        model = os.environ.get("GEMINI_MODEL", "gemini-2.0-flash").strip() or "gemini-2.0-flash"
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{urllib.parse.quote(model)}:generateContent?key={urllib.parse.quote(gemini_key)}"
        try:
            resp = _http_json(
                url,
                {
                    "contents": [{"parts": [{"text": prompt}]}],
                    "generationConfig": {"temperature": 0.25, "responseMimeType": "application/json"},
                },
                headers={},
            )
            content = resp["candidates"][0]["content"]["parts"][0]["text"]
            return _normalize_llm_analysis(_extract_json_object(content), f"gemini:{model}", detected_lang)
        except Exception as exc:
            if preferred_engine == "gemini":
                raise UpstreamProviderError(f"Gemini analysis failed: {exc}") from exc

    if preferred_engine in ("auto", "openai") and openai_key:
        model = os.environ.get("OPENAI_MODEL", "gpt-4o-mini").strip() or "gpt-4o-mini"
        try:
            resp = _http_json(
                "https://api.openai.com/v1/chat/completions",
                {
                    "model": model,
                    "temperature": 0.25,
                    "response_format": {"type": "json_object"},
                    "messages": [
                        {"role": "system", "content": "Return strict JSON only for voice acting script analysis."},
                        {"role": "user", "content": prompt},
                    ],
                },
                headers={"Authorization": f"Bearer {openai_key}"},
            )
            content = resp["choices"][0]["message"]["content"]
            return _normalize_llm_analysis(_extract_json_object(content), f"openai:{model}", detected_lang)
        except Exception as exc:
            if preferred_engine == "openai":
                raise UpstreamProviderError(f"OpenAI analysis failed: {exc}") from exc

    return _analyze_with_rules(text, detected_lang)


# ---------------------------------------------------------------------------
# Voice Cloning Proxy (ElevenLabs — Real API Only)
# ---------------------------------------------------------------------------

def _build_multipart_body(fields: dict[str, str], files: list[tuple[str, str, bytes, str]]) -> tuple[bytes, str]:
    boundary = f"----SwarVaani{uuid.uuid4().hex}"
    parts: list[bytes] = []
    for name, val in fields.items():
        parts.append(
            f"--{boundary}\r\n"
            f'Content-Disposition: form-data; name="{name}"\r\n\r\n'
            f"{val}\r\n".encode("utf-8")
        )
    for field_name, filename, content, ctype in files:
        safe_name = re.sub(r'[^a-zA-Z0-9._-]', "_", filename) or "sample.wav"
        parts.append(
            f"--{boundary}\r\n"
            f'Content-Disposition: form-data; name="{field_name}"; filename="{safe_name}"\r\n'
            f"Content-Type: {ctype}\r\n\r\n".encode("utf-8")
            + content
            + b"\r\n"
        )
    parts.append(f"--{boundary}--\r\n".encode("utf-8"))
    return b"".join(parts), f"multipart/form-data; boundary={boundary}"


def isolate_voice_ffmpeg(audio_bytes: bytes, filename: str, content_type: str) -> tuple[bytes, str, str, bool]:
    """Run real ffmpeg spectral denoising + speech bandpass + noise gate before cloning upload."""
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        return audio_bytes, filename, content_type, False

    ext = os.path.splitext(filename or "voice.wav")[1] or ".wav"
    with tempfile.TemporaryDirectory() as tmp:
        in_path = os.path.join(tmp, f"in{ext}")
        out_path = os.path.join(tmp, "isolated.wav")
        with open(in_path, "wb") as f:
            f.write(audio_bytes)
        af = "highpass=f=100,lowpass=f=9000,afftdn=nr=20:nf=-30:tn=1,agate=threshold=0.015:ratio=6:attack=8:release=180,loudnorm=I=-16:TP=-1.5:LRA=11"
        try:
            subprocess.run(
                [ffmpeg, "-y", "-i", in_path, "-ar", "24000", "-ac", "1", "-af", af, out_path],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                check=True,
                timeout=90,
            )
            with open(out_path, "rb") as f:
                cleaned = f.read()
            if len(cleaned) > 1024:
                return cleaned, "isolated.wav", "audio/wav", True
        except Exception:
            pass
    return audio_bytes, filename, content_type, False


def create_elevenlabs_clone(
    name: str,
    audio_bytes: bytes,
    filename: str,
    content_type: str,
    source_lang: str,
    target_lang: str,
    f0_hz: float,
    gender_hint: str,
    profile_store: ProfileStore,
) -> dict:
    api_key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    if not api_key:
        raise ProviderNotConfiguredError(
            "Voice cloning requires ELEVENLABS_API_KEY to be set on the backend server. "
            "No fake clone IDs are generated.",
            code="missing_elevenlabs_key",
        )
    if not audio_bytes or len(audio_bytes) < 1024:
        raise EngineError("Audio sample is too small for voice cloning", 400, "sample_too_small")

    audio_bytes, filename, content_type, isolated_ffmpeg = isolate_voice_ffmpeg(audio_bytes, filename, content_type)

    clean_name = (name or "My Cloned Voice").strip()[:80]
    labels = json.dumps({
        "source_language": source_lang,
        "target_language": target_lang,
        "cross_lingual": str(source_lang != target_lang),
        "voice_isolated_ffmpeg": str(isolated_ffmpeg),
        "app": "swarvaani",
    })
    body, ctype_header = _build_multipart_body(
        {
            "name": clean_name,
            "remove_background_noise": "true",
            "labels": labels,
        },
        [("files", filename or "voice.wav", audio_bytes, content_type or "audio/wav")],
    )
    req = urllib.request.Request(
        "https://api.elevenlabs.io/v1/voices/add",
        data=body,
        headers={"xi-api-key": api_key, "Content-Type": ctype_header},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=90) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        err_txt = e.read().decode("utf-8", errors="ignore")[:300]
        raise UpstreamProviderError(f"ElevenLabs clone failed (HTTP {e.code}): {err_txt}", status=502) from e
    except Exception as e:
        raise UpstreamProviderError(f"ElevenLabs clone failed: {e}", status=502) from e

    voice_id = str(payload.get("voice_id") or "").strip()
    if not voice_id:
        raise UpstreamProviderError("ElevenLabs response did not contain voice_id", status=502)

    iso_note = "ffmpeg afftdn+agate + ElevenLabs remove_background_noise" if isolated_ffmpeg else "ElevenLabs remove_background_noise"
    return profile_store.upsert({
        "name": clean_name,
        "provider": "elevenlabs",
        "voice_id": voice_id,
        "source_lang": source_lang,
        "target_lang": target_lang,
        "gender_hint": gender_hint,
        "f0_hz": f0_hz,
        "is_cloned": True,
        "notes": f"Cloned with background noise removal ({iso_note})",
    })


# ---------------------------------------------------------------------------
# Audio Clip Metadata & Helpers
# ---------------------------------------------------------------------------

def get_audio_duration_ms(path: str) -> int | None:
    """Measure exact duration using WAV header or ffprobe. Never guesses."""
    if not os.path.exists(path):
        return None
    if path.lower().endswith(".wav"):
        try:
            with wave.open(path, "rb") as w:
                frames = w.getnframes()
                rate = w.getframerate()
                if rate > 0:
                    return int(round((frames / rate) * 1000))
        except Exception:
            pass
    ffprobe = shutil.which("ffprobe")
    if ffprobe:
        try:
            out = subprocess.check_output(
                [ffprobe, "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", path],
                timeout=15,
            ).decode("utf-8").strip()
            return int(round(float(out) * 1000))
        except Exception:
            pass
    return None


def _safe_clip_path(clip_id: str, cache_dir: str | None = None) -> str:
    if not CLIP_ID_RE.match(clip_id or ""):
        raise EngineError("Invalid clip_id", 400, "invalid_clip_id")
    base = os.path.realpath(cache_dir or get_cache_dir())
    full = os.path.realpath(os.path.join(base, clip_id))
    if not full.startswith(base + os.sep):
        raise EngineError("Invalid clip path", 400, "invalid_clip_path")
    return full


def prune_audio_cache(cache_dir: str | None = None, max_mb: float | None = None) -> int:
    """Remove oldest cached audio clips when cache size exceeds SWARVAANI_MAX_CACHE_MB (default 250 MB)."""
    cdir = cache_dir or get_cache_dir()
    if not os.path.isdir(cdir):
        return 0
    if max_mb is None:
        try:
            max_mb = max(10.0, float(os.environ.get("SWARVAANI_MAX_CACHE_MB", "250")))
        except ValueError:
            max_mb = 250.0
    limit_bytes = int(max_mb * 1024 * 1024)
    entries = []
    total = 0
    for name in os.listdir(cdir):
        if not CLIP_ID_RE.match(name):
            continue
        p = os.path.join(cdir, name)
        try:
            st = os.stat(p)
            entries.append((st.st_mtime, st.st_size, p))
            total += st.st_size
        except OSError:
            continue
    if total <= limit_bytes:
        return 0
    entries.sort(key=lambda x: x[0])
    removed = 0
    for _, size, p in entries:
        if total <= limit_bytes:
            break
        try:
            os.remove(p)
            total -= size
            removed += 1
        except OSError:
            continue
    return removed


# ---------------------------------------------------------------------------
# Per-Line Real Synthesis (Cached!)
# ---------------------------------------------------------------------------

def _pick_real_tts_provider(requested: str, has_eleven_voice: bool = False) -> str:
    req = (requested or "auto").strip().lower()
    has_eleven = _env_present("ELEVENLABS_API_KEY")
    has_openai = _env_present("OPENAI_API_KEY")
    has_edge = edge_tts is not None

    if req == "elevenlabs":
        if not has_eleven:
            raise ProviderNotConfiguredError("ELEVENLABS_API_KEY is not configured on the backend server.")
        return "elevenlabs"
    if req == "openai":
        if not has_openai:
            raise ProviderNotConfiguredError("OPENAI_API_KEY is not configured on the backend server.")
        return "openai"
    if req == "edgetts":
        if not has_edge:
            raise ProviderNotConfiguredError("edge-tts is not installed on the backend server. Run: pip install edge-tts")
        return "edgetts"

    # auto selection: only pick genuinely configured providers
    if has_eleven:
        return "elevenlabs"
    if has_openai:
        return "openai"
    if has_edge:
        return "edgetts"
    raise ProviderNotConfiguredError(
        "No TTS provider is configured on the backend server. "
        "Set ELEVENLABS_API_KEY, OPENAI_API_KEY, or install edge-tts (`pip install edge-tts`)."
    )


def _synth_elevenlabs(text: str, voice_id: str, emo: dict, intensity: float, speed: float, expr: float, out_path: str, gender_hint: str = "female") -> None:
    api_key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    model_id = os.environ.get("ELEVENLABS_MODEL", "eleven_multilingual_v2").strip() or "eleven_multilingual_v2"
    if voice_id:
        vid = voice_id.strip()
    elif gender_hint == "male":
        vid = os.environ.get("ELEVENLABS_DEFAULT_MALE_VOICE_ID", "").strip() or os.environ.get("ELEVENLABS_DEFAULT_VOICE_ID", "").strip() or "pNInz6obpgDQGcFmaJgB"
    else:
        vid = os.environ.get("ELEVENLABS_DEFAULT_FEMALE_VOICE_ID", "").strip() or os.environ.get("ELEVENLABS_DEFAULT_VOICE_ID", "").strip() or "21m00Tcm4TlvDq8ikWAM"

    base_vs = dict(emo["eleven_settings"])
    # Modulate expressiveness & stability gently by intensity + character emotional_expression
    eff_scale = max(0.2, min(1.25, (intensity * 0.7 + expr * 0.3)))
    base_vs["style"] = round(max(0.0, min(1.0, base_vs["style"] * eff_scale)), 2)
    base_vs["stability"] = round(max(0.18, min(0.85, base_vs["stability"] - (eff_scale - 0.7) * 0.14)), 2)

    spoken = text
    if "v3" in model_id.lower() and emo.get("eleven_tag"):
        spoken = f"{emo['eleven_tag']} {text}"

    body = {
        "text": spoken,
        "model_id": model_id,
        "voice_settings": {
            **base_vs,
            "speed": round(max(0.7, min(1.2, speed)), 2),
        },
    }
    req = urllib.request.Request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{urllib.parse.quote(vid)}",
        data=json.dumps(body, ensure_ascii=False).encode("utf-8"),
        headers={"xi-api-key": api_key, "Content-Type": "application/json", "Accept": "audio/mpeg"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=90) as resp:
            audio = resp.read()
    except urllib.error.HTTPError as e:
        err_txt = e.read().decode("utf-8", errors="ignore")[:300]
        raise UpstreamProviderError(f"ElevenLabs TTS HTTP {e.code}: {err_txt}", status=502) from e
    except Exception as e:
        raise UpstreamProviderError(f"ElevenLabs TTS failed: {e}", status=502) from e

    with open(out_path, "wb") as f:
        f.write(audio)


def _synth_openai(text: str, voice_id: str, emo: dict, intensity: float, speed: float, personality: str, out_path: str, fmt: str) -> None:
    api_key = os.environ.get("OPENAI_API_KEY", "").strip()
    model = os.environ.get("OPENAI_TTS_MODEL", "gpt-4o-mini-tts").strip() or "gpt-4o-mini-tts"
    voice = voice_id if voice_id in OPENAI_VOICES else "alloy"
    out_fmt = "wav" if fmt == "wav" else "mp3"
    instructions = f"{emo['openai_instruction']} Intensity: {int(intensity * 100)}%."
# 34 distinct voice artist acoustic & acting profiles (17 Male + 17 Female)
# Gives every artist unmistakable character depth on:
# - OpenAI (`gpt-4o-mini-tts`): 11 genuinely distinct human voices + per-artist acting instructions
# - Edge-TTS + ffmpeg: real formant shift + EQ chest resonance / broadcast presence / warm storytelling curve
ARTIST_PROFILES: dict[str, dict] = {
    # 17 Male Voice Artists
    "ajay":      {"openai": "echo",   "formant": 0.99, "eq": "equalizer=f=220:t=q:w=1.2:g=1.5,equalizer=f=3200:t=q:w=1.2:g=2.0", "prompt": "Friendly, warm, approachable young Indian man with natural conversational charm."},
    "rohit":     {"openai": "verse",  "formant": 1.04, "eq": "equalizer=f=3600:t=q:w=1.1:g=3.0,acompressor=threshold=-18dB:ratio=3:attack=5:release=90", "prompt": "Upbeat, energetic young Indian FM radio jockey with crisp lively pacing."},
    "vikram":    {"openai": "onyx",   "formant": 0.84, "eq": "equalizer=f=120:t=q:w=1.1:g=5.5,equalizer=f=2400:t=q:w=1.0:g=1.5,acompressor=threshold=-20dB:ratio=3:attack=8:release=160", "prompt": "Deep, grave, heavy baritone Hindi narrator with cinematic seriousness and deliberate weight."},
    "aarav":     {"openai": "alloy",  "formant": 1.01, "eq": "equalizer=f=280:t=q:w=1.2:g=1.5,equalizer=f=3000:t=q:w=1.2:g=1.5", "prompt": "Relaxed, thoughtful modern Indian podcaster with smooth engaging flow."},
    "kabir":     {"openai": "fable",  "formant": 0.89, "eq": "equalizer=f=160:t=q:w=1.2:g=3.5,lowpass=f=8500", "prompt": "Warm, rich, soulful storyteller with gentle nostalgic pauses."},
    "arjun":     {"openai": "ash",    "formant": 0.86, "eq": "equalizer=f=140:t=q:w=1.0:g=4.5,equalizer=f=2800:t=q:w=1.0:g=2.5,acompressor=threshold=-18dB:ratio=3.5:attack=6:release=120", "prompt": "Intense, dramatic Indian movie-trailer hero voice with commanding punch."},
    "rahul":     {"openai": "verse",  "formant": 1.06, "eq": "equalizer=f=3800:t=q:w=1.1:g=3.0,highpass=f=110", "prompt": "Punchy, enthusiastic commercial ad presenter with bright clear articulation."},
    "sanjay":    {"openai": "onyx",   "formant": 0.90, "eq": "equalizer=f=180:t=q:w=1.2:g=3.5,equalizer=f=3000:t=q:w=1.2:g=3.0,acompressor=threshold=-18dB:ratio=3.5", "prompt": "Authoritative, resonant broadcast anchor with steady dignified tone."},
    "amit":      {"openai": "echo",   "formant": 0.94, "eq": "equalizer=f=2600:t=q:w=1.3:g=2.8,acompressor=threshold=-17dB:ratio=3.2", "prompt": "Crisp, clear, trustworthy prime-time Indian newsreader."},
    "deepak":    {"openai": "ash",    "formant": 0.88, "eq": "equalizer=f=135:t=q:w=1.1:g=4.5,lowpass=f=9000", "prompt": "Serious, measured documentary narrator like a National Geographic voiceover."},
    "raghav":    {"openai": "onyx",   "formant": 0.80, "eq": "equalizer=f=110:t=q:w=1.0:g=6.0,lowpass=f=7800", "prompt": "Very deep, elderly, wise Indian grandfather speaking slowly with gravitas."},
    "neeraj":    {"openai": "verse",  "formant": 1.15, "eq": "highpass=f=140,equalizer=f=3500:t=q:w=1.2:g=2.5", "prompt": "Cheerful, bright, youthful teenage boy speaking energetically."},
    "manoj":     {"openai": "ballad", "formant": 0.91, "eq": "equalizer=f=170:t=q:w=1.2:g=3.0,equalizer=f=3100:t=q:w=1.1:g=2.5", "prompt": "Strong, polished studio broadcast host with confident clarity."},
    "harish":    {"openai": "alloy",  "formant": 0.93, "eq": "equalizer=f=2900:t=q:w=1.2:g=2.8,acompressor=threshold=-17dB:ratio=3.5", "prompt": "Fast, sharp breaking-news correspondent delivering crisp updates."},
    "devansh":   {"openai": "echo",   "formant": 1.02, "eq": "equalizer=f=3200:t=q:w=1.2:g=2.0", "prompt": "Warm, polite, friendly young mentor speaking naturally."},
    "siddharth": {"openai": "onyx",   "formant": 0.82, "eq": "equalizer=f=115:t=q:w=1.0:g=6.0,equalizer=f=2200:t=q:w=1.0:g=1.8,acompressor=threshold=-19dB:ratio=3.2", "prompt": "Ultra-deep, somber, serious investigative documentary voice with heavy pauses."},
    "tarun":     {"openai": "fable",  "formant": 0.96, "eq": "equalizer=f=240:t=q:w=1.3:g=2.0,equalizer=f=2800:t=q:w=1.2:g=1.5", "prompt": "Calm, conversational young podcast host with clear steady tone."},
    # 17 Female Voice Artists
    "priya":     {"openai": "coral",   "formant": 1.00, "eq": "equalizer=f=3400:t=q:w=1.2:g=2.0", "prompt": "Warm, friendly, natural young Indian woman speaking warmly."},
    "kavya":     {"openai": "nova",    "formant": 1.04, "eq": "equalizer=f=280:t=q:w=1.3:g=1.8,lowpass=f=9500", "prompt": "Soft, expressive young female storyteller with lyrical emotion."},
    "meera":     {"openai": "sage",    "formant": 0.95, "eq": "equalizer=f=210:t=q:w=1.2:g=2.5,equalizer=f=2800:t=q:w=1.2:g=1.5", "prompt": "Graceful, dignified female audiobook narrator with clear steady pace."},
    "anjali":    {"openai": "shimmer", "formant": 1.08, "eq": "equalizer=f=3800:t=q:w=1.1:g=2.8,acompressor=threshold=-18dB:ratio=3", "prompt": "Lively, sparkling young Indian radio host with joyful energy."},
    "neha":      {"openai": "coral",   "formant": 0.96, "eq": "equalizer=f=3000:t=q:w=1.2:g=2.8,acompressor=threshold=-17dB:ratio=3.2", "prompt": "Confident, crisp female broadcast presenter with sharp delivery."},
    "diya":      {"openai": "shimmer", "formant": 1.09, "eq": "equalizer=f=4000:t=q:w=1.1:g=2.6", "prompt": "Bright, cheerful commercial ad voice with friendly sparkle."},
    "radha":     {"openai": "sage",    "formant": 0.92, "eq": "equalizer=f=200:t=q:w=1.2:g=2.8,lowpass=f=8200", "prompt": "Serene, gentle, calm meditation & spiritual voice with soothing slow rhythm."},
    "sonal":     {"openai": "coral",   "formant": 0.90, "eq": "equalizer=f=185:t=q:w=1.1:g=3.2,equalizer=f=2800:t=q:w=1.2:g=2.2", "prompt": "Powerful, inspiring, confident female motivational speaker."},
    "nisha":     {"openai": "ballad",  "formant": 0.88, "eq": "equalizer=f=175:t=q:w=1.1:g=3.8,lowpass=f=8800", "prompt": "Deep, intense, dramatic female voice with mysterious emotional depth."},
    "pooja":     {"openai": "nova",    "formant": 1.02, "eq": "equalizer=f=3100:t=q:w=1.2:g=2.8,acompressor=threshold=-17dB:ratio=3.2", "prompt": "Sharp, articulate female TV news anchor delivering crisp headlines."},
    "savita":    {"openai": "sage",    "formant": 0.85, "eq": "equalizer=f=160:t=q:w=1.1:g=4.0,lowpass=f=7600", "prompt": "Elderly, warm, wise Indian grandmother telling timeless stories slowly."},
    "riya":      {"openai": "shimmer", "formant": 1.15, "eq": "highpass=f=150,equalizer=f=3900:t=q:w=1.2:g=2.5", "prompt": "Playful, bright, high-energy teenage girl voice."},
    "sunita":    {"openai": "coral",   "formant": 0.97, "eq": "equalizer=f=2900:t=q:w=1.2:g=2.2", "prompt": "Balanced, warm, professional female broadcast announcer."},
    "kiran":     {"openai": "sage",    "formant": 0.94, "eq": "equalizer=f=2700:t=q:w=1.2:g=2.6,acompressor=threshold=-17dB:ratio=3", "prompt": "Composed, serious female news presenter with clear diction."},
    "tanya":     {"openai": "nova",    "formant": 1.06, "eq": "equalizer=f=3500:t=q:w=1.2:g=2.2", "prompt": "Casual, bubbly, friendly young woman speaking like a close friend."},
    "aarti":     {"openai": "sage",    "formant": 0.93, "eq": "equalizer=f=220:t=q:w=1.2:g=2.5,lowpass=f=8800", "prompt": "Deeply expressive, warm adult female literary narrator."},
    "bhavna":    {"openai": "coral",   "formant": 0.99, "eq": "equalizer=f=260:t=q:w=1.2:g=1.6,equalizer=f=3000:t=q:w=1.2:g=1.6", "prompt": "Intimate, thoughtful female podcast host with natural conversational rhythm."},
}


def apply_timbre_ffmpeg(path: str, formant_ratio: float, eq_chain: str, target_ext: str = "mp3") -> bool:
    """Apply real acoustic formant + EQ character shaping via ffmpeg without changing tempo."""
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        return False
    ratio = max(0.76, min(1.22, float(formant_ratio or 1.0)))
    filters = []
    if abs(ratio - 1.0) >= 0.02:
        # Pitch+formant shift while preserving natural speaking duration
        tempo = max(0.5, min(2.0, 1.0 / ratio))
        filters.append(f"asetrate=24000*{ratio:.3f},aresample=24000,atempo={tempo:.3f}")
    if eq_chain:
        filters.append(eq_chain)
    if not filters:
        return False
    tmp_out = f"{path}.timbre.{target_ext}"
    try:
        subprocess.run(
            [ffmpeg, "-y", "-i", path, "-ar", "24000", "-ac", "1", "-af", ",".join(filters), tmp_out],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            check=True,
            timeout=60,
        )
        if os.path.exists(tmp_out) and os.path.getsize(tmp_out) > 256:
            os.replace(tmp_out, path)
            return True
    except Exception:
        if os.path.exists(tmp_out):
            try:
                os.remove(tmp_out)
            except OSError:
                pass
    return False


def _synth_openai(text: str, voice_id: str, emo: dict, intensity: float, speed: float, personality: str, out_path: str, fmt: str) -> None:
    api_key = os.environ.get("OPENAI_API_KEY", "").strip()
    model = os.environ.get("OPENAI_TTS_MODEL", "gpt-4o-mini-tts").strip() or "gpt-4o-mini-tts"
    voice = voice_id if voice_id in OPENAI_VOICES else "alloy"
    out_fmt = "wav" if fmt == "wav" else "mp3"
    instructions = f"{emo['openai_instruction']} Intensity: {int(intensity * 100)}%."
    if personality:
        instructions += f" Character style: {personality[:180]}"

    payload: dict = {
        "model": model,
        "voice": voice,
        "input": text,
        "speed": round(max(0.5, min(2.0, speed)), 2),
        "response_format": out_fmt,
    }
    if "gpt-4o" in model:
        payload["instructions"] = instructions

    req = urllib.request.Request(
        "https://api.openai.com/v1/audio/speech",
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
        headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=90) as resp:
            audio = resp.read()
    except urllib.error.HTTPError as e:
        err_txt = e.read().decode("utf-8", errors="ignore")[:300]
        raise UpstreamProviderError(f"OpenAI TTS HTTP {e.code}: {err_txt}", status=502) from e
    except Exception as e:
        raise UpstreamProviderError(f"OpenAI TTS failed: {e}", status=502) from e

    with open(out_path, "wb") as f:
        f.write(audio)


def _synth_edgetts(text: str, lang: str, voice_id: str, gender_hint: str, emo: dict, intensity: float, pitch: float, speed: float, volume: float, out_path: str, artist_profile: dict | None = None) -> None:
    if edge_tts is None:
        raise ProviderNotConfiguredError("edge-tts is not installed on the server")
    voices = EDGE_VOICE_MAP.get(lang, EDGE_VOICE_MAP["hi-IN"])
    if voice_id and ("Neural" in voice_id):
        voice = voice_id
    else:
        voice = voices[0] if gender_hint == "female" else voices[-1]

    eff = max(0.3, min(1.3, intensity))
    rate_pct = max(-50, min(100, int(round((speed - 1.0) * 100 + emo["edge_rate_delta"] * eff))))
    # Keep edge-tts base pitch moderate when ffmpeg formant shaping runs, so there's zero double-shift chipmunk/monster distortion
    use_ffmpeg_timbre = bool(artist_profile and shutil.which("ffmpeg"))
    pitch_mult = 15 if use_ffmpeg_timbre else 45
    pitch_hz = max(-50, min(50, int(round((pitch - 1.0) * pitch_mult + emo["edge_pitch_delta"] * eff))))
    vol_pct = max(-50, min(50, int(round((volume - 1.0) * 40 + emo["edge_vol_delta"] * eff))))

    async def _run():
        comm = edge_tts.Communicate(
            text=text,
            voice=voice,
            rate=f"{rate_pct:+d}%",
            pitch=f"{pitch_hz:+d}Hz",
            volume=f"{vol_pct:+d}%",
        )
        await comm.save(out_path)

    asyncio.run(_run())
    if artist_profile:
        return apply_timbre_ffmpeg(out_path, artist_profile.get("formant", 1.0), artist_profile.get("eq", ""), "mp3")
    return False


def synthesize_line(req: dict, profile_store: ProfileStore, cache_dir: str | None = None) -> dict:
    """Synthesize ONE dialogue line with caching keyed on text + character + emotion."""
    text = str(req.get("text") or "").strip()
    if not text:
        raise EngineError("Dialogue text is required", 400, "missing_text")

    emotion_id = str(req.get("emotion") or "normal_conversation").strip().lower().replace(" ", "_")
    if emotion_id not in EMOTION_MAP:
        emotion_id = "normal_conversation"
    emo = EMOTION_MAP[emotion_id]

    lang = str(req.get("lang") or "hi-IN").strip()
    profile_id = str(req.get("profile_id") or "").strip()
    voice_id = str(req.get("voice_id") or "").strip()
    artist_id = str(req.get("artist_id") or "").strip().lower()
    artist_profile = ARTIST_PROFILES.get(artist_id)
    gender_hint = "female" if str(req.get("gender_hint", "")).lower() == "female" else "male"
    personality = str(req.get("personality") or "").strip()
    if artist_profile:
        if not personality and artist_profile.get("prompt"):
            personality = artist_profile["prompt"]
    requested_provider = str(req.get("provider") or "auto").strip().lower()
    force_regen = bool(req.get("force", False))

    if profile_id:
        prof = profile_store.get(profile_id)
        if prof:
            voice_id = prof["voice_id"]
            gender_hint = prof.get("gender_hint", gender_hint)
            if requested_provider == "auto":
                requested_provider = prof.get("provider", "elevenlabs")

    def _f(key: str, default: float, lo: float, hi: float) -> float:
        try:
            return round(max(lo, min(hi, float(req.get(key, default)))), 3)
        except (TypeError, ValueError):
            return default

    intensity = _f("intensity", emo["intensity_default"], 0.1, 1.0)
    pitch = _f("pitch", 1.0, 0.5, 1.6)
    speed = _f("speed", 1.0, 0.5, 1.8)
    expr = _f("emotional_expression", 0.8, 0.0, 1.0)
    volume = _f("volume", 1.0, 0.1, 1.5)
    target_fmt = "wav" if str(req.get("format") or "mp3").lower() == "wav" else "mp3"

    provider = _pick_real_tts_provider(requested_provider, has_eleven_voice=bool(voice_id))
    if provider == "openai" and artist_profile and not voice_id and artist_profile.get("openai"):
        voice_id = artist_profile["openai"]
    ext = "wav" if (provider == "openai" and target_fmt == "wav") else "mp3"

    key_payload = {
        "t": text, "e": emotion_id, "i": intensity, "p": pitch, "s": speed,
        "x": expr, "v": volume, "vid": voice_id, "pr": provider, "l": lang,
        "g": gender_hint, "pers": personality, "aid": artist_id, "ext": ext,
    }
    digest = hashlib.sha256(json.dumps(key_payload, sort_keys=True, ensure_ascii=False).encode("utf-8")).hexdigest()[:20]
    clip_id = f"{digest}.{ext}"
    out_dir = cache_dir or get_cache_dir()
    os.makedirs(out_dir, exist_ok=True)
    out_path = _safe_clip_path(clip_id, out_dir)

    cached = os.path.exists(out_path) and os.path.getsize(out_path) > 0 and not force_regen
    timbre_shaped = bool(provider == "edgetts" and artist_profile and shutil.which("ffmpeg"))
    if not cached:
        tmp_path = f"{out_path}.tmp"
        try:
            if provider == "elevenlabs":
                _synth_elevenlabs(text, voice_id, emo, intensity, speed, expr, tmp_path, gender_hint=gender_hint)
            elif provider == "openai":
                _synth_openai(text, voice_id, emo, intensity, speed, personality, tmp_path, ext)
            else:
                timbre_shaped = _synth_edgetts(text, lang, voice_id, gender_hint, emo, intensity, pitch, speed, volume, tmp_path, artist_profile=artist_profile)
            os.replace(tmp_path, out_path)
            prune_audio_cache(out_dir)
        finally:
            if os.path.exists(tmp_path):
                try:
                    os.remove(tmp_path)
                except OSError:
                    pass

    return {
        "clip_id": clip_id,
        "audio_url": f"/api/audio/{clip_id}",
        "format": ext,
        "provider_used": provider,
        "artist_id": artist_id,
        "timbre_shaped": timbre_shaped,
        "emotion": emotion_id,
        "intensity": intensity,
        "cached": cached,
        "duration_ms": get_audio_duration_ms(out_path),
        "bytes": os.path.getsize(out_path),
    }


# ---------------------------------------------------------------------------
# Real Audio Mixing & Exporting (ffmpeg + pure-Python PCM WAV Mixer)
# ---------------------------------------------------------------------------

def _decode_wav_pcm16_mono(path: str, target_rate: int = 24000) -> list[int]:
    """Read a PCM WAV file and return mono 16-bit samples at target_rate (pure Python)."""
    with wave.open(path, "rb") as w:
        n_ch = w.getnchannels()
        sw = w.getsampwidth()
        rate = w.getframerate()
        raw = w.readframes(w.getnframes())

    if sw == 2:
        vals = list(struct.unpack(f"<{len(raw) // 2}h", raw))
    elif sw == 1:
        vals = [int((b - 128) * 256) for b in raw]
    elif sw == 4:
        vals = [int(v >> 16) for v in struct.unpack(f"<{len(raw) // 4}i", raw)]
    else:
        raise EngineError(f"Unsupported WAV sample width: {sw}", 400, "unsupported_wav")

    if n_ch > 1:
        mono = []
        for i in range(0, len(vals), n_ch):
            chunk = vals[i : i + n_ch]
            mono.append(int(sum(chunk) / len(chunk)))
        vals = mono

    if rate != target_rate and vals:
        ratio = rate / target_rate
        new_len = max(1, int(round(len(vals) / ratio)))
        resampled = []
        max_idx = len(vals) - 1
        for i in range(new_len):
            pos = i * ratio
            i0 = min(max_idx, int(pos))
            i1 = min(max_idx, i0 + 1)
            frac = pos - i0
            resampled.append(int(vals[i0] * (1.0 - frac) + vals[i1] * frac))
        vals = resampled
    return vals


def _mix_wavs_pure_python(segments: list[tuple[str, float, int, int]], background_silence_ms: int, master_volume: float, out_path: str, sample_rate: int = 24000) -> int:
    """Mix multiple WAV clips with exact per-line gain, breath gap, pause, and background silence."""
    mixed: list[int] = []
    bg_samples = max(0, int(round((background_silence_ms / 1000.0) * sample_rate)))

    for idx, (clip_path, vol, breath_ms, pause_ms) in enumerate(segments):
        if breath_ms > 0:
            mixed.extend([0] * int(round((breath_ms / 1000.0) * sample_rate)))
        samples = _decode_wav_pcm16_mono(clip_path, sample_rate)
        gain = max(0.0, min(2.0, vol * master_volume))
        if abs(gain - 1.0) > 1e-3:
            for s in samples:
                v = int(round(s * gain))
                if v > 32767:
                    v = 32767
                elif v < -32768:
                    v = -32768
                mixed.append(v)
        else:
            mixed.extend(samples)
        if idx < len(segments) - 1:
            gap_ms = max(0, pause_ms)
            mixed.extend([0] * int(round((gap_ms / 1000.0) * sample_rate)))
            if bg_samples:
                mixed.extend([0] * bg_samples)

    with wave.open(out_path, "wb") as out_w:
        out_w.setnchannels(1)
        out_w.setsampwidth(2)
        out_w.setframerate(sample_rate)
        if mixed:
            out_w.writeframes(struct.pack(f"<{len(mixed)}h", *mixed))
    return int(round((len(mixed) / sample_rate) * 1000))


def export_mix(
    items: list[dict],
    target_format: str = "wav",
    background_silence_ms: int = 0,
    master_volume: float = 1.0,
    cache_dir: str | None = None,
) -> tuple[bytes, str, str, int | None]:
    """
    Combine ordered synthesized clips with exact volume, pause_after_ms,
    breath_before_ms, and background_silence_ms into a downloadable WAV or MP3.
    Returns (audio_bytes, mime_type, ext, duration_ms).
    """
    if not items:
        raise EngineError("No synthesized clips provided for export", 400, "empty_mix")

    fmt = "mp3" if str(target_format).lower() == "mp3" else "wav"
    bg_ms = max(0, min(5000, int(background_silence_ms or 0)))
    m_vol = max(0.0, min(2.0, float(master_volume if master_volume is not None else 1.0)))
    cdir = cache_dir or get_cache_dir()

    resolved: list[tuple[str, float, int, int]] = []
    for item in items:
        cid = str(item.get("clip_id") or "").strip()
        p = _safe_clip_path(cid, cdir)
        if not os.path.exists(p):
            raise EngineError(f"Cached clip not found: {cid}. Generate this line first.", 404, "clip_not_found")
        vol = max(0.0, min(2.0, float(item.get("volume", 1.0))))
        breath_ms = max(0, min(2000, int(item.get("breath_before_ms", 0))))
        pause_ms = max(0, min(5000, int(item.get("pause_after_ms", 300))))
        resolved.append((p, vol, breath_ms, pause_ms))

    ffmpeg = shutil.which("ffmpeg")
    with tempfile.TemporaryDirectory() as tmp:
        out_path = os.path.join(tmp, f"mix.{fmt}")

        if ffmpeg:
            part_wavs: list[str] = []
            for idx, (clip_path, vol, breath_ms, pause_ms) in enumerate(resolved):
                part = os.path.join(tmp, f"part_{idx:04d}.wav")
                gain = max(0.0, min(2.0, vol * m_vol))
                af_filters = [f"volume={gain:.3f}"]
                if breath_ms > 0:
                    af_filters.append(f"adelay={breath_ms}|{breath_ms}")
                gap_ms = (pause_ms + bg_ms) if idx < len(resolved) - 1 else 0
                if gap_ms > 0:
                    af_filters.append(f"apad=pad_dur={gap_ms / 1000.0:.3f}")
                subprocess.run(
                    [
                        ffmpeg, "-y", "-i", clip_path,
                        "-ar", "24000", "-ac", "1",
                        "-af", ",".join(af_filters),
                        part,
                    ],
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    check=True,
                    timeout=120,
                )
                part_wavs.append(part)

            list_file = os.path.join(tmp, "concat.txt")
            with open(list_file, "w", encoding="utf-8") as lf:
                for p in part_wavs:
                    esc_p = p.replace("'", "'\\''")
                    lf.write(f"file '{esc_p}'\n")
            subprocess.run(
                [ffmpeg, "-y", "-f", "concat", "-safe", "0", "-i", list_file, out_path],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                check=True,
                timeout=180,
            )
            with open(out_path, "rb") as f:
                data = f.read()
            mime = "audio/mpeg" if fmt == "mp3" else "audio/wav"
            return data, mime, fmt, get_audio_duration_ms(out_path)

        # Pure-Python fallback (no ffmpeg installed)
        all_wav = all(p.lower().endswith(".wav") for p, _, _, _ in resolved)
        all_mp3 = all(p.lower().endswith(".mp3") for p, _, _, _ in resolved)

        if fmt == "wav" and all_wav:
            dur = _mix_wavs_pure_python(resolved, bg_ms, m_vol, out_path)
            with open(out_path, "rb") as f:
                return f.read(), "audio/wav", "wav", dur

        if fmt == "mp3" and all_mp3:
            # Concatenate MP3 frames honestly (note: exact pause/gain requires ffmpeg)
            buf = bytearray()
            for clip_path, _, _, _ in resolved:
                with open(clip_path, "rb") as f:
                    buf.extend(f.read())
            return bytes(buf), "audio/mpeg", "mp3", None

        raise ProviderNotConfiguredError(
            "Converting/mixing mixed MP3 and WAV formats or encoding MP3 from WAV requires `ffmpeg` installed on the server.",
            code="missing_ffmpeg",
        )
