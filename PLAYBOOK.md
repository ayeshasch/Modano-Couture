# MODANO COUTURE AI — Build Playbook V3 for OpenCode

> **Read this entire file before doing anything.** It is your operating contract. Execute the priority queue in Section 8A, not numerical phase order. Follow dependency gates, do not invent scope, and request approval for credentials, paid calls, destructive actions and material scope changes. V3 supersedes V1 and V2.

---

## 0. Mission

Build the **backend and integration layer** of Modano Couture AI, a Final Year Project (BS CS, University of Central Punjab), and deliver a **working MVP** that runs end to end.

The human's role is limited to: (a) approving your file/command requests, and (b) providing a local Gemini key for early approved feasibility testing and final live verification. Everything else is yours: planning, coding, testing, fixing, documenting.

**Hard rule:** no custom ML training. All intelligence comes from the Gemini API plus classical computer vision libraries.

---

## 1. Product summary (from the approved proposal)

An AI fashion app that:

1. Creates a **lifelike avatar** from a user photo plus height, weight, body measurements and clothing sizes.
2. Shows outfits on the avatar/photo with **fit simulation** (virtual try-on).
3. Detects **skin tone** and recommends a flattering **colour palette**.
4. Lets users **design custom outfits** from natural-language prompts and returns outfit variations.
5. **Budget-based shopping assistant** that finds outlets/brands with items similar to the custom design.
6. **"My Wallet" thrift marketplace**: sell pre-loved items, earn app credit, spend it on new or thrift clothing.
7. Full **e-commerce** (browse, cart, order, secure payment).
8. **AR/VR virtual try-on** (final phase).
9. Strong **data security and privacy** (biometric photos are sensitive).

Target users: ages 16–45, teens, young adults, budget-conscious shoppers.

Proposal KPIs to support with instrumentation: 1,000+ trial users, 40% retention, 70% avatar-accuracy satisfaction (in-app rating).

Proposal stack (keep unless a documented reason overrides it): Python backend, Firebase (Auth, Firestore, Storage), SQLite for local dev, GitHub for source control, Trello optional.

> **Stack note:** the existing front end is a web app. The backend must therefore be a clean REST API that any client can call. AR will use **WebXR**, not native ARCore.

---

## 2. Architecture

```
[ Front end (in /frontend) ]
          |  HTTPS, JSON, Bearer token (Firebase ID token)
          v
[ FastAPI backend (/backend) ]
   |-- auth / profile         -> Firebase Auth + Firestore
   |-- storage                -> Firebase Storage (signed URLs)
   |-- ai/gemini_client       -> Gemini API (ONLY place that calls Gemini)
   |-- color_analysis         -> MediaPipe + OpenCV + scikit-image
   |-- sizing                 -> rule engine over size-chart data
   |-- avatar / tryon / design-> Gemini image models via jobs
   |-- catalog / search       -> Firestore + Gemini embeddings
   |-- orders / payments      -> provider adapter
   |-- wallet / thrift        -> double-entry ledger
   |-- analytics              -> event log
   '-- jobs                   -> async job runner (job docs in Firestore)
```

Principles:

- **The Gemini key never leaves the backend.** The front end must not call Gemini directly.
- **One Gemini wrapper.** Every Gemini call goes through `backend/app/ai/gemini_client.py`. This enables mocking, retries, quotas, caching and logging in one place.
- **Gemini makes visuals; code makes numbers.** Size recommendations and measurements come from deterministic code, never from an image model.
- **Everything runs without a Gemini key in mock mode** (`GEMINI_MOCK=true`). Real calls require an approved early feasibility run and final verification; mock tests never require a key.
- **Slow work is asynchronous.** Image generation returns a `job_id`; the client polls `GET /jobs/{id}`.

---

## 3. Repository layout

Create this structure in Phase 0 and keep it:

```
modano/
├─ AGENTS.md                  # short rules file (content in Section 5)
├─ PLAYBOOK.md                # this file
├─ PROGRESS.md                # living status log (you maintain it)
├─ TICKETS.md                 # ticket board (you maintain it)
├─ .env.example
├─ .gitignore                 # must include .env, *.key, service-account*.json
├─ docs/
│  ├─ proposal.docx           # the original proposal (human places it)
│  ├─ api-contract.md
│  ├─ decisions.md            # ADRs: one entry per major decision
│  └─ test-report.md
├─ backend/
│  ├─ app/
│  │  ├─ main.py
│  │  ├─ config.py            # pydantic-settings, reads .env
│  │  ├─ deps.py              # auth dependency, db handles
│  │  ├─ routers/             # auth, profile, avatar, color, sizing, tryon, design, catalog, orders, wallet, jobs, analytics
│  │  ├─ services/            # business logic per module
│  │  ├─ ai/
│  │  │  ├─ gemini_client.py
│  │  │  ├─ prompts/          # prompt templates as versioned files
│  │  │  └─ mock_responses/   # fixture images/text for mock mode
│  │  ├─ cv/                  # face detection, skin sampling
│  │  ├─ models/              # pydantic schemas
│  │  └─ utils/
│  ├─ tests/
│  │  ├─ unit/  integration/  contract/  live/
│  │  └─ fixtures/            # synthetic + sample images
│  └─ pyproject.toml
├─ frontend/                  # provided by the human; do not rewrite wholesale
├─ scripts/                   # seed_catalog.py, smoke_live.py, check_env.py
└─ e2e/                       # Playwright tests
```

---

## 4. Environment setup (do these in order, verify each)

Ask the human for approval when a command needs it. After each step, run the verification command and record the result in `PROGRESS.md`.

### 4.1 System tools

| Tool | Version | Verify |
|---|---|---|
| Git | any recent | `git --version` |
| Python | 3.11 or 3.12 | `python --version` |
| Node.js | current LTS | `node --version` and `npm --version` |
| Firebase CLI | latest | `npx firebase-tools --version` |

