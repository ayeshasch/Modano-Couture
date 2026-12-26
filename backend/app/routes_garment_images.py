"""Garment image upload, owner-scoped list/delete and signed preview routes."""

from __future__ import annotations

from datetime import datetime

from fastapi import APIRouter, Depends, File, Request, Response, UploadFile
from pydantic import BaseModel

from app.config import get_settings
from app.deps import CurrentUser, get_current_user
from app.garment_service import (
    delete_garment_image,
    list_garment_images,
    read_garment_media,
    save_garment_image,
)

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
    visibility: str


class GarmentImageListResponse(BaseModel):
    items: list[GarmentImageResponse]


class GarmentImageDeleteResponse(BaseModel):
    deleted: bool
    id: str


@garment_router.post("", response_model=GarmentImageResponse, status_code=201)
def upload_garment_image(
    request: Request,
    file: UploadFile = File(...),
    user: CurrentUser = Depends(get_current_user),
) -> GarmentImageResponse:
    max_bytes = get_settings().max_upload_bytes
    raw = file.file.read(max_bytes + 1)
    return GarmentImageResponse(**save_garment_image(request, user, raw))


@garment_router.get("", response_model=GarmentImageListResponse)
def read_garment_images(
    request: Request,
    user: CurrentUser = Depends(get_current_user),
) -> GarmentImageListResponse:
    items = list_garment_images(request, user)
    return GarmentImageListResponse(
        items=[GarmentImageResponse(**item) for item in items]
    )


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
