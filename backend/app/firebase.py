"""Firebase Admin initialisation, switchable between emulator and real project."""

from __future__ import annotations

import os
from functools import lru_cache

import firebase_admin  # type: ignore[import-untyped]
from firebase_admin import auth as firebase_auth  # type: ignore[import-untyped]
from firebase_admin import firestore
from google.auth.credentials import AnonymousCredentials
from google.cloud import storage as gcs  # type: ignore[attr-defined]

from app.config import get_settings


def _prepare_emulator_env() -> None:
    settings = get_settings()
    if not settings.firebase_emulator:
        return
    os.environ["FIREBASE_AUTH_EMULATOR_HOST"] = settings.firebase_auth_emulator_host
    os.environ["FIRESTORE_EMULATOR_HOST"] = settings.firestore_emulator_host
    os.environ["FIREBASE_STORAGE_EMULATOR_HOST"] = settings.firebase_storage_emulator_host
    host = settings.firebase_storage_emulator_host
    if not host.startswith("http"):
        host = f"http://{host}"
    os.environ["STORAGE_EMULATOR_HOST"] = host


@lru_cache
def get_app() -> firebase_admin.App:
    _prepare_emulator_env()
    settings = get_settings()
    try:
        return firebase_admin.get_app()
    except ValueError:
        pass
    if settings.firebase_emulator:
        return firebase_admin.initialize_app(
            AnonymousCredentials(), {"projectId": settings.firebase_project_id}
        )
    return firebase_admin.initialize_app(options={"projectId": settings.firebase_project_id})


def get_db() -> firestore.Client:
    return firestore.client(app=get_app())


def get_bucket():
    settings = get_settings()
    _prepare_emulator_env()
    if settings.firebase_emulator:
        client = gcs.Client(
            project=settings.firebase_project_id, credentials=AnonymousCredentials()
        )
    else:
        client = gcs.Client(project=settings.firebase_project_id)
    bucket = client.bucket(settings.storage_bucket)
    return bucket


def verify_id_token(token: str) -> dict:
    return firebase_auth.verify_id_token(token, app=get_app(), check_revoked=True)


def delete_auth_user(uid: str) -> None:
    """Delete the Firebase Auth account; tolerate retries after partial deletion."""
    try:
        firebase_auth.delete_user(uid, app=get_app())
    except firebase_auth.UserNotFoundError:
        return


def reset_firebase_state_for_tests() -> None:
    """Only used by test fixtures to allow re-initialisation between suites."""
    get_app.cache_clear()
