"""AI studio routes: avatar, try-on, design sketch and stylist."""

from __future__ import annotations

from typing import Literal

from fastapi import APIRouter, Depends, Query, Request, Response

from app.ai_image_service import (
    AiImageDeleteResponse,
    AiImageListResponse,
    AiImageRecord,
    AiStatusResponse,
    AvatarRequest,
    TryOnRequest,
    ai_status,
    choose_avatar,
    create_avatar,
    create_tryon,
    delete_ai_image,
    list_ai_images,
    read_ai_image_media,
)
from app.deps import CurrentUser, get_current_user
from app.design_studio import DesignGenerateRequest, DesignSketchResponse, sketch_design
from app.stylist_service import StylistRequest, StylistResponse, recommend_products

ai_router = APIRouter(tags=["ai"])
ai_media_router = APIRouter(prefix="/media", tags=["media"])


@ai_router.get("/ai/status", response_model=AiStatusResponse)
def get_ai_status(_: CurrentUser = Depends(get_current_user)) -> AiStatusResponse:
    return ai_status()


@ai_router.post("/avatar", response_model=AiImageRecord)
def post_avatar(
    payload: AvatarRequest, request: Request, user: CurrentUser = Depends(get_current_user)
) -> AiImageRecord:
    return create_avatar(request, user, payload)


@ai_router.put("/avatar/{image_id}/current", response_model=AiImageRecord)
def put_current_avatar(
    image_id: str, request: Request, user: CurrentUser = Depends(get_current_user)
) -> AiImageRecord:
    return choose_avatar(request, user.uid, image_id)


@ai_router.post("/tryon", response_model=AiImageRecord)
def post_tryon(
    payload: TryOnRequest, request: Request, user: CurrentUser = Depends(get_current_user)
) -> AiImageRecord:
    return create_tryon(request, user, payload)


@ai_router.get("/ai-images", response_model=AiImageListResponse)
def get_ai_images(
    request: Request,
    kind: Literal["avatar", "tryon"] | None = Query(default=None),
    user: CurrentUser = Depends(get_current_user),
) -> AiImageListResponse:
    return AiImageListResponse(items=list_ai_images(request, user.uid, kind))


@ai_router.delete("/ai-images/{image_id}", response_model=AiImageDeleteResponse)
def remove_ai_image(
    image_id: str, user: CurrentUser = Depends(get_current_user)
) -> AiImageDeleteResponse:
    return delete_ai_image(user.uid, image_id)


@ai_router.post("/design/generate", response_model=DesignSketchResponse)
def post_design_generate(
    payload: DesignGenerateRequest, _: CurrentUser = Depends(get_current_user)
) -> DesignSketchResponse:
    return sketch_design(payload.prompt)


@ai_router.post("/stylist", response_model=StylistResponse)
def post_stylist(
    payload: StylistRequest, request: Request, user: CurrentUser = Depends(get_current_user)
) -> StylistResponse:
    return recommend_products(request, user.uid, payload)


@ai_media_router.get("/ai-images/{image_id}", name="read_ai_image_media")
def read_ai_image_media_route(image_id: str, expires: int, signature: str) -> Response:
    content, content_type = read_ai_image_media(image_id, expires, signature)
    return Response(
        content=content,
        media_type=content_type,
        headers={
            "Cache-Control": "private, max-age=300",
            "Content-Disposition": "inline",
            "X-Content-Type-Options": "nosniff",
        },
    )
