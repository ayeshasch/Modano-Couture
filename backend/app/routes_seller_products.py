"""Authenticated seller product management routes."""

from __future__ import annotations

from datetime import datetime

from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel

from app.deps import CurrentUser, get_current_user
from app.routes_catalog import ProductResponse
from app.seller_product_service import (
    ProductWrite,
    archive_seller_product,
    create_seller_product,
    list_seller_products,
    read_seller_product,
    update_seller_product,
)

seller_router = APIRouter(prefix="/seller/products", tags=["seller-products"])


class SellerProductResponse(ProductResponse):
    description: str
    status: str
    garment_image_id: str
    created_at: datetime
    updated_at: datetime
    archived_at: datetime | None = None


class SellerProductListResponse(BaseModel):
    items: list[SellerProductResponse]


@seller_router.get("", response_model=SellerProductListResponse)
def list_my_products(
    request: Request,
    user: CurrentUser = Depends(get_current_user),
) -> SellerProductListResponse:
    items = list_seller_products(request, user)
    return SellerProductListResponse(
        items=[SellerProductResponse(**item) for item in items]
    )


@seller_router.post("", response_model=SellerProductResponse, status_code=201)
def create_my_product(
    payload: ProductWrite,
    request: Request,
    user: CurrentUser = Depends(get_current_user),
) -> SellerProductResponse:
    product = create_seller_product(request, user, payload)
    return SellerProductResponse(**product)


@seller_router.get("/{product_id}", response_model=SellerProductResponse)
def read_my_product(
    product_id: str,
    request: Request,
    user: CurrentUser = Depends(get_current_user),
) -> SellerProductResponse:
    product = read_seller_product(request, user, product_id)
    return SellerProductResponse(**product)


@seller_router.put("/{product_id}", response_model=SellerProductResponse)
def update_my_product(
    product_id: str,
    payload: ProductWrite,
    request: Request,
    user: CurrentUser = Depends(get_current_user),
) -> SellerProductResponse:
    product = update_seller_product(request, user, product_id, payload)
    return SellerProductResponse(**product)


@seller_router.post("/{product_id}/archive", response_model=SellerProductResponse)
def archive_my_product(
    product_id: str,
    request: Request,
    user: CurrentUser = Depends(get_current_user),
) -> SellerProductResponse:
    product = archive_seller_product(request, user, product_id)
    return SellerProductResponse(**product)