If any is missing, tell the human the exact install command or link for their OS. Do not continue until it works.

### 4.2 Project bootstrap

```bash
git init
python -m venv .venv
# activate it (Windows: .venv\Scripts\activate | macOS/Linux: source .venv/bin/activate)
pip install --upgrade pip
```

### 4.3 Python dependencies (backend)

Add to `backend/pyproject.toml` (or `requirements.txt`) and install:

```
fastapi
uvicorn[standard]
pydantic
pydantic-settings
python-multipart
google-genai
firebase-admin
httpx
mediapipe
opencv-python-headless
Pillow
numpy
scikit-image
python-jose[cryptography]      # only if you need extra token handling
slowapi                        # rate limiting
tenacity                       # retries
pytest
pytest-asyncio
pytest-cov
respx                          # mock httpx
ruff
mypy
```

Verify: `python -c "import fastapi, google.genai, mediapipe, cv2, firebase_admin; print('ok')"`

> If a package fails to install (common with `mediapipe` on newer Python versions), fall back to the Python version it supports, and record the decision in `docs/decisions.md`. Do not silently swap libraries.

### 4.4 Firebase

Use the **Firebase emulators** for all development and tests. No real Firebase project is needed for emulator development; verify real project billing, Storage provisioning and IAM before deployment.

```bash
npx firebase-tools init emulators     # choose Auth, Firestore, Storage
npx firebase-tools emulators:start
```

All backend code must read `FIREBASE_EMULATOR=true` and point at the emulators in dev and test.

### 4.5 Front-end tooling (only for e2e)

```bash
npm install -D @playwright/test
npx playwright install chromium
```

---

## 5. OpenCode configuration

### 5.1 OpenCode setup (human approves provider login)

Open the repository root in the installed OpenCode app or CLI. Verify `opencode --version` and `opencode --help`. Select a coding provider/model and authenticate using the installed version's supported flow; keep coding-provider credentials separate from MODANO's Gemini key. Use Plan mode for the initial audit, Build mode only after approval.

### 5.2 `AGENTS.md` (create this file in the repo root, keep it short)

```markdown
# Rules for OpenCode on this repo
- Source of truth: PLAYBOOK.md. Check TICKETS.md and PROGRESS.md before starting work.
- One ticket at a time, one git branch per ticket: `feat/<ticket-id>-<slug>`.
- A ticket is DONE only when: code written, tests written and passing, lint clean (`ruff check`), docs updated, PROGRESS.md updated, merged to `main`.
- Never commit secrets. Never print secret values. `.env` is human-supplied and git-ignored.
- All Gemini calls go through backend/app/ai/gemini_client.py. Never call Gemini from the front end.
- Never call a Gemini model by a hard-coded name. Read model IDs from config/env.
- Prefer small targeted edits over whole-file rewrites.
- If blocked, write the blocker in PROGRESS.md, move to the next unblocked ticket, and mention it in the final report. Do not stall waiting for the human.
- Run tests after every change. Do not claim something works without running it.
```

### 5.3 MCP servers

Use project-level `opencode.json` and the installed version's official documentation (https://opencode.ai/docs/mcp-servers/ and https://opencode.ai/docs/permissions/). Do not reuse Codex TOML configuration. Start with Context7 and Playwright; add Firebase when needed, GitHub only with approval. Verify each with `opencode mcp list` (or installed-version equivalent) and a harmless tool call. Pin working package versions after validation. No MCP receives user photos, secrets or production data. See `docs/integrations.md` for the setup matrix. MCP is development tooling, not a runtime dependency. If unavailable, use official documentation and local CLI/test tooling. Configure project permissions to ask for shell execution, edits during onboarding, external directories and sensitive actions; never assume permission settings provide OS isolation.

### 5.4 Working with approvals

The human will approve edits and commands. Keep requests efficient: batch related commands, explain each non-obvious command in one line, and never request broader permissions than a ticket needs.

---

## 6. Multi-role workflow ("splitting into separate bots")

Work as a team of roles. If your environment supports parallel agents or sub-agents, run independent tickets in parallel in **separate git worktrees/branches**. If it does not, play the roles sequentially. Either way, follow the same handoffs.

| Role | Owns | Hands off to |
|---|---|---|
| **Architect** | API contract, data models, ADRs, ticket breakdown | Everyone |
| **Backend Engineer** | Routers, services, Firebase integration | QA |
| **AI Integration Engineer** | `gemini_client.py`, prompts, mock mode, caching, quotas | QA |
| **CV Engineer** | Face detection, skin-tone sampling, palette logic | QA |
| **Frontend Integrator** | Connecting `/frontend` to the API | QA |
| **QA Engineer** | Test plans, fixtures, e2e, live smoke tests | Security |
| **Security Reviewer** | Threat checks, privacy review, dependency audit | Architect |
| **Docs Writer** | README, API docs, test report, final report | Human |

### 6.1 Ticket lifecycle

1. Architect writes the ticket in `TICKETS.md` (ID, goal, inputs, outputs, acceptance criteria, tests required).
2. The owning role creates branch `feat/<id>-<slug>`.
3. **Test first where practical:** write failing tests that encode the acceptance criteria.
4. Implement in small steps. After each step run the relevant tests.
5. QA reviews: runs the full suite, checks edge cases listed below, tries to break it.
6. Security reviews anything touching auth, uploads, payments, wallet or personal data.
7. Merge to `main` only when green. Update `PROGRESS.md` (what was done, test results, open issues).
8. If two parallel branches touch the same file, the later one rebases and re-runs tests. Never force-push `main`.

### 6.2 Standard test checklist per ticket

- Happy path
- Missing/invalid input (422 with a helpful message)
- Unauthenticated and wrong-user access (401/403)
- Gemini failure, timeout, empty response, safety block (graceful error, no crash)
- Oversized or wrong-format image
- Idempotency on retry (no duplicate charges, jobs, or wallet entries)

