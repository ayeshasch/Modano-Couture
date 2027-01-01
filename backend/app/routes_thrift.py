"""Public thrift browse and authenticated owner listing routes."""

from __future__ import annotations

from datetime import datetime

from fastapi import APIRouter, Depends, Query, Request
from pydantic import BaseModel

from app.deps import CurrentUser, get_current_user
from app.errors import AppError, not_found
from app.outfit import Worn
from app.personal_shop import PersonalMatch, read_personal_thrift
from app.thrift_service import (
    ThriftListingWrite,
    ThriftRatings,
    archive_thrift_listing,
    create_thrift_listing,
    list_own_thrift_listings,
    read_own_thrift_listing,
    read_public_thrift_listing,
    read_thrift_catalog,
    update_thrift_listing,
)

thrift_router = APIRouter(prefix="/thrift", tags=["thrift"])
seller_thrift_router = APIRouter(
    prefix="/seller/thrift-listings", tags=["seller-thrift"]
)


class ThriftListingResponse(BaseModel):
    id: str
    title: str
    description: str
    category: str
    # How it is worn, and how far out it sits over other pieces.
    worn: Worn = "unknown"
    place: int = 8
    condition: str
    size: str
    style_tags: list[str]
    price_minor: int
    currency: str
    stock: int
    status: str
    moderation_status: str
    moderation_reason: str
    garment_image_id: str
    ratings: ThriftRatings | None = None
    picture_by_ai: bool = False  # buyers are told when AI took the piece out of its photo
    image_url: str
    seller_id: str
    seller_name: str
    created_at: datetime
    updated_at: datetime
    archived_at: datetime | None = None
    sold_at: datetime | None = None


class ThriftFacets(BaseModel):
    categories: list[str]
    conditions: list[str]
    sizes: list[str]
    styles: list[str]
    max_price_minor: int


class ThriftCatalogResponse(BaseModel):
    items: list[ThriftListingResponse]
    total: int
    facets: ThriftFacets


class PersonalThriftListing(ThriftListingResponse):
    match: PersonalMatch


class PersonalThriftResponse(BaseModel):
    items: list[PersonalThriftListing]
    total: int
    facets: ThriftFacets


class ThriftSellerListResponse(BaseModel):
    items: list[ThriftListingResponse]


@thrift_router.get("", response_model=ThriftCatalogResponse)
def browse_thrift(
    request: Request,
    q: str | None = Query(default=None, max_length=120),
    category: str | None = Query(default=None, max_length=60),
    condition: str | None = Query(default=None, max_length=30),
    size: str | None = Query(default=None, max_length=30),
    style: str | None = Query(default=None, max_length=60),
    min_price_minor: int | None = Query(default=None, ge=0),
    max_price_minor: int | None = Query(default=None, ge=0),
    limit: int = Query(default=100, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> ThriftCatalogResponse:
    if (
        min_price_minor is not None
        and max_price_minor is not None
        and min_price_minor > max_price_minor
    ):
        raise AppError(
            422,
            "validation_error",
            "min_price_minor must be less than or equal to max_price_minor.",
        )
    return ThriftCatalogResponse(
        **read_thrift_catalog(
            request,
            q=q,
            category=category,
            condition=condition,
            size=size,
            style=style,
            min_price_minor=min_price_minor,
            max_price_minor=max_price_minor,
            limit=limit,
            offset=offset,
        )
    )


@thrift_router.get("/for-you", response_model=PersonalThriftResponse)
def browse_thrift_for_you(
    request: Request,
    q: str | None = Query(default=None, max_length=120),
    category: str | None = Query(default=None, max_length=60),
    condition: str | None = Query(default=None, max_length=30),
    size: str | None = Query(default=None, max_length=30),
    max_price_minor: int | None = Query(default=None, ge=0),
    user: CurrentUser = Depends(get_current_user),
) -> PersonalThriftResponse:
    """The same store and filters, with the member's own styles and size first."""
    filters = {
        "q": q, "category": category, "condition": condition, "size": size,
        "max_price_minor": max_price_minor,
    }
    return PersonalThriftResponse(**read_personal_thrift(request, user.uid, filters))


@thrift_router.get("/{listing_id}", response_model=ThriftListingResponse)
def read_thrift_listing(request: Request, listing_id: str) -> ThriftListingResponse:
    listing = read_public_thrift_listing(request, listing_id)
    if listing is None:
        raise not_found("Thrift listing not found.")
    return ThriftListingResponse(**listing)


@seller_thrift_router.get("", response_model=ThriftSellerListResponse)
def list_my_thrift_listings(
    request: Request,
    user: CurrentUser = Depends(get_current_user),
) -> ThriftSellerListResponse:
    items = list_own_thrift_listings(request, user)
    return ThriftSellerListResponse(
        items=[ThriftListingResponse(**item) for item in items]
    )


@seller_thrift_router.post("", response_model=ThriftListingResponse, status_code=201)
def create_my_thrift_listing(
    payload: ThriftListingWrite,
    request: Request,
    user: CurrentUser = Depends(get_current_user),
) -> ThriftListingResponse:
    listing = create_thrift_listing(request, user, payload)
    return ThriftListingResponse(**listing)


@seller_thrift_router.get("/{listing_id}", response_model=ThriftListingResponse)
def read_my_thrift_listing(
    listing_id: str,
    request: Request,
    user: CurrentUser = Depends(get_current_user),
) -> ThriftListingResponse:
    listing = read_own_thrift_listing(request, user, listing_id)
    return ThriftListingResponse(**listing)


@seller_thrift_router.put("/{listing_id}", response_model=ThriftListingResponse)
def update_my_thrift_listing(
    listing_id: str,
    payload: ThriftListingWrite,
    request: Request,
    user: CurrentUser = Depends(get_current_user),
) -> ThriftListingResponse:
    listing = update_thrift_listing(request, user, listing_id, payload)
    return ThriftListingResponse(**listing)


@seller_thrift_router.post("/{listing_id}/archive", response_model=ThriftListingResponse)
def archive_my_thrift_listing(
    listing_id: str,
    request: Request,
    user: CurrentUser = Depends(get_current_user),
) -> ThriftListingResponse:
    listing = archive_thrift_listing(request, user, listing_id)
    return ThriftListingResponse(**listing)
