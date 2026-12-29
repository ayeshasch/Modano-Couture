"""Routes for user-scoped async jobs (T0.4)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, status

from app.deps import CurrentUser, get_current_user
from app.jobs_service import JobCreateRequest, JobRecord, create_job, get_job

jobs_router = APIRouter(prefix="/jobs", tags=["jobs"])


@jobs_router.post("", response_model=JobRecord, status_code=status.HTTP_201_CREATED)
def post_job(
    payload: JobCreateRequest,
    user: CurrentUser = Depends(get_current_user),
) -> JobRecord:
    return create_job(user.uid, payload)


@jobs_router.get("/{job_id}", response_model=JobRecord)
def read_job(
    job_id: str,
    user: CurrentUser = Depends(get_current_user),
) -> JobRecord:
    return get_job(user.uid, job_id)
