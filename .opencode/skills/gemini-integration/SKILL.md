---
name: Gemini Integration
description: Use the single backend Gemini wrapper, mock mode, quotas, cache and approved live smoke tests without leaking keys.
---

# Gemini Integration

## Activate When
- Work touches P4 AI tickets: `gemini_client`, prompts, mock fixtures, quotas/cache, avatar, try-on, design, stylist or live smoke.

## Read First
- `PLAYBOOK.md` sections 2, 7, 8A P4 and 12; `docs/ai-evaluation.md`; `docs/integrations.md`; `docs/decisions.md`.

## Context
- All Gemini calls go through `backend/app/ai/gemini_client.py`. The key never leaves the backend and model IDs come from config/env.
- `GEMINI_MOCK=true` uses deterministic fixtures and no network. CV/sizing are deterministic code, never image-model outputs.

## Implementation Rules
- Never call Gemini from the frontend or hardcode a model name. Do not use Vertex Virtual Try-On; use the native image model via the wrapper where approved.
- Implement `generate_text`, `generate_json`, `generate_image`, `embed_texts`; handle timeouts, 429/5xx retries, safety blocks, empty candidates and typed errors.
- Enforce per-user daily quota before calls; cache keyed by user-safe content hash, model, prompt version and normalized inputs; never cache private images across users.
- Version prompts under `ai/prompts/` and record prompt version. Log metadata only: no keys, raw photos or PII.
- Live calls require explicit human approval and spend cap. If credentials are absent, keep mock/CV/sizing work unblocked and mark live quality blocked.

## Required Tools
- `google-genai`, pytest/respx mocks, `scripts/check_env.py`, `scripts/smoke_live.py`, approved local `.env`.

## Validation
- All unit/integration tests pass with `GEMINI_MOCK=true` and no network. Test failure, timeout, quota 429, cache hit, malformed JSON and safety block.
- Live tests skip unless `RUN_LIVE_TESTS=1` and key present; never count mock results as live quality.

## Common Failure Cases
- Putting a key in `NEXT_PUBLIC_*` or committing `.env`.
- Reporting mock scores as model quality.
- Letting the model decide price, size or measurements.
- Retrying quota/rate-limit abuse or rotating keys.

## Definition of Done
- Wrapper/prompt/tests/mock evidence are committed; live status is explicitly labelled `MOCK_ONLY`, `BLOCKED` or verified with approval.
