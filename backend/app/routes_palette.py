"""Routes for deterministic/manual colour palette (T3.3 & T3.5)."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from app.deps import CurrentUser, get_current_user
from app.palette_service import (
    LikedColoursRequest,
    PaletteResponse,
    PaletteUpdateRequest,
    compute_palette,
    get_user_palette,
    reset_user_palette,
    save_liked_colours,
    save_user_palette,
)

palette_router = APIRouter(prefix="/palette", tags=["palette"])


@palette_router.get("", response_model=PaletteResponse)
def read_palette(user: CurrentUser = Depends(get_current_user)) -> PaletteResponse:
    return get_user_palette(user.uid)


@palette_router.put("", response_model=PaletteResponse)
def update_palette(
    payload: PaletteUpdateRequest,
    user: CurrentUser = Depends(get_current_user),
) -> PaletteResponse:
    return save_user_palette(user.uid, payload)


@palette_router.put("/liked", response_model=PaletteResponse)
def update_liked_colours(
    payload: LikedColoursRequest, user: CurrentUser = Depends(get_current_user)
) -> PaletteResponse:
    return save_liked_colours(user.uid, payload)


@palette_router.post("/preview", response_model=PaletteResponse)
def preview_palette(
    payload: PaletteUpdateRequest, _: CurrentUser = Depends(get_current_user)
) -> PaletteResponse:
    """Calculate a palette without saving it."""
    return compute_palette(**payload.model_dump())


@palette_router.post("/reset", response_model=PaletteResponse)
def reset_palette(user: CurrentUser = Depends(get_current_user)) -> PaletteResponse:
    return reset_user_palette(user.uid)
