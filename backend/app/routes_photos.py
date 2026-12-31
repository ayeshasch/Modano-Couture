"""Authenticated photo upload and short-lived signed media retrieval."""

from __future__ import annotations

from datetime import datetime

from fastapi import APIRouter, Depends, File, Request, Response, UploadFile
from pydantic import BaseModel

from app.color_analysis_service import learn_colours_from_photo
from app.config import get_settings
from app.deps import CurrentUser, get_current_user
from app.photo_service import (
    delete_photo,
    list_photos,
    load_owned_photo,
    read_photo_media,
    save_photo,
)

photo_router = APIRouter(prefix="/photos", tags=["photos"])
media_router = APIRouter(prefix="/media", tags=["media"])


class PhotoResponse(BaseModel):
    id: str
    url: str
    expires_at: datetime
    content_type: str
    width: int
    height: int
    size_bytes: int
    created_at: datetime


@photo_router.post("", response_model=PhotoResponse, status_code=201)
def upload_photo(
    request: Request,
    file: UploadFile = File(...),
    user: CurrentUser = Depends(get_current_user),
) -> PhotoResponse:
    max_bytes = get_settings().max_upload_bytes
    raw = file.file.read(max_bytes + 1)
    saved = save_photo(request, user, raw)
    # The stored copy, so that a later reading of the same photo gives the same colour.
    learn_colours_from_photo(user.uid, load_owned_photo(user.uid, saved["id"])[0])
    return PhotoResponse(**saved)


class PhotoListResponse(BaseModel):
    items: list[PhotoResponse]


class PhotoDeleteResponse(BaseModel):
    deleted: bool
    id: str


@photo_router.get("", response_model=PhotoListResponse)
def get_photos(
    request: Request, user: CurrentUser = Depends(get_current_user)
) -> PhotoListResponse:
    return PhotoListResponse(
        items=[PhotoResponse(**item) for item in list_photos(request, user.uid)]
    )


@photo_router.delete("/{photo_id}", response_model=PhotoDeleteResponse)
def remove_photo(
    photo_id: str, user: CurrentUser = Depends(get_current_user)
) -> PhotoDeleteResponse:
    return PhotoDeleteResponse(**delete_photo(user.uid, photo_id))


@media_router.get("/photos/{photo_id}", name="read_photo_media")
def read_photo_media_route(
    photo_id: str,
    expires: int,
    signature: str,
) -> Response:
    content, content_type = read_photo_media(photo_id, expires, signature)
    return Response(
        content=content,
        media_type=content_type,
        headers={
            "Cache-Control": "private, max-age=300",
            "Content-Disposition": "inline",
            "X-Content-Type-Options": "nosniff",
        },
    )
