"""Double-entry wallet ledger service (Q8)."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import Any

from google.cloud import firestore
from google.cloud.firestore import Client, Transaction
from pydantic import BaseModel

from app.errors import AppError
from app.firebase import get_db

LEDGER_COLLECTION = "ledger_entries"
LEDGER_OPS_COLLECTION = "ledger_operations"
DEMO_GRANT_AMOUNT_MINOR = 1_500_000  # PKR 15,000.00


class LedgerEntryView(BaseModel):
    id: str
    operation_id: str
    direction: str  # "credit" | "debit"
    amount_minor: int
    counterparty: str
    description: str
    reference_type: str
    reference_id: str
    currency: str = "PKR"
    created_at: str


class WalletSummaryResponse(BaseModel):
    balance_minor: int
    total_credits_minor: int
    total_debits_minor: int
    currency: str = "PKR"


class WalletTransactionsResponse(BaseModel):
    items: list[LedgerEntryView]


def user_account(uid: str) -> str:
    return f"user:{uid}"


def compute_account_balance(db: Client, account: str) -> tuple[int, int, int]:
    """Derive (balance, total_credits, total_debits) from immutable ledger entries."""
    credits = 0
    debits = 0
    for snap in (
        db.collection(LEDGER_COLLECTION)
        .where(filter=firestore.FieldFilter("credit_account", "==", account))
        .stream()
    ):
        credits += int((snap.to_dict() or {}).get("amount_minor", 0))
    for snap in (
        db.collection(LEDGER_COLLECTION)
        .where(filter=firestore.FieldFilter("debit_account", "==", account))
        .stream()
    ):
        debits += int((snap.to_dict() or {}).get("amount_minor", 0))
    return credits - debits, credits, debits


def post_journal_entry_in_tx(
    transaction: Transaction,
    db: Client,
    *,
    operation_id: str,
    debit_account: str,
    credit_account: str,
    amount_minor: int,
    description: str,
    reference_type: str,
    reference_id: str,
) -> bool:
    """Post a balanced double-entry journal record inside an active Firestore transaction.

    Returns True if posted, False if operation_id was already recorded (idempotent).
    """
    if amount_minor <= 0:
        raise AppError(
            status_code=422,
            code="invalid_amount",
            message="Ledger amount must be positive.",
        )
    if debit_account == credit_account:
        raise AppError(
            status_code=422,
            code="invalid_ledger_accounts",
            message="Debit and credit accounts must differ.",
        )

    op_ref = db.collection(LEDGER_OPS_COLLECTION).document(operation_id)
    if op_ref.get(transaction=transaction).exists:
        return False

    entry_id = f"led-{uuid.uuid4().hex}"
    now = datetime.now(UTC).isoformat()
    entry_data: dict[str, Any] = {
        "id": entry_id,
        "operation_id": operation_id,
        "debit_account": debit_account,
        "credit_account": credit_account,
        "amount_minor": int(amount_minor),
        "currency": "PKR",
        "description": description,
        "reference_type": reference_type,
        "reference_id": reference_id,
        "created_at": now,
    }
    transaction.set(op_ref, {"operation_id": operation_id, "entry_id": entry_id, "created_at": now})
    transaction.set(db.collection(LEDGER_COLLECTION).document(entry_id), entry_data)
    return True


def get_wallet_summary(uid: str) -> WalletSummaryResponse:
    db = get_db()
    balance, credits, debits = compute_account_balance(db, user_account(uid))
    return WalletSummaryResponse(
        balance_minor=balance,
        total_credits_minor=credits,
        total_debits_minor=debits,
    )


def list_wallet_transactions(uid: str) -> list[LedgerEntryView]:
    db = get_db()
    acct = user_account(uid)
    rows: list[LedgerEntryView] = []

    for snap in (
        db.collection(LEDGER_COLLECTION)
        .where(filter=firestore.FieldFilter("credit_account", "==", acct))
        .stream()
    ):
        d = snap.to_dict() or {}
        rows.append(
            LedgerEntryView(
                id=str(d.get("id", snap.id)),
                operation_id=str(d.get("operation_id", "")),
                direction="credit",
                amount_minor=int(d.get("amount_minor", 0)),
                counterparty=str(d.get("debit_account", "")),
                description=str(d.get("description", "")),
                reference_type=str(d.get("reference_type", "")),
                reference_id=str(d.get("reference_id", "")),
                created_at=str(d.get("created_at", "")),
            )
        )

    for snap in (
        db.collection(LEDGER_COLLECTION)
        .where(filter=firestore.FieldFilter("debit_account", "==", acct))
        .stream()
    ):
        d = snap.to_dict() or {}
        rows.append(
            LedgerEntryView(
                id=str(d.get("id", snap.id)),
                operation_id=str(d.get("operation_id", "")),
                direction="debit",
                amount_minor=int(d.get("amount_minor", 0)),
                counterparty=str(d.get("credit_account", "")),
                description=str(d.get("description", "")),
                reference_type=str(d.get("reference_type", "")),
                reference_id=str(d.get("reference_id", "")),
                created_at=str(d.get("created_at", "")),
            )
        )

    rows.sort(key=lambda r: r.created_at, reverse=True)
    return rows


def grant_demo_credit(uid: str) -> WalletSummaryResponse:
    """Idempotently grant initial demo app credit from system:demo_grant."""
    db = get_db()
    transaction = db.transaction()

    @firestore.transactional
    def _run(tx: Transaction) -> None:
        post_journal_entry_in_tx(
            tx,
            db,
            operation_id=f"demo-grant:{uid}",
            debit_account="system:demo_grant",
            credit_account=user_account(uid),
            amount_minor=DEMO_GRANT_AMOUNT_MINOR,
            description="Initial MODANO demo wallet credit",
            reference_type="demo_grant",
            reference_id=uid,
        )

    _run(transaction)
    return get_wallet_summary(uid)
