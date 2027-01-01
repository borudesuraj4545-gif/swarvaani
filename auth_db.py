"""
स्वरवाणी (SwarVaani) — Secure Email Authentication & Customer Storage (SQLite)

Stores customer accounts & active login sessions in a local SQLite database
(default: <SWARVAANI_DATA_DIR>/users.db, override with SWARVAANI_USERS_DB).

Security:
- Passwords hashed with salted `hashlib.scrypt` (NEVER stored in plain text).
- Session tokens generated with `secrets.token_urlsafe(32)` and stored ONLY as SHA-256 hashes.
- Constant-time hash comparisons (`hmac.compare_digest`).
- Parameterized SQL queries only (zero SQL injection).
- Safe user payloads NEVER include `password_hash`.
- Generic error message on invalid login to prevent email enumeration.
"""

from __future__ import annotations

import hashlib
import hmac
import os
import re
import secrets
import sqlite3
import threading
import time
import uuid

EMAIL_RE = re.compile(r"^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$")
SESSION_TTL_SECONDS = max(3600, int(os.environ.get("SWARVAANI_SESSION_TTL_DAYS", "30")) * 86400)


class AuthError(Exception):
    def __init__(self, message: str, status: int = 400, code: str = "auth_error"):
        super().__init__(message)
        self.message = message
        self.status = status
        self.code = code


def _hash_password(password: str, salt_hex: str | None = None) -> str:
    salt = bytes.fromhex(salt_hex) if salt_hex else secrets.token_bytes(16)
    dk = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=2**14, r=8, p=1, dklen=32)
    return f"scrypt${salt.hex()}${dk.hex()}"


def _verify_password(password: str, stored: str) -> bool:
    try:
        scheme, salt_hex, expected_hex = stored.split("$", 2)
        if scheme != "scrypt":
            return False
        candidate = _hash_password(password, salt_hex).split("$", 2)[2]
        return hmac.compare_digest(candidate, expected_hex)
    except Exception:
        return False


def _hash_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def normalize_email(email: str) -> str:
    return (email or "").strip().lower()


class AuthDB:
    """Thread-safe SQLite store for email-based user accounts and sessions."""

    def __init__(self, db_path: str | None = None):
        self._lock = threading.Lock()
        default_dir = os.environ.get("SWARVAANI_DATA_DIR", "").strip() or os.path.dirname(os.path.abspath(__file__))
        self.db_path = db_path or os.environ.get("SWARVAANI_USERS_DB", "").strip() or os.path.join(default_dir, "users.db")
        os.makedirs(os.path.dirname(os.path.abspath(self.db_path)), exist_ok=True)
        self._init_schema()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path, timeout=15)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON;")
        return conn

    def _init_schema(self) -> None:
        with self._lock, self._connect() as conn:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS users (
                    id TEXT PRIMARY KEY,
                    email TEXT NOT NULL UNIQUE,
                    full_name TEXT NOT NULL,
                    password_hash TEXT NOT NULL,
                    role TEXT NOT NULL DEFAULT 'user',
                    created_at TEXT NOT NULL,
                    last_login_at TEXT
                );
                CREATE TABLE IF NOT EXISTS sessions (
                    token_hash TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL,
                    created_at INTEGER NOT NULL,
                    expires_at INTEGER NOT NULL,
                    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
                );
                CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
                CREATE INDEX IF NOT EXISTS idx_sessions_exp ON sessions(expires_at);
                """
            )

    @staticmethod
    def _public_user(row: sqlite3.Row) -> dict:
        return {
            "id": row["id"],
            "email": row["email"],
            "name": row["full_name"],
            "role": row["role"],
            "created_at": row["created_at"],
            "last_login_at": row["last_login_at"],
        }

    def _issue_session(self, conn: sqlite3.Connection, user_id: str) -> str:
        now = int(time.time())
        conn.execute("DELETE FROM sessions WHERE expires_at <= ?", (now,))
        raw_token = secrets.token_urlsafe(32)
        conn.execute(
            "INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
            (_hash_token(raw_token), user_id, now, now + SESSION_TTL_SECONDS),
        )
        return raw_token

    def register(self, email: str, password: str, full_name: str = "") -> tuple[dict, str]:
        clean_email = normalize_email(email)
        if not clean_email or len(clean_email) > 160 or not EMAIL_RE.match(clean_email):
            raise AuthError("Please enter a valid email address", 400, "invalid_email")
        if not isinstance(password, str) or len(password) < 8:
            raise AuthError("Password must be at least 8 characters long", 400, "weak_password")
        if len(password) > 128:
            raise AuthError("Password is too long (max 128 characters)", 400, "password_too_long")
        clean_name = (full_name or clean_email.split("@")[0]).strip()[:80]
        uid = f"usr_{uuid.uuid4().hex[:12]}"
        now_iso = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        pw_hash = _hash_password(password)

        with self._lock, self._connect() as conn:
            try:
                conn.execute(
                    "INSERT INTO users (id, email, full_name, password_hash, role, created_at, last_login_at) VALUES (?, ?, ?, ?, 'user', ?, ?)",
                    (uid, clean_email, clean_name, pw_hash, now_iso, now_iso),
                )
            except sqlite3.IntegrityError as exc:
                raise AuthError("An account with this email already exists. Please log in.", 409, "email_exists") from exc
            token = self._issue_session(conn, uid)
            row = conn.execute("SELECT * FROM users WHERE id = ?", (uid,)).fetchone()
            return self._public_user(row), token

    def login(self, email: str, password: str) -> tuple[dict, str]:
        clean_email = normalize_email(email)
        if not clean_email or not password:
            raise AuthError("Email and password are required", 400, "missing_credentials")
        now_iso = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())

        with self._lock, self._connect() as conn:
            row = conn.execute("SELECT * FROM users WHERE email = ?", (clean_email,)).fetchone()
            if not row or not _verify_password(password, row["password_hash"]):
                raise AuthError("Invalid email or password", 401, "invalid_credentials")
            conn.execute("UPDATE users SET last_login_at = ? WHERE id = ?", (now_iso, row["id"]))
            token = self._issue_session(conn, row["id"])
            updated = conn.execute("SELECT * FROM users WHERE id = ?", (row["id"],)).fetchone()
            return self._public_user(updated), token

    def get_user_by_token(self, raw_token: str) -> dict | None:
        tok = (raw_token or "").strip()
        if not tok or len(tok) < 16:
            return None
        now = int(time.time())
        with self._lock, self._connect() as conn:
            row = conn.execute(
                """
                SELECT u.* FROM sessions s
                JOIN users u ON u.id = s.user_id
                WHERE s.token_hash = ? AND s.expires_at > ?
                """,
                (_hash_token(tok), now),
            ).fetchone()
            return self._public_user(row) if row else None

    def logout(self, raw_token: str) -> bool:
        tok = (raw_token or "").strip()
        if not tok:
            return False
        with self._lock, self._connect() as conn:
            cur = conn.execute("DELETE FROM sessions WHERE token_hash = ?", (_hash_token(tok),))
            return cur.rowcount > 0

    def stats(self) -> dict:
        with self._lock, self._connect() as conn:
            users_count = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
            now = int(time.time())
            active_sessions = conn.execute("SELECT COUNT(*) FROM sessions WHERE expires_at > ?", (now,)).fetchone()[0]
        return {
            "storage_engine": "sqlite",
            "db_filename": os.path.basename(self.db_path),
            "users_count": int(users_count),
            "active_sessions": int(active_sessions),
            "session_ttl_days": SESSION_TTL_SECONDS // 86400,
            "password_hashing": "scrypt (salted, 16-byte random salt)",
        }
