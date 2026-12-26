# MODANO agent rules — V3

Read `PLAYBOOK.md` (especially 8A), `TICKETS.md`, `PROGRESS.md`, `HANDOFF.md` and relevant docs first. V3 supersedes V1/V2. Execute the priority queue, not phase numbers. Preserve Next.js and FastAPI architecture. Deliver easy vertical slices first; no AI blocker may stop independent work. No custom ML training. Never fake results or tests. Wallet updates are transactional balanced ledger entries, not direct edits. Integrate UI and persistence per ticket. Test, document and checkpoint before VERIFIED. Ask before installations, paid calls, destructive operations, external writes or scope changes. Never expose secrets. Initial audit read-only. Update `HANDOFF.md` at session end.

## Skill selection guide
Project skills live in `.opencode/skills/<id>/SKILL.md`. Load the smallest relevant skill before working and follow it together with the authoritative project files it references.

| Work | Skill ID |
|---|---|
| Session start, ticket choice, Section 8A scheduling, scope/approval decisions | `modano-orchestrator` |
| Frontend screens, API client, auth state, loading/error UI, preserving design | `nextjs-integration` |
| FastAPI routes, schemas, services, ownership checks, OpenAPI contract | `fastapi-development` |
| Firebase emulators, Auth/Firestore/Storage, security rules, seed/reset | `firebase-development` |
| Cart, orders, ledger, checkout, refunds, thrift settlement | `wallet-commerce` |
| Gemini wrapper, mock mode, prompts, quotas/cache, live smoke | `gemini-integration` |
| Skin-tone detection, CIELAB, palette inputs, manual overrides | `computer-vision` |
| AI lab fixtures, scoring, spend caps, live quality gate | `ai-quality-evaluation` |
| Acceptance tests, test layers, browser/E2E, evidence reporting | `testing-qa` |
| Auth, uploads, personal data, ledger, secrets, dependency/rules review | `security-review` |
| Session end, `PROGRESS.md`/`HANDOFF.md`, commit/test evidence | `context-handoff` |
| Gate A/B/C checklists, demo seed/reset, final MVP verification | `mvp-verification` |

Skills do not override `PLAYBOOK.md` or the ticket acceptance criteria. If a skill conflicts with observed repository state or test output, report the conflict and fix the documentation rather than silently diverging.
