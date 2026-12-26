from __future__ import annotations

import os
import uuid
from io import BytesIO
from urllib.parse import urlparse

import httpx
import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.firebase import get_bucket, get_db

pytestmark = pytest.mark.integration

AUTH_EMULATOR = os.getenv("FIREBASE_AUTH_EMULATOR_HOST", "127.0.0.1:9099")


def _sign_up(email: str, password: str = "Secret123!") -> dict:
    response = httpx.post(
        f"http://{AUTH_EMULATOR}/identitytoolkit.googleapis.com/v1/accounts:signUp",
        params={"key": "fake-api-key"},
        json={"email": email, "password": password, "returnSecureToken": True},
        timeout=10,
    )
    response.raise_for_status()
    return response.json()


def _sign_in(email: str, password: str = "Secret123!") -> httpx.Response:
    return httpx.post(
        f"http://{AUTH_EMULATOR}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword",
        params={"key": "fake-api-key"},
        json={"email": email, "password": password, "returnSecureToken": True},
        timeout=10,
    )


def _jpeg() -> bytes:
    image = Image.new("RGB", (32, 24), (156, 175, 136))
    buffer = BytesIO()
    image.save(buffer, format="JPEG", quality=85)
    return buffer.getvalue()


def _png() -> bytes:
    image = Image.new("RGB", (16, 16), (200, 120, 90))
    buffer = BytesIO()
    image.save(buffer, format="PNG")
    return buffer.getvalue()


def _headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def _save_profile(
    client: TestClient, headers: dict[str, str], name: str, consent: bool
) -> None:
    response = client.put(
        "/api/v1/profile",
        headers=headers,
        json={"full_name": name, "consent_photo_processing": consent},
    )
    assert response.status_code == 200
    assert response.json()["consent_photo_processing"] is consent


def _upload(
    client: TestClient, headers: dict[str, str], filename: str, data: bytes, mime: str
) -> dict:
    response = client.post(
        "/api/v1/photos",
        headers=headers,
        files={"file": (filename, data, mime)},
    )
    assert response.status_code == 201, response.text
    return response.json()


def _blobs(prefix: str) -> list:
    return list(get_bucket().list_blobs(prefix=prefix))


@pytest.mark.skipif(
    os.getenv("RUN_EMULATOR_TESTS") != "1",
    reason="requires Firebase emulators and RUN_EMULATOR_TESTS=1",
)
def test_consent_withdrawal_purges_only_that_users_photos(client: TestClient) -> None:
    first = _sign_up(f"withdraw-a-{uuid.uuid4().hex[:10]}@example.com")
    second = _sign_up(f"withdraw-b-{uuid.uuid4().hex[:10]}@example.com")
    first_headers = _headers(first["idToken"])
    second_headers = _headers(second["idToken"])
    _save_profile(client, first_headers, "Murtaza", True)
    _save_profile(client, second_headers, "Other User", True)

    first_upload = _upload(client, first_headers, "a.jpg", _jpeg(), "image/jpeg")
    second_upload = _upload(client, second_headers, "b.jpg", _jpeg(), "image/jpeg")
    first_url = urlparse(first_upload["url"])
    assert _blobs(f"users/{first['localId']}/photos/")
    assert _blobs(f"users/{second['localId']}/photos/")

    withdrawn = client.put(
        "/api/v1/profile",
        headers=first_headers,
        json={
            "full_name": "Murtaza",
            "style_preferences": ["casual"],
            "consent_photo_processing": False,
        },
    )
    assert withdrawn.status_code == 200
    body = withdrawn.json()
    assert body["consent_photo_processing"] is False
    assert body["full_name"] == "Murtaza"
    assert body["style_preferences"] == ["casual"]

    assert not get_db().collection("photos").document(first_upload["id"]).get().exists
    assert _blobs(f"users/{first['localId']}/photos/") == []
    assert get_db().collection("photos").document(second_upload["id"]).get().exists
    assert len(_blobs(f"users/{second['localId']}/photos/")) == 1

    expired_preview = client.get(f"{first_url.path}?{first_url.query}")
    assert expired_preview.status_code == 404

    blocked = client.post(
        "/api/v1/photos",
        headers=first_headers,
        files={"file": ("again.jpg", _jpeg(), "image/jpeg")},
    )
    assert blocked.status_code == 403
    assert blocked.json()["error"]["code"] == "photo_consent_required"

    second_still_allowed = _upload(
        client, second_headers, "still.jpg", _jpeg(), "image/jpeg"
    )
    assert second_still_allowed["id"]

    # Cleanup remaining second-user data.
    cleanup = client.delete("/api/v1/account", headers=second_headers)
    assert cleanup.status_code == 200


