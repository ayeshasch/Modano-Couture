from __future__ import annotations

import os
import uuid
from io import BytesIO
from urllib.parse import parse_qs, urlparse

import httpx
import pytest
from fastapi.testclient import TestClient
from PIL import Image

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


def _jpeg_bytes_with_private_exif(width: int = 48, height: int = 32) -> bytes:
    exif = Image.Exif()
    exif[0x010F] = "MODANO-TEST-CAMERA"
    exif[0x013B] = "Murtaza Private"
    exif[0x9003] = "2026:12:23 10:00:00"
    exif[0x8825] = {
        1: "N",
        2: (31.0, 30.0, 0.0),
        3: "E",
        4: (74.0, 20.0, 0.0),
    }
    image = Image.new("RGB", (width, height), (156, 175, 136))
    buffer = BytesIO()
    image.save(buffer, format="JPEG", exif=exif, quality=95)
    return buffer.getvalue()


def _set_consent(client: TestClient, headers: dict[str, str], enabled: bool) -> None:
    response = client.put(
        "/api/v1/profile",
        headers=headers,
        json={
            "full_name": "Murtaza",
            "consent_photo_processing": enabled,
        },
    )
    assert response.status_code == 200
    assert response.json()["consent_photo_processing"] is enabled


def _publishable_photo_id(url: str) -> str:
    return urlparse(url).path.rsplit("/", 1)[-1]


@pytest.mark.skipif(
    os.getenv("RUN_EMULATOR_TESTS") != "1",
    reason="requires Firebase emulators and RUN_EMULATOR_TESTS=1",
)
def test_photo_upload_requires_auth_and_consent(client: TestClient) -> None:
    payload = _jpeg_bytes_with_private_exif()
    anonymous = client.post(
        "/api/v1/photos",
        files={"file": ("portrait.jpg", payload, "image/jpeg")},
    )
    assert anonymous.status_code == 401

    account = _sign_up(f"photos-{uuid.uuid4().hex[:10]}@example.com", "Secret123!")
    headers = {"Authorization": f"Bearer {account['idToken']}"}

    no_profile = client.post(
        "/api/v1/photos",
        headers=headers,
        files={"file": ("portrait.jpg", payload, "image/jpeg")},
    )
    assert no_profile.status_code == 403
    assert no_profile.json()["error"]["code"] == "photo_consent_required"

    _set_consent(client, headers, False)
    denied = client.post(
        "/api/v1/photos",
        headers=headers,
        files={"file": ("portrait.jpg", payload, "image/jpeg")},
    )
    assert denied.status_code == 403
    assert denied.json()["error"]["code"] == "photo_consent_required"


@pytest.mark.skipif(
    os.getenv("RUN_EMULATOR_TESTS") != "1",
    reason="requires Firebase emulators and RUN_EMULATOR_TESTS=1",
)
def test_photo_upload_rejects_non_images_and_oversized_files(client: TestClient) -> None:
    account = _sign_up(f"photos-bad-{uuid.uuid4().hex[:10]}@example.com", "Secret123!")
    headers = {"Authorization": f"Bearer {account['idToken']}"}
    _set_consent(client, headers, True)

    disguised = client.post(
        "/api/v1/photos",
        headers=headers,
        files={
            "file": (
                "portrait.jpg",
                b"<svg xmlns='http://www.w3.org/2000/svg'></svg>",
                "image/jpeg",
            )
        },
    )
    assert disguised.status_code == 400
    assert disguised.json()["error"]["code"] == "invalid_image"

    random_bytes = client.post(
        "/api/v1/photos",
        headers=headers,
        files={"file": ("random.png", b"\x89PNG\r\n\x1a\nnot-a-real-png", "image/png")},
    )
    assert random_bytes.status_code == 400
    assert random_bytes.json()["error"]["code"] == "invalid_image"

    oversized = client.post(
        "/api/v1/photos",
        headers=headers,
        files={"file": ("huge.jpg", b"0" * (5 * 1024 * 1024 + 1), "image/jpeg")},
    )
    assert oversized.status_code == 413
    assert oversized.json()["error"]["code"] == "file_too_large"


