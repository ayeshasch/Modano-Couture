"""What one member adds reaches the others: shop, thrift, preferences, purchase and sale."""

from __future__ import annotations

import uuid
from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from google.cloud.firestore_v1.base_query import FieldFilter

from app.firebase import get_db
from app.main import app
from scripts.seed_catalog import seed_catalog
from tests.test_thrift_emulator import _payload, _sign_up, _token, _upload_image

pytestmark = pytest.mark.integration
API = "/api/v1"


@pytest.fixture()
def client() -> Iterator[TestClient]:
    seed_catalog()
    yield TestClient(app)
    # Other tests count the shop, so what was sold here is taken away again.
    for path in ("products", "thrift_listings"):
        for uid in Person.made:
            owned = FieldFilter("owner_uid", "==", uid)
            for doc in get_db().collection(path).where(filter=owned).stream():
                doc.reference.delete()
    Person.made.clear()


class Person:
    made: list[str] = []

    def __init__(self, client: TestClient, name: str) -> None:
        self.client = client
        account = _sign_up(f"{name}-{uuid.uuid4().hex[:10]}@modano.com")
        self.uid = account["localId"]
        self.made.append(self.uid)
        self.headers = {"Authorization": f"Bearer {account['idToken']}"}

    def call(self, method: str, path: str, **extra):
        return self.client.request(method, API + path, headers=self.headers, **extra)


def _publish(seller: Person, name: str, **overrides) -> dict:
    image = _upload_image(seller.client, seller.headers, (30, 90, 60))
    body = {
        "name": name, "category": "Tops", "style_tags": ["Streetwear"], "sizes": ["S", "M"],
        "colours": [{"name": "Forest", "hex": "#2F4F3A"}], "price_minor": 400_000, "stock": 2,
        "garment_image_id": image["id"], **overrides,
    }
    made = seller.call("POST", "/seller/products", json=body)
    assert made.status_code == 201, made.text
    return made.json()


def test_a_new_account_finds_buys_and_the_seller_sees_the_sale(client: TestClient) -> None:
    seller, other = Person(client, "seller"), Person(client, "other")
    piece = _publish(seller, f"Forest Top {uuid.uuid4().hex[:6]}")
    buyer = Person(client, "late")  # signs up after the piece went on sale

    shop = buyer.call("GET", "/products/for-you").json()
    assert shop["items"][0]["id"] == piece["id"], "the newest piece comes first"
    assert client.get(piece["image_url"]).status_code == 200
    said = buyer.call("POST", "/stylist", json={"message": piece["name"], "source": "shop"})
    assert piece["id"] in [item["id"] for item in said.json()["items"]], said.text

    buyer.call("POST", "/wallet/demo-grant")
    line = {"product_id": piece["id"], "size": "M", "quantity": 2}
    assert buyer.call("POST", "/cart/items", json=line).status_code in (200, 201)
    order = buyer.call("POST", "/orders/checkout", json={"idempotency_key": uuid.uuid4().hex})
    assert order.status_code == 200, order.text

    [sale] = seller.call("GET", "/orders/sales").json()["items"]
    assert (sale["total_minor"], sale["status"]) == (800_000, "paid")
    assert sale["items"][0]["size"] == "M"
    assert buyer.uid not in str(sale), "the seller is not told who bought it"
    assert seller.call("GET", "/wallet").json()["balance_minor"] == 800_000
    assert other.call("GET", "/orders/sales").json()["items"] == []
    found = client.get(f"{API}/products/{piece['id']}").json()
    assert found["stock"] == 0

    buyer.call("POST", f"/orders/{order.json()['id']}/cancel")
    assert seller.call("GET", "/orders/sales").json()["items"][0]["status"] == "cancelled"
    assert seller.call("GET", "/wallet").json()["balance_minor"] == 0


def test_a_mixed_order_shows_each_seller_only_their_own_piece(client: TestClient) -> None:
    first, second, buyer = (Person(client, n) for n in ("first", "second", "buyer"))
    mine = _publish(first, "First Top")
    theirs = _publish(second, "Second Top", price_minor=250_000)
    buyer.call("POST", "/wallet/demo-grant")
    for piece in (mine, theirs):
        buyer.call(
            "POST", "/cart/items", json={"product_id": piece["id"], "size": "S", "quantity": 1}
        )
    buyer.call("POST", "/orders/checkout", json={"idempotency_key": uuid.uuid4().hex})
    for person, name, amount in ((first, "First Top", 400_000), (second, "Second Top", 250_000)):
        [sale] = person.call("GET", "/orders/sales").json()["items"]
        assert [item["title"] for item in sale["items"]] == [name]
        assert sale["total_minor"] == amount


def test_preferred_styles_come_first_in_the_shop_and_thrift(client: TestClient) -> None:
    seller, buyer = Person(client, "seller"), Person(client, "buyer")
    street = _publish(seller, "Street Top")
    newer = _publish(seller, "Formal Top", style_tags=["Formal"])
    image = _upload_image(client, seller.headers, (200, 30, 30))
    listings = {}
    for tag in ("Streetwear", "Formal"):
        made = seller.call(
            "POST", "/seller/thrift-listings",
            json=_payload(image["id"], _token(), style_tags=[tag]),
        )
        assert made.status_code == 201, made.text
        listings[tag] = made.json()["id"]

    def order_of(path: str, *ids: str) -> list[str]:
        items = buyer.call("GET", path).json()["items"]
        return [item["id"] for item in items if item["id"] in ids]

    shop, thrift = (street["id"], newer["id"]), tuple(listings.values())
    assert order_of("/products/for-you", *shop) == [newer["id"], street["id"]]
    assert buyer.call("PUT", "/profile", json={"style_preferences": ["streetwear"]}).is_success
    assert order_of("/products/for-you", *shop) == [street["id"], newer["id"]]
    assert order_of("/thrift/for-you", *thrift) == [listings["Streetwear"], listings["Formal"]]
    view = buyer.call("GET", "/products/for-you").json()
    assert view["personal"]["styles"] == ["Streetwear"]
    assert view["items"][0]["match"]["style"] == "Streetwear"


def test_a_piece_without_a_colour_is_not_hidden_from_people_with_a_palette(
    client: TestClient,
) -> None:
    seller, buyer = Person(client, "seller"), Person(client, "buyer")
    piece = _publish(seller, "Plain Top", colours=[])
    buyer.call("PUT", "/palette/liked", json={"colours": ["Lilac"]})
    shop = buyer.call("GET", "/products/for-you").json()
    assert shop["personal"]["has_colours"] is True
    assert piece["id"] in [item["id"] for item in shop["items"]]


def test_a_thrift_sale_reaches_the_seller(client: TestClient) -> None:
    seller, buyer = Person(client, "seller"), Person(client, "buyer")
    image = _upload_image(client, seller.headers, (20, 30, 200))
    listing = seller.call(
        "POST", "/seller/thrift-listings", json=_payload(image["id"], _token())
    ).json()
    buyer.call("POST", "/wallet/demo-grant")
    assert buyer.call("POST", f"/thrift/{listing['id']}/buy").status_code == 200
    [sale] = seller.call("GET", "/orders/sales").json()["items"]
    assert (sale["order_type"], sale["total_minor"]) == ("thrift", 320_000)
    gone = Person(client, "late").call("GET", "/thrift/for-you").json()["items"]
    assert listing["id"] not in [item["id"] for item in gone]
