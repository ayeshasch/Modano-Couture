"""The recorded demo account on the website must be complete and lead nowhere else."""

import json
import re
from pathlib import Path

from scripts.make_tour import ASKED, key

TOUR = Path(__file__).resolve().parents[2] / "frontend" / "public" / "tour"
TEXT = (TOUR / "account.json").read_text(encoding="utf-8")
SAVED = json.loads(TEXT)


def test_every_page_has_its_answer() -> None:
    for path in ("/profile", "/photos", "/garment-images", "/designs", "/palette", "/cart",
                 "/wallet", "/wallet/transactions", "/orders", "/orders/sales", "/thrift/for-you",
                 "/tailor-requests", "/ai/status", "/seller/products",
                 "/seller/thrift-listings"):  # fmt: skip
        assert key("GET", path) in SAVED, path
    for source, questions in ASKED.items():
        for message in questions:
            assert key("POST", "/stylist", {"message": message, "source": source}) in SAVED


def test_every_piece_can_be_tried_on() -> None:
    worn = {
        json.loads(k.split(" ", 2)[2]).get("garment_id")
        for k in SAVED
        if k.startswith("POST /tryon ")
    }
    shop = SAVED[key("GET", "/products", {"limit": 100})]
    for listing in (
        shop,
        SAVED[key("GET", "/thrift/for-you")],
        SAVED[key("GET", "/garment-images")],
    ):
        assert listing["items"] and {piece["id"] for piece in listing["items"]} <= worn


def test_pictures_are_here_and_no_address_leaves_the_website() -> None:
    assert "http" not in TEXT and "signature=" not in TEXT
    used = set(re.findall(r'"(/(?:tour|sample-products)/[^"]+)"', TEXT))
    assert used and all((TOUR.parent / name.lstrip("/")).is_file() for name in used)


def test_wallet_adds_up_and_pays_for_the_cart() -> None:
    wallet = SAVED[key("GET", "/wallet")]
    entries = SAVED[key("GET", "/wallet/transactions")]["items"]
    total = sum(e["amount_minor"] * (1 if e["direction"] == "credit" else -1) for e in entries)
    assert total == wallet["balance_minor"]
    cart = SAVED[key("GET", "/cart")]["items"]
    assert 0 < sum(item["line_total_minor"] for item in cart) <= total
