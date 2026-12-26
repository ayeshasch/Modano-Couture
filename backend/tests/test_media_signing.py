from __future__ import annotations

import pytest

from app.config import get_settings
from app.errors import AppError
from app.media_signing import sign_media, verify_media_signature


def test_signature_is_domain_separated_by_media_resource() -> None:
    secret = get_settings().media_signing_secret
    expires = 2_000_000_000
    photo_signature = sign_media("photo", "same-id", expires, secret)
    garment_signature = sign_media("garment_image", "same-id", expires, secret)
    assert photo_signature != garment_signature

    with pytest.raises(AppError) as wrong_resource:
        verify_media_signature(
            "garment_image",
            "same-id",
            expires,
            photo_signature,
            now=1_999_999_000,
        )
    assert wrong_resource.value.status_code == 403
    assert wrong_resource.value.code == "invalid_media_url"