### 6.3 Progress log format (`PROGRESS.md`)

```
## <date> — <ticket id> — <status: done | blocked | in-progress>
- What changed:
- Tests: <n passed / n failed>, coverage: <x%>
- Decisions:
- Blockers / follow-ups:
```

---

## 7. The Gemini layer (read carefully)

### 7.1 Model IDs change

Google renames and retires models regularly. **Never hard-code model names in logic.** Put them in `.env` and `config.py`:

```
GEMINI_TEXT_MODEL=
GEMINI_IMAGE_MODEL=
GEMINI_EMBEDDING_MODEL=
```

At build time, use Context7 or the official Gemini API docs (ai.google.dev) to pick the current recommended model for each role: fast text, native image generation/editing, and text embeddings. Write the choice and the date in `docs/decisions.md`. Add `scripts/check_env.py` that fails fast if a configured model ID is rejected by the API (used in the live phase).

### 7.2 Do not use Vertex AI Virtual Try-On

Dedicated Virtual Try-On is outside the initial plain Gemini API architecture; verify current provider capabilities rather than assuming availability. The human is supplying a plain Gemini API key. Implement try-on with the **native Gemini image model** (person image + garment image + instruction prompt) instead.

### 7.3 `gemini_client.py` requirements

- Uses the official `google-genai` SDK. Reads the key from `GEMINI_API_KEY`.
- Methods: `generate_text`, `generate_json` (schema-validated), `generate_image` (text + optional reference images), `embed_texts`.
- `GEMINI_MOCK=true` returns deterministic fixtures from `ai/mock_responses/` so the whole app and test suite run with no key.
- Retries with exponential backoff on 429/5xx (tenacity), hard timeout per call, maximum image size and count.
- Handles safety blocks and empty candidates by returning a typed error the API maps to a clear message.
- User-scoped content-hash cache includes model, prompt version and normalized inputs; no cross-user private-image cache; deletion invalidates entries.
- Per-user daily quota (configurable), enforced before any call.
- Logs model, latency, token/image counts, and cost estimate. **Never** logs the key or raw user photos.
- One key per environment. Do **not** build key rotation across multiple keys to evade rate limits. Handle limits with queueing, caching and quotas.

### 7.4 Prompt management

Store prompts as versioned template files in `ai/prompts/` (e.g. `avatar_v1.md`). Every generation response records the prompt version so results are reproducible and improvable.

---

## 8. Phases and tickets

Phase numbers below are stable reference IDs, NOT execution order. Section 8A is the authoritative scheduler. Commerce and wallet slices move ahead of AI; full proposal scope remains required for the final FYP.

Each ticket must follow the lifecycle in 6.1. Acceptance criteria below are the minimum.

### Phase 0 — Foundation

**T0.0 Definitive frontend baseline.** Read `docs/frontend-audit.md`, inspect all routes and controls, run a secret-safe scan (including existing Git history), `npm ci`, lint, typecheck, build and browser smoke after approval. Preserve Next.js App Router and visual design. Record baseline failures rather than hiding them. Inventory assets and external image URLs. Confirm Git root; do not create a nested repo or discard existing history without approval. Draft API contracts before implementing dependent services. Use `/api/v1` consistently, with `/health` unversioned. Set `NEXT_PUBLIC_API_BASE_URL` to a non-secret backend URL. Use Firebase ID tokens, not the missing auth store or cookie assumptions. Integrate each screen with its backend ticket; Phase 8 is consolidation, not first integration.

**T0.0a Environment and integrations.** Verify Python 3.11/3.12, Node supported by Next.js 16, Java required by Firebase emulators, Git, OpenCode, MCP tools, dependency compatibility, lockfiles, Firebase CLI and browser runtime. Record exact versions and smoke checks. Install only approved dependencies. Use `docs/integrations.md`. No paid calls until approved.


**T0.1 Repo and tooling.** Create layout (Section 3), `.gitignore`, `.env.example`, ruff/mypy/pytest config, `README.md` with run instructions.
*Accept:* `pytest` runs (even with 1 dummy test), `ruff check` clean.

**T0.2 App skeleton.** FastAPI app, `/health`, config via pydantic-settings, structured JSON logging, CORS from env, global error handler with consistent error shape `{error: {code, message}}`.
*Accept:* `GET /health` returns 200; invalid route returns the standard error shape; tests cover both.

**T0.3 Firebase emulator integration.** Auth verification dependency, Firestore and Storage handles, switchable between emulator and real via env.
*Accept:* tests create a user in the Auth emulator, call a protected route with the token, get 200; no token gets 401.

**T0.4 Job system.** `jobs` collection: `queued | running | succeeded | failed`, `POST` creates, separate persistent worker claims jobs atomically with lease, heartbeat, bounded retries, stale-job recovery and idempotency; `GET /jobs/{id}` polls, jobs are user-scoped.
*Accept:* a dummy slow job completes; user B cannot read user A's job (403/404).

**T0.5 API contract skeleton.** Generate OpenAPI, export to `docs/api-contract.md`, add contract tests that fail if routes drift from the spec.

### Phase 1 — Profile and storage

**T1.1 Profile model and endpoints.** `GET/PUT /profile`: height, weight, chest, waist, hips, shoulder, inseam, usual sizes, gender presentation (optional), style preferences, default budget, **consent flags** (photo processing, analytics).
*Validation:* realistic numeric ranges, unit handling (cm/in, kg/lb) normalised to metric.

**T1.2 Photo upload.** `POST /photos` accepts JPEG/PNG up to a size cap, verifies it is a real image (decode it, do not trust the extension), strips EXIF/location metadata, stores in Firebase Storage under the user's path, returns a signed URL.
*Accept:* rejects non-images, oversized files, and requests without photo consent; EXIF removal tested.

