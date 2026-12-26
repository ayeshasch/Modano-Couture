---
name: Context Handoff
description: Record accurate progress, decisions, blockers, commands and Git checkpoints for the next coding model.
---

# Context Handoff

## Activate When
- Starting or ending a session, completing a ticket, hitting a blocker, switching branches or preparing for a new model.

## Read First
- `AGENTS.md`, `PLAYBOOK.md` section 8A handover contract, `TICKETS.md`, `PROGRESS.md`, `HANDOFF.md`, `docs/frontend-audit.md`.

## Context
- Another model must resume without chat history. Claims without command/test evidence are not trusted.
- Status vocabulary: TODO / IN_PROGRESS / BLOCKED / VERIFIED / MOCK_ONLY. Only VERIFIED counts toward a gate unless explicitly allowed.

## Implementation Rules
- At session start inspect `git status`, last commits, actual files and recorded status; reconcile mismatches.
- After every ticket update `TICKETS.md` (status, dependencies, evidence, commit), `PROGRESS.md` (template in playbook with commands/counts/decisions/blockers), relevant docs/API contract and `HANDOFF.md`.
- Handoff includes gate, active ticket, next dependency-ready ticket, changed files, exact commands/exit codes, test counts, known failures, approvals, seed/migration steps and commit hash.
- Never include secrets, tokens or private images. Record mock/emulator status explicitly.
- Commit locally as checkpoint; never push without approval.

## Required Tools
- Git, shell/test output capture, docs editing, MCP docs/skills when available.

## Validation
- Confirm docs match actual `git status`, latest commit and test output; confirm no secrets in diff.

## Common Failure Cases
- Copying old test counts or claiming a ticket done from plans.
- Omitting pending approvals or baseline failures.
- Forgetting to record why a dependency/architecture decision changed.

## Definition of Done
- A fresh model can read `HANDOFF.md` and resume the exact next ticket with no missing context.
