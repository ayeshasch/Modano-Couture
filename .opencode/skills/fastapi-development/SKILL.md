---
name: FastAPI Development
description: Build MODANO backend routes and services with typed schemas, consistent errors, ownership checks and persistent storage.
---

# FastAPI Development

## Activate When
- Adding or changing `backend/app` routers, services, schemas, dependencies, config, or OpenAPI contract tests.

## Read First
- `PLAYBOOK.md` sections 2, 3, 8 and 10; `docs/architecture.md`; `docs/api-contract.md`; active ticket acceptance criteria.

## Context
- FastAPI under `/api/v1`; `/health` is unversioned. Firebase Auth/Firestore/Storage are the persistence layer in emulator mode.
- Errors use `{ "error": { "code": "...", "message": "..." } }`. Dependencies own auth and DB handles.

## Implementation Rules
- Keep routers thin; put business rules in `app/services`, schemas in `app/models`, shared dependencies in `app/deps.py`.
- Validate all input, normalise units to metric in one place, enforce resource ownership on every private route.
- Use Pydantic settings from `.env`; never hardcode secrets or model IDs. Use Firebase Admin SDK for token verification.
- Avoid storing images or binary blobs in Firestore; use the storage service and clean up deterministically.
- Keep `/health` and public catalog reads as explicit public exceptions; document every public route.

## Required Tools
- Python 3.12 `.venv`, FastAPI, Uvicorn, Pydantic, pytest, httpx, Firebase emulators, ruff/mypy.

## Validation
- Run focused pytest first, then full backend suite with emulators. Verify missing/invalid input (422), unauthenticated (401), wrong-owner (403/404), and persistence across requests.
- Export/check OpenAPI contract when routes change.

## Common Failure Cases
- Trusting client-supplied prices, totals, stock or ownership.
- Letting Admin SDK bypass Firestore rules without backend ownership checks.
- Health route version drift or inconsistent error bodies.
- Treating emulator data as production data.

## Definition of Done
- Endpoint has typed contract, ownership/validation/error tests, contract update and documented evidence in `PROGRESS.md`.
