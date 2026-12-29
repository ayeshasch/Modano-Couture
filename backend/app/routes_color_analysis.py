"""Routes for automatic skin-tone & colour analysis (T3.4)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, File, UploadFile

from app.color_analysis_service import ColorAnalysisResponse, analyze_skin_tone
from app.deps import CurrentUser, get_current_user

color_analysis_router = APIRouter(prefix="/color-analysis", tags=["color-analysis"])


@color_analysis_router.post("", response_model=ColorAnalysisResponse)
async def post_color_analysis(
    file: UploadFile = File(...),
    _: CurrentUser = Depends(get_current_user),
) -> ColorAnalysisResponse:
    data = await file.read()
    return analyze_skin_tone(data)
