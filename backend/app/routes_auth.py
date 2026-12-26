"""Versioned API routers."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.deps import CurrentUser, get_current_user

router = APIRouter(tags=["auth"])


class MeResponse(BaseModel):
    uid: str
    email: str | None
    name: str | None
    email_verified: bool


@router.get("/me", response_model=MeResponse)
def read_me(user: CurrentUser = Depends(get_current_user)) -> MeResponse:
    return MeResponse(
        uid=user.uid,
        email=user.email,
        name=user.name,
        email_verified=user.email_verified,
    )
