"""Deterministic sample catalogue of 46 clearly labelled demo products.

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
    "emerald": "#0F5B48",
    "burgundy": "#6E1F2B",
    "maroon": "#5A1E26",
    "champagne": "#E6D2B0",
    "camel": "#C19A6B",
    "beige": "#CDB79C",
    "mint": "#B9CDB4",
    "chocolate": "#3E2A20",
    "sky blue": "#A9BFE3",
    "denim blue": "#5F7F9F",
}

# (picture, name, colour, price in whole PKR, style tags)
_RAW_PRODUCTS: dict[str, list[tuple[str, str, str, int, str]]] = {
    "Dresses": [
        ("blue-floral-dress", "Blue Floral Smocked Dress", "cream", 7400, "Casual"),
        ("emerald-gown", "Emerald Embroidered Gown", "emerald", 38500, "Formal Couture"),
        ("burgundy-gown", "Burgundy Embroidered Gown", "burgundy", 38500, "Formal Couture"),
        ("navy-gown", "Navy Embroidered Gown", "navy", 38500, "Formal Couture"),
        ("saffron-gown", "Saffron Embroidered Gown", "saffron", 38500, "Formal Couture"),
        ("mint-couture-gown", "Mint Petal Couture Gown", "mint", 64000, "Couture"),
    ],
    "Formal": [
        ("black-embellished-saree", "Black Embellished Saree", "black", 26500, "Formal Couture"),
        ("burgundy-saree", "Burgundy Embroidered Saree", "burgundy", 29500, "Formal Couture"),
    ],
    "Kurta & Shalwar": [
        ("maroon-embroidered-kurta", "Maroon Embroidered Kurta", "maroon", 9800, "Formal Casual"),
    ],
    "Tops": [
        ("navy-satin-blouse", "Navy Satin Blouse", "navy", 5400, "Formal Casual"),
        ("champagne-satin-blouse", "Champagne Satin Blouse", "champagne", 5400, "Formal Casual"),
        ("blue-oversized-shirt", "Blue Oversized Shirt", "sky blue", 4200, "Casual Streetwear"),
        ("emerald-wrap-top", "Emerald Satin Wrap Top", "emerald", 5900, "Formal Casual"),
        ("floral-ruffle-blouse", "Floral Ruffle Blouse", "cream", 4800, "Casual"),
        ("black-square-neck-top", "Black Square-Neck Top", "black", 2600, "Casual Streetwear"),
        ("olive-linen-shirt", "Olive Linen Shirt", "olive", 5200, "Casual Formal"),
        ("terracotta-linen-shirt", "Terracotta Linen Shirt", "terracotta", 5200, "Casual Formal"),
        ("black-button-blouse", "Black Button Blouse", "black", 3900, "Formal Casual"),
        ("saffron-linen-shirt", "Saffron Linen Shirt", "saffron", 5200, "Casual Formal"),
    ],
    "Outerwear": [
        ("brown-biker-jacket", "Brown Biker Jacket", "chocolate", 24500, "Streetwear Casual"),
        ("black-tailored-blazer", "Black Tailored Blazer", "black", 18900, "Formal Streetwear"),
        ("navy-blazer", "Midnight Wool Blazer", "navy", 21500, "Formal"),
        ("sage-wool-coat", "Sage Wool Overcoat", "sage", 32000, "Formal Couture"),
        ("cream-tweed-jacket", "Cream Tweed Jacket", "cream", 16800, "Formal Couture"),
    ],
    "Bottoms": [
        ("wide-leg-blue-jeans", "Wide-Leg Blue Jeans", "denim blue", 5600, "Casual Streetwear"),
        ("ivory-wide-leg-trousers", "Ivory Wide-Leg Trousers", "ivory", 7800, "Formal Casual"),
        ("camel-trousers", "Camel Tailored Trousers", "camel", 8600, "Formal"),
        ("olive-trousers", "Olive Pleated Trousers", "olive", 8200, "Formal Casual"),
        ("champagne-slip-skirt", "Champagne Satin Slip Skirt", "champagne", 6900, "Formal Couture"),
        ("beige-pleated-trousers", "Beige Pleated Trousers", "beige", 7200, "Formal Casual"),
        ("ivory-straight-trousers", "Ivory Straight Trousers", "ivory", 7200, "Formal Casual"),
    ],
    "Knitwear": [
        ("brown-ribbed-turtleneck", "Brown Ribbed Turtleneck", "chocolate", 5800, "Casual Formal"),
        ("ivory-cable-knit-sweater", "Ivory Cable-Knit Sweater", "ivory", 7900, "Casual"),
        ("black-gold-button-cardigan", "Gold-Button Cardigan", "black", 8400, "Formal Couture"),
        ("burgundy-v-neck-cardigan", "Burgundy V-Neck Cardigan", "burgundy", 7600, "Casual Formal"),
        ("striped-sweater", "Striped Cotton Sweater", "cream", 5200, "Casual"),
        ("chocolate-hoodie", "Chocolate Relaxed Hoodie", "chocolate", 4900, "Casual Streetwear"),
        ("cream-knit-polo", "Cream Ribbed Knit Polo", "cream", 6200, "Casual Formal"),
        ("ivory-roll-neck", "Ivory Roll Neck", "ivory", 6600, "Casual Formal"),
        ("rust-cardigan", "Rust Open Cardigan", "rust", 7800, "Casual Couture"),
        ("plum-collar-cardigan", "Plum Ribbed Cardigan", "plum", 7200, "Casual Couture"),
        ("forest-collar-cardigan", "Forest Ribbed Cardigan", "forest", 7200, "Casual"),
        ("navy-collar-cardigan", "Navy Ribbed Cardigan", "navy", 7200, "Casual"),
        ("terracotta-collar-cardigan", "Terracotta Ribbed Cardigan", "terracotta", 7200, "Casual"),
        ("mustard-knit-polo", "Mustard Knit Polo", "mustard", 6400, "Casual"),
    ],
    "Co-ords": [
        ("ivory-satin-suit", "Ivory Satin Suit", "ivory", 34500, "Formal Couture"),
    ],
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
    "Formal": ["XS", "S", "M", "L", "XL"],
    "Kurta & Shalwar": ["XS", "S", "M", "L", "XL"],
    "Bottoms": ["28", "30", "32", "34", "36"],
    "Knitwear": ["XS", "S", "M", "L", "XL"],
    "Co-ords": ["XS", "S", "M", "L", "XL"],
}


def build_sample_products() -> list[dict[str, Any]]:
    """Return the deterministic sample catalogue."""
    products: list[dict[str, Any]] = []
    index = 0
    for category, entries in _RAW_PRODUCTS.items():
        for picture, name, colour, price_pkr, style_tags in entries:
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
                    "style_tags": style_tags.split(),
                    "colours": [
                        {"name": colour.title(), "hex": COLOURS[colour]}
                    ],
                    "sizes": SIZES_BY_CATEGORY[category],
                    "price_minor": price_pkr * 100,
                    "currency": "PKR",
                    "stock": 5 + (index * 7) % 26,
                    "image_url": f"/sample-products/{picture}.jpg",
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
