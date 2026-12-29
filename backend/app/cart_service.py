"""Persisted per-user shopping cart service (Q7)."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field

from app.errors import AppError
from app.firebase import get_db

CARTS_COLLECTION = "carts"
PRODUCTS_COLLECTION = "products"


class CartItemRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    product_id: str = Field(min_length=1, max_length=128)
    size: str = Field(default="M", min_length=1, max_length=20)
    quantity: int = Field(default=1, ge=1, le=20)


class CartItemUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    quantity: int = Field(ge=1, le=20)
    size: str | None = Field(default=None, min_length=1, max_length=20)


class CartItemView(BaseModel):
    product_id: str
    title: str
    brand: str
    size: str
    quantity: int
    unit_price_minor: int
    line_total_minor: int
    stock_available: int
    currency: str = "PKR"
    image_url: str | None = None


class CartResponse(BaseModel):
    items: list[CartItemView]
    item_count: int
    subtotal_minor: int
    currency: str = "PKR"
    updated_at: str


def _load_product(product_id: str) -> dict[str, Any]:
    db = get_db()
    snap = db.collection(PRODUCTS_COLLECTION).document(product_id).get()
    if not snap.exists:
        raise AppError(status_code=404, code="product_not_found", message="Product not found.")
    data = snap.to_dict() or {}
    if data.get("status") == "archived":
        raise AppError(status_code=409, code="product_archived", message="Product is archived.")
    return data


def _build_cart_response(raw_items: list[dict[str, Any]], updated_at: str) -> CartResponse:
    views: list[CartItemView] = []
    subtotal = 0
    total_qty = 0
    for entry in raw_items:
        pid = str(entry.get("product_id", ""))
        if not pid:
            continue
        db = get_db()
        snap = db.collection(PRODUCTS_COLLECTION).document(pid).get()
        if not snap.exists:
            continue
        prod = snap.to_dict() or {}
        if prod.get("status") == "archived":
            continue
        unit_price = int(prod.get("price_minor", 0))
        qty = int(entry.get("quantity", 1))
        stock = int(prod.get("stock", 0))
        line_total = unit_price * qty
        subtotal += line_total
        total_qty += qty
        views.append(
            CartItemView(
                product_id=pid,
                title=str(prod.get("name") or prod.get("title") or pid),
                brand=str(prod.get("brand") or prod.get("seller_name") or "MODANO"),
                size=str(entry.get("size", "M")),
                quantity=qty,
                unit_price_minor=unit_price,
                line_total_minor=line_total,
                stock_available=stock,
                image_url=prod.get("image_url"),
            )
        )
    return CartResponse(
        items=views,
        item_count=total_qty,
        subtotal_minor=subtotal,
        updated_at=updated_at,
    )


def get_cart(uid: str) -> CartResponse:
    db = get_db()
    snap = db.collection(CARTS_COLLECTION).document(uid).get()
    if not snap.exists:
        return CartResponse(
            items=[],
            item_count=0,
            subtotal_minor=0,
            updated_at=datetime.now(UTC).isoformat(),
        )
    data = snap.to_dict() or {}
    return _build_cart_response(
        list(data.get("items") or []),
        str(data.get("updated_at") or datetime.now(UTC).isoformat()),
    )


def add_cart_item(uid: str, payload: CartItemRequest) -> CartResponse:
    prod = _load_product(payload.product_id)
    stock = int(prod.get("stock", 0))
    if stock < payload.quantity:
        raise AppError(
            status_code=409,
            code="insufficient_stock",
            message=f"Only {stock} item(s) available in stock.",
        )

    db = get_db()
    ref = db.collection(CARTS_COLLECTION).document(uid)
    snap = ref.get()
    items: list[dict[str, Any]] = list((snap.to_dict() or {}).get("items") or []) if snap.exists else []

    updated = False
    for item in items:
        if item.get("product_id") == payload.product_id and item.get("size") == payload.size:
            new_qty = int(item.get("quantity", 0)) + payload.quantity
            if new_qty > stock:
                raise AppError(
                    status_code=409,
                    code="insufficient_stock",
                    message=f"Only {stock} item(s) available in stock.",
                )
            item["quantity"] = new_qty
            updated = True
            break

    if not updated:
        items.append(
            {
                "product_id": payload.product_id,
                "size": payload.size,
                "quantity": payload.quantity,
            }
        )

    now = datetime.now(UTC).isoformat()
    ref.set({"uid": uid, "items": items, "updated_at": now})
    return _build_cart_response(items, now)


def update_cart_item(uid: str, product_id: str, payload: CartItemUpdateRequest) -> CartResponse:
    prod = _load_product(product_id)
    stock = int(prod.get("stock", 0))
    if stock < payload.quantity:
        raise AppError(
            status_code=409,
            code="insufficient_stock",
            message=f"Only {stock} item(s) available in stock.",
        )

    db = get_db()
    ref = db.collection(CARTS_COLLECTION).document(uid)
    snap = ref.get()
    if not snap.exists:
        raise AppError(status_code=404, code="cart_item_not_found", message="Cart item not found.")

    items: list[dict[str, Any]] = list((snap.to_dict() or {}).get("items") or [])
    found = False
    for item in items:
        if item.get("product_id") == product_id:
            item["quantity"] = payload.quantity
            if payload.size:
                item["size"] = payload.size
            found = True
            break

    if not found:
        raise AppError(status_code=404, code="cart_item_not_found", message="Cart item not found.")

    now = datetime.now(UTC).isoformat()
    ref.set({"uid": uid, "items": items, "updated_at": now})
    return _build_cart_response(items, now)


def remove_cart_item(uid: str, product_id: str) -> CartResponse:
    db = get_db()
    ref = db.collection(CARTS_COLLECTION).document(uid)
    snap = ref.get()
    if not snap.exists:
        return get_cart(uid)
    items = [
        item
        for item in list((snap.to_dict() or {}).get("items") or [])
        if item.get("product_id") != product_id
    ]
    now = datetime.now(UTC).isoformat()
    ref.set({"uid": uid, "items": items, "updated_at": now})
    return _build_cart_response(items, now)


def clear_cart(uid: str) -> CartResponse:
    db = get_db()
    now = datetime.now(UTC).isoformat()
    db.collection(CARTS_COLLECTION).document(uid).set({"uid": uid, "items": [], "updated_at": now})
    return CartResponse(items=[], item_count=0, subtotal_minor=0, updated_at=now)
