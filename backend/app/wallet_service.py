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
from app.transactions import run_transaction

LEDGER_COLLECTION = "ledger_entries"
LEDGER_OPS_COLLECTION = "ledger_operations"
LEDGER_GUARDS_COLLECTION = "ledger_guards"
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


def _entries(
    db: Client, side: str, account: str, transaction: Transaction | None = None
) -> list[dict[str, Any]]:
    query = db.collection(LEDGER_COLLECTION).where(
        filter=firestore.FieldFilter(side, "==", account)
    )
    return [snap.to_dict() or {} for snap in query.stream(transaction=transaction)]


def compute_account_balance(
    db: Client, account: str, transaction: Transaction | None = None
) -> tuple[int, int, int]:
    """Derive (balance, total_credits, total_debits) from immutable ledger entries."""
    credited = _entries(db, "credit_account", account, transaction)
    debited = _entries(db, "debit_account", account, transaction)
    credits = sum(int(entry["amount_minor"]) for entry in credited)
    debits = sum(int(entry["amount_minor"]) for entry in debited)
    return credits - debits, credits, debits


def read_spendable(transaction: Transaction, db: Client, account: str) -> int:
    """Read a balance that is about to be debited.

    Also reads the account's guard document. ``write_entry`` rewrites it on every
    debit, so two debits of one account can never both commit on the same balance.
    """
    db.collection(LEDGER_GUARDS_COLLECTION).document(account).get(transaction=transaction)
    return compute_account_balance(db, account, transaction)[0]


def write_entry(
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
) -> None:
    """Write one balanced entry. Do every read of the transaction before calling this.

    The operation document is created, not set: a repeated operation id makes the
    whole transaction fail instead of moving money twice.
    """
    if amount_minor <= 0:
        raise AppError(422, "invalid_amount", "Ledger amount must be positive.")
    if debit_account == credit_account:
        raise AppError(422, "invalid_ledger_accounts", "Debit and credit accounts must differ.")

    entry_id = f"led-{uuid.uuid4().hex}"
    now = datetime.now(UTC).isoformat()
    transaction.create(
        db.collection(LEDGER_OPS_COLLECTION).document(operation_id),
        {"operation_id": operation_id, "entry_id": entry_id, "created_at": now},
    )
    transaction.set(
        db.collection(LEDGER_COLLECTION).document(entry_id),
        {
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
        },
    )
    if debit_account.startswith("user:"):
        transaction.set(
            db.collection(LEDGER_GUARDS_COLLECTION).document(debit_account),
            {"last_entry_id": entry_id},
        )


def get_wallet_summary(uid: str) -> WalletSummaryResponse:
    db = get_db()
    balance, credits, debits = compute_account_balance(db, user_account(uid))
    return WalletSummaryResponse(
        balance_minor=balance,
        total_credits_minor=credits,
        total_debits_minor=debits,
    )


def _counterparty(account: str, reference_type: str) -> str:
    """Name the other side without exposing another user's account id."""
    if account == "system:demo_grant":
        return "MODANO demo credit"
    if account.startswith("user:"):
        return "Thrift member" if reference_type.startswith("thrift") else "MODANO seller"
    return "MODANO shop"


def list_wallet_transactions(uid: str) -> list[LedgerEntryView]:
    db = get_db()
    account = user_account(uid)
    rows: list[LedgerEntryView] = []
    for direction, side, other in (
        ("credit", "credit_account", "debit_account"),
        ("debit", "debit_account", "credit_account"),
    ):
        for entry in _entries(db, side, account):
            rows.append(
                LedgerEntryView(
                    direction=direction,
                    counterparty=_counterparty(
                        str(entry[other]), str(entry.get("reference_type", ""))
                    ),
                    **{
                        key: entry[key]
                        for key in (
                            "id",
                            "operation_id",
                            "amount_minor",
                            "description",
                            "reference_type",
                            "reference_id",
                            "created_at",
                        )
                    },
                )
            )
    rows.sort(key=lambda row: row.created_at, reverse=True)
    return rows


def grant_demo_credit(uid: str) -> WalletSummaryResponse:
    """Grant the one-time demo credit; repeating the request changes nothing."""
    db = get_db()
    operation_id = f"demo-grant:{uid}"

    def _run(tx: Transaction) -> None:
        operation = db.collection(LEDGER_OPS_COLLECTION).document(operation_id)
        if operation.get(transaction=tx).exists:
            return
        write_entry(
            tx,
            db,
            operation_id=operation_id,
            debit_account="system:demo_grant",
            credit_account=user_account(uid),
            amount_minor=DEMO_GRANT_AMOUNT_MINOR,
            description="Initial MODANO demo wallet credit",
            reference_type="demo_grant",
            reference_id=uid,
        )

    run_transaction(db, _run)
    return get_wallet_summary(uid)
