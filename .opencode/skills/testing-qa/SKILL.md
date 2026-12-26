---
name: Testing and QA
description: Design and run MODANO unit, integration, contract, browser and security tests with honest reported evidence.
---

# Testing and QA

## Activate When
- Before/during any implementation, when defining acceptance tests, fixing regressions, preparing a demo gate or updating `docs/test-report.md`.

## Read First
- `PLAYBOOK.md` sections 6.2, 11 and 14; ticket acceptance criteria; `docs/test-report.md`; existing fixtures and test layout.

## Context
- Layers: pytest unit/integration, OpenAPI contract tests, Playwright browser/E2E, emulator rules tests and security checks.
- Emulator + mock mode is the default. Gate A needs real emulator auth/storage/database with no Gemini dependency.

## Implementation Rules
- Encode acceptance criteria as failing tests where practical, then implement. Test happy path, validation, unauth/wrong-owner, idempotency and edge cases.
- Use synthetic fixtures only; never real user photos or secrets in tests/logs.
- Run focused tests during work, then full suite/lint/type checks before declaring VERIFIED. Report exact counts and exit codes.
- Do not weaken assertions or skip tests to make a suite green; record blockers honestly.

## Required Tools
- pytest/pytest-asyncio/pytest-cov, httpx, Firebase emulators, Playwright/Chromium, browser tooling, ruff/mypy, npm lint/tsc/build.

## Validation
- Run backend tests with emulator env, frontend lint/tsc/build, relevant Playwright flow with zero console errors and no Google AI requests.
- Verify persistence across reload and repeatable seed/reset.

## Common Failure Cases
- Testing only in-memory fakes while calling the ticket verified.
- Missing auth/ownership negative tests.
- Flaky sleeps instead of deterministic waits.
- Claiming coverage or counts without command output.

## Definition of Done
- Acceptance tests exist and pass, full evidence is recorded in `PROGRESS.md`/`docs/test-report.md`, and remaining gaps are explicit.
