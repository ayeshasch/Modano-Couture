---
name: Firebase Development
description: Configure and verify Firebase Auth, Firestore and Storage emulators, security rules and Admin SDK integration.
---

# Firebase Development

## Activate When
- Wiring Firebase emulators, auth verification, Firestore collections, Storage uploads/rules, seed/reset scripts, or deployment config.

## Read First
- `PLAYBOOK.md` sections 4.4, 10 and 12; `docs/integrations.md`; `.env.example`; `firebase.json` and rules files once created.

## Context
- Development and tests use Firebase emulators only (`FIREBASE_EMULATOR=true`, demo project id). No real Firebase project or billing is assumed.
- Backend uses Firebase Admin SDK; browser uses Firebase JS SDK Auth. Admin SDK bypasses rules, so backend ownership checks are mandatory.

## Implementation Rules
- Keep credentials in ignored env files; never log tokens, raw photos or keys.
- Set emulator host vars (`FIREBASE_AUTH_EMULATOR_HOST`, `FIRESTORE_EMULATOR_HOST`, `FIREBASE_STORAGE_EMULATOR_HOST`) before initialising SDKs.
- Write default-deny Firestore/Storage rules and add emulator rules tests. Server-owned collections (wallet, orders, quotas, jobs, admin) are server-write-only.
- Verify Storage emulator URL/download behaviour; use an authenticated ownership-checked download proxy if signed URLs are unavailable.
- Seed with clearly labelled sample data and isolate demo accounts.

## Required Tools
- Java 17, Firebase CLI via `npx firebase-tools`, emulators, Python Admin SDK, browser JS SDK, pytest, rules test tooling.

## Validation
- Start Auth, Firestore and Storage emulators; create a user, verify token on a protected route, read/write a user document, upload/download/delete an owned file.
- Run rules tests and reset/seed scripts twice to prove repeatability.

## Common Failure Cases
- Initialising Firebase before emulator env vars are set.
- Assuming Storage emulator signed URLs work.
- Storing secrets in `NEXT_PUBLIC_` variables.
- Forgetting to clean up other users' data on account deletion.

## Definition of Done
- Emulator config, rules, scripts and tests are committed; evidence and any limitations are recorded in docs.
