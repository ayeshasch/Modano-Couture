"""Cart, checkout, wallet and thrift payment, including races between buyers."""

from __future__ import annotations

import uuid
from concurrent.futures import ThreadPoolExecutor

import pytest
from fastapi.testclient import TestClient

from app.firebase import get_db
from app.main import create_app
from app.wallet_service import DEMO_GRANT_AMOUNT_MINOR, LEDGER_COLLECTION
from tests.helpers import Member, error_code, needs_emulator

pytestmark = needs_emulator


_CREATED: list[tuple[str, str]] = []


@pytest.fixture(autouse=True)
def _remove_rows():
    """These rows are minimal, so they must not stay behind in the shop."""
    yield
    while _CREATED:
        collection, row_id = _CREATED.pop()
        get_db().collection(collection).document(row_id).delete()


@pytest.fixture(scope="module")
def client() -> TestClient:
    return TestClient(create_app())


def _product(stock: int = 5, price: int = 100_000, owner: str | None = None) -> str:
    pid = f"test-{uuid.uuid4().hex}"
    data = {
        "id": pid,
        "name": "Test Kurta",
        "brand": "Test",
        "category": "Tops",
        "sizes": ["S", "M"],
        "colours": [{"name": "Sage", "hex": "#9CAF88"}],
        "price_minor": price,
        "stock": stock,
        "image_url": "/sample-products/sample-001.jpg",
        "is_sample": owner is None,
    }
    if owner:
        data["owner_uid"] = owner
    get_db().collection("products").document(pid).set(data)
    _CREATED.append(("products", pid))
    return pid


def _listing(owner: Member, price: int = 200_000) -> str:
    lid = f"thrift-{uuid.uuid4().hex}"
    get_db().collection("thrift_listings").document(lid).set(
        {
            "id": lid,
            "owner_uid": owner.uid,
            "title": "Vintage Shawl",
            "status": "active",
            "moderation_status": "approved",
            "stock": 1,
            "size": "M",
            "price_minor": price,
        }
    )
    _CREATED.append(("thrift_listings", lid))
    return lid


def _funded(client: TestClient) -> Member:
    member = Member(client)
    assert member.call("POST", "/wallet/demo-grant").status_code == 200
    return member


def _balance(member: Member) -> int:
    return member.call("GET", "/wallet").json()["balance_minor"]


def _stock(pid: str) -> int:
    return get_db().collection("products").document(pid).get().to_dict()["stock"]


def _add(member: Member, pid: str, size: str = "M", quantity: int = 1):
    return member.call(
        "POST", "/cart/items", json={"product_id": pid, "size": size, "quantity": quantity}
    )


def _checkout(member: Member, key: str | None = None):
    return member.call(
        "POST", "/orders/checkout", json={"idempotency_key": key or uuid.uuid4().hex}
    )


def test_demo_credit_is_given_once(client: TestClient) -> None:
    member = Member(client)
    with ThreadPoolExecutor(4) as pool:
        codes = list(
            pool.map(lambda _: member.call("POST", "/wallet/demo-grant").status_code, range(4))
        )
    assert 200 in codes
    assert _balance(member) == DEMO_GRANT_AMOUNT_MINOR


def test_cart_keeps_sizes_apart_and_checks_them(client: TestClient) -> None:
    member = Member(client)
    pid = _product(stock=3)
    assert error_code(_add(member, pid, "ZZZ")) == "invalid_size"
    assert _add(member, pid, "S").status_code == 200
    assert _add(member, pid, "M").json()["item_count"] == 2
    # Both sizes share one stock number.
    assert error_code(_add(member, pid, "M", 2)) == "insufficient_stock"
    changed = member.call("PATCH", f"/cart/items/{pid}", json={"size": "M", "quantity": 2})
    assert changed.json()["subtotal_minor"] == 300_000
    left = member.call("DELETE", f"/cart/items/{pid}", params={"size": "S"}).json()
    assert [(i["size"], i["quantity"]) for i in left["items"]] == [("M", 2)]