**T1.3 Account deletion.** `DELETE /account` removes profile, photos, generated images, and wallet-visible personal data (retain only legally necessary ledger records, anonymised).

### Phase 2 — Gemini wrapper

**T2.1 `gemini_client` with full mock mode** (Section 7.3). *Accept:* all unit tests pass with `GEMINI_MOCK=true` and **no network**.
**T2.2 Quotas and cache.** Tests prove a repeated request hits cache and the N+1th request in a day returns 429 with a clear message.
**T2.3 Live smoke script** `scripts/smoke_live.py` and `tests/live/` (skipped unless `RUN_LIVE_TESTS=1` and key present). Written now, executed in the early feasibility gate and Section 12.

### Early AI feasibility gate — after Phase 2, before committing to image modules

**T2.4 AI lab.** Build isolated CLI or local-only test harness using the same Gemini wrapper, versioned prompts and synthetic or consenting adult fixtures. Compare avatar, try-on, targeted colour/sleeve edits, repeated identity consistency, design spec adherence, skin tone preservation, latency and cost. Verify model IDs and capabilities with official docs and actual calls. Request a local key and explicit spend/request cap before live calls; do not print it. If unavailable, mark live quality blocked and continue independent mock/CV/sizing work. Do not claim image quality verified.

Use at least 12 diverse adult/synthetic cases across tone, body proportions, lighting and garment categories; include repeat generations for a subset. Score applicable criteria 1–5 (identity, garment fidelity, proportions, instruction adherence, realism, tone consistency, artifacts). Record per-case scores, failures, model/prompt version, latency and actual or clearly estimated cost. Proposed gate: at least 80% of applicable cases score >=4 on critical criteria, no severe identity/garment mismatch accepted, no unsafe output. Thresholds are provisional and require human approval after pilot. Report subgroup results and limitations; small samples cannot establish fairness or accuracy. If gate fails, tune prompts within cap, simplify supported categories or use original-photo try-on; document decision. Mock results do not count.

### Phase 3 — Skin tone and colour palette

Deterministic CV, with Gemini used only to phrase the explanation.

**T3.1 Face and skin region detection.** MediaPipe face landmarks, sample cheek and forehead patches, exclude eyes, lips, hair, glasses and heavy shadow.
**T3.2 Colour measurement.** Convert sampled pixels to CIELAB; take a robust average (median/trimmed mean); compute lightness and the Individual Typology Angle (ITA) to place the tone on a scale; also estimate undertone (warm/cool/neutral) from the a*/b* balance. Apply simple lighting normalisation (white-balance using a neutral region if available) and report a **confidence score**.
**T3.3 Palette generator.** Rule-based mapping from tone and undertone to a palette (best colours, neutrals, colours to avoid, metals) using colour theory (harmony, contrast). Store the rules as data, not buried in code.
**T3.4 Endpoint** `POST /color-analysis` returns tone, undertone, confidence, palette (hex codes), and a short Gemini-written explanation (mock-able). Low confidence returns guidance ("retake in daylight, face camera") instead of a guess.
*Tests:* synthetic images with known skin-tone swatches must classify into the expected bucket; no-face image returns a clean error; multiple faces returns a clear error; dark and bright lighting fixtures reduce confidence.
*Fairness requirement:* include fixtures across the full tone range and assert accuracy does not degrade at the dark end.

**T3.5 Manual refinement.** Reuse existing season selector and swatches; add lightness slider, warm/cool/neutral/uncertain undertone selector and optional contrast control. Preserve original detection separately from override. Recompute palette deterministically and instantly; reset restores original. Treat seasonal advice as heuristic, not objective diagnosis. Confidence is a documented image-quality indicator, never a random or calibrated accuracy percentage. Test low light, no face, multiple faces, tone range and manual fallback. No Gemini call on slider movement.

### Phase 4 — Size recommendation

**T4.1 Size-chart data model.** Brands, garment categories, size charts in cm, fit type (slim/regular/relaxed). Seed with a generic chart plus 3 sample brands.
**T4.2 Matching engine.** Pure functions: measurements in, ranked sizes out, with a fit note ("between M and L, size up for relaxed fit") and confidence. Handle missing measurements by degrading gracefully and saying what is missing.
**T4.3 Endpoint** `GET /size-recommendation?product_id=` or `?category=&brand=`.
*Tests:* table-driven boundary tests (just under, on, just over each size limit), missing-data cases, unit conversion.

### Phase 5 — Avatar

**T5.1 Prompt template** `avatar_v1` built from measurements: a neutral-background, full-body, front-facing avatar consistent with the user's photo and proportions. Include explicit instructions to preserve the face and skin tone.
**T5.2 `POST /avatar`** creates a job: validates consent and measurements, loads the user's photo, calls `generate_image`, stores the result, versions it (users can regenerate and keep history).
**T5.3 Quality gate.** After generation, run an automated check: a face is detected in the output, and the skin-tone from Phase 3 on the output is within a tolerance of the input. If it fails, retry once with a stronger consistency prompt; if it still fails, return the best result flagged `low_consistency=true`.
**T5.4 Feedback.** `POST /avatar/{id}/rating` (1–5 plus optional note) to measure the "70% satisfaction" KPI.
*Tests:* mock mode end to end; failure paths; quota; rating aggregation.

**T5.5 Frontend avatar refinement.** Connect FaceScanCard upload, TailoringMetrics CTA and MannequinPreview to real photo/job/result state. Add weight and optional measurements as needed; retain cm internally, support precise unit conversion and accessible numeric inputs. Do not treat default measurements as confirmed. Show static mannequin only as labelled illustrative preview. Apply changes explicitly, compare original/result, save versions, reset and regenerate. Never claim exact 3D or physical fit. Quality checks flag obvious inconsistency; face detection alone does not verify identity. Avoid biometric identity embeddings by default.

### Phase 6 — Virtual try-on / outfit generation

