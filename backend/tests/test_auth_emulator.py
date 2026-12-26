from __future__ import annotations

import os
import uuid

import httpx
import pytest
from fastapi.testclient import TestClient

from app.firebase import get_bucket, get_db

pytestmark = pytest.mark.integration

AUTH_EMULATOR = os.getenv("FIREBASE_AUTH_EMULATOR_HOST", "127.0.0.1:9099")


def _sign_up(email: str, password: str) -> dict:
    response = httpx.post(
        f"http://{AUTH_EMULATOR}/identitytoolkit.googleapis.com/v1/accounts:signUp",
        params={"key": "fake-api-key"},
        json={"email": email, "password": password, "returnSecureToken": True},
        timeout=10,
    )
    response.raise_for_status()
    return response.json()


@pytest.mark.skipif(
    os.getenv("RUN_EMULATOR_TESTS") != "1",
    reason="requires Firebase emulators and RUN_EMULATOR_TESTS=1",
)
def test_emulator_user_can_access_protected_route(client: TestClient) -> None:
    email = f"emulator-{uuid.uuid4().hex[:10]}@example.com"
    account = _sign_up(email, "Secret123!")
    token = account["idToken"]

    response = client.get("/api/v1/me", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    body = response.json()
    assert body["uid"] == account["localId"]
    assert body["email"] == email

    anonymous = client.get("/api/v1/me")
    assert anonymous.status_code == 401


@pytest.mark.skipif(
    os.getenv("RUN_EMULATOR_TESTS") != "1",
    reason="requires Firebase emulators and RUN_EMULATOR_TESTS=1",
)
def test_profile_round_trip_is_authenticated_and_isolated(client: TestClient) -> None:
    first_email = f"profile-{uuid.uuid4().hex[:10]}@example.com"
    second_email = f"profile-{uuid.uuid4().hex[:10]}@example.com"
    first = _sign_up(first_email, "Secret123!")
    second = _sign_up(second_email, "Secret123!")
    first_headers = {"Authorization": f"Bearer {first['idToken']}"}
    second_headers = {"Authorization": f"Bearer {second['idToken']}"}

    initial = client.get("/api/v1/profile", headers=first_headers)
    assert initial.status_code == 200
    assert initial.json()["full_name"] is None

    denied = client.get("/api/v1/profile")
    assert denied.status_code == 401

    saved = client.put(
        "/api/v1/profile",
        headers=first_headers,
        json={
            "full_name": "Murtaza Ali",
            "height_value": 70,
            "height_unit": "in",
            "weight_value": 154,
            "weight_unit": "lb",
            "usual_top_size": "m",
            "usual_bottom_size": "l",
            "style_preferences": ["Casual", "casual", "Tailoring"],
            "consent_photo_processing": True,
        },
    )
    assert saved.status_code == 200
    body = saved.json()
    assert body["full_name"] == "Murtaza Ali"
    assert body["height_cm"] == pytest.approx(177.8)
    assert body["weight_kg"] == pytest.approx(69.85, abs=0.01)
    assert body["usual_top_size"] == "M"
    assert body["style_preferences"] == ["casual", "tailoring"]
    assert body["consent_photo_processing"] is True

    reloaded = client.get("/api/v1/profile", headers=first_headers)
    assert reloaded.status_code == 200
    assert reloaded.json()["full_name"] == "Murtaza Ali"

    other = client.get("/api/v1/profile", headers=second_headers)
    assert other.status_code == 200
    assert other.json()["full_name"] is None

    invalid = client.put(
        "/api/v1/profile",
        headers=first_headers,
        json={"height_value": 20, "height_unit": "in"},
    )
    assert invalid.status_code == 422
    assert invalid.json()["error"]["code"] == "validation_error"


@pytest.mark.skipif(
    os.getenv("RUN_EMULATOR_TESTS") != "1",
    reason="requires Firebase emulators and RUN_EMULATOR_TESTS=1",
)
def test_firestore_handle_round_trip() -> None:
    marker = uuid.uuid4().hex
    db = get_db()
    ref = db.collection("_smoke").document(marker)
    ref.set({"marker": marker})
    assert ref.get().to_dict() == {"marker": marker}


@pytest.mark.skipif(
    os.getenv("RUN_EMULATOR_TESTS") != "1",
    reason="requires Firebase emulators and RUN_EMULATOR_TESTS=1",
)
def test_storage_handle_round_trip() -> None:
    marker = uuid.uuid4().hex
    bucket = get_bucket()
    blob = bucket.blob(f"_smoke/{marker}.txt")
    blob.upload_from_string(b"modano-storage-smoke")
    assert blob.download_as_bytes() == b"modano-storage-smoke"
    blob.delete()
    assert not blob.exists()
