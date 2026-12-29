"""Routes for persisted per-user shopping cart (Q7)."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from app.cart_service import (
    CartItemRequest,
    CartItemUpdateRequest,
    CartResponse,
    add_cart_item,
    clear_cart,
    get_cart,
    remove_cart_item,
    update_cart_item,
)
from app.deps import CurrentUser, get_current_user

cart_router = APIRouter(prefix="/cart", tags=["cart"])


@cart_router.get("", response_model=CartResponse)
def read_cart(user: CurrentUser = Depends(get_current_user)) -> CartResponse:
    return get_cart(user.uid)


@cart_router.post("/items", response_model=CartResponse)
def post_cart_item(
    payload: CartItemRequest,
    user: CurrentUser = Depends(get_current_user),
) -> CartResponse:
    return add_cart_item(user.uid, payload)


@cart_router.patch("/items/{product_id}", response_model=CartResponse)
def patch_cart_item(
    product_id: str,
    payload: CartItemUpdateRequest,
    user: CurrentUser = Depends(get_current_user),
) -> CartResponse:
    return update_cart_item(user.uid, product_id, payload)


@cart_router.delete("/items/{product_id}", response_model=CartResponse)
def delete_cart_item(
    product_id: str,
    user: CurrentUser = Depends(get_current_user),
) -> CartResponse:
    return remove_cart_item(user.uid, product_id)


@cart_router.delete("", response_model=CartResponse)
def empty_cart(user: CurrentUser = Depends(get_current_user)) -> CartResponse:
    return clear_cart(user.uid)