**T6.1 `POST /tryon`** takes `avatar_id` (or `photo_id`) plus `garment_image` or a catalog `product_id`, creates a job, calls the Gemini image model with person + garment + instruction ("dress this person in this garment, keep face, body and pose unchanged, realistic fit"), stores the output.
**T6.2 Fit note.** Combine Phase 4 output with the result ("Size M recommended; this garment runs small").
**T6.3 Colour advice.** Compare the garment's dominant colour (computed by code) against the user's palette and return a match score with a plain-language note.
**T6.4 Consistency check** same as T5.3.
*Tests:* mock mode, bad garment image, unsupported garment category, failure paths.

### Phase 7 — Design studio

**T7.1 `POST /design`**: natural-language prompt (e.g. "olive linen shirt dress, midi, long sleeves") → Gemini text step turns it into a structured spec (category, colours, fabric, fit, details) using `generate_json` → Gemini image step renders 2 to 4 variations on the user's avatar.
**T7.2 Palette awareness.** Optional flag to bias colours towards the user's palette.
**T7.3 Wardrobe.** Save, list, delete designs: `POST/GET/DELETE /designs`.
**T7.4 Prompt safety.** Reject disallowed or irrelevant prompts with a clear message. Do not generate content depicting real people other than the user, and do not generate explicit imagery.
*Tests:* spec JSON always validates against the schema (including when mock returns malformed JSON, which must be repaired or rejected cleanly).

**T7.5 Structured controls and stylist.** Integrate into existing `/ai-personal-stylist` chat and avatar panel, with explicit Try-on vs Design mode. Try-on preserves actual garment; Design supports editable colour, sleeve, neckline, length, fit, fabric appearance and pattern where category-appropriate. Apply only on explicit generation, preserve previous version, allow cancel/reset and save wardrobe. Add `POST /stylist` returning validated text, optional catalog IDs and proposed actions; never execute purchase or generation without user confirmation. Ground shopping responses in catalog records; no invented availability. Replace timer responses and local object URLs with real state; revoke object URLs. Add wardrobe UI in existing design language.

### Phase 8 — Front-end integration

The front end lives in `/frontend` and was built externally. Treat it as **existing code**: read first, change minimally.

**T8.1 Audit refresh.** Revisit the Phase 0 audit and read the whole `/frontend`. Produce `docs/frontend-audit.md`: framework and build tool, screens/routes, every place it calls an external service (especially any direct Gemini calls and any embedded API key), state management, and which backend endpoints each screen needs.
**T8.2 Contract alignment.** Compare the audit to `docs/api-contract.md`. Add or adjust backend endpoints where the front end genuinely needs them. Prefer adapting the backend over rewriting the UI, except in T8.3.
**T8.3 Remove direct AI calls from the client.** Replace every client-side Gemini call and any hard-coded key with calls to the backend. Confirm no secret remains in the front-end source or bundle (`grep` the repo and the build output).
**T8.4 API layer.** Create a single `api` module in the front end (base URL from env, attaches the Firebase ID token, handles errors, polls jobs). Wire screens one at a time: auth, profile and measurements, photo upload, avatar, colour analysis, try-on, design studio, wardrobe.
**T8.5 Loading and error states.** Every async screen shows progress while a job runs and a friendly error with retry on failure.
**T8.6 E2E tests** (Playwright, backend in mock mode, emulators running): sign up → fill measurements → upload photo → generate avatar → view palette → try on a garment → create a design → see it in the wardrobe.
*Accept:* the e2e test passes headless, with zero console errors and zero requests to Google AI domains from the browser.

### Phase 9 — Budget search (minimum shopping)

**T9.1 Catalog model and seed script** with 50+ sample products across categories, brands, prices, images, colours, sizes, outlet and location.
**T9.2 Similarity search.** Embed product text (and optionally dominant colour) with `embed_texts`; store vectors; cosine similarity in code is fine for MVP-scale catalogs.
**T9.3 `POST /shop/similar`**: input a saved design or a text description plus a budget range; output ranked products within budget, each with a size recommendation and palette match.
**T9.4 Budget logic** is deterministic: filter first, then rank. Never let the model decide price filtering.
*Tests:* budget boundary cases, empty results with a helpful fallback ("closest options above budget"), stable ranking.

---

## 8A. Authoritative priority scheduler and handover contract

> WHY: maximize working, demonstrable vertical slices before uncertain AI. A phase number is a reference, not a priority. Never block a non-AI ticket on a Gemini key, MCP outage or image-model quality. Security, ownership and transaction integrity are not optional shortcuts.

### Execution queue

| Priority | Ordered ticket IDs | Outcome |
|---|---|---|
| P0 | T0.0 T0.0a T0.1 T0.2 T0.3 T0.5 T8.3 T8.4 | Audit, minimal environment, API/auth foundation; T8.4 initially only shared client and auth. |
| P1 | Q1 T1.1 T1.2 Q2 Q3 Q4 Q5 Q6 T7.3 T3.3 T3.5 | Working account, uploads, catalog, listings, wardrobe and manual palette; no AI required. |
| P2 | Q7 Q8 Q9 Q10 Q11 T9.4 Q13 Q12 | Cart, app-credit ledger, checkout, thrift sale, dashboard and demo gate. |
| P3 | T4.1 T4.2 T4.3 T3.1 T3.2 T3.4 Q14 | Sizing, automatic colour analysis and deterministic shopping; manual fallback stays available. |
| P4 | T0.4 T2.1 T2.2 T2.3 T2.4 T5.1 T5.2 T5.3 T5.4 T5.5 T6.1 T6.2 T6.3 T6.4 T7.1 T7.2 T7.4 T7.5 T9.2 T9.3 T8.1 T8.2 T8.5 T8.6 | AI wrapper, persistent jobs, live quality, avatar, try-on, design, stylist and AI MVP gate. |
| P5 | Q15 Q16 Q17 Q18 T12.1 | Payment sandbox, commerce hardening, AR and analytics; tailoring optional. |