@pytest.mark.skipif(
    os.getenv("RUN_EMULATOR_TESTS") != "1",
    reason="requires Firebase emulators and RUN_EMULATOR_TESTS=1",
)
def test_photo_upload_strips_exif_stores_privately_and_returns_signed_url(
    client: TestClient,
) -> None:
    account = _sign_up(f"photos-ok-{uuid.uuid4().hex[:10]}@example.com", "Secret123!")
    uid = account["localId"]
    headers = {"Authorization": f"Bearer {account['idToken']}"}
    _set_consent(client, headers, True)

    original = _jpeg_bytes_with_private_exif()
    uploaded = client.post(
        "/api/v1/photos",
        headers=headers,
        files={"file": ("portrait.jpg", original, "image/jpeg")},
    )
    assert uploaded.status_code == 201
    body = uploaded.json()
    assert body["content_type"] == "image/jpeg"
    assert (body["width"], body["height"]) == (48, 32)
    assert body["size_bytes"] > 0
    assert body["id"] and body["url"] and body["expires_at"]
    assert "storage_path" not in body
    assert "Murtaza Private" not in uploaded.text

    photo_id = body["id"]
    expected_path = f"users/{uid}/photos/{photo_id}.jpg"
    bucket = get_bucket()
    blob = bucket.blob(expected_path)
    assert blob.exists()
    stored = blob.download_as_bytes()
    assert b"Murtaza Private" not in stored
    assert b"MODANO-TEST-CAMERA" not in stored
    with Image.open(BytesIO(stored)) as stored_image:
        stored_image.load()
        stored_exif = stored_image.getexif()
        assert dict(stored_exif) == {}
        assert dict(stored_exif.get_ifd(0x8825)) == {}

    record = get_db().collection("photos").document(photo_id).get().to_dict()
    assert record is not None
    assert record["uid"] == uid
    assert record["storage_path"] == expected_path
    assert record["content_type"] == "image/jpeg"

    parsed = urlparse(body["url"])
    query = parse_qs(parsed.query)
    assert parsed.path == f"/api/v1/media/photos/{photo_id}"
    assert query["expires"] and query["signature"]

    media = client.get(f"{parsed.path}?{parsed.query}")
    assert media.status_code == 200
    assert media.headers["content-type"] == "image/jpeg"
    assert media.headers["x-content-type-options"] == "nosniff"
    assert "private" in media.headers["cache-control"]
    assert media.content == stored
    assert b"Murtaza Private" not in media.content

    tampered = client.get(
        f"{parsed.path}?expires={query['expires'][0]}&signature={'0' * 64}"
    )
    assert tampered.status_code == 403
    assert tampered.json()["error"]["code"] == "invalid_media_url"

    blob.delete()


@pytest.mark.skipif(
    os.getenv("RUN_EMULATOR_TESTS") != "1",
    reason="requires Firebase emulators and RUN_EMULATOR_TESTS=1",
)
def test_photo_storage_paths_are_isolated_per_user(client: TestClient) -> None:
    first = _sign_up(f"photos-a-{uuid.uuid4().hex[:10]}@example.com", "Secret123!")
    second = _sign_up(f"photos-b-{uuid.uuid4().hex[:10]}@example.com", "Secret123!")
    first_headers = {"Authorization": f"Bearer {first['idToken']}"}
    second_headers = {"Authorization": f"Bearer {second['idToken']}"}
    _set_consent(client, first_headers, True)
    _set_consent(client, second_headers, True)

    payload = _jpeg_bytes_with_private_exif()
    first_upload = client.post(
        "/api/v1/photos",
        headers=first_headers,
        files={"file": ("a.jpg", payload, "image/jpeg")},
    )
    second_upload = client.post(
        "/api/v1/photos",
        headers=second_headers,
        files={"file": ("b.jpg", payload, "image/jpeg")},
    )
    assert first_upload.status_code == 201
    assert second_upload.status_code == 201

    first_body = first_upload.json()
    second_body = second_upload.json()
    assert first_body["id"] != second_body["id"]
    assert _publishable_photo_id(first_body["url"]) == first_body["id"]
    assert _publishable_photo_id(second_body["url"]) == second_body["id"]

    bucket = get_bucket()
    first_blob = bucket.blob(f"users/{first['localId']}/photos/{first_body['id']}.jpg")
    second_blob = bucket.blob(f"users/{second['localId']}/photos/{second_body['id']}.jpg")
    assert first_blob.exists()
    assert second_blob.exists()
    assert not bucket.blob(f"users/{second['localId']}/photos/{first_body['id']}.jpg").exists()
    assert not bucket.blob(f"users/{first['localId']}/photos/{second_body['id']}.jpg").exists()

    db = get_db()
    first_record = db.collection("photos").document(first_body["id"]).get().to_dict()
    second_record = db.collection("photos").document(second_body["id"]).get().to_dict()
    assert first_record is not None and first_record["uid"] == first["localId"]
    assert second_record is not None and second_record["uid"] == second["localId"]

    first_blob.delete()
    second_blob.delete()
