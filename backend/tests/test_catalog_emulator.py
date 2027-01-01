from __future__ import annotations

import os

import pytest
from fastapi.testclient import TestClient

from scripts.seed_catalog import seed_catalog

pytestmark = pytest.mark.integration


@pytest.mark.skipif(
    os.getenv("RUN_EMULATOR_TESTS") != "1",
    reason="requires Firebase emulators and RUN_EMULATOR_TESTS=1",
)
def test_catalog_seed_browse_search_filter_and_detail(client: TestClient) -> None:
    seeded = seed_catalog(reset=True)
    assert seeded >= 50
    # Deterministic IDs make reseeding idempotent rather than duplicating rows.
    assert seed_catalog(reset=False) == seeded

    response = client.get("/api/v1/products")
    assert response.status_code == 200
    body = response.json()
    assert body["catalog_total"] == seeded
    assert body["total"] == seeded
    assert len(body["items"]) == seeded
    assert body["is_sample_catalog"] is True
    # Five sample brands plus Modano's own merch.
    assert len(body["facets"]["brands"]) == 6
    assert len(body["facets"]["categories"]) == 9
    assert body["facets"]["max_price_minor"] == max(
        item["price_minor"] for item in body["items"]
    )
    for item in body["items"]:
        assert item["is_sample"] is True
        if item.get("is_exclusive"):
            assert item["brand_id"] == "modano-exclusive"
            assert "nothing is shipped" in item["sample_notice"].lower()
        else:
            assert "Sample Atelier" in item["brand"]
            assert "not live brand inventory" in item["sample_notice"].lower()
        assert isinstance(item["price_minor"], int) and item["price_minor"] > 0
        assert item["currency"] == "PKR"
        assert item["sizes"]
        assert isinstance(item["stock"], int) and item["stock"] >= 0
        assert item["image_url"].startswith("/sample-products/")
        assert item["seller_name"] == item["brand"]
    assert [item["id"] for item in body["items"]] == sorted(
        item["id"] for item in body["items"]
    )

    repeat = client.get("/api/v1/products").json()
    assert [item["id"] for item in repeat["items"]] == [
        item["id"] for item in body["items"]
    ]

    # Search is case-insensitive, multi-term and matches across fields.
    search = client.get("/api/v1/products", params={"q": "OLIVE linen"}).json()
    assert search["total"] > 0
    assert all(item["is_sample"] is True for item in search["items"])
    names = [item["name"].lower() for item in search["items"]]
    assert all("olive" in name and "linen" in name for name in names)

    # Category, style, colour, size, brand, outlet and location filters combine.
    knitwear = client.get("/api/v1/products", params={"category": "Knitwear"}).json()
    assert knitwear["total"] == 14
    assert all(item["category"] == "Knitwear" for item in knitwear["items"])

    brand_id = next(
        item["brand_id"] for item in body["items"] if item["name"] == "Sage Wool Overcoat"
    )
    combined = client.get(
        "/api/v1/products",
        params={
            "category": "Outerwear",
            "style": "Formal",
            "colour": "sage",
            "size": "m",
            "brand_id": brand_id,
        },
    ).json()
    assert combined["total"] >= 1
    for item in combined["items"]:
        assert item["category"] == "Outerwear"
        assert "Formal" in item["style_tags"]
        assert any(colour["name"].lower() == "sage" for colour in item["colours"])
        assert "M" in item["sizes"]
        assert item["brand_id"] == brand_id

    outlet_item = body["items"][0]
    outlet_filtered = client.get(
        "/api/v1/products",
        params={
            "outlet": outlet_item["outlet"],
            "location": outlet_item["location"],
        },
    ).json()
    assert outlet_filtered["total"] >= 1
    assert all(
        item["outlet"] == outlet_item["outlet"]
        and item["location"] == outlet_item["location"]
        for item in outlet_filtered["items"]
    )

    # Price bounds are inclusive integer minor units.
    cheapest = min(body["items"], key=lambda item: item["price_minor"])
    exact = client.get(
        "/api/v1/products",
        params={
            "min_price_minor": cheapest["price_minor"],
            "max_price_minor": cheapest["price_minor"],
        },
    ).json()
    assert cheapest["id"] in [item["id"] for item in exact["items"]]
    assert all(
        item["price_minor"] == cheapest["price_minor"] for item in exact["items"]
    )
    capped = client.get(
        "/api/v1/products", params={"max_price_minor": cheapest["price_minor"]}
    ).json()
    assert capped["total"] == exact["total"]
    inverted = client.get(
        "/api/v1/products",
        params={
            "min_price_minor": 500_000,
            "max_price_minor": 100_000,
        },
    )
    assert inverted.status_code == 422
    assert inverted.json()["error"]["code"] == "validation_error"

    # No-match queries keep facets for recovery and report zero totals.
    empty = client.get("/api/v1/products", params={"q": "no-such-garment-xyz"}).json()
    assert empty["items"] == []
    assert empty["total"] == 0
    assert empty["catalog_total"] == seeded
    assert empty["is_sample_catalog"] is True
    assert empty["facets"]["categories"]

    # Pagination slices the deterministic order.
    page = client.get("/api/v1/products", params={"limit": 5, "offset": 5}).json()
    assert [item["id"] for item in page["items"]] == [
        item["id"] for item in body["items"][5:10]
    ]
    assert page["total"] == seeded

    # Public detail read and missing product error envelope.
    detail = client.get("/api/v1/products/sample-001")
    assert detail.status_code == 200
    assert detail.json() == next(i for i in body["items"] if i["id"] == "sample-001")
    missing = client.get("/api/v1/products/sample-does-not-exist")
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "not_found"

    # Seeding twice with reset leaves exactly the deterministic sample set.
    assert seed_catalog(reset=True) == seeded
    assert client.get("/api/v1/products").json()["catalog_total"] == seeded
