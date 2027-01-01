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


def _token() -> str:
    """Letters only: a long run of digits is held back as a phone number."""
    return uuid.uuid4().hex.translate(str.maketrans("0123456789", "ghijklmnop"))


def _payload(image_id: str, token: str, **overrides: object) -> dict:
    data: dict[str, object] = {
        "title": f"Pre-loved Linen Shirt {token}",
        "description": "Worn twice, clean and ready for a new home.",
        "category": "Tops",
        "condition": "like_new",
        "size": "M",
        "style_tags": ["Casual"],
        "price_minor": 320000,
        "stock": 1,
        "garment_image_id": image_id,
    }
    data.update(overrides)
    return data


def test_the_sellers_rating_is_kept_and_checked(client: TestClient) -> None:
    headers = _headers(_sign_up(f"rate-{_token()}@example.com")["idToken"])
    image_id = _upload_image(client, headers, (90, 110, 90))["id"]
    ratings = {"fabric": 5, "colour": 4, "stitching": 3}
    listing = _create(client, headers, _payload(image_id, _token(), ratings=ratings))
    shown = client.get(f"/api/v1/thrift/{listing['id']}", headers=headers).json()
    assert shown["ratings"] == ratings
    unrated = _create(client, headers, _payload(image_id, _token()))
    assert unrated["ratings"] is None
    wrong = _payload(image_id, "x", ratings={**ratings, "colour": 6})
    refused = client.post("/api/v1/seller/thrift-listings", headers=headers, json=wrong)
    assert refused.status_code == 422


def _create(
    client: TestClient, headers: dict[str, str], payload: dict
) -> dict:
    response = client.post(
        "/api/v1/seller/thrift-listings", headers=headers, json=payload
    )
    assert response.status_code == 201, response.text
    return response.json()


def _ledger_counts() -> dict[str, int]:
    db = get_db()
    names = {"ledger_entries", "wallets", "wallet_accounts", "orders"}
    counts: dict[str, int] = {}
    for name in names:
        counts[name] = len(list(db.collection(name).limit(5).stream()))
    return counts


