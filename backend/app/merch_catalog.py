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

# (slug, name, template, garment colour, colour name, print, PKR, sizes, stock, tags, description)
_MERCH: list[tuple[str, str, str, str, str, str, int, list[str], int, list[str], str]] = [
    ("monogram-tee", "MODANO Monogram Tee", "tee", "#3D4A35", "Forest", "monogram", 2400,
     _TOP_SIZES, 25, ["Casual", "Streetwear"], "Heavy cotton tee with the MODANO monogram."),
    ("truck-art-tee", "Truck Art Bloom Tee", "tee", "#1F1F1D", "Black", "truckart", 2900,
     _TOP_SIZES, 20, ["Casual", "Streetwear"],
     "Exclusive print inspired by the painted flowers of Pakistani truck art."),
    ("lahore-hoodie", "Lahore Skyline Hoodie", "hoodie", "#24364B", "Navy", "skyline", 5600,
     _TOP_SIZES, 15, ["Casual", "Streetwear"],
     "Exclusive line-art print of domes and minarets on a brushed hoodie."),
    ("couture-club-sweatshirt", "Couture Club Sweatshirt", "knit", "#F5EFE0", "Cream", "club",
     4200, _TOP_SIZES, 18, ["Casual"], "Soft crew-neck sweatshirt from the Couture Club."),
    ("peacock-kurta", "Peacock Print Kurta", "kurta", "#F2EDE4", "Ivory", "peacock", 6400,
     _TOP_SIZES, 12, ["Formal", "Casual"], "Exclusive peacock print on a cotton kurta."),
    ("ajrak-dupatta", "Ajrak Star Dupatta", "scarf", "#7A1F2B", "Burgundy", "ajrak", 3800,
     ["One Size"], 16, ["Formal", "Casual"],
     "Exclusive eight-point star print, inspired by Sindhi ajrak."),
    ("monogram-tote", "MODANO Monogram Tote", "tote", "#6B7A4A", "Olive", "monogram", 1800,
     ["One Size"], 30, ["Casual"], "Canvas tote with the MODANO monogram."),
    ("truck-art-tote", "Truck Art Bloom Tote", "tote", "#F2EDE4", "Ivory", "truckart", 1950,
     ["One Size"], 30, ["Casual"], "Canvas tote with the exclusive Truck Art Bloom print."),
]


def merch_artwork() -> list[tuple[str, str, str, str]]:
    """Return (file stem, template, colour, print) for the picture builder."""
    return [(f"merch-{row[0]}", row[2], row[3], row[5]) for row in _MERCH]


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
        for slug, name, _, colour, colour_name, _, price, sizes, stock, tags, description in _MERCH
    ]
