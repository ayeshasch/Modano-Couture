from __future__ import annotations

import pytest
from google.api_core.exceptions import Aborted
from google.cloud import firestore

from app import transactions
from app.errors import AppError


class _Db:
    def transaction(self, max_attempts: int) -> None:
        assert max_attempts == 1


def _outcomes(monkeypatch: pytest.MonkeyPatch, *errors: Exception | None) -> None:
    left = list(errors)

    def transactional(work):  # type: ignore[no-untyped-def]
        def run(tx):  # type: ignore[no-untyped-def]
            error = left.pop(0)
            if error:
                raise error
            return work(tx)

        return run

    monkeypatch.setattr(firestore, "transactional", transactional)
    monkeypatch.setattr(transactions.time, "sleep", lambda _seconds: None)


def _commit_failed() -> ValueError:
    error = ValueError("Failed to commit transaction in 1 attempts.")
    error.__cause__ = Aborted("lock timeout")
    return error


def test_blocked_reads_and_commits_are_tried_again(monkeypatch: pytest.MonkeyPatch) -> None:
    _outcomes(monkeypatch, Aborted("lock timeout"), _commit_failed(), None)
    assert transactions.run_transaction(_Db(), lambda _tx: "done") == "done"  # type: ignore[arg-type]


def test_always_blocked_gives_a_clear_answer(monkeypatch: pytest.MonkeyPatch) -> None:
    _outcomes(monkeypatch, *[Aborted("lock timeout")] * transactions.ROUNDS)
    with pytest.raises(AppError) as caught:
        transactions.run_transaction(_Db(), lambda _tx: None)  # type: ignore[arg-type]
    assert (caught.value.status_code, caught.value.code) == (503, "busy")


def test_other_errors_are_not_hidden(monkeypatch: pytest.MonkeyPatch) -> None:
    _outcomes(monkeypatch, ValueError("a real mistake"))
    with pytest.raises(ValueError, match="a real mistake"):
        transactions.run_transaction(_Db(), lambda _tx: None)  # type: ignore[arg-type]
