"""HMAC-signed capability URLs shared by private media resources."""

from __future__ import annotations

import hashlib
import hmac
import time

from app.config import get_settings
from app.errors import AppError


def sign_media(resource: str, resource_id: str, expires: int, secret: str) -> str:
    # Domain-separate resources so a valid signature for one media type cannot
    # be replayed against another endpoint even if ids ever collide.
    message = f"{resource}:{resource_id}:{expires}".encode()
    return hmac.new(secret.encode(), message, hashlib.sha256).hexdigest()


def verify_media_signature(
    resource: str,
    resource_id: str,
    expires: int,
    signature: str,
    *,
    now: int | None = None,
) -> None:
    settings = get_settings()
    current = int(time.time() if now is None else now)
    expected = sign_media(resource, resource_id, expires, settings.media_signing_secret)
    if expires < current or not hmac.compare_digest(expected, signature):
        raise AppError(
            403, "invalid_media_url", "This media link is invalid or has expired."
        )
