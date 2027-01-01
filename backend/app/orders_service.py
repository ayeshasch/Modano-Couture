"""Atomic demo checkout, order history, cancellation, and thrift settlement (Q9 & Q10)."""

from __future__ import annotations

import hashlib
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
from app.transactions import run_transaction
from app.wallet_service import read_spendable, user_account, write_entry

ORDERS_COLLECTION = "orders"
ORDER_OPS_COLLECTION = "order_operations"
SHOP_ACCOUNT = "system:clearing"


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


class SaleRecord(BaseModel):
    """One order as its seller sees it: only their own pieces, never who bought them."""

    id: str
    order_type: str
    status: str
    items: list[OrderItemRecord]
    total_minor: int
    currency: str = "PKR"
    created_at: str


class SaleListResponse(BaseModel):
    items: list[SaleRecord]


def _insufficient_funds() -> AppError:
    return AppError(
        409, "insufficient_funds", "Your Modano wallet does not have enough money for this."
    )


def checkout_cart(uid: str, payload: CheckoutRequest) -> OrderRecord:
    """Pay for the whole cart from the wallet, or change nothing at all."""
    db = get_db()
    cart_ref = db.collection(CARTS_COLLECTION).document(uid)
    op_ref = db.collection(ORDER_OPS_COLLECTION).document(
        "checkout:" + hashlib.sha256(f"{uid}:{payload.idempotency_key}".encode()).hexdigest()
    )

    def _run(tx: Transaction) -> dict[str, Any]:
        # All reads first: Firestore refuses a read that follows a write.
        op_snap = op_ref.get(transaction=tx)
        if op_snap.exists:
            order_id = str((op_snap.to_dict() or {})["order_id"])
            done = db.collection(ORDERS_COLLECTION).document(order_id).get(transaction=tx)
            return done.to_dict() or {}

        cart_snap = cart_ref.get(transaction=tx)
        lines = list((cart_snap.to_dict() or {}).get("items") or []) if cart_snap.exists else []
        if not lines:
            raise AppError(400, "empty_cart", "Your cart is empty.")

        wanted: dict[str, int] = {}
        for line in lines:
            pid = str(line["product_id"])
            wanted[pid] = wanted.get(pid, 0) + int(line["quantity"])
        products: dict[str, dict[str, Any]] = {}
        for pid in sorted(wanted):
            snap = db.collection(PRODUCTS_COLLECTION).document(pid).get(transaction=tx)
            product = (snap.to_dict() or {}) if snap.exists else {}
            name = str(product.get("name") or "An item in your cart")
            if not product or product.get("status") == "archived":
                raise AppError(409, "product_unavailable", f"{name} is no longer sold.")
            if product.get("owner_uid") == uid:
                raise AppError(409, "self_purchase", "You cannot buy your own product.")
            if int(product.get("stock", 0)) < wanted[pid]:
                raise AppError(409, "insufficient_stock", f"Not enough stock left for {name}.")
            products[pid] = product
        balance = read_spendable(tx, db, user_account(uid))

        order_items: list[dict[str, Any]] = []
        payouts: dict[str, int] = {}
        for line in lines:
            pid = str(line["product_id"])
            product = products[pid]
            quantity = int(line["quantity"])
            unit_price = int(product["price_minor"])
            seller = str(product.get("owner_uid") or "")
            account = user_account(seller) if seller else SHOP_ACCOUNT
            payouts[account] = payouts.get(account, 0) + unit_price * quantity
            order_items.append(
                {
                    "product_id": pid,
                    "title": str(product.get("name") or pid),
                    "size": str(line["size"]),
                    "quantity": quantity,
                    "unit_price_minor": unit_price,
                    "line_total_minor": unit_price * quantity,
                    "seller_uid": seller or None,
                }
            )
        total = sum(payouts.values())
        if balance < total:
            raise _insufficient_funds()

        order_id = f"ord-{uuid.uuid4().hex}"
        now = datetime.now(UTC).isoformat()
        for index, (account, amount) in enumerate(sorted(payouts.items())):
            write_entry(
                tx,
                db,
                operation_id=f"order-pay:{order_id}:{index}",
                debit_account=user_account(uid),
                credit_account=account,
                amount_minor=amount,
                description="Shop order " + order_id[-6:].upper(),
                reference_type="order",
                reference_id=order_id,
            )
        for pid, quantity in wanted.items():
            tx.update(
                db.collection(PRODUCTS_COLLECTION).document(pid),
                {"stock": int(products[pid]["stock"]) - quantity},
            )
        order: dict[str, Any] = {
            "id": order_id,
            "buyer_uid": uid,
            "seller_uid": None,
            "seller_uids": sorted({i["seller_uid"] for i in order_items if i["seller_uid"]}),
            "order_type": "catalog",
            "status": "paid",
            "items": order_items,
            "payouts": payouts,
            "total_minor": total,
            "currency": "PKR",
            "created_at": now,
            "updated_at": now,
        }
        tx.set(db.collection(ORDERS_COLLECTION).document(order_id), order)
        tx.create(op_ref, {"order_id": order_id, "created_at": now})
        tx.set(cart_ref, {"uid": uid, "items": [], "updated_at": now})
        return order

    return OrderRecord(**run_transaction(db, _run))


