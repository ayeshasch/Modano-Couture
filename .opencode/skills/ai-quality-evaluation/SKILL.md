---
name: AI Quality Evaluation
description: Plan and record honest, capped live evaluation of Gemini image capabilities and gate decisions.
---

# AI Quality Evaluation

## Activate When
- Preparing T2.4 AI lab, live smoke, prompt tuning, model comparison or the Gate C live quality decision.

## Read First
- `PLAYBOOK.md` sections 7, 12 and the AI feasibility gate; `docs/ai-evaluation.md`; `docs/decisions.md`; current model docs.

## Context
- Mock outputs do not count as quality evidence. Image models and IDs change; read current official docs and config before live calls.
- The early gate uses synthetic or consenting adult fixtures and compares identity, try-on, targeted edits, consistency, adherence, tone, latency and cost.

## Implementation Rules
- Require explicit human approval and a request/spend cap before any paid call; never print keys. Use at least 12 diverse adult/synthetic cases plus repeats.
- Score applicable criteria 1-5 with per-case evidence, model/prompt version, latency and actual or clearly estimated cost. Record severe identity/garment/unsafe failures.
- Do not alter historical results or hide subgroup failures; small samples cannot establish fairness or accuracy.
- If the gate fails, tune prompts within cap or narrow supported categories and document the decision; otherwise mark live quality blocked and keep Gate A/B usable.

## Required Tools
- Isolated harness using the single Gemini wrapper, versioned prompts, fixtures, metrics spreadsheet/report, timer/cost logging, approved `.env`.

## Validation
- Confirm no key leakage in logs/reports, exact model IDs, per-case files, aggregate and subgroup summaries, and reproducible commands.
- Verify skipped live tests remain skipped without approval/key.

## Common Failure Cases
- Calling live before budget approval or testing on real users' private photos.
- Reporting averages without failures or subgroup results.
- Treating one good example as gate evidence.
- Accepting a severe identity mismatch because numeric scores look high.

## Definition of Done
- Evaluation report, raw evidence references, model/prompt versions, costs, limitations and gate decision are documented and honestly labelled.
