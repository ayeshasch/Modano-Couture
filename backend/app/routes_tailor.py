"""Routes for tailor order requests with automatic email confirmation."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import Any

from fastapi import APIRouter, Depends
from google.cloud.firestore_v1.base_query import FieldFilter
from pydantic import BaseModel, ConfigDict, Field

from app.deps import CurrentUser, get_current_user
from app.email_service import send_tailor_order_email
from app.firebase import get_db

tailor_router = APIRouter(prefix="/tailor-requests", tags=["tailor"])


class TailorOrderRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    garment_type: str = Field(min_length=2, max_length=100)
    measurements_note: str = Field(default="", max_length=500)
    budget_pkr: int = Field(gt=0, le=10_000_000)


class TailorRequestRecord(BaseModel):
    id: str
    garment_type: str
    measurements_note: str
    budget_pkr: int
    status: str
    created_at: str


class TailorRequestList(BaseModel):
    items: list[TailorRequestRecord]


class TailorOrderResponse(BaseModel):
    id: str
    status: str
    email_sent: bool
    created_at: str


@tailor_router.post("", response_model=TailorOrderResponse)
def create_tailor_request(
    payload: TailorOrderRequest,
    user: CurrentUser = Depends(get_current_user),
) -> TailorOrderResponse:
    db = get_db()
    req_id = f"tailor-{uuid.uuid4().hex}"
    now = datetime.now(UTC).isoformat()
    doc: dict[str, Any] = {
        "id": req_id,
        "owner_uid": user.uid,
        "garment_type": payload.garment_type,
        "measurements_note": payload.measurements_note,
        "budget_pkr": payload.budget_pkr,
        "status": "requested",
        "created_at": now,
    }
    db.collection("tailor_requests").document(req_id).set(doc)

    email_sent = send_tailor_order_email(
        customer_email=user.email or "unknown@modano.local",
        customer_name=user.name or "MODANO User",
        garment_type=payload.garment_type,
        measurements_note=payload.measurements_note,
        budget_pkr=payload.budget_pkr,
    )
    return TailorOrderResponse(
        id=req_id,
        status="requested",
        email_sent=email_sent,
        created_at=now,
    )


@tailor_router.get("", response_model=TailorRequestList)
def list_tailor_requests(user: CurrentUser = Depends(get_current_user)) -> TailorRequestList:
    query = get_db().collection("tailor_requests").where(
        filter=FieldFilter("owner_uid", "==", user.uid)
    )
    items = [TailorRequestRecord.model_validate(doc.to_dict()) for doc in query.stream()]
    items.sort(key=lambda item: item.created_at, reverse=True)
    return TailorRequestList(items=items)