def buy_thrift_listing(buyer_uid: str, listing_id: str) -> OrderRecord:
    """Q10: wallet payment, seller credit and sold status in one transaction."""
    db = get_db()
    listing_ref = db.collection(THRIFT_COLLECTION).document(listing_id)

    def _run(tx: Transaction) -> dict[str, Any]:
        snap = listing_ref.get(transaction=tx)
        listing = (snap.to_dict() or {}) if snap.exists else {}
        if not listing or listing.get("moderation_status") != "approved":
            raise AppError(404, "listing_not_found", "Listing not found.")
        if listing.get("status") == "sold" and listing.get("buyer_uid") == buyer_uid:
            # The same buyer pressed Buy twice: return the order that already exists.
            done = db.collection(ORDERS_COLLECTION).document(str(listing["order_id"]))
            return done.get(transaction=tx).to_dict() or {}
        if listing.get("status") != "active" or int(listing.get("stock", 0)) < 1:
            raise AppError(409, "listing_sold", "This piece has already been sold.")
        seller_uid = str(listing["owner_uid"])
        if seller_uid == buyer_uid:
            raise AppError(409, "self_purchase", "You cannot buy your own listing.")
        price = int(listing["price_minor"])
        if read_spendable(tx, db, user_account(buyer_uid)) < price:
            raise _insufficient_funds()

        order_id = f"ord-{uuid.uuid4().hex}"
        now = datetime.now(UTC).isoformat()
        title = str(listing.get("title") or listing_id)
        write_entry(
            tx,
            db,
            operation_id=f"thrift-pay:{order_id}",
            debit_account=user_account(buyer_uid),
            credit_account=user_account(seller_uid),
            amount_minor=price,
            description=f"Thrift: {title}",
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
                "order_id": order_id,
                "updated_at": now,
            },
        )
        order: dict[str, Any] = {
            "id": order_id,
            "buyer_uid": buyer_uid,
            "seller_uid": seller_uid,
            "seller_uids": [seller_uid],
            "order_type": "thrift",
            "status": "paid",
            "items": [
                {
                    "product_id": listing_id,
                    "title": title,
                    "size": str(listing.get("size") or ""),
                    "quantity": 1,
                    "unit_price_minor": price,
                    "line_total_minor": price,
                }
            ],
            "payouts": {user_account(seller_uid): price},
            "total_minor": price,
            "currency": "PKR",
            "created_at": now,
            "updated_at": now,
        }
        tx.set(db.collection(ORDERS_COLLECTION).document(order_id), order)
        return order

    return OrderRecord(**run_transaction(db, _run))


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


def list_sales(uid: str) -> list[SaleRecord]:
    """Every order that holds a piece this member sold, in the shop or the thrift store."""
    orders = get_db().collection(ORDERS_COLLECTION)
    found: dict[str, dict[str, Any]] = {}
    for query in (
        orders.where(filter=firestore.FieldFilter("seller_uids", "array_contains", uid)),
        # Thrift orders made before sellers had this list.
        orders.where(filter=firestore.FieldFilter("seller_uid", "==", uid)),
    ):
        found.update({doc.id: doc.to_dict() or {} for doc in query.stream()})
    sales = []
    for order in found.values():
        thrift = order["order_type"] == "thrift"
        mine = [item for item in order["items"] if thrift or item.get("seller_uid") == uid]
        total = sum(int(item["line_total_minor"]) for item in mine)
        sales.append(SaleRecord(**{**order, "items": mine, "total_minor": total}))
    sales.sort(key=lambda sale: sale.created_at, reverse=True)
    return sales


def cancel_or_refund_order(uid: str, order_id: str) -> OrderRecord:
    """Return the money and the goods. Repeating it returns the closed order."""
    db = get_db()
    order_ref = db.collection(ORDERS_COLLECTION).document(order_id)

    def _run(tx: Transaction) -> dict[str, Any]:
        snap = order_ref.get(transaction=tx)
        order = (snap.to_dict() or {}) if snap.exists else {}
        if not order or order.get("buyer_uid") != uid:
            raise AppError(404, "order_not_found", "Order not found.")
        if order["status"] in ("cancelled", "refunded"):
            return order

        thrift = order["order_type"] == "thrift"
        payouts = {str(account): int(amount) for account, amount in order["payouts"].items()}
        for account, amount in payouts.items():
            if account.startswith("user:") and read_spendable(tx, db, account) < amount:
                raise AppError(
                    409,
                    "seller_funds_unavailable",
                    "The seller has already spent this money, so it cannot be refunded here.",
                )
        collection = THRIFT_COLLECTION if thrift else PRODUCTS_COLLECTION
        returned: dict[str, int] = {}
        for item in order["items"]:
            pid = str(item["product_id"])
            returned[pid] = returned.get(pid, 0) + int(item["quantity"])
        goods = {
            pid: db.collection(collection).document(pid).get(transaction=tx) for pid in returned
        }

        now = datetime.now(UTC).isoformat()
        for index, (account, amount) in enumerate(sorted(payouts.items())):
            write_entry(
                tx,
                db,
                operation_id=f"order-refund:{order_id}:{index}",
                debit_account=account,
                credit_account=user_account(uid),
                amount_minor=amount,
                description="Refund for order " + order_id[-6:].upper(),
                reference_type="thrift_refund" if thrift else "order_refund",
                reference_id=order_id,
            )
        for pid, item_snap in goods.items():
            if not item_snap.exists:
                continue
            if thrift:
                changes: dict[str, Any] = {
                    "status": "active",
                    "stock": 1,
                    "sold_at": None,
                    "buyer_uid": None,
                    "order_id": None,
                    "updated_at": now,
                }
            else:
                stock = int((item_snap.to_dict() or {}).get("stock", 0))
                changes = {"stock": stock + returned[pid]}
            tx.update(item_snap.reference, changes)
        closed = {"status": "refunded" if thrift else "cancelled", "updated_at": now}
        tx.update(order_ref, closed)
        return {**order, **closed}

    return OrderRecord(**run_transaction(db, _run))