Within each row select the first dependency-ready ticket. Complete the frontend, API, persistence and tests together. If blocked, record exact reason and move to the next independent ticket. Do not start a higher-risk ticket merely because its UI looks finished. T8.4/T8.5 apply incrementally to every screen; T8.6 is the final AI journey. T7.3 initially saves uploaded garments or manual designs, then generated designs later. T3.3/T3.5 initially use manual inputs; T3.4 later adds CV and optional Gemini explanation (deterministic explanation by default). T9.3 extends Q13 with embeddings, never replaces budget filtering. Q2 implements T1.3; Q4 implements T9.1. T12.1 is optional and requires approval.

**Early parallel spike:** after minimal backend/tool setup, optionally execute T2.1–T2.4 in a separate branch with a small approved budget and synthetic fixtures. It must not delay P1/P2. Persistent job infrastructure T0.4 is needed before production AI routes, not before basic CRUD. Install CV/AI dependencies only when needed. MCP tools are optional accelerators; official docs and CLI are fallbacks.

### New vertical-slice tickets

All tickets inherit security and testing sections. Dependencies listed here are minimums; record any newly discovered dependency before implementation. Each acceptance statement is a required test or documented browser check, not a claim of completion.

#### Q1 — Sign-up, sign-in, reset and logout
- **Depends on:** T0.3 T8.4.
- **Implementation / context:** Wire Firebase Auth screens and session restore; remove demo login.
- **Acceptance and tests:** New user can log in, refresh, log out and request emulator reset; protected routes reject anonymous access.
- **Handover:** record routes, collections, UI files, commands/results, remaining risks and commit in PROGRESS.md; update API contract and TICKETS.md.

#### Q2 — Account deletion and consent
- **Depends on:** Q1 T1.1 T1.2.
- **Implementation / context:** Implement T1.3 and consent withdrawal; extend deletion manifest as new collections ship.
- **Acceptance and tests:** Own photos and profile deleted; other users unaffected; ledger retention anonymized where required.
- **Handover:** record routes, collections, UI files, commands/results, remaining risks and commit in PROGRESS.md; update API contract and TICKETS.md.

#### Q3 — Garment image upload
- **Depends on:** T1.2.
- **Implementation / context:** Reuse validated storage service with garment-specific purpose, ownership and visibility; add upload preview/delete.
- **Acceptance and tests:** Valid image persists across reload; reject oversized, malformed and unauthorized files.
- **Handover:** record routes, collections, UI files, commands/results, remaining risks and commit in PROGRESS.md; update API contract and TICKETS.md.

#### Q4 — Catalog browse and seed
- **Depends on:** Q3.
- **Implementation / context:** Implement T9.1 with 50+ clearly labelled sample products; PKR integer minor units, size, stock, image and seller.
- **Acceptance and tests:** Browse, search and filter persist; no fabricated live brand availability.
- **Handover:** record routes, collections, UI files, commands/results, remaining risks and commit in PROGRESS.md; update API contract and TICKETS.md.

#### Q5 — Clothing addition and management
- **Depends on:** Q4.
- **Implementation / context:** Seller-owned create/edit/archive product; server validates price, stock, category and image ownership.
- **Acceptance and tests:** Create garment, reload, edit, archive; another seller cannot edit it.
- **Handover:** record routes, collections, UI files, commands/results, remaining risks and commit in PROGRESS.md; update API contract and TICKETS.md.

#### Q6 — Thrift listing CRUD
- **Depends on:** Q3 Q4.
- **Implementation / context:** Create/edit/archive own second-hand listing, condition, size, price, status; moderation state; no credit for listing.
- **Acceptance and tests:** Second user can browse approved listing; cannot alter seller data; sold listing cannot be edited into stock.
- **Handover:** record routes, collections, UI files, commands/results, remaining risks and commit in PROGRESS.md; update API contract and TICKETS.md.

#### Q7 — Cart
- **Depends on:** Q4.
- **Implementation / context:** Persist cart per user; quantities validated; display server-calculated totals; recheck stock at checkout.
- **Acceptance and tests:** Add/remove/change quantity and reload; client price tampering ignored.
- **Handover:** record routes, collections, UI files, commands/results, remaining risks and commit in PROGRESS.md; update API contract and TICKETS.md.

#### Q8 — Wallet read and ledger foundation
- **Depends on:** Q1.
- **Implementation / context:** Implement immutable balanced journal entries and transactional posting, integer PKR minor units, unique operation IDs; initial demo credit via explicit seeded system account only.
- **Acceptance and tests:** Balance and history derived from ledger; duplicate credit no effect; unauthorized mutation rejected; no arbitrary balance edit.
- **Handover:** record routes, collections, UI files, commands/results, remaining risks and commit in PROGRESS.md; update API contract and TICKETS.md.

#### Q9 — Demo checkout and orders
- **Depends on:** Q7 Q8.
- **Implementation / context:** Atomic stock reservation, wallet debit/clearing credit and order creation in Firestore transaction; app-credit only; order history and cancellation reversal.
- **Acceptance and tests:** Purchase succeeds once, persists after reload; insufficient funds, concurrent last item and duplicate checkout tests pass.
- **Handover:** record routes, collections, UI files, commands/results, remaining risks and commit in PROGRESS.md; update API contract and TICKETS.md.

#### Q10 — Thrift sale settlement
- **Depends on:** Q6 Q9.
- **Implementation / context:** Buyer debit and seller credit in same transaction with sold status; refund reverses original entries; no real withdrawal.
- **Acceptance and tests:** Two users complete sale; balances reconcile; double sale, double refund and self-purchase rejected.
- **Handover:** record routes, collections, UI files, commands/results, remaining risks and commit in PROGRESS.md; update API contract and TICKETS.md.

