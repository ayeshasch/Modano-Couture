"""Demo data for the local emulators: accounts, wallet credit, shop and thrift pieces.

Safe to run again: it restores the shop and thrift pieces and never touches the
visitor account's photos, AI pictures or money. An empty visitor wardrobe gets sample clothes.
"""

from __future__ import annotations

import sys
from pathlib import Path

import httpx
from fastapi.testclient import TestClient
from firebase_admin import auth as firebase_auth

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from app.config import get_settings  # noqa: E402
from app.firebase import get_app  # noqa: E402
from app.garment_art import render_garment  # noqa: E402
from app.main import create_app  # noqa: E402
from app.wallet_service import grant_demo_credit  # noqa: E402
from scripts.seed_catalog import seed_catalog  # noqa: E402

PASSWORD = "DemoPassword123!"  # Emulator only; these accounts exist nowhere else.
VISITOR = ("ayesha@modano.com", "Ayesha")
SELLER = ("murtaza@modano.com", "Murtaza")

# title, category, condition, size, styles, PKR, garment template, colour
THRIFT = [
    (
        "Vintage Rust Corduroy Jacket", "Outerwear", "good", "M",
        ["Casual"], 3200, "jacket", "#A4552F",
    ),
    (
        "Emerald Satin Slip Dress", "Dresses", "like_new", "S",
        ["Formal"], 4100, "slipdress", "#1F6B4F",
    ),
    (
        "Charcoal Wool Coat", "Outerwear", "like_new", "L",
        ["Formal"], 6800, "coat", "#4A4B50",
    ),
    (
        "Mustard Hand-Knit Cardigan", "Knitwear", "good", "M",
        ["Casual"], 2400, "cardigan", "#C9952F",
    ),
    (
        "Plum Pleated Skirt", "Bottoms", "new_with_tags", "S",
        ["Casual"], 1900, "skirt", "#6B3654",
    ),
    (
        "Sky Blue Oxford Shirt", "Tops", "good", "L",
        ["Casual"], 1500, "shirt", "#9DBAD5",
    ),
]


RATINGS = {
    "new_with_tags": {"fabric": 5, "colour": 5, "stitching": 5},
    "like_new": {"fabric": 5, "colour": 5, "stitching": 4},
    "good": {"fabric": 4, "colour": 4, "stitching": 4},
    "fair": {"fabric": 3, "colour": 3, "stitching": 4},
}


def _ensure_user(email: str, name: str) -> str:
    try:
        return firebase_auth.get_user_by_email(email).uid
    except firebase_auth.UserNotFoundError:
        return firebase_auth.create_user(email=email, password=PASSWORD, display_name=name).uid


def _sign_in(email: str) -> dict[str, str]:
    host = get_settings().firebase_auth_emulator_host
    response = httpx.post(
        f"http://{host}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo",
        json={"email": email, "password": PASSWORD, "returnSecureToken": True},
        timeout=20,
    )
    response.raise_for_status()
    return {"Authorization": f"Bearer {response.json()['idToken']}"}


def _seed_thrift(client: TestClient, headers: dict[str, str]) -> int:
    """List the seller's pieces through the real API, skipping any still on sale."""
    mine = client.get("/api/v1/seller/thrift-listings", headers=headers)
    mine.raise_for_status()
    on_sale = {item["title"] for item in mine.json()["items"] if item["status"] == "active"}
    for title, category, condition, size, styles, pkr, template, colour in THRIFT:
        if title in on_sale:
            continue
        picture = client.post(
            "/api/v1/garment-images",
            headers=headers,
            files={"file": ("garment.jpg", render_garment(template, colour), "image/jpeg")},
        )
        picture.raise_for_status()
        client.post(
            "/api/v1/seller/thrift-listings",
            headers=headers,
            json={
                "title": title,
                "description": "Sample pre-loved piece for the demo.",
                "category": category,
                "condition": condition,
                "ratings": RATINGS[condition],
                "size": size,
                "style_tags": styles,
                "price_minor": pkr * 100,
                "garment_image_id": picture.json()["id"],
            },
        ).raise_for_status()
    return len(THRIFT)


def main() -> None:
    if not get_settings().firebase_emulator:
        raise SystemExit("Refusing to run demo seed outside Firebase emulator.")

    get_app()
    print(f"Shop: {seed_catalog(reset=True)} pieces")
    for email, name in (VISITOR, SELLER):
        grant_demo_credit(_ensure_user(email, name))
    wardrobe = TestClient(create_app())
    mine = wardrobe.get("/api/v1/garment-images", headers=_sign_in(VISITOR[0]))
    mine.raise_for_status()
    if not mine.json()["items"]:
        wardrobe.post(
            "/api/v1/garment-images/samples", headers=_sign_in(VISITOR[0])
        ).raise_for_status()
    print(f"Thrift: {_seed_thrift(TestClient(create_app()), _sign_in(SELLER[0]))} pieces")
    print("Demo data is ready.")


if __name__ == "__main__":
    main()
