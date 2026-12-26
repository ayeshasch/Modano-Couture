"""Profile persistence helpers."""

from __future__ import annotations

from datetime import UTC, datetime

from google.cloud.firestore_v1 import Client
from google.cloud.firestore_v1.base_document import DocumentSnapshot

from app.deps import CurrentUser
from app.profile_models import ProfileResponse, ProfileUpdate

COLLECTION = "profiles"


def profile_ref(db: Client, uid: str):
    return db.collection(COLLECTION).document(uid)


def response_from_snapshot(
    user: CurrentUser, snapshot: DocumentSnapshot
) -> ProfileResponse:
    if not snapshot.exists:
        return ProfileResponse(
            uid=user.uid,
            email=user.email,
            full_name=user.name,
        )
    data = snapshot.to_dict() or {}
    return ProfileResponse(
        uid=user.uid,
        email=user.email,
        **{
            key: value
            for key, value in data.items()
            if key in ProfileResponse.model_fields and key not in {"uid", "email"}
        },
    )


def upsert_profile(db: Client, user: CurrentUser, payload: ProfileUpdate) -> ProfileResponse:
    ref = profile_ref(db, user.uid)
    existing = ref.get()
    now = datetime.now(UTC)
    created_at = now
    if existing.exists:
        existing_data = existing.to_dict() or {}
        created_at = existing_data.get("created_at") or now
    data = payload.normalised()
    data.update(
        {
            "uid": user.uid,
            "email": user.email,
            "created_at": created_at,
            "updated_at": now,
        }
    )
    ref.set(data)
    return response_from_snapshot(user, ref.get())
