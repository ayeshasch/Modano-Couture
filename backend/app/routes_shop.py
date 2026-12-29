"""Routes for deterministic budget-first shopping search (T9.4 & Q13)."""

from __future__ import annotations

from fastapi import APIRouter

from app.shop_search_service import (
    BudgetSearchRequest,
    BudgetSearchResponse,
    search_within_budget,
)

shop_router = APIRouter(prefix="/shop", tags=["shop"])


@shop_router.post("/similar", response_model=BudgetSearchResponse)
def post_shop_similar(payload: BudgetSearchRequest) -> BudgetSearchResponse:
    return search_within_budget(payload)