#### Q11 — Dashboard and wallet UI
- **Depends on:** Q9 Q10.
- **Implementation / context:** Replace static totals/cards/activity with API data; show empty/loading/error states.
- **Acceptance and tests:** New order and thrift proceeds appear after refresh; no fake transactions.
- **Handover:** record routes, collections, UI files, commands/results, remaining risks and commit in PROGRESS.md; update API contract and TICKETS.md.

#### Q12 — Basic demo checkpoint
- **Depends on:** Q2 Q5 Q6 Q10 Q11 T7.3 T3.5.
- **Implementation / context:** Seed isolated emulator demo accounts and catalog; write repeatable reset/start script and browser demo test.
- **Acceptance and tests:** Gate A passes; demonstrate real persisted data without Gemini or external payment.
- **Handover:** record routes, collections, UI files, commands/results, remaining risks and commit in PROGRESS.md; update API contract and TICKETS.md.

#### Q13 — Deterministic budget search
- **Depends on:** Q4 T9.4.
- **Implementation / context:** Filter integer price first; rank by category, keywords, colour; no embeddings required.
- **Acceptance and tests:** Boundary, empty and stable ranking tests; above-budget alternatives explicitly separated.
- **Handover:** record routes, collections, UI files, commands/results, remaining risks and commit in PROGRESS.md; update API contract and TICKETS.md.

#### Q14 — Non-AI fashion checkpoint
- **Depends on:** T4.3 T3.4 Q13.
- **Implementation / context:** Wire sizing and CV to UI; verify manual overrides and low-quality photo fallback.
- **Acceptance and tests:** Gate B passes; no AI dependency for sizing/palette/budget.
- **Handover:** record routes, collections, UI files, commands/results, remaining risks and commit in PROGRESS.md; update API contract and TICKETS.md.

#### Q15 — Payment sandbox
- **Depends on:** Q9 Q10.
- **Implementation / context:** Implement Phase 11 provider adapter, verified sandbox and signed webhooks; no real funds.
- **Acceptance and tests:** Idempotent payment/refund, invalid signature rejected, no card data stored.
- **Handover:** record routes, collections, UI files, commands/results, remaining risks and commit in PROGRESS.md; update API contract and TICKETS.md.

#### Q16 — Commerce hardening
- **Depends on:** Q15.
- **Implementation / context:** Complete Phase 10/12 order transitions, moderation, inventory, returns and ledger reconciliation.
- **Acceptance and tests:** Concurrency, ownership, refunds and reconciliation pass; no real withdrawals without approved scope.
- **Handover:** record routes, collections, UI files, commands/results, remaining risks and commit in PROGRESS.md; update API contract and TICKETS.md.

#### Q17 — AR spike
- **Depends on:** T6.1.
- **Implementation / context:** Implement Phase 13 time-boxed WebXR feasibility and graceful fallback.
- **Acceptance and tests:** Supported device prototype or documented supervisor-approved scope change.
- **Handover:** record routes, collections, UI files, commands/results, remaining risks and commit in PROGRESS.md; update API contract and TICKETS.md.

#### Q18 — Analytics and final readiness
- **Depends on:** Q16 Q17.
- **Implementation / context:** Implement Phase 14 consent-aware analytics, admin, final security and FYP documentation.
- **Acceptance and tests:** Final gate passes; measured KPIs distinguished from targets.
- **Handover:** record routes, collections, UI files, commands/results, remaining risks and commit in PROGRESS.md; update API contract and TICKETS.md.

### Demo gates (increasing scope, not interchangeable)

- **Gate A — Functional demo MVP:** P0–P2 complete, real emulator auth/storage/database, persistent CRUD, wardrobe, manual palette, budget filter, cart, app-credit purchase and thrift settlement. Browser demo from clean seed, two users, refresh persistence, no high-severity security findings. AI controls explicitly unavailable or labelled mock; no real payment claims.
- **Gate B — Fashion intelligence demo:** Gate A plus P3; sizing and automatic colour analysis with manual fallback; test edge cases. No claim of calibrated accuracy.
- **Gate C — AI MVP:** Gate B plus P4, mock suite and approved live quality evaluation; unsupported outputs explicitly disabled or labelled. If live blocked, Gate A/B remains usable; never call mock AI validated.
- **Gate D — Final FYP:** Gate C plus mandatory P5, sandbox payment, AR feasibility/prototype or supervisor-approved scope change, analytics and documentation. Optional tailoring does not block.

### Transfer between coding models

At session start read AGENTS.md, this file, TICKETS.md, PROGRESS.md, docs/frontend-audit.md and relevant contracts/decisions. Inspect git status and last commit; reconcile actual code with recorded status. Do not trust previous agent claims without evidence. At session end update HANDOFF.md with current gate, active ticket, next dependency-ready ticket, exact changed files, commands and exit codes, test counts, known failures, pending approvals, migration/seed steps and commit hash. Never include secrets or private images. Use status TODO / IN_PROGRESS / BLOCKED / VERIFIED / MOCK_ONLY; only VERIFIED counts toward a gate unless the gate explicitly allows mock. A new model should be able to resume without chat history. Keep comments focused on why, invariants and non-obvious tradeoffs; do not narrate trivial code.

## 9. Commerce and advanced reference requirements (schedule via 8A)

### Phase 10 — E-commerce core
Products CRUD for vendors, multi-vendor inventory, cart, checkout, order state machine (`pending → paid → shipped → delivered → returned`), stock reservation to prevent overselling, order history. Tests include concurrent purchase of the last item.

### Phase 11 — Payments
Implement a **payment provider adapter interface** with a `FakeProvider` for tests and a sandbox integration for one real provider. Verify current provider availability in Pakistan; evaluate local options (Safepay, PayFast, JazzCash, Easypaisa) from their current docs and record the choice in `docs/decisions.md`. Requirements: server-side price calculation only, signed webhooks verified, idempotency keys, no card data ever touches your servers, full refund flow.