@pytest.mark.skipif(
    os.getenv("RUN_EMULATOR_TESTS") != "1",
    reason="requires Firebase emulators and RUN_EMULATOR_TESTS=1",
)
def test_thrift_listing_crud_moderation_visibility_and_sale_guards(
    client: TestClient,
) -> None:
    seed_catalog(reset=True)
    suffix = _token()[:8]
    seller_a = _sign_up(f"thrift-a-{suffix}@example.com")
    seller_b = _sign_up(f"thrift-b-{suffix}@example.com")
    headers_a = _headers(seller_a["idToken"])
    headers_b = _headers(seller_b["idToken"])

    image_a1 = _upload_image(client, headers_a, (120, 140, 170))
    image_a2 = _upload_image(client, headers_a, (170, 120, 140))
    image_b = _upload_image(client, headers_b, (140, 170, 120))

    ledger_before = _ledger_counts()

    # Anonymous access is rejected on every owner route; public browse is open.
    token = _token()[:8]
    sample_payload = _payload(image_a1["id"], token)
    assert client.get("/api/v1/seller/thrift-listings").status_code == 401
    assert (
        client.post("/api/v1/seller/thrift-listings", json=sample_payload).status_code
        == 401
    )
    assert client.get("/api/v1/seller/thrift-listings/anything").status_code == 401
    assert (
        client.put(
            "/api/v1/seller/thrift-listings/anything", json=sample_payload
        ).status_code
        == 401
    )
    assert (
        client.post("/api/v1/seller/thrift-listings/anything/archive").status_code == 401
    )
    public_empty = client.get("/api/v1/thrift")
    assert public_empty.status_code == 200
    assert set(public_empty.json()) == {"items", "total", "facets"}

    # Server-side validation for listing fields and image ownership.
    invalid_cases = [
        _payload(image_a1["id"], token, category="Shoes"),
        _payload(image_a1["id"], token, condition="worn"),
        _payload(image_a1["id"], token, size="XXL"),
        _payload(image_a1["id"], token, style_tags=["AvantGarde"]),
        _payload(image_a1["id"], token, style_tags=["Casual", "  "]),
        _payload(image_a1["id"], token, price_minor=0),
        _payload(image_a1["id"], token, price_minor=-100),
        _payload(image_a1["id"], token, price_minor=1_000_000_001),
        _payload(image_a1["id"], token, price_minor="not-a-number"),
        _payload(image_a1["id"], token, stock=2),
        _payload(image_a1["id"], token, stock=-1),
        _payload(image_a1["id"], token, title="ab"),
        _payload(image_a1["id"], token, title="   "),
        _payload(image_a1["id"], token, garment_image_id=""),
    ]
    for case in invalid_cases:
        response = client.post(
            "/api/v1/seller/thrift-listings", headers=headers_a, json=case
        )
        assert response.status_code == 422, (case, response.text)
        assert response.json()["error"]["code"] == "validation_error"

    for bad_image in ("missing-image-id", image_b["id"]):
        response = client.post(
            "/api/v1/seller/thrift-listings",
            headers=headers_a,
            json=_payload(bad_image, token),
        )
        assert response.status_code == 400, response.text
        assert response.json()["error"]["code"] == "invalid_garment_image"

    # Owner creates an approved listing; second user can browse it publicly.
    title = f"Pre-loved Linen Shirt {token}"
    created = _create(client, headers_a, _payload(image_a1["id"], token))
    listing_id = created["id"]
    assert listing_id.startswith("thrift-")
    assert created["title"] == title
    assert created["status"] == "active"
    assert created["stock"] == 1
    assert created["price_minor"] == 320000
    assert created["currency"] == "PKR"
    assert created["condition"] == "like_new"
    assert created["size"] == "M"
    assert created["seller_id"] == seller_a["localId"]
    assert created["seller_name"]
    assert created["moderation_status"] == "approved"
    assert created["moderation_reason"] == ""
    assert created["sold_at"] is None
    assert created["archived_at"] is None
    assert f"/api/v1/media/garment-images/{image_a1['id']}" in created["image_url"]
    signed = urlparse(created["image_url"])
    assert client.get(f"{signed.path}?{signed.query}").status_code == 200

    public_browse = client.get("/api/v1/thrift", params={"q": token})
    assert public_browse.status_code == 200
    body = public_browse.json()
    assert body["total"] == 1
    assert body["items"][0]["id"] == listing_id
    assert "owner_uid" not in body["items"][0]
    second_user_detail = client.get(
        f"/api/v1/thrift/{listing_id}", headers=headers_b
    )
    assert second_user_detail.status_code == 200
    assert second_user_detail.json()["title"] == title

    owner_list = client.get("/api/v1/seller/thrift-listings", headers=headers_a)
    assert owner_list.status_code == 200
    assert listing_id in [item["id"] for item in owner_list.json()["items"]]
    assert client.get(
        f"/api/v1/seller/thrift-listings/{listing_id}", headers=headers_a
    ).json()["status"] == "active"

    # Second user cannot read, edit or archive another seller's listing.
    assert client.get("/api/v1/seller/thrift-listings", headers=headers_b).json()[
        "items"
    ] == []
    assert (
        client.get(
            f"/api/v1/seller/thrift-listings/{listing_id}", headers=headers_b
        ).status_code
        == 404
    )
    foreign_update = client.put(
        f"/api/v1/seller/thrift-listings/{listing_id}",
        headers=headers_b,
        json=_payload(image_b["id"], token, title=f"Hijacked {token}"),
    )
    assert foreign_update.status_code == 404
    assert foreign_update.json()["error"]["code"] == "not_found"
    assert (
        client.post(
            f"/api/v1/seller/thrift-listings/{listing_id}/archive",
            headers=headers_b,
        ).status_code
        == 404
    )
    unchanged = client.get(f"/api/v1/thrift/{listing_id}").json()
    assert unchanged["title"] == title
    assert unchanged["price_minor"] == 320000
    assert unchanged["status"] == "active"

    # Attached garment image cannot be deleted until the listing image changes.
    blocked_delete = client.delete(
        f"/api/v1/garment-images/{image_a1['id']}", headers=headers_a
    )
    assert blocked_delete.status_code == 409
    assert blocked_delete.json()["error"]["code"] == "image_in_use"

    # Owner edit persists, re-runs moderation and releases the old image.
    edited_title = f"Reloved Linen Shirt {token}"
    updated_response = client.put(
        f"/api/v1/seller/thrift-listings/{listing_id}",
        headers=headers_a,
        json=_payload(
            image_a2["id"],
            token,
            title=edited_title,
            description="Dry-cleaned and freshly pressed.",
            category="Dresses",
            condition="good",
            size="L",
            style_tags=["Formal", "Couture"],
            price_minor=299900,
            stock=1,
        ),
    )
    assert updated_response.status_code == 200, updated_response.text
    updated = updated_response.json()
    assert updated["title"] == edited_title
    assert updated["category"] == "Dresses"
    assert updated["condition"] == "good"
    assert updated["size"] == "L"
    assert updated["style_tags"] == ["Formal", "Couture"]
    assert updated["price_minor"] == 299900
    assert updated["moderation_status"] == "approved"
    assert f"/api/v1/media/garment-images/{image_a2['id']}" in updated["image_url"]
    public_after_edit = client.get("/api/v1/thrift", params={"q": token}).json()
    assert public_after_edit["total"] == 1
    assert public_after_edit["items"][0]["title"] == edited_title
    assert public_after_edit["items"][0]["price_minor"] == 299900
    released = client.delete(
        f"/api/v1/garment-images/{image_a1['id']}", headers=headers_a
    )
    assert released.status_code == 200

    # Deterministic moderation: contact details held as pending, prohibited rejected.
    pending_token = f"pend{_token()[:7]}"
    pending = _create(
        client,
        headers_a,
        _payload(
            image_a2["id"],
            pending_token,
            title=f"Silk Scarf {pending_token}",
            description="Message me on WhatsApp +92 300 1234567 for details.",
        ),
    )
    assert pending["moderation_status"] == "pending"
    assert "review" in pending["moderation_reason"].lower()
    assert client.get("/api/v1/thrift", params={"q": pending_token}).json()[
        "total"
    ] == 0
    assert client.get(f"/api/v1/thrift/{pending['id']}").status_code == 404
    assert pending["id"] in [
        item["id"]
        for item in client.get(
            "/api/v1/seller/thrift-listings", headers=headers_a
        ).json()["items"]
    ]
    cleaned = client.put(
        f"/api/v1/seller/thrift-listings/{pending['id']}",
        headers=headers_a,
        json=_payload(
            image_a2["id"],
            pending_token,
            title=f"Silk Scarf {pending_token}",
            description="Clean silk scarf with no marks.",
        ),
    )
    assert cleaned.status_code == 200
    assert cleaned.json()["moderation_status"] == "approved"
    assert client.get("/api/v1/thrift", params={"q": pending_token}).json()[
        "total"
    ] == 1

    rejected_token = f"rej{_token()[:7]}"
    rejected = _create(
        client,
        headers_a,
        _payload(
            image_a2["id"],
            rejected_token,
            title=f"Replica Designer Tote {rejected_token}",
        ),
    )
    assert rejected["moderation_status"] == "rejected"
    assert "prohibited" in rejected["moderation_reason"].lower()
    assert client.get("/api/v1/thrift", params={"q": rejected_token}).json()[
        "total"
    ] == 0
    assert client.get(f"/api/v1/thrift/{rejected['id']}").status_code == 404
    fixed = client.put(
        f"/api/v1/seller/thrift-listings/{rejected['id']}",
        headers=headers_a,
        json=_payload(image_a2["id"], rejected_token, title=f"Canvas Tote {rejected_token}"),
    )
    assert fixed.status_code == 200
    assert fixed.json()["moderation_status"] == "approved"

    # Public filters, inclusive price bounds, pagination and empty-facet behaviour.
    filter_token = _token()[:8]
    listing_one = _create(
        client,
        headers_a,
        _payload(
            image_a2["id"],
            filter_token,
            title=f"Emerald Wool Coat {filter_token}",
            category="Outerwear",
            condition="like_new",
            size="M",
            style_tags=["Formal"],
            price_minor=500000,
        ),
    )
    listing_two = _create(
        client,
        headers_b,
        _payload(
            image_b["id"],
            filter_token,
            title=f"Ruby Silk Dress {filter_token}",
            category="Dresses",
            condition="good",
            size="S",
            style_tags=["Couture"],
            price_minor=750000,
        ),
    )
    assert client.get("/api/v1/thrift", params={"q": filter_token}).json()[
        "total"
    ] == 2
    assert client.get(
        "/api/v1/thrift", params={"q": filter_token.upper()}
    ).json()["total"] == 2
    assert [
        item["id"]
        for item in client.get(
            "/api/v1/thrift",
            params={
                "q": filter_token,
                "category": "Outerwear",
                "condition": "like_new",
                "size": "M",
                "style": "Formal",
            },
        ).json()["items"]
    ] == [listing_one["id"]]
    assert [
        item["id"]
        for item in client.get(
            "/api/v1/thrift",
            params={
                "q": filter_token,
                "min_price_minor": 750000,
                "max_price_minor": 750000,
            },
        ).json()["items"]
    ] == [listing_two["id"]]
    assert client.get(
        "/api/v1/thrift",
        params={"q": filter_token, "min_price_minor": 600000},
    ).json()["total"] == 1
    assert client.get(
        "/api/v1/thrift",
        params={"q": filter_token, "max_price_minor": 499999},
    ).json()["total"] == 0
    inverted = client.get(
        "/api/v1/thrift",
        params={"min_price_minor": 900000, "max_price_minor": 100000},
    )
    assert inverted.status_code == 422
    assert inverted.json()["error"]["code"] == "validation_error"
    page_one = client.get(
        "/api/v1/thrift", params={"q": filter_token, "limit": 1, "offset": 0}
    ).json()
    page_two = client.get(
        "/api/v1/thrift", params={"q": filter_token, "limit": 1, "offset": 1}
    ).json()
    assert page_one["total"] == page_two["total"] == 2
    assert len(page_one["items"]) == len(page_two["items"]) == 1
    assert page_one["items"][0]["id"] != page_two["items"][0]["id"]
    empty = client.get(
        "/api/v1/thrift", params={"q": f"nomatch-{filter_token}"}
    ).json()
    assert empty["total"] == 0
    assert "Outerwear" in empty["facets"]["categories"]
    assert "Dresses" in empty["facets"]["categories"]
    assert "like_new" in empty["facets"]["conditions"]
    assert "M" in empty["facets"]["sizes"]
    assert "Formal" in empty["facets"]["styles"]
    assert empty["facets"]["max_price_minor"] >= 750000

    # Marking sold sets status sold and hides it from browse; no restock or archive.
    sold_response = client.put(
        f"/api/v1/seller/thrift-listings/{listing_id}",
        headers=headers_a,
        json=_payload(
            image_a2["id"],
            token,
            title=edited_title,
            category="Dresses",
            condition="good",
            size="L",
            style_tags=["Formal", "Couture"],
            price_minor=299900,
            stock=0,
        ),
    )
    assert sold_response.status_code == 200, sold_response.text
    sold = sold_response.json()
    assert sold["status"] == "sold"
    assert sold["stock"] == 0
    assert sold["sold_at"] is not None
    assert client.get("/api/v1/thrift", params={"q": token}).json()["total"] == 0
    sold_detail = client.get(f"/api/v1/thrift/{listing_id}")
    assert sold_detail.status_code == 200
    assert sold_detail.json()["status"] == "sold"
    restock = client.put(
        f"/api/v1/seller/thrift-listings/{listing_id}",
        headers=headers_a,
        json=_payload(image_a2["id"], token, title=edited_title, stock=1),
    )
    assert restock.status_code == 409
    assert restock.json()["error"]["code"] == "listing_sold"
    still_sold = client.get(
        f"/api/v1/seller/thrift-listings/{listing_id}", headers=headers_a
    ).json()
    assert still_sold["status"] == "sold"
    assert still_sold["stock"] == 0
    archive_sold = client.post(
        f"/api/v1/seller/thrift-listings/{listing_id}/archive", headers=headers_a
    )
    assert archive_sold.status_code == 409
    assert archive_sold.json()["error"]["code"] == "listing_sold"

    # Archiving an active listing hides it publicly, is idempotent and blocks edits.
    archived_response = client.post(
        f"/api/v1/seller/thrift-listings/{listing_two['id']}/archive",
        headers=headers_b,
    )
    assert archived_response.status_code == 200
    archived = archived_response.json()
    assert archived["status"] == "archived"
    assert archived["archived_at"] is not None
    repeat_archive = client.post(
        f"/api/v1/seller/thrift-listings/{listing_two['id']}/archive",
        headers=headers_b,
    )
    assert repeat_archive.status_code == 200
    assert repeat_archive.json()["status"] == "archived"
    assert client.get(f"/api/v1/thrift/{listing_two['id']}").status_code == 404
    archived_edit = client.put(
        f"/api/v1/seller/thrift-listings/{listing_two['id']}",
        headers=headers_b,
        json=_payload(image_b["id"], filter_token, title=f"Reopen {filter_token}"),
    )
    assert archived_edit.status_code == 409
    assert archived_edit.json()["error"]["code"] == "listing_archived"
    listed_b = client.get("/api/v1/seller/thrift-listings", headers=headers_b).json()[
        "items"
    ]
    assert any(
        item["id"] == listing_two["id"] and item["status"] == "archived"
        for item in listed_b
    )

    # Listing, editing, selling and archiving never post wallet/ledger credit.
    assert _ledger_counts() == ledger_before

    # Account deletion removes only that user's listings and reports the count.
    owner_a_ids = {
        item["id"]
        for item in client.get(
            "/api/v1/seller/thrift-listings", headers=headers_a
        ).json()["items"]
    }
    deleted_a = client.delete("/api/v1/account", headers=headers_a)
    assert deleted_a.status_code == 200
    deletion_a = deleted_a.json()
    assert deletion_a["thrift_listings_deleted"] == len(owner_a_ids)
    for listing in owner_a_ids:
        assert not get_db().collection("thrift_listings").document(listing).get().exists
    assert client.get(f"/api/v1/thrift/{listing_one['id']}").status_code == 404
    # Seller B's archived listing was untouched by seller A's deletion.
    assert get_db().collection("thrift_listings").document(
        listing_two["id"]
    ).get().exists

    cleanup_b = client.delete("/api/v1/account", headers=headers_b)
    assert cleanup_b.status_code == 200
    assert cleanup_b.json()["thrift_listings_deleted"] == 1
    assert not get_db().collection("thrift_listings").document(
        listing_two["id"]
    ).get().exists


@pytest.mark.skipif(
    os.getenv("RUN_EMULATOR_TESTS") != "1",
    reason="requires Firebase emulators and RUN_EMULATOR_TESTS=1",
)
def test_thrift_moderation_unit_rules() -> None:
    from app.thrift_service import moderate_listing

    assert moderate_listing("Linen shirt", "Gently used.") == ("approved", "")
    status, reason = moderate_listing("Linen shirt", "Email me at a@b.com")
    assert status == "pending"
    assert "review" in reason
    status, reason = moderate_listing("Linen shirt", "See https://example.com/x")
    assert status == "pending"
    status, reason = moderate_listing("Replica bag", "Looks real")
    assert status == "rejected"
    assert "prohibited" in reason
    # Ten-digit phone numbers are held; short numbers such as sizes are fine.
    assert moderate_listing("Jacket size 34", "Fits 30 inch waist")[0] == "approved"
    assert moderate_listing("Jacket", "Call 03001234567")[0] == "pending"
