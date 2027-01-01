from __future__ import annotations

import os
import uuid
from io import BytesIO
from urllib.parse import urlparse

import httpx
import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.firebase import get_db
from scripts.seed_catalog import seed_catalog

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


def _headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def _jpeg(colour: tuple[int, int, int]) -> bytes:
    image = Image.new("RGB", (48, 48), colour)
    buffer = BytesIO()
    image.save(buffer, format="JPEG", quality=90)
    return buffer.getvalue()


def _upload_image(
    client: TestClient, headers: dict[str, str], colour: tuple[int, int, int]
) -> dict:
    response = client.post(
        "/api/v1/garment-images",
        headers=headers,
        files={"file": ("garment.jpg", _jpeg(colour), "image/jpeg")},
    )
    assert response.status_code == 201, response.text
    return response.json()


def _payload(image_id: str, **overrides: object) -> dict:
    suffix = uuid.uuid4().hex[:8]
    data: dict[str, object] = {
        "name": f"Seller Linen Dress {suffix}",
        "description": "Handmade linen dress from my studio.",
        "category": "Dresses",
        "style_tags": ["Casual", "Formal"],
        "colours": [{"name": "Sage", "hex": "#9CAF88"}],
        "sizes": ["S", "M"],
        "price_minor": 749900,
        "stock": 4,
        "garment_image_id": image_id,
        "outlet": "Seller Studio Lahore",
        "location": "Lahore",
    }
    data.update(overrides)
    return data