@pytest.mark.skipif(
    os.getenv("RUN_EMULATOR_TESTS") != "1",
    reason="requires Firebase emulators and RUN_EMULATOR_TESTS=1",
)
def test_account_deletion_removes_own_data_and_auth_but_not_other_user(
    client: TestClient,
) -> None:
    first_email = f"delete-a-{uuid.uuid4().hex[:10]}@example.com"
    first = _sign_up(first_email)
    second = _sign_up(f"delete-b-{uuid.uuid4().hex[:10]}@example.com")
    first_headers = _headers(first["idToken"])
    second_headers = _headers(second["idToken"])
    _save_profile(client, first_headers, "Murtaza", True)
    _save_profile(client, second_headers, "Other User", True)

    first_jpeg = _upload(client, first_headers, "a.jpg", _jpeg(), "image/jpeg")
    first_png = _upload(client, first_headers, "a2.png", _png(), "image/png")
    second_photo = _upload(client, second_headers, "b.jpg", _jpeg(), "image/jpeg")

    anonymous = client.delete("/api/v1/account")
    assert anonymous.status_code == 401

    deleted = client.delete("/api/v1/account", headers=first_headers)
    assert deleted.status_code == 200
    result = deleted.json()
    assert result["deleted"] is True
    assert result["profile_deleted"] is True
    assert result["photos_deleted"] == 2
    assert result["garment_images_deleted"] == 0
    assert result["blobs_deleted"] >= 2

    db = get_db()
    assert not db.collection("profiles").document(first["localId"]).get().exists
    assert not db.collection("photos").document(first_jpeg["id"]).get().exists
    assert not db.collection("photos").document(first_png["id"]).get().exists
    assert _blobs(f"users/{first['localId']}/") == []

    # Auth account and token are invalidated (check_revoked=True).
    assert _sign_in(first_email).status_code != 200
    stale_profile = client.get("/api/v1/profile", headers=first_headers)
    assert stale_profile.status_code == 401
    repeat = client.delete("/api/v1/account", headers=first_headers)
    assert repeat.status_code == 401

    # The second user's profile, photo record and blob are untouched.
    assert db.collection("profiles").document(second["localId"]).get().exists
    assert db.collection("photos").document(second_photo["id"]).get().exists
    assert len(_blobs(f"users/{second['localId']}/photos/")) == 1
    other_profile = client.get("/api/v1/profile", headers=second_headers)
    assert other_profile.status_code == 200
    assert other_profile.json()["full_name"] == "Other User"

    cleanup = client.delete("/api/v1/account", headers=second_headers)
    assert cleanup.status_code == 200
    assert _blobs(f"users/{second['localId']}/") == []
    assert client.get("/api/v1/profile", headers=second_headers).status_code == 401


@pytest.mark.skipif(
    os.getenv("RUN_EMULATOR_TESTS") != "1",
    reason="requires Firebase emulators and RUN_EMULATOR_TESTS=1",
)
def test_account_deletion_for_user_without_profile(client: TestClient) -> None:
    email = f"delete-empty-{uuid.uuid4().hex[:10]}@example.com"
    account = _sign_up(email)
    headers = _headers(account["idToken"])

    response = client.delete("/api/v1/account", headers=headers)
    assert response.status_code == 200
    body = response.json()
    assert body["deleted"] is True
    assert body["profile_deleted"] is False
    assert body["photos_deleted"] == 0
    assert body["blobs_deleted"] == 0
    assert _sign_in(email).status_code != 200
