"""Garment image upload, owner-scoped list/delete and signed preview routes."""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from fastapi import APIRouter, Depends, File, Form, Request, Response, UploadFile
from pydantic import BaseModel, Field

from app.config import get_settings
from app.deps import CurrentUser, get_current_user
from app.garment_extract import restore_photo, separate_garment
from app.garment_service import (
    add_sample_clothes,
    delete_garment_image,
    list_garment_images,
    read_garment_media,
    rename_garment_image,
    save_garment_image,
)
from app.outfit import Worn

garment_router = APIRouter(prefix="/garment-images", tags=["garment-images"])
garment_media_router = APIRouter(prefix="/media", tags=["media"])


class GarmentImageResponse(BaseModel):
    id: str
    url: str
    expires_at: datetime
    content_type: str
    width: int
    height: int
    size_bytes: int
    created_at: datetime
    purpose: str
    # How it is worn, and how far out it sits over other pieces.
    worn: Worn = "unknown"
    place: int = 8
    visibility: str
    title: str = ""
    is_sample: bool = False
    # The clothes were taken out of the photo by AI; the photo itself is kept.
    is_separated: bool = False


class GarmentImageListResponse(BaseModel):
    items: list[GarmentImageResponse]


class GarmentNameRequest(BaseModel):
    title: str = Field(max_length=80)


class GarmentImageDeleteResponse(BaseModel):
    deleted: bool
    id: str


@garment_router.post("", response_model=GarmentImageResponse, status_code=201)
def upload_garment_image(
    request: Request,
    file: UploadFile = File(...),
    title: str = Form(default="", max_length=80),
    purpose: Literal["garment", "design"] = Form(default="garment"),
    user: CurrentUser = Depends(get_current_user),
) -> GarmentImageResponse:
    max_bytes = get_settings().max_upload_bytes
    raw = file.file.read(max_bytes + 1)
    saved = save_garment_image(request, user, raw, title=title, purpose=purpose)
    return GarmentImageResponse(**saved)


@garment_router.get("", response_model=GarmentImageListResponse)
def read_garment_images(
    request: Request,
    user: CurrentUser = Depends(get_current_user),
) -> GarmentImageListResponse:
    items = list_garment_images(request, user)
    return GarmentImageListResponse(
        items=[GarmentImageResponse(**item) for item in items]
    )


@garment_router.post("/samples", response_model=GarmentImageListResponse)
def post_sample_clothes(
    request: Request,
    user: CurrentUser = Depends(get_current_user),
) -> GarmentImageListResponse:
    items = add_sample_clothes(request, user)
    return GarmentImageListResponse(items=[GarmentImageResponse(**item) for item in items])


@garment_router.put("/{image_id}", response_model=GarmentImageResponse)
def put_garment_name(
    image_id: str,
    payload: GarmentNameRequest,
    request: Request,
    user: CurrentUser = Depends(get_current_user),
) -> GarmentImageResponse:
    return GarmentImageResponse(**rename_garment_image(request, user, image_id, payload.title))


@garment_router.post("/{image_id}/separate", response_model=GarmentImageResponse)
def post_separate_garment(
    image_id: str,
    request: Request,
    user: CurrentUser = Depends(get_current_user),
) -> GarmentImageResponse:
    return GarmentImageResponse(**separate_garment(request, user, image_id))


@garment_router.delete("/{image_id}/separate", response_model=GarmentImageResponse)
def undo_separate_garment(
    image_id: str,
    request: Request,
    user: CurrentUser = Depends(get_current_user),
) -> GarmentImageResponse:
    return GarmentImageResponse(**restore_photo(request, user, image_id))


@garment_router.delete("/{image_id}", response_model=GarmentImageDeleteResponse)
def remove_garment_image(
    image_id: str,
    user: CurrentUser = Depends(get_current_user),
) -> GarmentImageDeleteResponse:
    result = delete_garment_image(user, image_id)
    return GarmentImageDeleteResponse(deleted=result["deleted"], id=result["id"])


@garment_media_router.get(
    "/garment-images/{image_id}", name="read_garment_image_media"
)
def read_garment_image_media(
    image_id: str,
    expires: int,
    signature: str,
) -> Response:
    content, content_type = read_garment_media(image_id, expires, signature)
    return Response(
        content=content,
        media_type=content_type,
        headers={
            "Cache-Control": "private, max-age=300",
            "Content-Disposition": "inline",
            "X-Content-Type-Options": "nosniff",
        },
    )
