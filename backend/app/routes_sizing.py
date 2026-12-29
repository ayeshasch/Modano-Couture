"""Routes for deterministic size recommendation (T4.3)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query

from app.deps import CurrentUser, get_current_user
from app.firebase import get_db
from app.profile_service import profile_ref
from app.sizing_service import FitType, SizeRecommendationResponse, recommend_size

sizing_router = APIRouter(prefix="/size-recommendation", tags=["sizing"])


@sizing_router.get("", response_model=SizeRecommendationResponse)
def get_size_recommendation(
    brand: str = Query(default="generic", max_length=60),
    category: str = Query(default="Tops", max_length=60),
    fit_type: FitType = Query(default="regular"),
    user: CurrentUser = Depends(get_current_user),
) -> SizeRecommendationResponse:
    db = get_db()
    snap = profile_ref(db, user.uid).get()
    profile = snap.to_dict() if snap.exists else {}
    return recommend_size(
        chest_cm=profile.get("chest_cm"),
        waist_cm=profile.get("waist_cm"),
        hips_cm=profile.get("hips_cm"),
        brand=brand,
        category=category,
        fit_type=fit_type,
    )
