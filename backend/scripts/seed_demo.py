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
from app.firebase import get_app, get_db  # noqa: E402
from app.garment_service import CLOTHES_DIR  # noqa: E402
from app.main import create_app  # noqa: E402
from app.wallet_service import grant_demo_credit  # noqa: E402
from scripts.seed_catalog import seed_catalog  # noqa: E402

PASSWORD = "DemoPassword123!"  # Emulator only; these accounts exist nowhere else.
VISITOR = ("ayesha@modano.com", "Ayesha")
SELLER = ("murtaza@modano.com", "Murtaza")

# picture, title, category, condition, size, styles, PKR
THRIFT = [
    (
        "black_contrast_shirt",
        "Black Contrast-Stitch Shirt",
        "Tops",
        "like_new",
        "L",
        ["Casual"],
        2200,
    ),
    (
        "black_shalwar_kameez",
        "Black Embroidered Shalwar Kameez",
        "Kurta & Shalwar",
        "like_new",
        "M",
        ["Formal"],
        5200,
    ),
    ("floral_dress", "Floral Tie-Neck Dress", "Dresses", "like_new", "S", ["Casual"], 3400),
    (
        "brown_leather_jacket",
        "Brown Leather Jacket",
        "Outerwear",
        "good",
        "M",
        ["Streetwear"],
        8500,
    ),
    (
        "sage_shalwar_kameez",
        "Sage Embroidered Shalwar Kameez",
        "Kurta & Shalwar",
        "new_with_tags",
        "M",
        ["Formal"],
        6400,
    ),
    ("denim_jacket", "Dark Denim Jacket", "Outerwear", "good", "M", ["Casual"], 2900),
    (
        "cream_cable_sweater",
        "Cream Cable-Knit Sweater",
        "Knitwear",
        "like_new",
        "L",
        ["Casual"],
        2600,
    ),
    (
        "beige_trench_coat",
        "Beige Belted Trench Coat",
        "Outerwear",
        "like_new",
        "M",
        ["Formal"],
        7200,
    ),
    (
        "ivory_shalwar_kameez",
        "Ivory Embroidered Shalwar Kameez",
        "Kurta & Shalwar",
        "like_new",
        "S",
        ["Formal"],
        6900,
    ),
    ("light_blue_jeans", "Light Blue Straight Jeans", "Bottoms", "good", "M", ["Casual"], 1800),
    ("burgundy_cardigan", "Burgundy Ribbed Cardigan", "Knitwear", "good", "S", ["Casual"], 2100),
    ("brown_suede_jacket", "Brown Suede Jacket", "Outerwear", "like_new", "L", ["Casual"], 7800),
    ("white_dress_shirt", "White Dress Shirt", "Tops", "new_with_tags", "M", ["Formal"], 1900),
    ("black_trousers", "Black Pleated Trousers", "Bottoms", "like_new", "M", ["Formal"], 2300),
    ("black_turtleneck", "Black Turtleneck", "Knitwear", "good", "S", ["Casual"], 1400),
    ("beige_overshirt", "Beige Wool Overshirt", "Outerwear", "like_new", "L", ["Casual"], 3600),
    ("navy_button_down", "Navy Button-Down Shirt", "Tops", "good", "L", ["Casual"], 1700),
    ("dark_denim_jeans", "Dark Denim Jeans", "Bottoms", "like_new", "L", ["Casual"], 2000),
    ("brown_knit_polo", "Brown Knit Polo", "Knitwear", "like_new", "L", ["Casual"], 2400),
    ("black_puffer", "Black Puffer Jacket", "Outerwear", "good", "L", ["Streetwear"], 5600),
]

# Drawn and editorial samples that the pictures above replaced.
OLD_THRIFT = {
    "Vintage Rust Corduroy Jacket", "Emerald Satin Slip Dress", "Charcoal Wool Coat",
    "Mustard Hand-Knit Cardigan", "Plum Pleated Skirt", "Sky Blue Oxford Shirt",
}  # fmt: skip
OLD_SAMPLES = {
    "blazer", "camel-trousers", "knit", "olive-trousers",
    "cardigan", "coat", "linen-shirt", "satin-blazer",
}  # fmt: skip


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
    active = {
        item["title"]: item["id"] for item in mine.json()["items"] if item["status"] == "active"
    }
    for title in OLD_THRIFT & active.keys():
        client.post(
            f"/api/v1/seller/thrift-listings/{active[title]}/archive", headers=headers
        ).raise_for_status()
    for item in mine.json()["items"]:
        # The drawn pictures go too, unless somebody bought the piece.
        if item["title"] in OLD_THRIFT and item["status"] != "sold" and item["garment_image_id"]:
            client.delete(f"/api/v1/garment-images/{item['garment_image_id']}", headers=headers)
    on_sale = active.keys()
    for name, title, category, condition, size, styles, pkr in THRIFT:
        if title in on_sale:
            continue
        picture = client.post(
            "/api/v1/garment-images",
            headers=headers,
            data={"title": title},
            files={
                "file": ("garment.jpg", (CLOTHES_DIR / f"{name}.jpg").read_bytes(), "image/jpeg")
            },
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


def _seed_wardrobe(client: TestClient, headers: dict[str, str]) -> None:
    """Fill an empty wardrobe, and swap earlier sample clothes for the current ones."""
    mine = client.get("/api/v1/garment-images", headers=headers)
    mine.raise_for_status()
    items = mine.json()["items"]
    old = [
        item["id"]
        for item in items
        if item["is_sample"]
        and (get_db().collection("garment_images").document(item["id"]).get().to_dict() or {}).get(
            "sample_id"
        )
        in OLD_SAMPLES
    ]
    for image_id in old:
        # One that is on sale stays, so this may be refused.
        client.delete(f"/api/v1/garment-images/{image_id}", headers=headers)
    if old or not items:
        client.post("/api/v1/garment-images/samples", headers=headers).raise_for_status()


def main() -> None:
    if not get_settings().firebase_emulator:
        raise SystemExit("Refusing to run demo seed outside Firebase emulator.")

    get_app()
    print(f"Shop: {seed_catalog(reset=True)} pieces")
    for email, name in (VISITOR, SELLER):
        grant_demo_credit(_ensure_user(email, name))
    _seed_wardrobe(TestClient(create_app()), _sign_in(VISITOR[0]))
    print(f"Thrift: {_seed_thrift(TestClient(create_app()), _sign_in(SELLER[0]))} pieces")
    print("Demo data is ready.")


if __name__ == "__main__":
    main()
