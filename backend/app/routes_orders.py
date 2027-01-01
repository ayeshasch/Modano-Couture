"""Routes for checkout, orders, and thrift purchase settlement (Q9 & Q10)."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from app.deps import CurrentUser, get_current_user
from app.orders_service import (
    CheckoutRequest,
    OrderListResponse,
    OrderRecord,
    SaleListResponse,
    buy_thrift_listing,
    cancel_or_refund_order,
    checkout_cart,
    list_orders,
    list_sales,
)

orders_router = APIRouter(tags=["orders"])


@orders_router.post("/orders/checkout", response_model=OrderRecord)
def post_checkout(
    payload: CheckoutRequest,
    user: CurrentUser = Depends(get_current_user),
) -> OrderRecord:
    return checkout_cart(user.uid, payload)


@orders_router.get("/orders", response_model=OrderListResponse)
def get_orders(user: CurrentUser = Depends(get_current_user)) -> OrderListResponse:
    return OrderListResponse(items=list_orders(user.uid))


@orders_router.get("/orders/sales", response_model=SaleListResponse)
def get_sales(user: CurrentUser = Depends(get_current_user)) -> SaleListResponse:
    return SaleListResponse(items=list_sales(user.uid))


@orders_router.post("/orders/{order_id}/cancel", response_model=OrderRecord)
def post_cancel_order(
    order_id: str,
    user: CurrentUser = Depends(get_current_user),
) -> OrderRecord:
    return cancel_or_refund_order(user.uid, order_id)


@orders_router.post("/orders/{order_id}/refund", response_model=OrderRecord)
def post_refund_order(
    order_id: str,
    user: CurrentUser = Depends(get_current_user),
) -> OrderRecord:
    return cancel_or_refund_order(user.uid, order_id)


@orders_router.post("/thrift/{listing_id}/buy", response_model=OrderRecord)
def post_buy_thrift(
    listing_id: str,
    user: CurrentUser = Depends(get_current_user),
) -> OrderRecord:
    return buy_thrift_listing(user.uid, listing_id)
