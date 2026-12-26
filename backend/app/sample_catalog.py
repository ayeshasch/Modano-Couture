"""Deterministic sample catalogue of 60 clearly labelled demo products.

All entries are synthetic: names, prices, stock, outlets, sellers and images
are demo data for browsing/budget-search tests. They do not represent live
brand inventory, fulfilment or availability.
"""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

PRODUCTS_COLLECTION = "products"

SAMPLE_NOTICE = (
    "Sample catalogue item — synthetic demo data; not live brand inventory "
    "or availability."
)
SAMPLE_SELLER_PREFIX = "MODANO Sample Seller"

CATALOG_SEEDED_AT = datetime(2026, 1, 1, tzinfo=UTC)

BRANDS: list[dict[str, str]] = [
    {
        "id": "sample-atelier-aethera",
        "initials": "AS",
        "name": "Aethera Sample Atelier",
        "tagline": "Synthetic demo atelier",
    },
    {
        "id": "sample-atelier-verdant",
        "initials": "VS",
        "name": "Verdant Sample Atelier",
        "tagline": "Synthetic demo atelier",
    },
    {
        "id": "sample-atelier-celeste",
        "initials": "CS",
        "name": "Céleste Sample Atelier",
        "tagline": "Synthetic demo atelier",
    },
    {
        "id": "sample-atelier-maison",
        "initials": "MS",
        "name": "Maison Fauré Sample Atelier",
        "tagline": "Synthetic demo atelier",
    },
    {
        "id": "sample-atelier-terra",
        "initials": "TS",
        "name": "Terra Sample Atelier",
        "tagline": "Synthetic demo atelier",
    },
]

COLOURS: dict[str, str] = {
    "sage": "#9CAF88",
    "terracotta": "#B85C38",
    "ivory": "#F2EDE4",
    "forest": "#2F4F3A",
    "saffron": "#E3A21A",
    "plum": "#6B3F5E",
    "blush": "#E8C4C0",
    "navy": "#24364B",
    "olive": "#6B7A4A",
    "rust": "#A64B2A",
    "charcoal": "#3A3A38",
    "cream": "#F5EFE0",
    "black": "#1F1F1D",
    "mustard": "#C99A2E",
}

# (name, colour, price in whole PKR, style tags)
_RAW_PRODUCTS: dict[str, list[tuple[str, str, int, list[str]]]] = {
    "Dresses": [
        ("Sage Linen Wrap Dress", "sage", 8900, ["Casual", "Formal"]),
        ("Terracotta Crepe Midi Dress", "terracotta", 14200, ["Formal", "Couture"]),
        ("Ivory Cotton Shirt Dress", "ivory", 6800, ["Casual", "Formal"]),
        ("Forest Silk Slip Dress", "forest", 18500, ["Formal", "Couture"]),
        ("Saffron Chiffon Maxi Dress", "saffron", 11200, ["Formal"]),
        ("Plum Velvet Evening Dress", "plum", 27500, ["Couture"]),
        ("Blush Linen Sundress", "blush", 5400, ["Casual"]),
        ("Navy Crepe Shift Dress", "navy", 9600, ["Formal", "Streetwear"]),
        ("Olive Khadi Tunic Dress", "olive", 4200, ["Casual"]),
        ("Rust Satin Wrap Dress", "rust", 31000, ["Couture"]),
    ],
    "Tops": [
        ("Ivory Linen Relaxed Shirt", "ivory", 3200, ["Casual", "Formal"]),
        ("Terracotta Silk Camisole", "terracotta", 4800, ["Casual", "Formal"]),
        ("Sage Cotton Poplin Blouse", "sage", 3900, ["Casual", "Formal"]),
        ("Charcoal Tailored Waistcoat", "charcoal", 12500, ["Formal", "Streetwear"]),
        ("Saffron Chikankari Kurta", "saffron", 7200, ["Formal"]),
        ("Navy Striped Breton Tee", "navy", 1900, ["Casual"]),
        ("Cream Merino Roll Neck", "cream", 6600, ["Casual", "Formal"]),
        ("Olive Utility Overshirt", "olive", 5800, ["Streetwear", "Casual"]),
        ("Black Satin Corset Top", "black", 9400, ["Couture", "Streetwear"]),
        ("Mustard Cotton Kurta", "mustard", 3600, ["Casual", "Formal"]),
    ],
    "Outerwear": [
        ("Terracotta Cropped Bomber", "terracotta", 18500, ["Streetwear", "Casual"]),
        ("Sage Wool Overcoat", "sage", 42000, ["Formal", "Couture"]),
        ("Charcoal Tailored Blazer", "charcoal", 22900, ["Formal", "Streetwear"]),
        ("Ivory Trench Coat", "ivory", 34500, ["Formal", "Couture"]),
        ("Navy Wool Peacoat", "navy", 29800, ["Formal"]),
        ("Rust Suede Jacket", "rust", 26500, ["Streetwear", "Couture"]),
        ("Olive Field Jacket", "olive", 13900, ["Casual", "Streetwear"]),
        ("Plum Velvet Blazer", "plum", 24800, ["Couture", "Formal"]),
        ("Cream Quilted Gilet", "cream", 9800, ["Casual", "Streetwear"]),
        ("Black Tuxedo Jacket", "black", 38900, ["Formal", "Couture"]),
    ],
    "Bottoms": [
        ("Rust Pleated Trousers", "rust", 11500, ["Formal", "Streetwear"]),
        ("Sage Linen Wide-Leg Pants", "sage", 5900, ["Casual", "Formal"]),
        ("Charcoal Tailored Trousers", "charcoal", 10800, ["Formal"]),
        ("Navy Denim Straight Jeans", "navy", 4500, ["Casual", "Streetwear"]),
        ("Olive Cargo Trousers", "olive", 6200, ["Streetwear", "Casual"]),
        ("Cream Pleated Midi Skirt", "cream", 5200, ["Casual", "Formal"]),
        ("Plum Satin Bias Skirt", "plum", 8600, ["Couture", "Formal"]),
        ("Terracotta Linen Shorts", "terracotta", 2800, ["Casual"]),
        ("Black Wide-Leg Trousers", "black", 13400, ["Formal", "Couture"]),
        ("Saffron Printed Palazzo", "saffron", 3900, ["Casual", "Formal"]),
    ],
    "Knitwear": [
        ("Sage Ribbed Cardigan", "sage", 9800, ["Casual", "Couture"]),
        ("Cream Alpaca Crewneck", "cream", 15800, ["Casual", "Couture"]),
        ("Terracotta Wool Turtleneck", "terracotta", 11400, ["Casual", "Formal"]),
        ("Charcoal Cashmere Cardigan", "charcoal", 28500, ["Couture", "Formal"]),
        ("Olive Chunky Knit Sweater", "olive", 7900, ["Casual", "Streetwear"]),
        ("Navy Merino Vest", "navy", 6900, ["Casual", "Formal"]),
        ("Plum Mohair Jumper", "plum", 13200, ["Couture"]),
        ("Ivory Pointelle Cardigan", "ivory", 8700, ["Casual", "Formal"]),
        ("Rust Cable Knit Sweater", "rust", 8400, ["Casual", "Couture"]),
        ("Mustard Cropped Knit Top", "mustard", 4400, ["Streetwear", "Casual"]),
    ],
    "Co-ords": [
        ("Saffron Linen Co-ord Set", "saffron", 14200, ["Casual", "Formal"]),
        ("Sage Cotton Co-ord Set", "sage", 8400, ["Casual", "Couture"]),
        ("Terracotta Silk Co-ord", "terracotta", 17600, ["Formal", "Couture"]),
        ("Navy Linen Shirt & Shorts Set", "navy", 5600, ["Casual", "Streetwear"]),
        ("Ivory Bouclé Skirt Suit", "ivory", 32400, ["Formal", "Couture"]),
        ("Charcoal Knit Co-ord", "charcoal", 16800, ["Formal", "Streetwear"]),
        ("Plum Satin Co-ord Set", "plum", 21600, ["Couture"]),
        ("Olive Utility Co-ord", "olive", 6900, ["Streetwear", "Casual"]),
        ("Blush Cotton Lounge Set", "blush", 3800, ["Casual"]),
        ("Black Crepe Co-ord", "black", 19800, ["Formal", "Couture"]),
    ],
}

