"""Emulator integration tests for T7.3 saved wardrobe designs."""

from __future__ import annotations

import io
import os
import uuid

import httpx
import pytest
from fastapi.testclient import TestClient
from firebase_admin import auth as firebase_auth
from PIL import Image

from app.firebase import get_app
from app.main import create_app


def _create_user_and_token() -> dict[str, str]:
    get_app()
    email = f"design-{uuid.uuid4().hex[:10]}@modano.test"
    password = "TestPassword123!"
    user = firebase_auth.create_user(email=email, password=password, display_name="Murtaza")
    auth_host = os.getenv("FIREBASE_AUTH_EMULATOR_HOST", "127.0.0.1:9099")
    res = httpx.post(
        f"http://{auth_host}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo",
        json={"email": email, "password": password, "returnSecureToken": True},
        timeout=10.0,
    )
    res.raise_for_status()
    return {"uid": user.uid, "token": res.json()["idToken"]}

pytestmark = pytest.mark.skipif(
    os.getenv("RUN_EMULATOR_TESTS") != "1",
    reason="Set RUN_EMULATOR_TESTS=1 with Firebase emulators running to execute.",
)


def _png_bytes(color: tuple[int, int, int] = (40, 90, 140)) -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", (64, 64), color).save(buf, format="PNG")
    return buf.getvalue()


def test_designs_crud_ownership_and_validation() -> None:
    app = create_app()
    client = TestClient(app)

    # Anonymous requests are rejected.
    assert client.get("/api/v1/designs").status_code == 401
    assert (
        client.post(
            "/api/v1/designs",
            json={"title": "Anon", "category": "Tops"},
        ).status_code
        == 401
    )
    assert client.delete("/api/v1/designs/nonexistent").status_code == 401

    user_a = _create_user_and_token()
    user_b = _create_user_and_token()
    headers_a = {"Authorization": f"Bearer {user_a['token']}"}
    headers_b = {"Authorization": f"Bearer {user_b['token']}"}

    # Upload a garment image for user A.
    upload_res = client.post(
        "/api/v1/garment-images",
        headers=headers_a,
        files={"file": ("swatch.png", _png_bytes(), "image/png")},
    )
    assert upload_res.status_code == 201, upload_res.text
    garment_id = upload_res.json()["id"]

    # Create a manual design without an image.
    res1 = client.post(
        "/api/v1/designs",
        headers=headers_a,
        json={
            "title": "Olive Linen Shirt",
            "category": "Tops",
            "colours": ["#6B705C", "#FFE8D6"],
            "fabric": "Linen",
            "fit": "Relaxed",
            "notes": "Mandarin collar with rolled cuffs.",
        },
    )
    assert res1.status_code == 201, res1.text
    d1 = res1.json()
    assert d1["title"] == "Olive Linen Shirt"
    assert d1["source"] == "manual"
    assert d1["image_url"] is None

    # Create a design linked to user A's garment image.
    res2 = client.post(
        "/api/v1/designs",
        headers=headers_a,
        json={
            "title": "Evening Silk Kurta",
            "category": "Formal",
            "colours": ["#1B4332"],
            "garment_image_id": garment_id,
        },
    )
    assert res2.status_code == 201, res2.text
    d2 = res2.json()
    assert d2["garment_image_id"] == garment_id
    assert d2["image_url"]

    # Validation: bad category, bad hex colour, foreign garment image.
    assert (
        client.post(
            "/api/v1/designs",
            headers=headers_a,
            json={"title": "Bad Cat", "category": "Spaceships"},
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/v1/designs",
            headers=headers_a,
            json={"title": "Bad Hex", "category": "Tops", "colours": ["red"]},
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/v1/designs",
            headers=headers_b,
            json={
                "title": "Stolen Image",
                "category": "Tops",
                "garment_image_id": garment_id,
            },
        ).status_code
        == 400  # same answer as an unknown picture, as for listings
    )

    # List returns only caller's designs.
    list_a = client.get("/api/v1/designs", headers=headers_a)
    assert list_a.status_code == 200
    assert {item["id"] for item in list_a.json()["items"]} == {d1["id"], d2["id"]}

    list_b = client.get("/api/v1/designs", headers=headers_b)
    assert list_b.status_code == 200
    assert list_b.json()["items"] == []

    # User B cannot delete user A's design.
    assert (
        client.delete(f"/api/v1/designs/{d1['id']}", headers=headers_b).status_code
        == 404
    )

    # User A deletes d1; d2 remains.
    del_res = client.delete(f"/api/v1/designs/{d1['id']}", headers=headers_a)
    assert del_res.status_code == 200
    assert del_res.json()["deleted"] is True

    list_a_after = client.get("/api/v1/designs", headers=headers_a)
    assert [item["id"] for item in list_a_after.json()["items"]] == [d2["id"]]
