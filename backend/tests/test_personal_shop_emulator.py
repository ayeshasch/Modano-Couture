"""The shop filtered by a member's palette, favourite colours and size."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from app.firebase import get_db
from app.main import create_app
from app.merch_catalog import build_merch_products
from app.palette_service import LIKED_COLOURS, lightness_gap, skin_colour, slider_from_l_star
from app.sample_catalog import build_sample_products
from tests.helpers import Member, error_code, needs_emulator


@pytest.fixture(scope="module")
def client() -> TestClient:
    for product in build_sample_products() + build_merch_products():
        get_db().collection("products").document(product["id"]).set(product)
    return TestClient(create_app())


@pytest.mark.parametrize("photo", ["#F1D3C2", "#C68F6D", "#8D5B3E", "#5C3A28", "#3E241B"])
def test_skin_colour_keeps_the_photo_until_corrected(photo: str) -> None:
    level = next(n for n in range(101) if skin_colour("uncertain", n, photo) == photo)
    lighter = skin_colour("uncertain", min(100, level + 10), photo)
    darker = skin_colour("uncertain", max(0, level - 10), photo)
    assert photo not in (lighter, darker) or level in (0, 100)
    assert lightness_gap(lighter, photo) < 8 and lightness_gap(darker, photo) < 8
    warm, cool = (int(skin_colour(u, level, photo)[5:], 16) for u in ("warm", "cool"))
    assert warm < cool  # A warmer tone has less blue.
    assert slider_from_l_star(20) == 0 and slider_from_l_star(80) == 100


@needs_emulator
def test_without_colours_everything_is_shown(client: TestClient) -> None:
    shop = Member(client).call("GET", "/products/for-you").json()
    assert shop["personal"]["has_colours"] is False
    assert shop["total"] == len(shop["items"]) and shop["others"] == []


@needs_emulator
def test_palette_filters_the_shop_and_keeps_variety(client: TestClient) -> None:
    member = Member(client)
    names = {}
    for tone in ("warm", "cool"):
        member.call("PUT", "/palette", json={"undertone": tone, "lightness": 50})
        shop = member.call("GET", "/products/for-you").json()
        names[tone] = {item["match"]["colour"] for item in shop["items"]}
        assert all(item["match"]["colour_reason"] == "suits" for item in shop["items"])
        assert shop["others"] and len(shop["items"]) + len(shop["others"]) <= shop["catalog_total"]
        assert not {i["id"] for i in shop["items"]} & {i["id"] for i in shop["others"]}
        assert shop["outfits"]
        ids = {item["id"] for item in shop["items"]}
        assert all(set(outfit["product_ids"]) <= ids for outfit in shop["outfits"])
    assert "Rust" in names["warm"] and "Rust" not in names["cool"]
    assert "Plum" in names["cool"] and "Plum" not in names["warm"]
    everything = member.call("GET", "/products/for-you", params={"my_colours": False}).json()
    assert everything["others"] == [] and everything["total"] > len(shop["items"])


@needs_emulator
def test_liked_colours_come_first_and_survive_a_reset(client: TestClient) -> None:
    member = Member(client)
    assert member.call("PUT", "/palette/liked", json={"colours": ["Beige-ish"]}).status_code == 422
    member.call("PUT", "/palette", json={"undertone": "cool", "lightness": 40})
    saved = member.call("PUT", "/palette/liked", json={"colours": ["Saffron", "Lilac"]}).json()
    assert saved["undertone"] == "cool" and saved["liked_colours"] == ["Saffron", "Lilac"]
    shop = member.call("GET", "/products/for-you").json()
    reasons = [item["match"]["colour_reason"] for item in shop["items"]]
    assert reasons[0] == "liked" and reasons == sorted(reasons)
    assert "Saffron" in {i["match"]["colour"] for i in shop["items"]}
    assert member.call("POST", "/palette/reset").json()["liked_colours"] == ["Saffron", "Lilac"]
    assert member.call("GET", "/palette").json()["source"] == "default"
    assert Member(client).call("GET", "/palette").json()["liked_colours"] == []
    assert len(saved["colour_choices"]) == len(LIKED_COLOURS)


@needs_emulator
def test_my_size_uses_measurements_with_the_other_filters(client: TestClient) -> None:
    member = Member(client)
    params = {"my_size": True, "category": "Tops", "max_price_minor": 700_000}
    assert member.call("GET", "/products/for-you", params=params).json()["total"] == 0
    member.allow_photos(chest_cm=94, waist_cm=76, hips_cm=100)
    shop = member.call("GET", "/products/for-you", params=params).json()
    assert shop["items"]
    for item in shop["items"]:
        assert item["match"]["your_size"] == "M" and "M" in item["sizes"]
        assert item["category"] == "Tops" and item["price_minor"] <= 700_000
    member.allow_photos(chest_cm=140, waist_cm=130, hips_cm=150)
    assert member.call("GET", "/products/for-you", params=params).json()["total"] == 0


@needs_emulator
def test_personal_shop_needs_sign_in(client: TestClient) -> None:
    response = client.get("/api/v1/products/for-you")
    assert response.status_code == 401 and error_code(response)
