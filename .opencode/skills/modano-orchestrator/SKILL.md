---
name: MODANO Orchestrator
description: Route MODANO work through Playbook V3 Section 8A, enforce ticket lifecycle, approvals and evidence.
---

# MODANO Orchestrator

## Activate When
- Starting a session, selecting the next ticket, coordinating parallel work, or deciding whether a change is in scope.

## Read First
- `AGENTS.md`, `PLAYBOOK.md` (especially Section 8A), `TICKETS.md`, `PROGRESS.md`, `HANDOFF.md`, `docs/decisions.md`.

## Context
- Section 8A priority rows override numeric phase order. Gate A is P0-P2 with no AI dependency.
- Every ticket is a vertical slice: frontend integration, backend, persistence and tests together.
- Keep Next.js App Router and FastAPI; never rewrite the existing visual design wholesale.

## Implementation Rules
- Work one dependency-ready ticket at a time on `feat/<ticket-id>-<slug>` unless already on an approved branch.
- Ask before installations, paid/live calls, destructive operations, external writes, remote pushes or scope changes.
- Never fake functionality, wallet balances, tests, AI results or live quality.
- Defer CV/AI work when blocked; record the exact blocker and move to the next independent ticket.
- Update `TICKETS.md`, `PROGRESS.md`, `HANDOFF.md`, relevant docs and local Git checkpoint after each completed ticket. Do not push unless explicitly approved.

## Required Tools
- Shell, file edit/read, Git, package managers, project test runners, browser for smoke checks.
- Optional accelerators: Context7 MCP, Playwright MCP, Firebase MCP, Chrome DevTools MCP; use CLI/docs fallback when unavailable.

## Validation
- Run tests, lint/type checks for affected stacks and relevant browser/demo checks.
- Verify `git status` and commit only intended files. Record exact commands, exit codes and counts.

## Common Failure Cases
- Starting P4 AI work before P1/P2 while Gemini credentials are missing.
- Marking a ticket VERIFIED from a plan, mock, or unexecuted test.
- Making direct balance edits instead of balanced ledger entries.
- Modifying remote Git without explicit approval.

## Definition of Done
- Ticket acceptance evidence is recorded, docs/handoff updated, local commit created, and the next ready ticket is named.
