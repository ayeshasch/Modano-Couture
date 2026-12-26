"""Account deletion and photo/consent data removal.

Deletion manifest (extend whenever a new user-owned collection or storage
prefix ships):
- Firestore: ``profiles/{uid}`` plus user-owned collections (currently
  ``photos`` and ``garment_images`` queried by their ``uid`` field, and
  seller-owned product documents in ``products`` and thrift listings in
  ``thrift_listings`` queried by ``owner_uid``).
- Storage: every blob under ``users/{uid}/``.
- Firebase Auth: the Auth user itself (last, so a failed cleanup can be retried).

Ledger data is intentionally not deleted wholesale once it ships; financial
records must be anonymised/retained only as legally required (Q8+). No ledger
collections exist at this checkpoint.
"""

from __future__ import annotations

from typing import Any, TypedDict

from google.api_core.exceptions import NotFound
from google.cloud.firestore_v1 import Client
from google.cloud.firestore_v1.base_query import FieldFilter

from app.firebase import delete_auth_user, get_bucket, get_db
from app.profile_service import profile_ref

PHOTOS_COLLECTION = "photos"
GARMENT_IMAGES_COLLECTION = "garment_images"
PRODUCTS_COLLECTION = "products"
THRIFT_COLLECTION = "thrift_listings"


class AccountDeletionResult(TypedDict):
    deleted: bool
    profile_deleted: bool
    photos_deleted: int
    garment_images_deleted: int
    products_deleted: int
    thrift_listings_deleted: int
    blobs_deleted: int


def _delete_blob_prefix(bucket: Any, prefix: str) -> int:
    deleted = 0
    for blob in list(bucket.list_blobs(prefix=prefix)):
        try:
            blob.delete()
            deleted += 1
        except NotFound:
            continue
    return deleted


def _delete_docs_for_uid(db: Client, collection: str, uid: str) -> int:
    deleted = 0
    query = db.collection(collection).where(filter=FieldFilter("uid", "==", uid))
    for doc in list(query.stream()):
        doc.reference.delete()
        deleted += 1
    return deleted


def _delete_docs_for_owner(db: Client, collection: str, uid: str) -> int:
    deleted = 0
    query = db.collection(collection).where(
        filter=FieldFilter("owner_uid", "==", uid)
    )
    for doc in list(query.stream()):
        doc.reference.delete()
        deleted += 1
    return deleted


def delete_user_photos(uid: str) -> dict[str, int]:
    """Delete a user's photo metadata and private photo blobs (idempotent)."""
    bucket = get_bucket()
    db = get_db()
    blobs_deleted = _delete_blob_prefix(bucket, f"users/{uid}/photos/")
    photos_deleted = _delete_docs_for_uid(db, PHOTOS_COLLECTION, uid)
    return {"photos_deleted": photos_deleted, "blobs_deleted": blobs_deleted}


def delete_account(uid: str) -> AccountDeletionResult:
    """Remove all user-owned data, then delete the Firebase Auth account."""
    bucket = get_bucket()
    db = get_db()

    # Storage cleanup covers every prefix under users/{uid}/, including
    # photos and garment images. Extend the collection deletes below whenever
    # a new user-owned collection ships.
    blobs_deleted = _delete_blob_prefix(bucket, f"users/{uid}/")
    photos_deleted = _delete_docs_for_uid(db, PHOTOS_COLLECTION, uid)
    products_deleted = _delete_docs_for_owner(db, PRODUCTS_COLLECTION, uid)
    thrift_listings_deleted = _delete_docs_for_owner(db, THRIFT_COLLECTION, uid)
    garment_images_deleted = _delete_docs_for_uid(db, GARMENT_IMAGES_COLLECTION, uid)

    profile = profile_ref(db, uid)
    profile_exists = profile.get().exists
    if profile_exists:
        profile.delete()

    delete_auth_user(uid)
    return {
        "deleted": True,
        "profile_deleted": profile_exists,
        "photos_deleted": photos_deleted,
        "garment_images_deleted": garment_images_deleted,
        "products_deleted": products_deleted,
        "thrift_listings_deleted": thrift_listings_deleted,
        "blobs_deleted": blobs_deleted,
    }
