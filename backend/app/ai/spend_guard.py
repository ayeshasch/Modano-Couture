"""Durable hard limit on what live Gemini calls may cost.

The Firebase emulator forgets its data on restart, so spending is recorded in a
small local SQLite file instead. A hosted server loses its own files on restart,
so there the same record is kept in Firestore. Every live call first reserves a worst-case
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
from typing import Any

from app.config import get_settings
from app.errors import AppError
from app.firebase import get_db
from app.transactions import run_transaction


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


CALLS_COLLECTION = "live_ai_calls"
TOTALS_COLLECTION = "live_ai_totals"


def _in_firestore() -> bool:
    return not get_settings().firebase_emulator


def _check(total: float, used_today: int) -> None:
    settings = get_settings()
    if total + RESERVE_PER_IMAGE_USD > settings.gemini_spend_cap_usd:
        raise AppError(
            429,
            "ai_budget_reached",
            "The AI image budget for this project is used up, so no new image was made.",
        )
    if used_today >= settings.gemini_daily_quota:
        raise AppError(
            429,
            "ai_quota_exceeded",
            "You have reached today's limit for AI images. Please try again tomorrow.",
        )


def _totals() -> Any:
    return get_db().collection(TOTALS_COLLECTION)


def _reserve_hosted(call_id: str, uid: str, feature: str, now: datetime) -> None:
    db = get_db()
    day = now.strftime("%Y-%m-%d")
    total_ref, day_ref = _totals().document("all"), _totals().document(f"{uid}_{day}")

    def _run(tx: Any) -> None:
        total = float((total_ref.get(transaction=tx).to_dict() or {}).get("usd", 0))
        used = int((day_ref.get(transaction=tx).to_dict() or {}).get("calls", 0))
        _check(total, used)
        tx.set(total_ref, {"usd": total + RESERVE_PER_IMAGE_USD})
        tx.set(day_ref, {"uid": uid, "calls": used + 1})
        tx.create(
            db.collection(CALLS_COLLECTION).document(call_id),
            {
                "uid": uid, "feature": feature, "day": day, "usd": RESERVE_PER_IMAGE_USD,
                "state": "reserved", "created_at": now.isoformat(),
            },
        )

    run_transaction(db, _run)


def _close_hosted(call_id: str, usd: float, state: str) -> None:
    """Put the real cost in place of the reservation, once."""
    db = get_db()
    call_ref = db.collection(CALLS_COLLECTION).document(call_id)
    total_ref = _totals().document("all")

    def _run(tx: Any) -> None:
        call = call_ref.get(transaction=tx).to_dict() or {}
        total = float((total_ref.get(transaction=tx).to_dict() or {}).get("usd", 0))
        if call.get("state") != "reserved":
            return
        day_ref = _totals().document(f"{call['uid']}_{call['day']}")
        used = int((day_ref.get(transaction=tx).to_dict() or {}).get("calls", 0))
        tx.set(total_ref, {"usd": max(0.0, total - float(call["usd"]) + usd)})
        tx.update(call_ref, {"usd": usd, "state": state})
        if state == "rejected":
            tx.set(day_ref, {"uid": call["uid"], "calls": max(0, used - 1)})

    run_transaction(db, _run)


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
    if _in_firestore():
        return float((_totals().document("all").get().to_dict() or {}).get("usd", 0))
    with _db() as conn:
        row = conn.execute("SELECT COALESCE(SUM(usd), 0) FROM live_calls").fetchone()
    return float(row[0])


def reserve(uid: str, feature: str) -> str:
    """Record a worst-case charge or refuse the call."""
    now = datetime.now(UTC)
    day = now.strftime("%Y-%m-%d")
    call_id = uuid.uuid4().hex
    if _in_firestore():
        _reserve_hosted(call_id, uid, feature, now)
        return call_id
    with _db() as conn:
        conn.execute("BEGIN IMMEDIATE")
        try:
            total = float(
                conn.execute("SELECT COALESCE(SUM(usd), 0) FROM live_calls").fetchone()[0]
            )
            used = conn.execute(
                "SELECT COUNT(*) FROM live_calls WHERE uid = ? AND day = ? AND state != 'rejected'",
                (uid, day),
            ).fetchone()[0]
            _check(total, used)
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
    if _in_firestore():
        _close_hosted(call_id, usd, "settled")
        return
    with _db() as conn:
        conn.execute(
            "UPDATE live_calls SET usd = ?, state = 'settled' WHERE id = ?", (usd, call_id)
        )


def release(call_id: str) -> None:
    """Google refused the request outright, so nothing was generated or billed."""
    if _in_firestore():
        _close_hosted(call_id, 0.0, "rejected")
        return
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
