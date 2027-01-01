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
MAX_UPLOAD_BYTES = 5 * 1024 * 1024


def _sign_up(email: str, password: str = "Secret123!") -> dict:
    response = httpx.post(
        f"http://{AUTH_EMULATOR}/identitytoolkit.googleapis.com/v1/accounts:signUp",
        params={"key": "fake-api-key"},
        json={"email": email, "password": password, "returnSecureToken": True},
        timeout=10,
    )
    response.raise_for_status()
    return response.json()


def _headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def _jpeg_with_exif() -> bytes:
    exif = Image.Exif()
    exif[0x010F] = "GARMENT-EXIF-CAMERA"
    exif[0x013B] = "Seller Private Name"
    exif[0x8825] = {
        1: "N",
        2: (31.0, 30.0, 0.0),
        3: "E",
        4: (74.0, 20.0, 0.0),
    }
    image = Image.new("RGB", (64, 48), (120, 140, 170))
    buffer = BytesIO()
    image.save(buffer, format="JPEG", exif=exif, quality=90)
    return buffer.getvalue()


def _png() -> bytes:
    image = Image.new("RGB", (24, 24), (180, 120, 90))
    buffer = BytesIO()
    image.save(buffer, format="PNG")
    return buffer.getvalue()


def _upload(
    client: TestClient, headers: dict[str, str], filename: str, data: bytes, mime: str
) -> dict:
    response = client.post(
        "/api/v1/garment-images",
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
def test_garment_image_auth_validation_persistence_and_ownership(
    client: TestClient,
) -> None:
    assert client.post(
        "/api/v1/garment-images", files={"file": ("g.jpg", _jpeg_with_exif(), "image/jpeg")}
    ).status_code == 401
    assert client.get("/api/v1/garment-images").status_code == 401

    owner = _sign_up(f"garment-a-{uuid.uuid4().hex[:10]}@example.com")
    other = _sign_up(f"garment-b-{uuid.uuid4().hex[:10]}@example.com")
    owner_headers = _headers(owner["idToken"])
    other_headers = _headers(other["idToken"])

    # Malformed, disguised and oversized files are rejected server-side.
    malformed = client.post(
        "/api/v1/garment-images",
        headers=owner_headers,
        files={"file": ("broken.jpg", b"not an image at all", "image/jpeg")},
    )
    assert malformed.status_code == 400
    assert malformed.json()["error"]["code"] == "invalid_image"

    disguised = client.post(
        "/api/v1/garment-images",
        headers=owner_headers,
        files={
            "file": (
                "fake.png",
                b"\x89PNG\r\n\x1a\n<svg xmlns='http://www.w3.org/2000/svg'></svg>",
                "image/png",
            )
        },
    )
    assert disguised.status_code == 400
    assert disguised.json()["error"]["code"] == "invalid_image"

    oversized = client.post(
        "/api/v1/garment-images",
        headers=owner_headers,
        files={
            "file": (
                "huge.jpg",
                b"\xff" * (MAX_UPLOAD_BYTES + 1),
                "image/jpeg",
            )
        },
    )
    assert oversized.status_code == 413
    assert oversized.json()["error"]["code"] == "file_too_large"

    # Valid JPEG needs no photo consent, is sanitized and stored privately.
    saved = _upload(
        client, owner_headers, "dress.jpg", _jpeg_with_exif(), "image/jpeg"
    )
    assert saved["purpose"] == "garment"
    assert saved["visibility"] == "private"
    assert "storage_path" not in saved
    assert "uid" not in saved
    assert saved["width"] == 64 and saved["height"] == 48
    assert urlparse(saved["url"]).path == f"/api/v1/media/garment-images/{saved['id']}"

    record = get_db().collection("garment_images").document(saved["id"]).get().to_dict()
    assert record is not None
    assert record["uid"] == owner["localId"]
    assert record["purpose"] == "garment"
    assert record["visibility"] == "private"
    assert record["storage_path"].startswith(f"users/{owner['localId']}/garments/")
    assert len(_blobs(f"users/{owner['localId']}/garments/")) == 1

    parsed = urlparse(saved["url"])
    preview = client.get(f"{parsed.path}?{parsed.query}")
    assert preview.status_code == 200
    assert preview.headers["content-type"].startswith("image/jpeg")
    assert preview.headers["x-content-type-options"] == "nosniff"
    assert b"GARMENT-EXIF-CAMERA" not in preview.content
    assert b"Seller Private Name" not in preview.content

    tampered = client.get(
        f"{parsed.path}?expires={parsed.query.split('expires=')[1].split('&')[0]}"
        "&signature=" + "0" * 64
    )
    assert tampered.status_code == 403
    assert tampered.json()["error"]["code"] == "invalid_media_url"

    # Listing is owner-scoped, returns a fresh signed URL and survives reload.
    first_list = client.get("/api/v1/garment-images", headers=owner_headers)
    assert first_list.status_code == 200
    ids = [item["id"] for item in first_list.json()["items"]]
    assert saved["id"] in ids
    listed = next(
        item for item in first_list.json()["items"] if item["id"] == saved["id"]
    )
    assert listed["purpose"] == "garment"
    assert listed["visibility"] == "private"
    assert "storage_path" not in listed
    assert client.get("/api/v1/garment-images", headers=owner_headers).json()["items"][
        0
    ]["id"] == saved["id"]

    # Another user cannot list or delete the owner's garment image.
    assert client.get("/api/v1/garment-images", headers=other_headers).json()[
        "items"
    ] == []
    foreign_delete = client.delete(
        f"/api/v1/garment-images/{saved['id']}", headers=other_headers
    )
    assert foreign_delete.status_code == 404
    assert foreign_delete.json()["error"]["code"] == "not_found"
    assert get_db().collection("garment_images").document(saved["id"]).get().exists
    assert len(_blobs(f"users/{owner['localId']}/garments/")) == 1

    # Owner delete removes metadata and blob; repeating returns 404.
    anonymous_delete = client.delete(f"/api/v1/garment-images/{saved['id']}")
    assert anonymous_delete.status_code == 401
    deleted = client.delete(
        f"/api/v1/garment-images/{saved['id']}", headers=owner_headers
    )
    assert deleted.status_code == 200
    assert deleted.json() == {"deleted": True, "id": saved["id"]}
    assert not get_db().collection("garment_images").document(saved["id"]).get().exists
    assert not _blobs(f"users/{owner['localId']}/garments/")
    assert client.get(f"{parsed.path}?{parsed.query}").status_code == 404
    assert client.delete(
        f"/api/v1/garment-images/{saved['id']}", headers=owner_headers
    ).status_code == 404
    assert client.get("/api/v1/garment-images", headers=owner_headers).json()[
        "items"
    ] == []

    cleanup = client.delete("/api/v1/account", headers=owner_headers)
    assert cleanup.status_code == 200
    cleanup_other = client.delete("/api/v1/account", headers=other_headers)
    assert cleanup_other.status_code == 200


@pytest.mark.skipif(
    os.getenv("RUN_EMULATOR_TESTS") != "1",
    reason="requires Firebase emulators and RUN_EMULATOR_TESTS=1",
)
def test_garment_images_survive_photo_consent_withdrawal_but_not_account_deletion(
    client: TestClient,
) -> None:
    first = _sign_up(f"garment-c-{uuid.uuid4().hex[:10]}@example.com")
    second = _sign_up(f"garment-d-{uuid.uuid4().hex[:10]}@example.com")
    first_headers = _headers(first["idToken"])
    second_headers = _headers(second["idToken"])

    consent = client.put(
        "/api/v1/profile",
        headers=first_headers,
        json={"full_name": "Seller A", "consent_photo_processing": True},
    )
    assert consent.status_code == 200
    first_photo = client.post(
        "/api/v1/photos",
        headers=first_headers,
        files={"file": ("selfie.jpg", _jpeg_with_exif(), "image/jpeg")},
    )
    assert first_photo.status_code == 201
    first_garment = _upload(
        client, first_headers, "jacket.png", _png(), "image/png"
    )
    second_garment = _upload(
        client, second_headers, "coat.jpg", _jpeg_with_exif(), "image/jpeg"
    )

    withdrawn = client.put(
        "/api/v1/profile",
        headers=first_headers,
        json={"full_name": "Seller A", "consent_photo_processing": False},
    )
    assert withdrawn.status_code == 200
    assert not get_db().collection("photos").document(first_photo.json()["id"]).get().exists
    assert _blobs(f"users/{first['localId']}/photos/") == []

    # Garment product imagery is not biometric and stays while the account exists.
    assert get_db().collection("garment_images").document(first_garment["id"]).get().exists
    assert len(_blobs(f"users/{first['localId']}/garments/")) == 1
    still_listed = client.get("/api/v1/garment-images", headers=first_headers)
    assert still_listed.status_code == 200
    assert [item["id"] for item in still_listed.json()["items"]] == [
        first_garment["id"]
    ]
    signed = urlparse(still_listed.json()["items"][0]["url"])
    assert client.get(f"{signed.path}?{signed.query}").status_code == 200

    # Account deletion removes garment metadata/blobs for that user only.
    deleted = client.delete("/api/v1/account", headers=first_headers)
    assert deleted.status_code == 200
    body = deleted.json()
    assert body["photos_deleted"] == 0
    assert body["garment_images_deleted"] == 1
    assert body["blobs_deleted"] >= 1
    assert not get_db().collection("garment_images").document(
        first_garment["id"]
    ).get().exists
    assert _blobs(f"users/{first['localId']}/") == []
    assert client.get("/api/v1/garment-images", headers=first_headers).status_code == 401

    assert get_db().collection("garment_images").document(second_garment["id"]).get().exists
    assert len(_blobs(f"users/{second['localId']}/garments/")) == 1
    assert client.get("/api/v1/garment-images", headers=second_headers).json()[
        "items"
    ][0]["id"] == second_garment["id"]

    second_delete = client.delete("/api/v1/account", headers=second_headers)
    assert second_delete.status_code == 200
    assert second_delete.json()["garment_images_deleted"] == 1
    assert _blobs(f"users/{second['localId']}/") == []


def test_sample_clothes_are_added_once_and_design_pictures_stay_out() -> None:
    from app.main import create_app
    from tests.helpers import Member

    member = Member(TestClient(create_app()))
    first = member.call("POST", "/garment-images/samples").json()["items"]
    assert len(first) == 4 and all(item["is_sample"] and item["title"] for item in first)
    again = member.call("POST", "/garment-images/samples").json()["items"]
    assert [item["id"] for item in again] == [item["id"] for item in first]

    drawn = member.call(
        "POST",
        "/garment-images",
        files={"file": ("d.png", _png(), "image/png")},
        data={"title": "Red saree", "purpose": "design"},
    ).json()
    assert drawn["title"] == "Red saree"
    assert len(member.call("GET", "/garment-images").json()["items"]) == 4
    design = member.call(
        "POST",
        "/designs",
        json={"title": "Red saree", "category": "Formal", "garment_image_id": drawn["id"]},
    ).json()
    assert design["image_url"]
    assert member.call("DELETE", f"/designs/{design['id']}").status_code == 200
    assert not get_db().collection("garment_images").document(drawn["id"]).get().exists
