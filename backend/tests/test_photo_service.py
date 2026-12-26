from __future__ import annotations

import pytest

from app.config import Settings, get_settings
from app.errors import AppError
from app.photo_service import _sign, verify_photo_signature


def _signature(photo_id: str, expires: int) -> str:
    return _sign(photo_id, expires, get_settings().media_signing_secret)


def test_valid_signature_is_accepted() -> None:
    expires = 2_000_000_000
    verify_photo_signature("photo-1", expires, _signature("photo-1", expires), now=1_999_999_000)


def test_tampered_signature_or_photo_id_is_rejected() -> None:
    expires = 2_000_000_000
    signature = _signature("photo-1", expires)
    tampered = signature[:-1] + ("0" if signature[-1] != "0" else "1")

    with pytest.raises(AppError) as wrong_sig:
        verify_photo_signature("photo-1", expires, tampered, now=1_999_999_000)
    assert wrong_sig.value.status_code == 403
    assert wrong_sig.value.code == "invalid_media_url"

    with pytest.raises(AppError) as wrong_id:
        verify_photo_signature("photo-2", expires, signature, now=1_999_999_000)
    assert wrong_id.value.status_code == 403


def test_expired_signature_is_rejected_even_when_hmac_matches() -> None:
    expires = 2_000_000_000
    signature = _signature("photo-1", expires)

    with pytest.raises(AppError) as expired:
        verify_photo_signature("photo-1", expires, signature, now=expires + 1)
    assert expired.value.status_code == 403
    assert expired.value.code == "invalid_media_url"


def test_production_settings_reject_default_signing_secret() -> None:
    with pytest.raises(ValueError, match="MEDIA_SIGNING_SECRET"):
        Settings(_env_file=None, firebase_emulator=False)  # type: ignore[call-arg]


def test_production_settings_accept_private_signing_secret() -> None:
    settings = Settings(
        _env_file=None,  # type: ignore[call-arg]
        firebase_emulator=False,
        media_signing_secret="a-private-signing-value-for-test",
    )
    assert settings.media_signing_secret == "a-private-signing-value-for-test"
