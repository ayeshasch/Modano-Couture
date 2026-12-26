"""Account deletion endpoint."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.account_service import delete_account
from app.deps import CurrentUser, get_current_user

router = APIRouter(prefix="/account", tags=["account"])


class AccountDeletionResponse(BaseModel):
    deleted: bool
    profile_deleted: bool
    photos_deleted: int
    garment_images_deleted: int
    products_deleted: int
    thrift_listings_deleted: int
    blobs_deleted: int


@router.delete("", response_model=AccountDeletionResponse)
def delete_current_account(
    user: CurrentUser = Depends(get_current_user),
) -> AccountDeletionResponse:
    result = delete_account(user.uid)
    return AccountDeletionResponse(
        deleted=result["deleted"],
        profile_deleted=result["profile_deleted"],
        photos_deleted=result["photos_deleted"],
        garment_images_deleted=result["garment_images_deleted"],
        products_deleted=result["products_deleted"],
        thrift_listings_deleted=result["thrift_listings_deleted"],
        blobs_deleted=result["blobs_deleted"],
    )
