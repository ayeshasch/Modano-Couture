---
name: Security Review
description: Review MODANO auth, ownership, uploads, ledger, secrets and privacy with evidence at every gate or sensitive change.
---

# Security Review

## Activate When
- Any change touches auth, uploads, personal data, payments, wallet/ledger, rules, dependencies or a demo gate.

## Read First
- `PLAYBOOK.md` section 10; `docs/security-review.md`; `AGENTS.md`; rules files and `.gitignore`.

## Context
- Photos are biometric/sensitive data. Firestore/Storage rules are default deny; Admin SDK bypasses rules so backend ownership checks are mandatory.
- Wallet, orders, quotas, jobs and admin fields are server-write-only. Money is integer PKR minor units in balanced entries.

## Implementation Rules
- Verify auth on private routes; only document `/health`, public catalog reads and signed webhooks as public exceptions.
- Reject non-images/oversized files, decode with Pillow, strip EXIF/location, enforce consent, store under owner paths and delete on account deletion.
- Never expose secrets in source, bundles, logs or docs; scan working tree, Git history and frontend build output.
- Add rate limits on expensive routes, audit dependencies with `pip-audit`/`npm audit`, and keep audit logs free of PII/tokens.
- Preserve provider watermarks/provenance and label AI content.

## Required Tools
- pytest auth/ownership/upload tests, emulator rules tests, grep/secret scanner, pip-audit, npm audit, browser network inspection.

## Validation
- Test unauth 401, wrong-user 403/404, malformed files, EXIF removal, consent withdrawal, account deletion scope, duplicate charge prevention and env git-ignore.
- Record actual findings with severity and evidence; do not hide baseline vulnerabilities.

## Common Failure Cases
- Trusting a file extension or client MIME type.
- Returning another user's photo via a signed URL or proxy.
- Logging request bodies containing tokens/photos.
- Direct wallet edits or arbitrary admin mutation.

## Definition of Done
- `docs/security-review.md` contains dated checks, findings, fixes, residual risks and gate recommendation; no high-severity open finding at Gate A.
