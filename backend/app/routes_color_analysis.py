"""Route for skin-tone and colour analysis of an uploaded photo (T3.4)."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from app.color_analysis_service import (
    ColorAnalysisRequest,
    ColorAnalysisResponse,
    analyze_skin_tone,
)
from app.deps import CurrentUser, get_current_user
from app.errors import AppError
from app.photo_service import has_photo_consent, load_owned_photo

color_analysis_router = APIRouter(prefix="/color-analysis", tags=["color-analysis"])


@color_analysis_router.post("", response_model=ColorAnalysisResponse)
def post_color_analysis(
    payload: ColorAnalysisRequest, user: CurrentUser = Depends(get_current_user)
) -> ColorAnalysisResponse:
    if not has_photo_consent(user.uid):
        raise AppError(
            403,
            "photo_consent_required",
            "Turn on photo processing consent in your profile first.",
        )
    content, _ = load_owned_photo(user.uid, payload.photo_id)
    return analyze_skin_tone(content)