@pytest.mark.skipif(
    os.getenv("RUN_EMULATOR_TESTS") != "1",
    reason="requires Firebase emulators and RUN_EMULATOR_TESTS=1",
)
def test_seller_product_create_validate_ownership_edit_archive_and_delete(
    client: TestClient,
) -> None:
    seed_catalog(reset=True)
    suffix = uuid.uuid4().hex[:8]
    seller_a = _sign_up(f"seller-a-{suffix}@example.com")
    seller_b = _sign_up(f"seller-b-{suffix}@example.com")
    headers_a = _headers(seller_a["idToken"])
    headers_b = _headers(seller_b["idToken"])

    image_a1 = _upload_image(client, headers_a, (120, 140, 170))
    image_a2 = _upload_image(client, headers_a, (170, 120, 140))
    image_b = _upload_image(client, headers_b, (140, 170, 120))

    # Anonymous access is rejected on every seller product route.
    base_payload = _payload(image_a1["id"])
    assert (
        client.get("/api/v1/seller/products").status_code == 401
    )
    assert client.post("/api/v1/seller/products", json=base_payload).status_code == 401
    assert client.get("/api/v1/seller/products/anything").status_code == 401
    assert (
        client.put("/api/v1/seller/products/anything", json=base_payload).status_code
        == 401
    )
    assert (
        client.post("/api/v1/seller/products/anything/archive").status_code == 401
    )

    # Server-side validation for price, stock, category, tags/sizes and image ownership.
    invalid_cases = [
        _payload(image_a1["id"], category="Shoes"),
        _payload(image_a1["id"], price_minor=0),
        _payload(image_a1["id"], price_minor=-100),
        _payload(image_a1["id"], price_minor=1_000_000_001),
        _payload(image_a1["id"], price_minor="not-a-number"),
        _payload(image_a1["id"], stock=-1),
        _payload(image_a1["id"], stock=10000),
        _payload(image_a1["id"], style_tags=["AvantGarde"]),
        _payload(image_a1["id"], sizes=[]),
        _payload(image_a1["id"], sizes=["XXL"]),
        _payload(image_a1["id"], colours=[{"name": "Sage", "hex": "green"}]),
        _payload(image_a1["id"], name="   "),
        _payload(image_a1["id"], sizes=["M", "   "]),
    ]
    for case in invalid_cases:
        response = client.post(
            "/api/v1/seller/products", headers=headers_a, json=case
        )
        assert response.status_code == 422, (case, response.text)
        assert response.json()["error"]["code"] == "validation_error"

    for bad_image_id in ("missing-image-id", image_b["id"]):
        response = client.post(
            "/api/v1/seller/products",
            headers=headers_a,
            json=_payload(bad_image_id),
        )
        assert response.status_code == 400, response.text
        assert response.json()["error"]["code"] == "invalid_garment_image"

    # Valid create returns a seller-owned active product with a signed image URL.
    create_payload = _payload(image_a1["id"])
    unique_name = str(create_payload["name"])
    created_response = client.post(
        "/api/v1/seller/products", headers=headers_a, json=create_payload
    )
    assert created_response.status_code == 201, created_response.text
    created = created_response.json()
    product_id = created["id"]
    assert product_id.startswith("seller-")
    assert created["status"] == "active"
    assert created["is_sample"] is False
    assert created["seller_id"] == seller_a["localId"]
    assert created["brand_id"] == f"seller-{seller_a['localId']}"
    assert created["seller_name"]
    assert created["price_minor"] == 749900
    assert created["stock"] == 4
    assert created["category"] == "Dresses"
    assert created["sizes"] == ["S", "M"]
    assert created["garment_image_id"] == image_a1["id"]
    assert created["description"] == "Handmade linen dress from my studio."
    assert f"/api/v1/media/garment-images/{image_a1['id']}" in created["image_url"]
    assert "signature=" in created["image_url"]
    signed = urlparse(created["image_url"])
    assert client.get(f"{signed.path}?{signed.query}").status_code == 200

    # Seller list/detail are owner-scoped; another seller sees nothing and cannot alter it.
    listed_a = client.get("/api/v1/seller/products", headers=headers_a)
    assert listed_a.status_code == 200
    assert product_id in [item["id"] for item in listed_a.json()["items"]]
    assert client.get(f"/api/v1/seller/products/{product_id}", headers=headers_a).json()[
        "id"
    ] == product_id
    assert client.get("/api/v1/seller/products", headers=headers_b).json()["items"] == []
    assert (
        client.get(f"/api/v1/seller/products/{product_id}", headers=headers_b).status_code
        == 404
    )
    foreign_update = client.put(
        f"/api/v1/seller/products/{product_id}",
        headers=headers_b,
        json=_payload(image_b["id"], name="Hijacked Product"),
    )
    assert foreign_update.status_code == 404
    assert foreign_update.json()["error"]["code"] == "not_found"
    assert (
        client.post(
            f"/api/v1/seller/products/{product_id}/archive", headers=headers_b
        ).status_code
        == 404
    )
    still_original = client.get(
        f"/api/v1/seller/products/{product_id}", headers=headers_a
    ).json()
    assert still_original["name"] == unique_name
    assert still_original["status"] == "active"

    # Seller-owned writes cannot mutate built-in sample products.
    protected_update = client.put(
        "/api/v1/seller/products/sample-001",
        headers=headers_a,
        json=_payload(image_a1["id"], name="Changed Sample"),
    )
    assert protected_update.status_code == 404
    assert (
        client.post(
            "/api/v1/seller/products/sample-001/archive", headers=headers_a
        ).status_code
        == 404
    )
    sample = client.get("/api/v1/products/sample-001")
    assert sample.status_code == 200
    assert sample.json()["name"] != "Changed Sample"

    # Creating/updating with a foreign image is rejected and leaves data unchanged.
    foreign_image_update = client.put(
        f"/api/v1/seller/products/{product_id}",
        headers=headers_a,
        json=_payload(image_b["id"], name="Should Not Save"),
    )
    assert foreign_image_update.status_code == 400
    assert foreign_image_update.json()["error"]["code"] == "invalid_garment_image"
    assert (
        client.get(f"/api/v1/seller/products/{product_id}", headers=headers_a).json()[
            "name"
        ]
        == unique_name
    )

    # Active seller product appears in the public catalog, detail and facets.
    catalog = client.get("/api/v1/products", params={"q": unique_name})
    assert catalog.status_code == 200
    catalog_body = catalog.json()
    assert catalog_body["total"] == 1
    assert catalog_body["items"][0]["id"] == product_id
    assert catalog_body["items"][0]["is_sample"] is False
    assert catalog_body["items"][0]["seller_id"] == seller_a["localId"]
    assert catalog_body["is_sample_catalog"] is False
    facet_ids = [brand["id"] for brand in catalog_body["facets"]["brands"]]
    assert f"seller-{seller_a['localId']}" in facet_ids
    assert "Dresses" in catalog_body["facets"]["categories"]
    assert "Seller Studio Lahore" in catalog_body["facets"]["outlets"]
    detail = client.get(f"/api/v1/products/{product_id}")
    assert detail.status_code == 200
    assert detail.json()["id"] == product_id
    # The signed part of the link changes every second, the picture does not.
    assert (
        detail.json()["image_url"].split("?")[0]
        == catalog_body["items"][0]["image_url"].split("?")[0]
    )

    # Image referenced by a product cannot be deleted until the product image changes.
    blocked_delete = client.delete(
        f"/api/v1/garment-images/{image_a1['id']}", headers=headers_a
    )
    assert blocked_delete.status_code == 409
    assert blocked_delete.json()["error"]["code"] == "image_in_use"
    assert (
        get_db().collection("garment_images").document(image_a1["id"]).get().exists
    )

    # Owner edit persists; switching image releases the old image for deletion.
    updated_name = f"Edited Linen Co-ord {suffix}"
    edit_payload = _payload(
        image_a2["id"],
        name=updated_name,
        category="Co-ords",
        style_tags=["Couture"],
        sizes=["M", "L"],
        colours=[{"name": "Terracotta", "hex": "#B85C38"}],
        price_minor=699900,
        stock=9,
    )
    updated_response = client.put(
        f"/api/v1/seller/products/{product_id}", headers=headers_a, json=edit_payload
    )
    assert updated_response.status_code == 200, updated_response.text
    updated = updated_response.json()
    assert updated["name"] == updated_name
    assert updated["category"] == "Co-ords"
    assert updated["price_minor"] == 699900
    assert updated["stock"] == 9
    assert updated["sizes"] == ["M", "L"]
    assert updated["garment_image_id"] == image_a2["id"]
    assert f"/api/v1/media/garment-images/{image_a2['id']}" in updated["image_url"]
    after_edit = client.get(
        f"/api/v1/seller/products/{product_id}", headers=headers_a
    ).json()
    assert after_edit["name"] == updated_name
    assert after_edit["price_minor"] == 699900

    released = client.delete(
        f"/api/v1/garment-images/{image_a1['id']}", headers=headers_a
    )
    assert released.status_code == 200
    assert not get_db().collection("garment_images").document(image_a1["id"]).get().exists

    # Archive hides the product from public browse/detail/facets; owner list keeps it.
    archived_response = client.post(
        f"/api/v1/seller/products/{product_id}/archive", headers=headers_a
    )
    assert archived_response.status_code == 200
    archived = archived_response.json()
    assert archived["status"] == "archived"
    assert archived["archived_at"] is not None
    repeat_archive = client.post(
        f"/api/v1/seller/products/{product_id}/archive", headers=headers_a
    )
    assert repeat_archive.status_code == 200
    assert repeat_archive.json()["status"] == "archived"
    assert client.get("/api/v1/products", params={"q": updated_name}).json()[
        "total"
    ] == 0
    assert client.get(f"/api/v1/products/{product_id}").status_code == 404
    owner_list = client.get("/api/v1/seller/products", headers=headers_a).json()[
        "items"
    ]
    assert any(
        item["id"] == product_id and item["status"] == "archived" for item in owner_list
    )
    archived_edit = client.put(
        f"/api/v1/seller/products/{product_id}",
        headers=headers_a,
        json=_payload(image_a2["id"], name="Edit After Archive"),
    )
    assert archived_edit.status_code == 409
    assert archived_edit.json()["error"]["code"] == "product_archived"
    assert client.get("/api/v1/products", params={"q": updated_name}).json()[
        "total"
    ] == 0
    public_brands = [
        brand["id"]
        for brand in client.get("/api/v1/products").json()["facets"]["brands"]
    ]
    assert f"seller-{seller_a['localId']}" not in public_brands

    # Account deletion removes seller products and remaining garment images for that user only.
    deleted = client.delete("/api/v1/account", headers=headers_a)
    assert deleted.status_code == 200
    deletion = deleted.json()
    assert deletion["products_deleted"] == 1
    assert deletion["garment_images_deleted"] == 1
    assert deletion["blobs_deleted"] >= 1
    assert not get_db().collection("products").document(product_id).get().exists
    assert not get_db().collection("garment_images").document(image_a2["id"]).get().exists
    assert client.get("/api/v1/seller/products", headers=headers_a).status_code == 401
    assert client.get("/api/v1/seller/products", headers=headers_b).json()["items"] == []
    assert get_db().collection("garment_images").document(image_b["id"]).get().exists
    still_public_b = client.get("/api/v1/products", params={"q": unique_name}).json()
    assert still_public_b["total"] == 0
    cleanup_b = client.delete("/api/v1/account", headers=headers_b)
    assert cleanup_b.status_code == 200
    assert cleanup_b.json()["garment_images_deleted"] == 1
    assert cleanup_b.json()["products_deleted"] == 0
