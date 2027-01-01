"""MODANO's own merch and exclusive prints. Artwork is original to this project."""

from __future__ import annotations

from typing import Any

from app.sample_catalog import CATALOG_SEEDED_AT

MERCH_CATEGORY = "MODANO Merch"
MERCH_BRAND = {
    "id": "modano-exclusive",
    "initials": "M",
    "name": "MODANO Exclusives",
    "tagline": "Our own prints and merch",
}
MERCH_NOTICE = "MODANO demo merch. Original project artwork; nothing is shipped."
_TOP_SIZES = ["XS", "S", "M", "L", "XL"]

# (slug, name, garment colour, colour name, PKR, sizes, stock, tags, description)
_MERCH: list[tuple[str, str, str, str, int, list[str], int, list[str], str]] = [
    ("monogram-tee", "MODANO Monogram Polo", "#2F4630", "Forest", 4400,
     _TOP_SIZES, 25, ["Casual", "Streetwear"], "Knit polo with the MODANO monogram."),
    ("truck-art-tee", "Truck Art Bloom Top", "#1F1F1D", "Black", 2900,
     _TOP_SIZES, 20, ["Casual", "Streetwear"],
     "Exclusive print inspired by the painted flowers of Pakistani truck art."),
    ("lahore-hoodie", "Lahore Skyline Hoodie", "#3E2A20", "Chocolate", 5600,
     _TOP_SIZES, 15, ["Casual", "Streetwear"],
     "Exclusive line-art print of domes and minarets on a brushed hoodie."),
    ("couture-club-sweatshirt", "Couture Club Sweater", "#F5EFE0", "Cream",
     4200, _TOP_SIZES, 18, ["Casual"], "Soft roll-neck sweater from the Couture Club."),
    ("peacock-kurta", "Peacock Print Shirt", "#F4F2EF", "White", 5400,
     _TOP_SIZES, 12, ["Formal", "Casual"], "Exclusive peacock print on a cotton shirt."),
    ("ajrak-dupatta", "Ajrak Star Dupatta", "#7A1F2B", "Burgundy", 3800,
     ["One Size"], 16, ["Formal", "Casual"],
     "Exclusive eight-point star print, inspired by Sindhi ajrak."),
]


def build_merch_products() -> list[dict[str, Any]]:
    return [
        {
            "id": f"merch-{slug}",
            "name": name,
            "description": description,
            "brand_id": MERCH_BRAND["id"],
            "brand": MERCH_BRAND["name"],
            "category": MERCH_CATEGORY,
            "style_tags": tags,
            "colours": [{"name": colour_name, "hex": colour}],
            "sizes": sizes,
            "price_minor": price * 100,
            "currency": "PKR",
            "stock": stock,
            "image_url": f"/sample-products/merch-{slug}.jpg",
            "outlet": "MODANO Open House",
            "location": "Online (sample)",
            "seller_id": MERCH_BRAND["id"],
            "seller_name": MERCH_BRAND["name"],
            "is_sample": True,
            "is_exclusive": True,
            "sample_notice": MERCH_NOTICE,
            "created_at": CATALOG_SEEDED_AT,
        }
        for slug, name, colour, colour_name, price, sizes, stock, tags, description in _MERCH
    ]
