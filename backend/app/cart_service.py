"""Persisted per-user shopping cart service (Q7).

A cart line is one product in one size. Stock is shared by all sizes of a
product, so limits always apply to the product's total quantity.
"""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

from fastapi import Request
from google.cloud import firestore
from google.cloud.firestore import Transaction
from pydantic import BaseModel, ConfigDict, Field

from app.catalog_service import catalog_view
from app.errors import AppError
from app.firebase import get_db

CARTS_COLLECTION = "carts"
PRODUCTS_COLLECTION = "products"


class CartItemRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    product_id: str = Field(min_length=1, max_length=128)
    size: str = Field(min_length=1, max_length=20)
    quantity: int = Field(default=1, ge=1, le=20)


class CartItemUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    size: str = Field(min_length=1, max_length=20)
    quantity: int = Field(ge=1, le=20)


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
    available: bool = True


class CartResponse(BaseModel):
    items: list[CartItemView]
    item_count: int
    subtotal_minor: int
    currency: str = "PKR"
    updated_at: str


def _now() -> str:
    return datetime.now(UTC).isoformat()


def _stock_error(stock: int) -> AppError:
    message = "This item is sold out." if stock <= 0 else f"Only {stock} left in stock."
    return AppError(409, "insufficient_stock", message)


def _response(request: Request, items: list[dict[str, Any]], updated_at: str) -> CartResponse:
    db = get_db()
    ids = list({str(item["product_id"]) for item in items})
    refs = [db.collection(PRODUCTS_COLLECTION).document(pid) for pid in ids]
    products = {snap.id: snap.to_dict() or {} for snap in db.get_all(refs)} if refs else {}
    wanted: dict[str, int] = {}
    for item in items:
        pid = str(item["product_id"])
        wanted[pid] = wanted.get(pid, 0) + int(item["quantity"])

    views: list[CartItemView] = []
    for item in items:
        pid = str(item["product_id"])
        product = products.get(pid) or {}
        quantity = int(item["quantity"])
        price = int(product.get("price_minor", 0))
        stock = int(product.get("stock", 0))
        listed = bool(product) and product.get("status") != "archived"
        views.append(
            CartItemView(
                product_id=pid,
                title=str(product.get("name") or "Item no longer sold"),
                brand=str(product.get("brand") or product.get("seller_name") or ""),
                size=str(item["size"]),
                quantity=quantity,
                unit_price_minor=price,
                line_total_minor=price * quantity,
                stock_available=stock,
                image_url=catalog_view(request, product).get("image_url") if listed else None,
                available=listed and stock >= wanted[pid],
            )
        )
    return CartResponse(
        items=views,
        item_count=sum(view.quantity for view in views),
        subtotal_minor=sum(view.line_total_minor for view in views),
        updated_at=updated_at,
    )


def get_cart(request: Request, uid: str) -> CartResponse:
    snap = get_db().collection(CARTS_COLLECTION).document(uid).get()
    data = (snap.to_dict() or {}) if snap.exists else {}
    return _response(request, list(data.get("items") or []), str(data.get("updated_at") or _now()))


def _set_quantity(
    request: Request, uid: str, product_id: str, size: str, quantity: int, *, add: bool
) -> CartResponse:
    db = get_db()
    cart_ref = db.collection(CARTS_COLLECTION).document(uid)
    product_ref = db.collection(PRODUCTS_COLLECTION).document(product_id)

    @firestore.transactional
    def _run(tx: Transaction) -> tuple[list[dict[str, Any]], str]:
        product_snap = product_ref.get(transaction=tx)
        cart_snap = cart_ref.get(transaction=tx)
        product = (product_snap.to_dict() or {}) if product_snap.exists else {}
        if not product or product.get("status") == "archived":
            raise AppError(404, "product_not_found", "This item is no longer sold.")
        sizes = [str(value) for value in product.get("sizes") or []]
        if size not in sizes:
            raise AppError(
                422, "invalid_size", "Choose one of these sizes: " + ", ".join(sizes) + "."
            )
        if product.get("owner_uid") == uid:
            raise AppError(409, "self_purchase", "You cannot buy your own product.")

        items = list((cart_snap.to_dict() or {}).get("items") or []) if cart_snap.exists else []
        line = next(
            (i for i in items if i["product_id"] == product_id and i["size"] == size), None
        )
        if line is None:
            if not add:
                raise AppError(404, "cart_item_not_found", "That item is not in your cart.")
            line = {"product_id": product_id, "size": size, "quantity": 0}
            items.append(line)
        line["quantity"] = int(line["quantity"]) + quantity if add else quantity
        stock = int(product.get("stock", 0))
        if sum(int(i["quantity"]) for i in items if i["product_id"] == product_id) > stock:
            raise _stock_error(stock)
        now = _now()
        tx.set(cart_ref, {"uid": uid, "items": items, "updated_at": now})
        return items, now

    items, now = _run(db.transaction())
    return _response(request, items, now)


def add_cart_item(request: Request, uid: str, payload: CartItemRequest) -> CartResponse:
    return _set_quantity(
        request, uid, payload.product_id, payload.size, payload.quantity, add=True
    )


def update_cart_item(
    request: Request, uid: str, product_id: str, payload: CartItemUpdateRequest
) -> CartResponse:
    return _set_quantity(request, uid, product_id, payload.size, payload.quantity, add=False)


def remove_cart_item(request: Request, uid: str, product_id: str, size: str) -> CartResponse:
    db = get_db()
    ref = db.collection(CARTS_COLLECTION).document(uid)

    @firestore.transactional
    def _run(tx: Transaction) -> tuple[list[dict[str, Any]], str]:
        snap = ref.get(transaction=tx)
        items = [
            item
            for item in list((snap.to_dict() or {}).get("items") or [])
            if not (item["product_id"] == product_id and item["size"] == size)
        ]
        now = _now()
        tx.set(ref, {"uid": uid, "items": items, "updated_at": now})
        return items, now

    items, now = _run(db.transaction())
    return _response(request, items, now)


def clear_cart(uid: str) -> CartResponse:
    now = _now()
    get_db().collection(CARTS_COLLECTION).document(uid).set(
        {"uid": uid, "items": [], "updated_at": now}
    )
    return CartResponse(items=[], item_count=0, subtotal_minor=0, updated_at=now)
