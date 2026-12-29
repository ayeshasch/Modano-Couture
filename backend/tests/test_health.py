from __future__ import annotations

import pytest
from fastapi.testclient import TestClient
from firebase_admin.exceptions import UnavailableError


def test_health_returns_ok(client: TestClient) -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"
    assert response.json()["service"] == "modano-api"


def test_unknown_route_uses_error_envelope(client: TestClient) -> None:
    response = client.get("/does-not-exist")
    assert response.status_code == 404
    body = response.json()
    assert body == {"error": {"code": "not_found", "message": "Not Found"}}


def test_me_without_token_returns_401_envelope(client: TestClient) -> None:
    response = client.get("/api/v1/me")
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "unauthorized"


def test_me_with_wrong_scheme_returns_401(client: TestClient) -> None:
    response = client.get("/api/v1/me", headers={"Authorization": "Basic abc"})
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "unauthorized"


def test_sign_in_service_away_is_not_a_rejected_sign_in(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    def away(_token: str) -> dict:
        raise UnavailableError("connection refused")

    monkeypatch.setattr("app.deps.verify_id_token", away)
    response = client.get("/api/v1/me", headers={"Authorization": "Bearer abc"})
    assert response.status_code == 503
    assert response.json()["error"]["code"] == "auth_unavailable"
