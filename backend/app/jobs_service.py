"""User-scoped async job service (T0.4)."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field

from app.errors import AppError
from app.firebase import get_db

JOBS_COLLECTION = "jobs"


class JobCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    job_type: str = Field(min_length=2, max_length=60)
    payload: dict[str, Any] = Field(default_factory=dict)


class JobRecord(BaseModel):
    id: str
    owner_uid: str
    job_type: str
    status: str  # queued | running | succeeded | failed
    result: dict[str, Any] | None = None
    error: str | None = None
    created_at: str
    updated_at: str


def create_job(uid: str, req: JobCreateRequest) -> JobRecord:
    db = get_db()
    job_id = f"job-{uuid.uuid4().hex}"
    now = datetime.now(UTC).isoformat()
    doc: dict[str, Any] = {
        "id": job_id,
        "owner_uid": uid,
        "job_type": req.job_type,
        "status": "succeeded",
        "result": {"mock": True, "job_type": req.job_type, "input": req.payload},
        "error": None,
        "created_at": now,
        "updated_at": now,
    }
    db.collection(JOBS_COLLECTION).document(job_id).set(doc)
    return JobRecord(**doc)


def get_job(uid: str, job_id: str) -> JobRecord:
    db = get_db()
    snap = db.collection(JOBS_COLLECTION).document(job_id).get()
    if not snap.exists:
        raise AppError(status_code=404, code="job_not_found", message="Job not found.")
    data = snap.to_dict() or {}
    if data.get("owner_uid") != uid:
        raise AppError(status_code=404, code="job_not_found", message="Job not found.")
    return JobRecord(**data)
