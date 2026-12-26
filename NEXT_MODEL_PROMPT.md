# Prompt for the next coding model

Copy the block below into the new session. It points the model at the authoritative files and forces it to verify real state instead of trusting memory or inventing progress.

---

You are taking over the MODANO Couture AI FYP repository at `C:\Users\ELITE LAPTOPS\Desktop\FYP_Girls\DEV` (Windows / PowerShell).

**Before doing anything else, read these files in full:**
1. `AGENTS.md`
2. `PLAYBOOK.md` (especially Section 8A and tickets Q6, Q7, Q8, Q9, Q10, Q11, Q12, Q13, T7.3, T3.3, T3.5)
3. `TICKETS.md`
4. `PROGRESS.md`
5. `HANDOFF.md` (most current state, CP-010)
6. `WORK_UPDATE.md`
7. `docs/frontend-audit.md`, `docs/api-contract.md`, `README.md`

**Then verify actual repository state before writing code:**
- Run `git status --short` and `git log --oneline -8`.
- Note that `b5fa885` is the last verified commit (Q5), and Q6 (thrift listing CRUD) is present as **uncommitted working-tree changes**.
- Check listening ports: frontend dev server was on `3000`, emulators on `4000/8080/9099/9199`, and **backend on `5000` is stopped**. Do not assume services are running; verify with `Get-NetTCPConnection -State Listen -LocalPort 3000,4000,5000,8080,9099,9199`.
- Do not trust claims in docs blindly: reconcile against code and test output. If a doc conflicts with actual state, report/fix the doc instead of repeating the claim.

**Hard project rules:**
- Preserve Next.js App Router (`frontend/`) + FastAPI (`backend/`) + Firebase Auth/Firestore/Storage emulators (`demo-modano`).
- Never fake functionality, balances, transactions, tests, or AI quality. Wallet must use transactional balanced double-entry ledger entries when Q8-Q10 are implemented.
- Passwords stay in Firebase Auth only; never store password hashes in Firestore.
- No secrets in output/commits; no Git push; local commits only.
- No live Gemini/paid calls unless the user explicitly approves and provides a key in ignored env; AI must not block P0-P2.
- Update `TICKETS.md`, `PROGRESS.md`, `HANDOFF.md` and relevant docs after every verified ticket, then make a local commit.
- One vertical slice at a time: backend + tests + API-driven frontend + Playwright + docs.

**Immediate task: finish Q6 (Thrift listing CRUD), currently uncommitted and not E2E-verified.**
Follow the exact steps in `HANDOFF.md` section "Exact immediate steps for next model". In short:
1. Start a fresh backend from `backend/` with `..\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 5000` (no reload; ensure nothing stale holds port 5000). Verify `/health` and `/api/v1/thrift` return 200, not 404. Ensure emulators and frontend are running; restart if needed.
2. Run the Q6 backend test file and full backend suite with `RUN_EMULATOR_TESTS=1`; run ruff and mypy.
3. Run `cd frontend; npx playwright test e2e/thrift-marketplace.spec.ts --reporter=line`. The spec has NOT passed yet (last failure was because the stale backend returned 404 for `/api/v1/thrift`). Fix real issues; do not weaken assertions just to pass.
4. Regenerate OpenAPI (`backend\scripts\export_openapi.py`) and update `docs/api-contract.md` if needed; contract drift test must pass.
5. Run frontend `tsc --noEmit`, `npm run lint`, `npm run build`, and full `npm run test:e2e`; require zero page/console errors.
6. Update Q6 docs/evidence (`TICKETS.md`, `PROGRESS.md`, `HANDOFF.md`, `WORK_UPDATE.md`, `docs/test-report.md`, `docs/security-review.md`, `docs/frontend-audit.md`, `docs/integrations.md`) and commit locally.

**After Q6 is verified and committed, continue Playbook order:**
- P1 remaining: **T7.3** wardrobe designs (`POST/GET/DELETE /designs`), **T3.3 + T3.5** deterministic/manual colour palette.
- P2 Gate A core: **Q7** cart -> **Q8** wallet double-entry ledger -> **Q9** atomic checkout/orders -> **Q10** thrift sale settlement -> **Q11** dashboard/wallet UI -> **T9.4 + Q13** deterministic budget search -> **Q12** demo checkpoint (Gate A).

**What NOT to do:**
- Do not claim Q6 is done until the thrift Playwright spec actually passes and tests/docs are updated.
- Do not claim Gate A, cart, wallet, AI, or any later ticket exists before it is implemented and tested.
- Do not start live Gemini work or push to Git.
- Do not ask the user to repeat context that is already in these files; read the files first, then ask only genuine approval/ambiguity questions.

When you finish a ticket, report: exact commands run, real test counts, commit hash, and any remaining blocker.
