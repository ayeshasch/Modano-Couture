---
name: MVP Verification
description: Verify Gate A, Gate B or Gate C with concrete browser, persistence, test and security evidence.
---

# MVP Verification

## Activate When
- Preparing Q12/Q14, demo gates, final report, README run/reset instructions or deciding if a gate genuinely passes.

## Read First
- `PLAYBOOK.md` section 8A demo gates and 11; `docs/test-report.md`; `docs/security-review.md`; `TICKETS.md`; `PROGRESS.md`.

## Context
- Gate A: P0-P2 complete with emulator auth/storage/database, persistent CRUD, wardrobe, manual palette, budget filter, cart, app-credit purchase and thrift settlement; two users, refresh persistence, no high-severity findings; AI unavailable/labelled mock; no real payment claims.
- Gate B adds P3 sizing/CV with manual fallback. Gate C adds P4 AI with approved live quality evidence; mock is never called validated AI.

## Implementation Rules
- Verify in dependency order; do not upgrade a gate based on unrun tests or partial slices.
- Run from a clean seed: two demo users, two browser sessions, refresh persistence, two-user thrift sale and wallet reconciliation.
- Confirm browser console has zero errors and zero requests to Google AI domains for the demo flow; capture screenshots/logs as evidence.
- Distinguish measured KPIs from proposal targets; document unsupported or unavailable features honestly.

## Required Tools
- Reproducible seed/reset/start scripts, Firebase emulators, backend + frontend servers, Playwright/Chromium/browser tooling, full test suites, security review.

## Validation
- Run unit/integration/contract/browser suites, lint/type/build, security checks and report exact commands/counts/exit codes.
- Check every gate bullet and list any exception explicitly with human acceptance if needed.

## Common Failure Cases
- Calling mock AI a working model.
- Demo relying on hardcoded seed state that is not persisted.
- Ignoring console errors or direct external API calls.
- Claiming real payments, withdrawals or tailor availability without verification.

## Definition of Done
- Gate checklist evidence, updated test/security docs, reproducible start/reset commands and final handoff are committed; gate status is accurate.
