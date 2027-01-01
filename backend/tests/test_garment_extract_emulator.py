"""Clothes separated from the person wearing them, and the paid call behind it."""

from __future__ import annotations

from io import BytesIO

import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.ai import spend_guard
from app.config import get_settings
from app.main import create_app
from tests.helpers import Member, error_code, needs_emulator
from tests.test_ai_emulator import live  # noqa: F401 - a fixture

pytestmark = needs_emulator


def _piece(member: Member, title: str = "") -> str:
    buffer = BytesIO()
    Image.new("RGB", (120, 160), (120, 20, 40)).save(buffer, format="PNG")
    made = member.call(
        "POST",
        "/garment-images",
        files={"file": ("worn.png", buffer.getvalue(), "image/png")},
        data={"title": title},
    )
    assert made.status_code == 201, made.text
    return made.json()["id"]


def _colour(client: TestClient, url: str) -> tuple[int, ...]:
    return Image.open(BytesIO(client.get(url).content)).convert("RGB").getpixel((5, 5))


def test_without_live_ai_the_photo_stays_and_the_member_is_told() -> None:
    member = Member(TestClient(create_app()))
    piece = _piece(member)
    refused = member.call("POST", f"/garment-images/{piece}/separate")
    assert refused.status_code == 503 and error_code(refused) == "ai_not_live"
    kept = member.call("GET", "/garment-images").json()["items"]
    assert [item["id"] for item in kept] == [piece] and not kept[0]["is_separated"]


def test_clothes_are_separated_once_named_and_can_be_undone(live: list) -> None:  # noqa: F811
    client = TestClient(create_app())
    member, stranger = Member(client), Member(client)
    piece = _piece(member, "Burgundy saree")
    path = f"/garment-images/{piece}/separate"
    assert stranger.call("POST", path).status_code == 404
    assert live == []

    clean = member.call("POST", path).json()
    assert clean["is_separated"] and clean["id"] == piece
    assert _colour(client, clean["url"]) == (1, 2, 3)
    photo, prompt = live[0]["contents"]
    assert photo.inline_data.data and "'Burgundy saree'" in prompt and "no person" in prompt
    member.call("POST", path)
    assert len(live) == 1  # never paid for twice

    assert stranger.call("DELETE", path).status_code == 404
    back = member.call("DELETE", path).json()
    assert not back["is_separated"]
    assert _colour(client, back["url"]) == (120, 20, 40)

    member.call("POST", path)
    assert member.call("DELETE", f"/garment-images/{piece}").status_code == 200
    from app.firebase import get_bucket

    assert list(get_bucket().list_blobs(prefix=f"users/{member.uid}/garments/")) == []


def test_tryon_follows_the_separated_picture(live: list) -> None:  # noqa: F811
    client = TestClient(create_app())
    member = Member(client)
    member.allow_photos()
    photo, piece = member.upload("/photos"), _piece(member, "Red coat")
    body = {
        "photo_id": photo,
        "garment_source": "wardrobe",
        "garment_id": piece,
        "adult_confirmed": True,
    }
    first = member.call("POST", "/tryon", json=body).json()
    assert "lift the item off them" in live[0]["contents"][-1]
    assert "only the one meant by 'Red coat'" in live[0]["contents"][-1]
    assert member.call("POST", "/tryon", json=body).json()["id"] == first["id"]
    member.call("POST", f"/garment-images/{piece}/separate")
    assert member.call("POST", "/tryon", json=body).json()["id"] != first["id"]


def test_a_failed_or_listed_picture_is_left_alone(
    live: list,  # noqa: F811
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    member = Member(TestClient(create_app()))
    listing = {
        "title": "Red coat",
        "category": "Outerwear",
        "condition": "good",
        "size": "M",
        "price_minor": 100000,
    }
    clean, plain = _piece(member), _piece(member)
    member.call("POST", f"/garment-images/{clean}/separate")
    for piece, by_ai in ((clean, True), (plain, False)):
        made = member.call(
            "POST", "/seller/thrift-listings", json={**listing, "garment_image_id": piece}
        )
        assert made.status_code == 201, made.text
        assert made.json()["picture_by_ai"] is by_ai
    for method, piece in (("DELETE", clean), ("POST", plain)):
        refused = member.call(method, f"/garment-images/{piece}/separate")
        assert error_code(refused) == "image_in_use"
    assert len(live) == 1

    another = _piece(member)
    monkeypatch.setattr(get_settings(), "gemini_spend_cap_usd", spend_guard.spent_usd())
    assert member.call("POST", f"/garment-images/{another}/separate").status_code >= 400
    assert len(live) == 1
    items = member.call("GET", "/garment-images").json()["items"]
    assert not next(item for item in items if item["id"] == another)["is_separated"]
