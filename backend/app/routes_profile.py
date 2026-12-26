"""Profile endpoints: GET/PUT /profile."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from app.account_service import delete_user_photos
from app.deps import CurrentUser, get_current_user
from app.firebase import get_db
from app.profile_models import ProfileResponse, ProfileUpdate
from app.profile_service import profile_ref, response_from_snapshot, upsert_profile

router = APIRouter(prefix="/profile", tags=["profile"])


@router.get("", response_model=ProfileResponse)
def read_profile(user: CurrentUser = Depends(get_current_user)) -> ProfileResponse:
    snapshot = profile_ref(get_db(), user.uid).get()
    return response_from_snapshot(user, snapshot)


@router.put("", response_model=ProfileResponse)
def write_profile(
    payload: ProfileUpdate,
    user: CurrentUser = Depends(get_current_user),
) -> ProfileResponse:
    db = get_db()
    existing = profile_ref(db, user.uid).get()
    had_photo_consent = (
        bool((existing.to_dict() or {}).get("consent_photo_processing", False))
        if existing.exists
        else False
    )
    if had_photo_consent and not payload.consent_photo_processing:
        # Withdrawal takes effect before the profile write so a failed purge can
        # be retried by submitting the same request again.
        delete_user_photos(user.uid)
    return upsert_profile(db, user, payload)