### Phase 12 — Thrift marketplace and "My Wallet"
Listings (photos, condition, size, price, status), moderation queue, purchase flow, and a **double-entry ledger**: every credit and debit is an immutable entry; balances are derived, never edited directly. Withdrawals and credit spending go through transactions. Tests: no negative balances, no double spend under concurrency, full audit trail, refund reversal entries.

**T12.1 Tailor workflow (conditional extension).** Preserve existing tailor UI; after core commerce, implement authenticated quote/request workflow, budget validation, design reference, status and consent before sharing measurements/photos. No actual cash allocation or tailor availability claims without verified data. Human approves scope before implementation.

### Phase 13 — AR try-on (WebXR)
Treat as a **spike first**: a time-boxed prototype of garment overlay using WebXR with a small set of 3D garment assets, plus a clear written feasibility note in `docs/decisions.md`. For MVP and v1 the 2D try-on (Phase 6) is the supported experience; AR must degrade gracefully on unsupported devices.

### Phase 14 — Analytics and admin
Event logging (consent-aware), dashboard endpoints: active users, retention, avatars generated, average avatar rating, popular designs, thrift metrics. Simple admin views.

---

## 10. Security and privacy (applies from Phase 0, reviewed continuously)

- Auth on private routes; `/health`, explicitly public catalog reads and provider-signed payment webhooks are documented exceptions; ownership checks on every resource.
- Firebase Security Rules for Firestore and Storage: default deny; users may access explicitly permitted own resources only. Wallet, orders, quotas, jobs and admin fields are server-write-only. Admin SDK bypasses rules, so backend ownership checks are mandatory. Write rules tests using the emulator.
- Photos are biometric data: collect only with explicit consent, store privately, serve via short-lived signed URLs, delete on request (T1.3).
- Strip EXIF metadata. Validate image content, size and dimensions.
- Rate-limit all expensive endpoints. Enforce Gemini quotas per user.
- Secrets only in `.env`; confirm `.env` is git-ignored before the first commit; scan history and the front-end bundle for key patterns.
- Never log photos, tokens, or keys. Redact PII in logs.
- Dependencies: run `pip-audit` and `npm audit` and record the results.
- Security Reviewer writes `docs/security-review.md` at the each demo gate and after payment/ledger changes.
- Preserve any provider watermark or provenance metadata; do not remove it. Show an "AI-generated" label in the UI.

---

## 11. Testing strategy and the MVP gate

| Layer | Tool | Runs |
|---|---|---|
| Unit | pytest | every change |
| Integration (emulators, mock Gemini) | pytest | every ticket |
| Contract (OpenAPI vs routes) | pytest | every ticket |
| E2E (browser) | Playwright | each demo gate and relevant slice |
| Live Gemini smoke | pytest, `RUN_LIVE_TESTS=1` | **early approved spike and final live gate** |
| Security checks | pip-audit, npm audit, rules tests | end of each security phase |

**Gate verification:** apply Section 8A gates in order. For each gate run relevant unit, integration, contract and browser tests, lint/type checks, security review and reproducible start/reset instructions. Target service coverage >=80%; report actual coverage and exceptions, never fabricate. Record real test counts in docs/test-report.md. Gate C additionally requires approved live AI quality evidence. Gate D requires full proposal coverage or explicit supervisor-approved deviations. Do not wait for Gate C to implement commerce slices.

---

## 12. Human approvals and credentials

Human approves installations, material decisions, paid requests, provider setup, external writes and scope changes. Supply Gemini key locally in ignored `.env` for early feasibility testing, then final verification. Never paste secrets into chat or commit them. Use Firebase emulators until real deployment is approved. Agree a request and spend cap before each live run. If blocked, continue independent work and record it.

### Live phase (OpenCode does this after explicit live approval)

1. Run `scripts/check_env.py`: confirm the key works and every configured model ID is accepted. If a model is rejected, look up the current model list, update `.env`/config and `docs/decisions.md`, and re-run.
2. Run `tests/live/` with `RUN_LIVE_TESTS=1` and `GEMINI_MOCK=false`: one real call each for text, JSON, embedding, avatar, try-on, and design.
3. Review the real outputs: face preserved, garment correct, no distortion, quality acceptable. Tune prompt templates (bump the prompt version, never edit silently) and re-run.
4. Run the e2e suite once against real Gemini and record cost and latency per feature in `docs/test-report.md`.
5. Report remaining issues honestly, ranked by severity. Do not claim "everything works" unless the live tests passed.

---

## 13. Edge cases that must be handled

- No face, multiple faces, sunglasses, face turned away, heavy filters, very dark or blown-out photos.
- Cropped body photo (no full body visible): ask for a full-body shot or fall back to a clearly labelled "approximate avatar".
- Impossible or contradictory measurements.
- Gemini returns text instead of an image, an empty candidate, or a safety block.
- User closes the app mid-generation: the job completes and the result is waiting later.
- Network flakiness: every client call is retryable and idempotent.
- Cost control: caching, quotas, and image downscaling before upload to Gemini.

---

## 14. Rules for honest reporting

- Never mark a ticket done without running its tests.
- If something is mocked, say so. If something was only tested in mock mode, say so.
- Record every deviation from this playbook, with the reason, in `docs/decisions.md`.
- If you are unsure about a library, API or model detail, look it up (Context7 or official docs) instead of guessing.
- If the plan is wrong, say so and propose a fix instead of working around it silently.

---

## 15. First OpenCode session

Use `START_HERE.md`. Begin in Plan mode, read all context, perform read-only audit, and return the baseline and proposed commands. Do not implement until approved. Then execute one dependency-ready ticket at a time, with tests, incremental frontend integration and Git checkpoints. Stop at approval gates; never claim completion without evidence.
