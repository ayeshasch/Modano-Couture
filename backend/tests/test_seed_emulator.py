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

    # Taking a piece off sale frees its picture, so the drawn one is gone.
    coat = next(item for item in listings if item["title"] == "Charcoal Wool Coat")
    assert coat["garment_image_id"] == coat["image_url"] == ""
    kept = {item["id"] for item in seller.call("GET", "/garment-images").json()["items"]}
    assert old["garment_image_id"] not in kept

    # A sold picture leaves the wardrobe but the buyer's listing still shows it.
    sold = active[0]
    ref = get_db().collection("thrift_listings").document(sold["id"])
    ref.update({"status": "sold", "stock": 0})
    image = sold["garment_image_id"]
    assert seller.call("DELETE", f"/garment-images/{image}").json()["deleted"] is True
    kept = {item["id"] for item in seller.call("GET", "/garment-images").json()["items"]}
    assert image not in kept
    shown = client.get(f"/api/v1/thrift/{sold['id']}").json()["image_url"]
    assert client.get(shown).status_code == 200

    member = Member(client)
    own, placeholder = member.upload("/garment-images"), member.upload("/garment-images")
    get_db().collection("garment_images").document(placeholder).update({"sample_id": "knit"})
    for _ in range(2):
        _seed_wardrobe(client, member.headers)
    ids = [item["id"] for item in member.call("GET", "/garment-images").json()["items"]]
    assert own in ids and placeholder not in ids and len(ids) == 5
