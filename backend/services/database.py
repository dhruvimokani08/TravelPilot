"""SQLite persistence layer for users, auth sessions, per-user trips, and chat history."""

import contextlib
import hashlib
import hmac
import json
import secrets
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

DB_PATH = Path(__file__).resolve().parent.parent / "data" / "travelpilot.db"
AVATAR_COLORS = ["#FF927D", "#FFD166", "#A9D9C1", "#A9DDF2"]


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


@contextlib.contextmanager
def _get_conn():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    with _get_conn() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                home_city TEXT NOT NULL DEFAULT 'India',
                avatar_color TEXT NOT NULL DEFAULT '#FF927D',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS sessions (
                token TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS trips (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'upcoming',
                data_json TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_trips_user_id ON trips (user_id);

            CREATE TABLE IF NOT EXISTS chats (
                user_id TEXT NOT NULL,
                trip_id TEXT NOT NULL,
                messages_json TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                PRIMARY KEY (user_id, trip_id),
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
                FOREIGN KEY (trip_id) REFERENCES trips (id) ON DELETE CASCADE
            );
            """
        )
        conn.commit()


def _hash_password(password: str, salt: str | None = None) -> str:
    salt_hex = salt or secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt_hex.encode("utf-8"),
        100_000,
    )
    return f"{salt_hex}${dk.hex()}"


def _verify_password(password: str, stored_hash: str) -> bool:
    if "$" not in stored_hash:
        return False
    salt_hex, _ = stored_hash.split("$", 1)
    candidate = _hash_password(password, salt_hex)
    return hmac.compare_digest(candidate, stored_hash)


def _public_user(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "name": row["name"],
        "email": row["email"],
        "homeCity": row["home_city"],
        "avatarColor": row["avatar_color"],
        "createdAt": row["created_at"],
    }


def create_user(
    name: str, email: str, password: str, home_city: str = "India"
) -> tuple[dict[str, Any] | None, str | None, str | None]:
    clean_name = name.strip()
    clean_email = email.strip().lower()
    if not clean_name:
        return None, None, "Please enter your name."
    if not clean_email or "@" not in clean_email:
        return None, None, "Please enter a valid email address."
    if len(password) < 6:
        return None, None, "Password must be at least 6 characters."

    user_id = f"usr-{secrets.token_hex(8)}"
    avatar_color = AVATAR_COLORS[len(clean_name) % len(AVATAR_COLORS)]
    pw_hash = _hash_password(password)
    now = _now_iso()

    try:
        with _get_conn() as conn:
            conn.execute(
                """
                INSERT INTO users (id, name, email, password_hash, home_city, avatar_color, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (user_id, clean_name, clean_email, pw_hash, home_city.strip() or "India", avatar_color, now),
            )
            token = secrets.token_urlsafe(32)
            conn.execute(
                "INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)",
                (token, user_id, now),
            )
            row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
            conn.commit()
            return _public_user(row), token, None
    except sqlite3.IntegrityError:
        return None, None, "An account with this email already exists. Please log in instead."


def authenticate_user(
    email: str, password: str
) -> tuple[dict[str, Any] | None, str | None, str | None]:
    clean_email = email.strip().lower()
    if not clean_email or not password:
        return None, None, "Please enter both email and password."

    with _get_conn() as conn:
        row = conn.execute("SELECT * FROM users WHERE email = ?", (clean_email,)).fetchone()
        if not row or not _verify_password(password, row["password_hash"]):
            return None, None, "Incorrect email or password."

        token = secrets.token_urlsafe(32)
        conn.execute(
            "INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)",
            (token, row["id"], _now_iso()),
        )
        conn.commit()
        return _public_user(row), token, None


def get_user_by_token(token: str) -> dict[str, Any] | None:
    if not token:
        return None
    with _get_conn() as conn:
        row = conn.execute(
            """
            SELECT u.* FROM sessions s
            JOIN users u ON u.id = s.user_id
            WHERE s.token = ?
            """,
            (token,),
        ).fetchone()
        return _public_user(row) if row else None


def delete_session(token: str) -> None:
    if not token:
        return
    with _get_conn() as conn:
        conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
        conn.commit()


def list_trips_for_user(user_id: str) -> list[dict[str, Any]]:
    with _get_conn() as conn:
        rows = conn.execute(
            "SELECT data_json FROM trips WHERE user_id = ? ORDER BY updated_at DESC",
            (user_id,),
        ).fetchall()
        return [json.loads(r["data_json"]) for r in rows]


def get_trip_for_user(user_id: str, trip_id: str) -> dict[str, Any] | None:
    with _get_conn() as conn:
        row = conn.execute(
            "SELECT data_json FROM trips WHERE id = ? AND user_id = ?",
            (trip_id, user_id),
        ).fetchone()
        return json.loads(row["data_json"]) if row else None


def save_trip_for_user(user_id: str, trip: dict[str, Any]) -> dict[str, Any]:
    now = _now_iso()
    stored = {**trip, "userId": user_id, "updatedAt": now}
    if not stored.get("createdAt"):
        stored["createdAt"] = now

    with _get_conn() as conn:
        conn.execute(
            """
            INSERT INTO trips (id, user_id, status, data_json, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                status = excluded.status,
                data_json = excluded.data_json,
                updated_at = excluded.updated_at
            WHERE trips.user_id = excluded.user_id
            """,
            (
                stored["id"],
                user_id,
                stored.get("status", "upcoming"),
                json.dumps(stored),
                stored["createdAt"],
                now,
            ),
        )
        conn.commit()
    return stored


def delete_trip_for_user(user_id: str, trip_id: str) -> bool:
    with _get_conn() as conn:
        cur = conn.execute(
            "DELETE FROM trips WHERE id = ? AND user_id = ?",
            (trip_id, user_id),
        )
        conn.commit()
        return cur.rowcount > 0


def get_chat_for_user(user_id: str, trip_id: str) -> list[dict[str, Any]]:
    with _get_conn() as conn:
        row = conn.execute(
            "SELECT messages_json FROM chats WHERE user_id = ? AND trip_id = ?",
            (user_id, trip_id),
        ).fetchone()
        return json.loads(row["messages_json"]) if row else []


def save_chat_for_user(
    user_id: str, trip_id: str, messages: list[dict[str, Any]]
) -> None:
    now = _now_iso()
    with _get_conn() as conn:
        # Ensure trip belongs to this user before saving chat
        exists = conn.execute(
            "SELECT 1 FROM trips WHERE id = ? AND user_id = ?",
            (trip_id, user_id),
        ).fetchone()
        if not exists:
            return
        conn.execute(
            """
            INSERT INTO chats (user_id, trip_id, messages_json, updated_at)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(user_id, trip_id) DO UPDATE SET
                messages_json = excluded.messages_json,
                updated_at = excluded.updated_at
            """,
            (user_id, trip_id, json.dumps(messages), now),
        )
        conn.commit()
