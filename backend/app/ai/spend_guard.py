"""Durable hard limit on what live Gemini calls may cost.

The Firebase emulator forgets its data on restart, so spending is recorded in a
small local SQLite file instead. Every live call first reserves a worst-case
amount inside one exclusive transaction; if the reservation would pass the cap
the call is refused before anything is sent. The reservation is replaced by the
measured cost afterwards. When the outcome is unknown (for example a timeout)
the full reservation stays counted, because Google may still bill it.
"""

from __future__ import annotations

import sqlite3
import uuid
from collections.abc import Iterator
from contextlib import contextmanager
from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path

from app.config import get_settings
from app.errors import AppError


@dataclass(frozen=True)
class Price:
    """USD per million tokens, standard paid tier."""

    input: float
    text_out: float
    image_out: float


# Only models listed here may be called, so spending is never counted at a wrong price.
# Source checked 2026-12-31: https://aistudio.google.com/docs/pricing
PRICES = {
    "gemini-nano-banana-3": Price(1.50, 7.50, 30.00),  # about 0.034 USD per 1K image
    "gemini-nano-banana-2.1": Price(1.50, 7.50, 30.00),
}

# Covers one 1K image, the pictures sent with it and about 14,000 thinking tokens.
RESERVE_PER_IMAGE_USD = 0.15


@contextmanager
def _db() -> Iterator[sqlite3.Connection]:
    path = Path(get_settings().gemini_spend_db)
    path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(path, timeout=15, isolation_level=None)
    try:
        conn.execute(
            "CREATE TABLE IF NOT EXISTS live_calls (id TEXT PRIMARY KEY, uid TEXT, "
            "feature TEXT, day TEXT, usd REAL, state TEXT, created_at TEXT)"
        )
        yield conn
    finally:
        conn.close()


def spent_usd() -> float:
    with _db() as conn:
        row = conn.execute("SELECT COALESCE(SUM(usd), 0) FROM live_calls").fetchone()
    return float(row[0])


def reserve(uid: str, feature: str) -> str:
    """Record a worst-case charge or refuse the call."""
    settings = get_settings()
    now = datetime.now(UTC)
    day = now.strftime("%Y-%m-%d")
    call_id = uuid.uuid4().hex
    with _db() as conn:
        conn.execute("BEGIN IMMEDIATE")
        try:
            total = float(
                conn.execute("SELECT COALESCE(SUM(usd), 0) FROM live_calls").fetchone()[0]
            )
            if total + RESERVE_PER_IMAGE_USD > settings.gemini_spend_cap_usd:
                raise AppError(
                    429,
                    "ai_budget_reached",
                    "The AI image budget for this project is used up, so no new image was made.",
                )
            used = conn.execute(
                "SELECT COUNT(*) FROM live_calls WHERE uid = ? AND day = ? AND state != 'rejected'",
                (uid, day),
            ).fetchone()[0]
            if used >= settings.gemini_daily_quota:
                raise AppError(
                    429,
                    "ai_quota_exceeded",
                    "You have reached today's limit for AI images. Please try again tomorrow.",
                )
            conn.execute(
                "INSERT INTO live_calls VALUES (?, ?, ?, ?, ?, 'reserved', ?)",
                (call_id, uid, feature, day, RESERVE_PER_IMAGE_USD, now.isoformat()),
            )
            conn.execute("COMMIT")
        except BaseException:
            conn.execute("ROLLBACK")
            raise
    return call_id


def settle(call_id: str, usd: float) -> None:
    with _db() as conn:
        conn.execute(
            "UPDATE live_calls SET usd = ?, state = 'settled' WHERE id = ?", (usd, call_id)
        )


def release(call_id: str) -> None:
    """Google refused the request outright, so nothing was generated or billed."""
    with _db() as conn:
        conn.execute(
            "UPDATE live_calls SET usd = 0, state = 'rejected' WHERE id = ?", (call_id,)
        )


def price_for(model: str) -> Price:
    price = PRICES.get(model.strip())
    if price is None:
        raise AppError(
            503,
            "ai_not_configured",
            "The AI picture model set on this server is not one it knows the price of.",
        )
    return price


def cost_from_usage(usage: object | None, price: Price) -> float:
    """Convert Gemini usage metadata to USD; unknown usage costs the full reservation."""
    if usage is None:
        return RESERVE_PER_IMAGE_USD
    prompt = int(getattr(usage, "prompt_token_count", 0) or 0)
    output = int(getattr(usage, "candidates_token_count", 0) or 0)
    thoughts = int(getattr(usage, "thoughts_token_count", 0) or 0)
    if output == 0 and thoughts == 0 and prompt == 0:
        return RESERVE_PER_IMAGE_USD
    # Every output token is charged at the image rate, which can only overestimate.
    return round(
        (prompt * price.input + output * price.image_out + thoughts * price.text_out) / 1_000_000,
        6,
    )
