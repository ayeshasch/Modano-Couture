"""Tailor requests are saved, private to their owner and never need email to work."""

from __future__ import annotations

import smtplib

import pytest
from fastapi.testclient import TestClient

from app.main import create_app
from tests.helpers import Member, needs_emulator

pytestmark = needs_emulator
REQUEST = {"garment_type": "Silk gown", "measurements_note": "Cowl neck", "budget_pkr": 12000}


@pytest.fixture(scope="module")
def client() -> TestClient:
    return TestClient(create_app())


def test_request_is_saved_and_private(client: TestClient) -> None:
    owner, other = Member(client), Member(client)
    created = owner.call("POST", "/tailor-requests", json=REQUEST)
    assert created.status_code == 200, created.text
    assert created.json()["email_sent"] is False
    items = owner.call("GET", "/tailor-requests").json()["items"]
    assert [item["id"] for item in items] == [created.json()["id"]]
    assert items[0]["budget_pkr"] == 12000
    assert other.call("GET", "/tailor-requests").json()["items"] == []
    assert client.get("/api/v1/tailor-requests").status_code == 401


def test_mail_problem_does_not_lose_the_request(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    def refuse(*args, **kwargs):
        raise smtplib.SMTPConnectError(421, "down")

    monkeypatch.setenv("SMTP_USER", "a@modano.test")
    monkeypatch.setenv("SMTP_PASS", "not-real")
    monkeypatch.setattr(smtplib, "SMTP", refuse)
    owner = Member(client)
    created = owner.call("POST", "/tailor-requests", json=REQUEST)
    assert created.status_code == 200
    assert created.json()["email_sent"] is False
    assert len(owner.call("GET", "/tailor-requests").json()["items"]) == 1
