"""Routes for double-entry wallet ledger (Q8)."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from app.deps import CurrentUser, get_current_user
from app.wallet_service import (
    WalletSummaryResponse,
    WalletTransactionsResponse,
    get_wallet_summary,
    grant_demo_credit,
    list_wallet_transactions,
)

wallet_router = APIRouter(prefix="/wallet", tags=["wallet"])


@wallet_router.get("", response_model=WalletSummaryResponse)
def read_wallet(user: CurrentUser = Depends(get_current_user)) -> WalletSummaryResponse:
    return get_wallet_summary(user.uid)


@wallet_router.get("/transactions", response_model=WalletTransactionsResponse)
def read_wallet_transactions(
    user: CurrentUser = Depends(get_current_user),
) -> WalletTransactionsResponse:
    return WalletTransactionsResponse(items=list_wallet_transactions(user.uid))


@wallet_router.post("/demo-grant", response_model=WalletSummaryResponse)
def post_demo_grant(user: CurrentUser = Depends(get_current_user)) -> WalletSummaryResponse:
    return grant_demo_credit(user.uid)
