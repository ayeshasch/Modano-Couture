"""On a hosted server the spending record lives in Firestore, so a restart cannot reset it."""

from __future__ import annotations

import uuid
from concurrent.futures import ThreadPoolExecutor

import pytest

from app.ai import spend_guard
from app.config import get_settings
from app.errors import AppError
from app.firebase import get_db

pytestmark = pytest.mark.integration


@pytest.fixture(autouse=True)
def hosted(monkeypatch: pytest.MonkeyPatch):
    get_db()  # connect to the emulator before saying this is a hosted server
    monkeypatch.setattr(spend_guard, "_in_firestore", lambda: True)
    monkeypatch.setattr(get_settings(), "gemini_spend_cap_usd", 0.5)
    monkeypatch.setattr(get_settings(), "gemini_daily_quota", 2)
    for name in (spend_guard.CALLS_COLLECTION, spend_guard.TOTALS_COLLECTION):
        for doc in get_db().collection(name).stream():
            doc.reference.delete()


def _someone() -> str:
    return f"u-{uuid.uuid4().hex[:8]}"


def test_a_call_is_reserved_then_replaced_by_its_real_cost() -> None:
    uid = _someone()
    call = spend_guard.reserve(uid, "tryon")
    assert spend_guard.spent_usd() == pytest.approx(0.15)
    spend_guard.settle(call, 0.04)
    spend_guard.settle(call, 0.04)
    assert spend_guard.spent_usd() == pytest.approx(0.04)
    refused = spend_guard.reserve(uid, "tryon")
    spend_guard.release(refused)
    assert spend_guard.spent_usd() == pytest.approx(0.04)


def test_the_limit_holds_when_many_people_ask_at_once() -> None:
    def ask(_: int) -> str:
        try:
            spend_guard.reserve(_someone(), "tryon")
            return "made"
        except AppError as exc:
            return exc.code

    with ThreadPoolExecutor(8) as pool:
        results = list(pool.map(ask, range(8)))
    assert results.count("made") <= 3
    assert spend_guard.spent_usd() <= 0.5


def test_one_person_has_a_daily_limit_and_a_refused_call_does_not_count() -> None:
    uid = _someone()
    spend_guard.settle(spend_guard.reserve(uid, "tryon"), 0.01)
    spend_guard.release(spend_guard.reserve(uid, "tryon"))
    spend_guard.settle(spend_guard.reserve(uid, "tryon"), 0.01)
    with pytest.raises(AppError) as refused:
        spend_guard.reserve(uid, "tryon")
    assert refused.value.code == "ai_quota_exceeded"
