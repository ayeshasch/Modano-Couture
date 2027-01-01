"""Starting the demo again replaces the earlier placeholder clothes, and nothing else."""

from __future__ import annotations

from fastapi.testclient import TestClient

from app.firebase import get_db
from app.main import create_app
from scripts.seed_demo import THRIFT, _seed_thrift, _seed_wardrobe
from tests.helpers import Member, needs_emulator

pytestmark = needs_emulator


def test_placeholders_are_replaced_and_own_pieces_stay() -> None:
    client = TestClient(create_app())
    seller = Member(client)
    old = {
        "title": "Charcoal Wool Coat",
        "category": "Outerwear",
        "condition": "good",
        "size": "L",
        "price_minor": 680000,
        "garment_image_id": seller.upload("/garment-images"),
    }
    seller.call("POST", "/seller/thrift-listings", json=old)
    for _ in range(2):
        _seed_thrift(client, seller.headers)
    listings = seller.call("GET", "/seller/thrift-listings").json()["items"]
    active = [item for item in listings if item["status"] == "active"]
    assert sorted(item["title"] for item in active) == sorted(row[1] for row in THRIFT)
    assert all(item["moderation_status"] == "approved" for item in active)

    member = Member(client)
    own, placeholder = member.upload("/garment-images"), member.upload("/garment-images")
    get_db().collection("garment_images").document(placeholder).update({"sample_id": "knit"})
    for _ in range(2):
        _seed_wardrobe(client, member.headers)
    ids = [item["id"] for item in member.call("GET", "/garment-images").json()["items"]]
    assert own in ids and placeholder not in ids and len(ids) == 5
