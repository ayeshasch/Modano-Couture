"""Authenticated-user dependency backed by Firebase ID token verification."""

from __future__ import annotations

from typing import Annotated

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel

from app.errors import unauthorized
from app.firebase import verify_id_token

_bearer = HTTPBearer(auto_error=False)


class CurrentUser(BaseModel):
    uid: str
    email: str | None = None
    name: str | None = None
    email_verified: bool = False


def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
) -> CurrentUser:
    if credentials is None or credentials.scheme.lower() != "bearer" or not credentials.credentials:
        raise unauthorized()
    try:
        payload = verify_id_token(credentials.credentials)
    except Exception as exc:  # noqa: BLE001 - any verification failure is an auth failure
        raise unauthorized("Invalid or expired session token.") from exc
    uid = payload.get("uid") or payload.get("sub")
    if not uid:
        raise unauthorized("Invalid session token.")
    return CurrentUser(
        uid=str(uid),
        email=payload.get("email"),
        name=payload.get("name"),
        email_verified=bool(payload.get("email_verified", False)),
    )
