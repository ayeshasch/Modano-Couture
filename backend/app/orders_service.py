"""Atomic demo checkout, order history, cancellation, and thrift settlement (Q9 & Q10)."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import Any

from google.cloud import firestore
from google.cloud.firestore import Transaction
from pydantic import BaseModel, ConfigDict, Field

from app.cart_service import CARTS_COLLECTION, PRODUCTS_COLLECTION
from app.errors import AppError
from app.firebase import get_db
from app.thrift_service import THRIFT_COLLECTION
from app.wallet_service import (
    compute_account_balance,
    post_journal_entry_in_tx,
    user_account,
)

ORDERS_COLLECTION = "orders"
ORDER_OPS_COLLECTION = "order_operations"


class CheckoutRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    idempotency_key: str = Field(min_length=4, max_length=128)


class OrderItemRecord(BaseModel):
    product_id: str
    title: str
    size: str
    quantity: int
    unit_price_minor: int
    line_total_minor: int


class OrderRecord(BaseModel):
    id: str
    buyer_uid: str
    seller_uid: str | None = None
    order_type: str  # "catalog" | "thrift"
    status: str  # "paid" | "cancelled" | "refunded"
    items: list[OrderItemRecord]
    total_minor: int
    currency: str = "PKR"
    created_at: str
    updated_at: str


class OrderListResponse(BaseModel):
    items: list[OrderRecord]


def checkout_cart(uid: str, payload: CheckoutRequest) -> OrderRecord:
    db = get_db()
    op_key = f"checkout:{uid}:{payload.idempotency_key}"
    existing_op = db.collection(ORDER_OPS_COLLECTION).document(op_key).get()
    if existing_op.exists:
        oid = str((existing_op.to_dict() or {}).get("order_id", ""))
        snap = db.collection(ORDERS_COLLECTION).document(oid).get()
        if snap.exists:
            return OrderRecord(**(snap.to_dict() or {}))

    balance, _, _ = compute_account_balance(db, user_account(uid))
    transaction = db.transaction()

    @firestore.transactional
    def _run(tx: Transaction) -> dict[str, Any]:
        cart_ref = db.collection(CARTS_COLLECTION).document(uid)
        cart_snap = cart_ref.get(transaction=tx)
        raw_items: list[dict[str, Any]] = (
            list((cart_snap.to_dict() or {}).get("items") or [])
            if cart_snap.exists
            else []
        )
        if not raw_items:
            raise AppError(status_code=400, code="empty_cart", message="Your cart is empty.")

        order_items: list[dict[str, Any]] = []
        total_minor = 0
        prod_updates: list[tuple[Any, int]] = []

        for entry in raw_items:
            pid = str(entry.get("product_id", ""))
            qty = int(entry.get("quantity", 1))
            prod_ref = db.collection(PRODUCTS_COLLECTION).document(pid)
            prod_snap = prod_ref.get(transaction=tx)
            if not prod_snap.exists:
                raise AppError(
                    status_code=404,
                    code="product_not_found",
                    message=f"Product {pid} not found.",
                )
            prod = prod_snap.to_dict() or {}
            if prod.get("status") == "archived":
                raise AppError(
                    status_code=409,
                    code="product_archived",
                    message=f"Product {pid} is archived.",
                )
            stock = int(prod.get("stock", 0))
            if stock < qty:
                raise AppError(
                    status_code=409,
                    code="insufficient_stock",
                    message=f"Insufficient stock for {prod.get('name', pid)}.",
                )
            unit_price = int(prod.get("price_minor", 0))
            line_total = unit_price * qty
            total_minor += line_total
            prod_updates.append((prod_ref, stock - qty))
            order_items.append(
                {
                    "product_id": pid,
                    "title": str(prod.get("name") or prod.get("title") or pid),
                    "size": str(entry.get("size", "M")),
                    "quantity": qty,
                    "unit_price_minor": unit_price,
                    "line_total_minor": line_total,
                }
            )

        if balance < total_minor:
            raise AppError(
                status_code=409,
                code="insufficient_funds",
                message="Insufficient wallet balance for checkout.",
            )

        order_id = f"ord-{uuid.uuid4().hex}"
        now = datetime.now(UTC).isoformat()
        post_journal_entry_in_tx(
            tx,
            db,
            operation_id=f"order-pay:{order_id}",
            debit_account=user_account(uid),
            credit_account="system:clearing",
            amount_minor=total_minor,
            description=f"Catalog order {order_id}",
            reference_type="order",
            reference_id=order_id,
        )

        for prod_ref, new_stock in prod_updates:
            tx.update(prod_ref, {"stock": new_stock})

        order_doc: dict[str, Any] = {
            "id": order_id,
            "buyer_uid": uid,
            "seller_uid": None,
            "order_type": "catalog",
            "status": "paid",
            "items": order_items,
            "total_minor": total_minor,
            "currency": "PKR",
            "created_at": now,
            "updated_at": now,
        }
        tx.set(db.collection(ORDERS_COLLECTION).document(order_id), order_doc)
        tx.set(
            db.collection(ORDER_OPS_COLLECTION).document(op_key),
            {"order_id": order_id, "created_at": now},
        )
        tx.set(cart_ref, {"uid": uid, "items": [], "updated_at": now})
        return order_doc

    doc = _run(transaction)
    return OrderRecord(**doc)


def buy_thrift_listing(buyer_uid: str, listing_id: str) -> OrderRecord:
    """Q10: Atomic thrift sale settlement (buyer debit + seller credit + sold status)."""
    db = get_db()
    balance, _, _ = compute_account_balance(db, user_account(buyer_uid))
    transaction = db.transaction()

    @firestore.transactional
    def _run(tx: Transaction) -> dict[str, Any]:
        listing_ref = db.collection(THRIFT_COLLECTION).document(listing_id)
        snap = listing_ref.get(transaction=tx)
        if not snap.exists:
            raise AppError(status_code=404, code="listing_not_found", message="Listing not found.")
        listing = snap.to_dict() or {}
        if listing.get("status") != "active" or int(listing.get("stock", 0)) < 1:
            raise AppError(status_code=409, code="listing_sold", message="Listing is no longer available.")
        if listing.get("moderation_status") != "approved":
            raise AppError(status_code=409, code="listing_not_approved", message="Listing is not approved.")
        seller_uid = str(listing.get("owner_uid", ""))
        if seller_uid == buyer_uid:
            raise AppError(status_code=409, code="self_purchase", message="You cannot buy your own listing.")

        price_minor = int(listing.get("price_minor", 0))
        if balance < price_minor:
            raise AppError(
                status_code=409,
                code="insufficient_funds",
                message="Insufficient wallet balance.",
            )

        order_id = f"ord-{uuid.uuid4().hex}"
        now = datetime.now(UTC).isoformat()

        post_journal_entry_in_tx(
            tx,
            db,
            operation_id=f"thrift-sale:{listing_id}",
            debit_account=user_account(buyer_uid),
            credit_account=user_account(seller_uid),
            amount_minor=price_minor,
            description=f"Thrift purchase: {listing.get('title', listing_id)}",
            reference_type="thrift_order",
            reference_id=order_id,
        )

        tx.update(
            listing_ref,
            {
                "status": "sold",
                "stock": 0,
                "sold_at": now,
                "buyer_uid": buyer_uid,
                "updated_at": now,
            },
        )

        order_doc: dict[str, Any] = {
            "id": order_id,
            "buyer_uid": buyer_uid,
            "seller_uid": seller_uid,
            "order_type": "thrift",
            "status": "paid",
            "items": [
                {
                    "product_id": listing_id,
                    "title": str(listing.get("title", listing_id)),
                    "size": str(listing.get("size", "M")),
                    "quantity": 1,
                    "unit_price_minor": price_minor,
                    "line_total_minor": price_minor,
                }
            ],
            "total_minor": price_minor,
            "currency": "PKR",
            "created_at": now,
            "updated_at": now,
        }
        tx.set(db.collection(ORDERS_COLLECTION).document(order_id), order_doc)
        return order_doc

    doc = _run(transaction)
    return OrderRecord(**doc)


def list_orders(uid: str) -> list[OrderRecord]:
    db = get_db()
    docs = (
        db.collection(ORDERS_COLLECTION)
        .where(filter=firestore.FieldFilter("buyer_uid", "==", uid))
        .stream()
    )
    items = [OrderRecord(**(doc.to_dict() or {})) for doc in docs]
    items.sort(key=lambda o: o.created_at, reverse=True)
    return items


def cancel_or_refund_order(uid: str, order_id: str) -> OrderRecord:
    db = get_db()
    transaction = db.transaction()

    @firestore.transactional
    def _run(tx: Transaction) -> dict[str, Any]:
        order_ref = db.collection(ORDERS_COLLECTION).document(order_id)
        snap = order_ref.get(transaction=tx)
        if not snap.exists:
            raise AppError(status_code=404, code="order_not_found", message="Order not found.")
        order = snap.to_dict() or {}
        if order.get("buyer_uid") != uid:
            raise AppError(status_code=404, code="order_not_found", message="Order not found.")
        if order.get("status") in ("cancelled", "refunded"):
            return order

        order_type = order.get("order_type", "catalog")
        total_minor = int(order.get("total_minor", 0))
        debit_acct = (
            user_account(str(order.get("seller_uid")))
            if order_type == "thrift" and order.get("seller_uid")
            else "system:clearing"
        )
        new_status = "refunded" if order_type == "thrift" else "cancelled"

        post_journal_entry_in_tx(
            tx,
            db,
            operation_id=f"order-refund:{order_id}",
            debit_account=debit_acct,
            credit_account=user_account(uid),
            amount_minor=total_minor,
            description=f"Refund for order {order_id}",
            reference_type="order_refund",
            reference_id=order_id,
        )

        if order_type == "catalog":
            for item in order.get("items") or []:
                pid = str(item.get("product_id", ""))
                qty = int(item.get("quantity", 0))
                prod_ref = db.collection(PRODUCTS_COLLECTION).document(pid)
                prod_snap = prod_ref.get(transaction=tx)
                if prod_snap.exists:
                    cur_stock = int((prod_snap.to_dict() or {}).get("stock", 0))
                    tx.update(prod_ref, {"stock": cur_stock + qty})

        now = datetime.now(UTC).isoformat()
        tx.update(order_ref, {"status": new_status, "updated_at": now})
        order["status"] = new_status
        order["updated_at"] = now
        return order

    doc = _run(transaction)
    return OrderRecord(**doc)
