"""AI routes for avatar, try-on, design generation, stylist, and RAG search (P4)."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict, Field

from app.ai.gemini_client import generate_image, generate_json
from app.deps import CurrentUser, get_current_user
from app.rag_service import rag_recommend_products

ai_router = APIRouter(tags=["ai"])


class AvatarRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    notes: str = Field(default="Full-body front-facing avatar", max_length=300)


class TryOnRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    garment_description: str = Field(min_length=3, max_length=300)


class DesignGenRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    prompt: str = Field(min_length=3, max_length=400)


class StylistRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    message: str = Field(min_length=2, max_length=500)
    max_price_minor: int | None = Field(default=None, gt=0)


@ai_router.post("/avatar")
def post_avatar(
    payload: AvatarRequest,
    user: CurrentUser = Depends(get_current_user),
) -> dict[str, Any]:
    return generate_image(
        uid=user.uid,
        prompt=f"Neutral-background full-body fashion avatar: {payload.notes}",
        prompt_version="avatar_v1",
    )


@ai_router.post("/tryon")
def post_tryon(
    payload: TryOnRequest,
    user: CurrentUser = Depends(get_current_user),
) -> dict[str, Any]:
    return generate_image(
        uid=user.uid,
        prompt=f"Virtual try-on keeping face and proportions consistent: {payload.garment_description}",
        prompt_version="tryon_v1",
    )


@ai_router.post("/design/generate")
def post_design_generate(
    payload: DesignGenRequest,
    user: CurrentUser = Depends(get_current_user),
) -> dict[str, Any]:
    spec = generate_json(
        uid=user.uid,
        prompt=f"Convert this outfit prompt into JSON (category, colours, fabric, fit, details): {payload.prompt}",
        prompt_version="design_spec_v1",
    )
    image = generate_image(
        uid=user.uid,
        prompt=f"Fashion studio render of custom outfit: {payload.prompt}",
        prompt_version="design_img_v1",
    )
    return {"spec": spec["data"], "image": image}


@ai_router.post("/stylist")
def post_stylist(
    payload: StylistRequest,
    user: CurrentUser = Depends(get_current_user),
) -> dict[str, Any]:
    return rag_recommend_products(
        uid=user.uid,
        query=payload.message,
        max_price_minor=payload.max_price_minor,
    )