CATEGORY_IMAGE_SLUGS = {
    "Dresses": "dress",
    "Tops": "top",
    "Outerwear": "outerwear",
    "Bottoms": "bottoms",
    "Knitwear": "knitwear",
    "Co-ords": "coord",
}

OUTLETS: list[tuple[str, str]] = [
    ("Sample Outlet — Gulberg", "Lahore"),
    ("Sample Outlet — Clifton", "Karachi"),
    ("Sample Outlet — F-7", "Islamabad"),
    ("MODANO Sample Online", "Online (sample)"),
]

SIZES_BY_CATEGORY = {
    "Dresses": ["XS", "S", "M", "L", "XL"],
    "Tops": ["XS", "S", "M", "L", "XL"],
    "Outerwear": ["XS", "S", "M", "L", "XL"],
    "Bottoms": ["28", "30", "32", "34", "36"],
    "Knitwear": ["XS", "S", "M", "L", "XL"],
    "Co-ords": ["XS", "S", "M", "L", "XL"],
}


def build_sample_products() -> list[dict[str, Any]]:
    """Return the deterministic 60-product sample catalogue."""
    products: list[dict[str, Any]] = []
    index = 0
    for category, entries in _RAW_PRODUCTS.items():
        for name, colour, price_pkr, style_tags in entries:
            brand = BRANDS[index % len(BRANDS)]
            outlet, location = OUTLETS[index % len(OUTLETS)]
            product_id = f"sample-{index + 1:03d}"
            products.append(
                {
                    "id": product_id,
                    "name": name,
                    "brand_id": brand["id"],
                    "brand": brand["name"],
                    "category": category,
                    "style_tags": style_tags,
                    "colours": [
                        {"name": colour.capitalize(), "hex": COLOURS[colour]}
                    ],
                    "sizes": SIZES_BY_CATEGORY[category],
                    "price_minor": price_pkr * 100,
                    "currency": "PKR",
                    "stock": 5 + (index * 7) % 26,
                    "image_url": (
                        f"/sample-products/{CATEGORY_IMAGE_SLUGS[category]}.svg"
                    ),
                    "outlet": outlet,
                    "location": location,
                    "seller_id": brand["id"],
                    "seller_name": brand["name"],
                    "is_sample": True,
                    "sample_notice": SAMPLE_NOTICE,
                    "created_at": CATALOG_SEEDED_AT,
                }
            )
            index += 1
    return products
