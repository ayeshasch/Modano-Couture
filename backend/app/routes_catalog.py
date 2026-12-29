"""Public catalog browse, search and filter routes."""

from __future__ import annotations

from fastapi import APIRouter, Query, Request
from pydantic import BaseModel, Field

from app.catalog_service import read_catalog, read_product
from app.errors import AppError, not_found

catalog_router = APIRouter(prefix="/products", tags=["catalog"])


class ColourResponse(BaseModel):
    name: str
    hex: str = Field(pattern=r"^#[0-9A-Fa-f]{6}$")


class ProductResponse(BaseModel):
    id: str
    name: str
    description: str = ""
    brand_id: str
    brand: str
    category: str
    style_tags: list[str]
    colours: list[ColourResponse]
    sizes: list[str]
    price_minor: int
    currency: str
    stock: int
    image_url: str
    outlet: str
    location: str
    seller_id: str
    seller_name: str
    is_sample: bool
    is_exclusive: bool = False
    sample_notice: str


class BrandFacet(BaseModel):
    id: str
    initials: str
    name: str
    tagline: str


class CatalogFacets(BaseModel):
    brands: list[BrandFacet]
    categories: list[str]
    styles: list[str]
    colours: list[str]
    sizes: list[str]
    outlets: list[str]
    locations: list[str]
    max_price_minor: int


class CatalogResponse(BaseModel):
    items: list[ProductResponse]
    total: int
    catalog_total: int
    is_sample_catalog: bool
    facets: CatalogFacets


@catalog_router.get("", response_model=CatalogResponse)
def browse_catalog(
    request: Request,
    q: str | None = Query(default=None, max_length=120),
    category: str | None = Query(default=None, max_length=60),
    brand_id: str | None = Query(default=None, max_length=80),
    style: str | None = Query(default=None, max_length=60),
    colour: str | None = Query(default=None, max_length=60),
    size: str | None = Query(default=None, max_length=30),
    outlet: str | None = Query(default=None, max_length=120),
    location: str | None = Query(default=None, max_length=120),
    min_price_minor: int | None = Query(default=None, ge=0),
    max_price_minor: int | None = Query(default=None, ge=0),
    limit: int = Query(default=100, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> CatalogResponse:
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
    return CatalogResponse(
        **read_catalog(
            request,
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
            limit=limit,
            offset=offset,
        )
    )


@catalog_router.get("/{product_id}", response_model=ProductResponse)
def read_catalog_product(request: Request, product_id: str) -> ProductResponse:
    product = read_product(request, product_id)
    if product is None:
        raise not_found("Product not found.")
    return ProductResponse(**product)
