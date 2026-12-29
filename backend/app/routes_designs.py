"""Routes for owner-scoped saved wardrobe designs (T7.3)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Request, status

from app.deps import CurrentUser, get_current_user
from app.design_service import (
    DesignCreateRequest,
    DesignDeleteResponse,
    DesignListResponse,
    DesignRecord,
    create_design,
    delete_design,
    list_designs,
)

designs_router = APIRouter(prefix="/designs", tags=["designs"])


@designs_router.post(
    "",
    response_model=DesignRecord,
    status_code=status.HTTP_201_CREATED,
)
def post_design(
    payload: DesignCreateRequest,
    request: Request,
    user: CurrentUser = Depends(get_current_user),
) -> DesignRecord:
    return create_design(
        user=user,
        payload=payload,
        request=request,
    )


@designs_router.get("", response_model=DesignListResponse)
def get_designs(
    request: Request,
    user: CurrentUser = Depends(get_current_user),
) -> DesignListResponse:
    items = list_designs(uid=user.uid, request=request)
    return DesignListResponse(items=items)


@designs_router.delete("/{design_id}", response_model=DesignDeleteResponse)
def remove_design(
    design_id: str,
    user: CurrentUser = Depends(get_current_user),
) -> DesignDeleteResponse:
    return delete_design(uid=user.uid, design_id=design_id)
