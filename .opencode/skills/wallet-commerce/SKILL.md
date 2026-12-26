---
name: Wallet Commerce
description: Implement MODANO cart, orders, double-entry ledger, checkout and thrift settlement without fake balances or direct edits.
---

# Wallet Commerce

## Activate When
- Working on Q7-Q11, Q15-Q16, orders, cart, wallet, ledger, stock reservation, checkout, refunds or thrift sale settlement.

## Read First
- `PLAYBOOK.md` sections 8A, 9, 10 and 12; `docs/api-contract.md`; wallet/order tests and `docs/security-review.md`.

## Context
- All money is stored in integer PKR minor units. Balances are derived from immutable balanced ledger entries and never edited directly.
- Checkout must reserve stock, post balanced entries, and create the order atomically in a Firestore transaction with unique operation IDs.

## Implementation Rules
- Never accept client-supplied prices, totals, seller credits or balances. Recompute from catalog/listing records.
- Every ledger transaction has >=2 balanced postings, a unique operation id, type and references; retries are idempotent.
- Use Firestore transactions for stock + order + ledger + listing state changes. Reject insufficient funds, self-purchase, sold listings and concurrent last-item purchases.
- Refunds/cancellations reverse original entries; no real withdrawals or card data.
- Seed demo credits only through an explicit seeded system account.

## Required Tools
- FastAPI, Firebase emulator, pytest concurrency tests, ledger reconciliation helpers, browser smoke.

## Validation
- Test purchase success once, duplicate idempotency, insufficient funds, last-item concurrency, self-purchase rejection, double sale/refund rejection and balanced reconciliation.
- Reload pages to prove persistence; verify no arbitrary balance mutation route exists.

## Common Failure Cases
- Updating a `balance` field directly.
- Performing stock decrease outside the order transaction.
- Crediting a seller for creating a listing.
- Letting a sold thrift listing be edited back into stock.

## Definition of Done
- API, transactional persistence, frontend states, tests and security review evidence are complete and documented.