def test_checkout_pays_once_and_cancel_restores_everything(client: TestClient) -> None:
    member = _funded(client)
    pid = _product(stock=4)
    _add(member, pid, "S")
    _add(member, pid, "M", 2)
    key = uuid.uuid4().hex
    first = _checkout(member, key)
    assert first.status_code == 200, first.text
    assert _checkout(member, key).json()["id"] == first.json()["id"]
    assert _balance(member) == DEMO_GRANT_AMOUNT_MINOR - 300_000
    assert _stock(pid) == 1
    assert member.call("GET", "/cart").json()["items"] == []

    order = first.json()["id"]
    assert member.call("POST", f"/orders/{order}/cancel").json()["status"] == "cancelled"
    assert member.call("POST", f"/orders/{order}/cancel").json()["status"] == "cancelled"
    assert _balance(member) == DEMO_GRANT_AMOUNT_MINOR
    assert _stock(pid) == 4
    stranger = Member(client)
    assert stranger.call("POST", f"/orders/{order}/cancel").status_code == 404


def test_checkout_without_enough_money_changes_nothing(client: TestClient) -> None:
    member = Member(client)
    pid = _product()
    _add(member, pid)
    assert error_code(_checkout(member)) == "insufficient_funds"
    assert _stock(pid) == 5
    assert member.call("GET", "/cart").json()["item_count"] == 1
    assert member.call("GET", "/orders").json()["items"] == []


def test_two_buyers_and_one_last_item(client: TestClient) -> None:
    buyers = [_funded(client), _funded(client)]
    pid = _product(stock=1)
    for buyer in buyers:
        assert _add(buyer, pid).status_code == 200
    with ThreadPoolExecutor(2) as pool:
        codes = sorted(r.status_code for r in pool.map(_checkout, buyers))
    assert codes == [200, 409]
    assert _stock(pid) == 0
    assert sorted(_balance(b) for b in buyers) == [
        DEMO_GRANT_AMOUNT_MINOR - 100_000,
        DEMO_GRANT_AMOUNT_MINOR,
    ]


def test_seller_is_paid_for_a_shop_sale(client: TestClient) -> None:
    seller, buyer = Member(client), _funded(client)
    pid = _product(owner=seller.uid)
    assert error_code(_add(seller, pid)) == "self_purchase"
    _add(buyer, pid)
    assert _checkout(buyer).status_code == 200
    assert _balance(seller) == 100_000


def test_thrift_payment_and_refund(client: TestClient) -> None:
    seller, buyer, late = Member(client), _funded(client), _funded(client)
    lid = _listing(seller)
    assert error_code(seller.call("POST", f"/thrift/{lid}/buy")) == "self_purchase"
    order = buyer.call("POST", f"/thrift/{lid}/buy").json()
    assert buyer.call("POST", f"/thrift/{lid}/buy").json()["id"] == order["id"]
    assert error_code(late.call("POST", f"/thrift/{lid}/buy")) == "listing_sold"
    assert _balance(buyer) == DEMO_GRANT_AMOUNT_MINOR - 200_000
    assert _balance(seller) == 200_000
    history = buyer.call("GET", "/wallet/transactions").text
    assert seller.uid not in history

    refund = buyer.call("POST", f"/orders/{order['id']}/refund")
    assert refund.json()["status"] == "refunded"
    assert (_balance(buyer), _balance(seller)) == (DEMO_GRANT_AMOUNT_MINOR, 0)
    # The piece is for sale again and can be sold to someone else.
    assert late.call("POST", f"/thrift/{lid}/buy").status_code == 200


def test_refund_never_takes_a_seller_below_zero(client: TestClient) -> None:
    seller, buyer = Member(client), _funded(client)
    order = buyer.call("POST", f"/thrift/{_listing(seller)}/buy").json()
    _add(seller, _product(price=150_000))
    assert _checkout(seller).status_code == 200
    refund = buyer.call("POST", f"/orders/{order['id']}/refund")
    assert error_code(refund) == "seller_funds_unavailable"
    assert _balance(seller) == 50_000


def test_simultaneous_purchases_cannot_overdraw_a_wallet(client: TestClient) -> None:
    seller, buyer = Member(client), _funded(client)
    listings = [_listing(seller, price=1_000_000) for _ in range(3)]
    with ThreadPoolExecutor(3) as pool:
        results = list(pool.map(lambda lid: buyer.call("POST", f"/thrift/{lid}/buy"), listings))
    assert sum(r.status_code == 200 for r in results) == 1
    assert _balance(buyer) == DEMO_GRANT_AMOUNT_MINOR - 1_000_000
    assert _balance(seller) == 1_000_000


def test_every_entry_is_balanced(client: TestClient) -> None:
    for snap in get_db().collection(LEDGER_COLLECTION).stream():
        entry = snap.to_dict()
        assert entry["amount_minor"] > 0
        assert entry["debit_account"] != entry["credit_account"]
