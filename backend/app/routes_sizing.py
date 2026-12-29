"""Routes for deterministic size recommendation (T4.3)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query

from app.deps import CurrentUser, get_current_user
from app.errors import not_found
from app.firebase import get_db
from app.profile_service import profile_ref
from app.sizing_service import FitType, SizeRecommendationResponse, recommend_size

sizing_router = APIRouter(prefix="/size-recommendation", tags=["sizing"])


@sizing_router.get("", response_model=SizeRecommendationResponse)
def get_size_recommendation(
    category: str = Query(default="Tops", max_length=60),
    fit_type: FitType = Query(default="regular"),
    product_id: str | None = Query(default=None, max_length=128),
    user: CurrentUser = Depends(get_current_user),
) -> SizeRecommendationResponse:
    db = get_db()
    snap = profile_ref(db, user.uid).get()
    profile = (snap.to_dict() or {}) if snap.exists else {}
    sizes: list[str] | None = None
    if product_id:
        product_snap = db.collection("products").document(product_id).get()
        if not product_snap.exists:
            raise not_found("Product not found.")
        product = product_snap.to_dict() or {}
        category = str(product.get("category") or category)
        sizes = [str(size) for size in product.get("sizes") or []]
    return recommend_size(
        chest_cm=profile.get("chest_cm"),
        waist_cm=profile.get("waist_cm"),
        hips_cm=profile.get("hips_cm"),
        category=category,
        fit_type=fit_type,
        available_sizes=sizes,
    )
