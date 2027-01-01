"""Public catalog reads, deterministic filtering and facet generation."""

from __future__ import annotations

from typing import Any

from fastapi import Request

from app.firebase import get_db
from app.garment_service import build_garment_access_url
from app.merch_catalog import MERCH_BRAND
from app.outfit import worn_fields
from app.sample_catalog import BRANDS, PRODUCTS_COLLECTION


def list_active_products() -> list[dict[str, Any]]:
    collection = get_db().collection(PRODUCTS_COLLECTION)
    products: list[dict[str, Any]] = []
    for doc in collection.stream():
        data = doc.to_dict() or {}
        if data.get("id") and data.get("status") != "archived":
            products.append(data)
    products.sort(key=lambda item: str(item["id"]))
    return products


def _contains_ci(values: list[Any], expected: str) -> bool:
    target = expected.strip().lower()
    return any(str(value).strip().lower() == target for value in values)


def filter_products(
    products: list[dict[str, Any]],
    *,
    q: str | None = None,
    category: str | None = None,
    brand_id: str | None = None,
    style: str | None = None,
    colour: str | None = None,
    size: str | None = None,
    outlet: str | None = None,
    location: str | None = None,
    min_price_minor: int | None = None,
    max_price_minor: int | None = None,
) -> list[dict[str, Any]]:
    terms = [term for term in (q or "").lower().split() if term]
    matches: list[dict[str, Any]] = []
    for product in products:
        haystack = " ".join(
            [
                str(product.get("name", "")),
                str(product.get("brand", "")),
                str(product.get("category", "")),
                " ".join(str(tag) for tag in product.get("style_tags", [])),
                " ".join(
                    str(colour_item.get("name", ""))
                    for colour_item in product.get("colours", [])
                ),
                " ".join(str(item) for item in product.get("sizes", [])),
                str(product.get("outlet", "")),
                str(product.get("location", "")),
                str(product.get("description", "")),
            ]
        ).lower()
        if terms and not all(term in haystack for term in terms):
            continue
        if category and str(product.get("category", "")).lower() != category.lower():
            continue
        if brand_id and str(product.get("brand_id", "")).lower() != brand_id.lower():
            continue
        if style and not _contains_ci(list(product.get("style_tags", [])), style):
            continue
        if colour and not _contains_ci(
            [item.get("name", "") for item in product.get("colours", [])], colour
        ):
            continue
        if size and not _contains_ci(list(product.get("sizes", [])), size):
            continue
        if outlet and str(product.get("outlet", "")).lower() != outlet.lower():
            continue
        if location and str(product.get("location", "")).lower() != location.lower():
            continue
        price = int(product.get("price_minor", 0))
        if min_price_minor is not None and price < min_price_minor:
            continue
        if max_price_minor is not None and price > max_price_minor:
            continue
        matches.append(product)
    return matches


def build_facets(products: list[dict[str, Any]]) -> dict[str, Any]:
    categories = sorted({str(item.get("category", "")) for item in products} - {""})
    styles = sorted(
        {
            str(tag)
            for product in products
            for tag in product.get("style_tags", [])
            if str(tag)
        }
    )
    colours = sorted(
        {
            str(colour_item.get("name", ""))
            for product in products
            for colour_item in product.get("colours", [])
            if colour_item.get("name")
        }
    )
    sizes_set = {
        str(size)
        for product in products
        for size in product.get("sizes", [])
        if str(size)
    }
    sizes = sorted(
        sizes_set,
        key=lambda value: (
            not value.isdigit(),
            int(value) if value.isdigit() else value,
        ),
    )
    outlets = sorted({str(item.get("outlet", "")) for item in products} - {""})
    locations = sorted({str(item.get("location", "")) for item in products} - {""})
    prices = [int(item.get("price_minor", 0)) for item in products]

    brands: list[dict[str, str]] = [dict(MERCH_BRAND), *(dict(brand) for brand in BRANDS)]
    known_brand_ids = {brand["id"] for brand in brands}
    for product in products:
        if product.get("is_sample"):
            continue
        brand_id = str(product.get("brand_id") or "")
        if not brand_id or brand_id in known_brand_ids:
            continue
        name = str(
            product.get("brand") or product.get("seller_name") or "Independent Seller"
        )
        initials = "".join(part[0] for part in name.split()[:2]).upper() or "S"
        brands.append(
            {
                "id": brand_id,
                "initials": initials,
                "name": name,
                "tagline": "Independent seller listing",
            }
        )
        known_brand_ids.add(brand_id)

    return {
        "brands": brands,
        "categories": categories,
        "styles": styles,
        "colours": colours,
        "sizes": sizes,
        "outlets": outlets,
        "locations": locations,
        "max_price_minor": max(prices) if prices else 0,
    }


def catalog_view(request: Request, product: dict[str, Any]) -> dict[str, Any]:
    view = dict(product)
    if not view.get("is_sample") and view.get("garment_image_id"):
        url, _ = build_garment_access_url(request, str(view["garment_image_id"]))
        view["image_url"] = url
    view["description"] = str(view.get("description") or "")
    view.update(worn_fields(str(view.get("name") or ""), str(view.get("category") or "")))
    return view


def read_catalog(
    request: Request,
    *,
    q: str | None = None,
    category: str | None = None,
    brand_id: str | None = None,
    style: str | None = None,
    colour: str | None = None,
    size: str | None = None,
    outlet: str | None = None,
    location: str | None = None,
    min_price_minor: int | None = None,
    max_price_minor: int | None = None,
    limit: int = 100,
    offset: int = 0,
) -> dict[str, Any]:
    products = list_active_products()
    matched = filter_products(
        products,
        q=q,
        category=category,
        brand_id=brand_id,
        style=style,
        colour=colour,
        size=size,
        outlet=outlet,
        location=location,
        min_price_minor=min_price_minor,
        max_price_minor=max_price_minor,
    )
    return {
        "items": [
            catalog_view(request, item) for item in matched[offset : offset + limit]
        ],
        "total": len(matched),
        "catalog_total": len(products),
        "is_sample_catalog": bool(products)
        and all(bool(item.get("is_sample")) for item in products),
        "facets": build_facets(products),
    }


def read_product(request: Request, product_id: str) -> dict[str, Any] | None:
    snapshot = get_db().collection(PRODUCTS_COLLECTION).document(product_id).get()
    if not snapshot.exists:
        return None
    product = snapshot.to_dict() or {}
    if not product.get("id") or product.get("status") == "archived":
        return None
    return catalog_view(request, product)
