# MODANO - Work Update (2026-12-25)

## 1. Current position in one look

- **Architecture kept:** Next.js App Router frontend (`frontend/`) + FastAPI backend (`backend/`) + Firebase Auth / Firestore / Storage emulators (`demo-modano`).
- **Last verified local commit:** `b5fa885` - Q5 (seller-owned product management + Seller Studio).
- **Completed tickets:** P0 foundation (T0.0, T0.0a, T0.1, T0.2, T0.3, T0.5, T8.3, T8.4 initial scope), P1 Q1, T1.1, T1.2, Q2/T1.3, Q3, Q4, Q5.
- **In progress (uncommitted):** Q6 - Thrift listing CRUD (backend service/routes/tests + API-driven `/thrift` page are written; final E2E verification and commit pending).
- **Gate status:** Gate A is **not yet verified** end to end. Remaining P1 + P2 tickets are still required.

## 2. Completed and verified (committed)

1. **P0 foundation (`a96081c`, `add24e2` and following P0 commits)**
   - Repo, tooling, FastAPI skeleton, env settings, structured logging, CORS, standard `{error:{code,message}}` envelope.
   - Firebase Admin SDK Bearer token verification (`check_revoked=True`), emulator config, OpenAPI export to `docs/openapi.json` + `docs/api-contract.md`, contract drift test.
   - Shared Axios client attaches Firebase ID tokens and handles 401; no Gemini key/client in frontend.

2. **Q1 / T1.1 / T1.2 - Auth, profile, photos (`92ec884`, `de3a354`)**
   - Real Firebase Auth sign-up, sign-in, password reset request, session restore, logout, protected dashboard guard.
   - Placeholder display name `Murtaza`, email placeholder `murtaza@modano.com`; real authenticated user's name is shown in header/profile (no hardcoded "Anusha").
   - `GET/PUT /api/v1/profile` scoped by token UID with metric validation, unit normalisation, preferences and consent flags.
   - `POST /api/v1/photos` validates real JPEG/PNG, re-encodes to strip EXIF/GPS, stores under `users/{uid}/photos/` + `photos/{id}`, returns 15-min HMAC-signed preview; tampered/expired URLs rejected.

3. **Q2 / T1.3 - Account deletion and consent purge (`274a7c2`)**
   - `DELETE /api/v1/account` removes profile, photo metadata, garment image metadata, all Storage blobs under `users/{uid}/`, and finally the Firebase Auth user.
   - Withdrawing photo consent purges personal photos/blobs and blocks new photo uploads; garment images are unaffected.
   - Stale tokens after deletion are rejected.

4. **Q3 - Owner-scoped wardrobe garment images (`78d4e60`)**
   - `POST/GET /api/v1/garment-images`, owner-only `DELETE /api/v1/garment-images/{id}`, signed `GET /api/v1/media/garment-images/{id}`.
   - Separate `garment_images` collection, `users/{uid}/garments/` prefix, explicit `purpose=garment`, `visibility=private`, no photo consent required, domain-separated HMAC signatures.
   - `/wardrobe` page uploads/lists/deletes real persisted garment images with loading/empty/error states.

5. **Q4 - Seeded sample catalog and public browse/search/filters (`0f9a99a`)**
   - Deterministic 60-product synthetic sample catalog (`sample-001`..`sample-060`, 6 categories, 5 sample ateliers/outlets) in Firestore `products`, PKR integer minor units, sizes, stock, local sample SVG image, seller, explicit `is_sample=true` + `sample_notice`.
   - `backend/scripts/seed_catalog.py` is idempotent and refuses non-emulator targets unless `--allow-production`.
   - Public `GET /api/v1/products` supports search + category/brand/style/colour/size/outlet/location/price filters + pagination + facets; `GET /api/v1/products/{id}` returns detail.
   - `/brands` page is fully API-driven with URL-persisted filters across reload, sample labels, loading/error/empty/retry states.

6. **Q5 - Seller-owned product management + Seller Studio (`b5fa885`)**
   - Authenticated owner routes: `GET/POST /api/v1/seller/products`, `GET/PUT /api/v1/seller/products/{id}`, `POST /api/v1/seller/products/{id}/archive`.
   - Server validates category, style tags, sizes, colour hex, PKR price (`> 0`, `<= 10,000,000.00`), stock (0-9999), and ownership of a `purpose=garment` image.
   - Cross-seller access and built-in sample product IDs return 404; archived products cannot be edited (409 `product_archived`); archive is idempotent.
   - Active seller products merge into public catalog/detail/facets with signed image URLs; archived items are hidden.
   - Deleting a garment image attached to a product is blocked (409 `image_in_use`).
   - Account deletion removes seller products and reports `products_deleted`.
   - `/seller` Seller Studio page provides create/edit/archive forms, garment image picker, status badges and loading/empty/error/retry states.
   - Verified at `b5fa885`: backend suite **46 passed**, ruff clean, mypy clean, `tsc` pass, lint 0 errors, build pass, full Playwright suite **8 passed** (46.6s).

## 3. Passwords and database - direct answer

- **Passwords are NOT stored in our Firestore or any custom password table.**
- **Firebase Authentication** stores/manages credentials and password hashes internally. The frontend signs up/signs in/resets/updates passwords through the Firebase client SDK; FastAPI verifies Firebase ID tokens with the Admin SDK.
- **Firestore stores app data only:** `profiles/{uid}`, `photos/{id}`, `garment_images/{id}`, `products/{id}` (sample + seller-owned) and now `thrift_listings/{id}`.
- **Storage stores files only:** `users/{uid}/photos/...`, `users/{uid}/garments/...`.
- Locally the Firebase emulators are ephemeral unless data is exported; a production Firebase project would persist accounts there.

## 4. In progress now - Q6 Thrift listing CRUD (uncommitted, NOT yet verified)

**Ticket acceptance:** create/edit/archive own second-hand listing with condition, size, price, status and moderation state; no wallet credit for listing; a second user can browse an approved listing but cannot alter seller data; a sold listing cannot be edited into stock.

**Written so far (uncommitted working tree):**
- `backend/app/thrift_service.py` - listing validation, deterministic moderation, owner CRUD, public browse/facets.
- `backend/app/routes_thrift.py` - `GET /api/v1/thrift`, `GET /api/v1/thrift/{id}`, plus authenticated `GET/POST /api/v1/seller/thrift-listings`, `GET/PUT /api/v1/seller/thrift-listings/{id}`, `POST /api/v1/seller/thrift-listings/{id}/archive`.
- `backend/app/main.py` - registers the thrift routers.
- `backend/app/garment_service.py` - blocks deleting a garment image used by either a product or a thrift listing (`409 image_in_use`).
- `backend/app/seller_product_service.py` - shared owned-garment-image helper reused by thrift.
- `backend/app/account_service.py` + `backend/app/routes_account.py` - account deletion removes the user's thrift listings and returns `thrift_listings_deleted`.
- `backend/tests/test_thrift_emulator.py` - emulator coverage for anonymous 401s, validation, image ownership, cross-seller 404, public browse only approved+active, second-user browsing, sold edit/restock 409, archive hiding/idempotency, moderation pending/rejected, no wallet/ledger activity, account deletion cleanup, moderation unit rules.
- `frontend/src/lib/thriftApi.ts` - typed thrift API client.
- `frontend/src/components/thriftComponents/ThriftProductCard.tsx` + `ThriftProductGrid.tsx` - API-driven cards/grid; removed static `types.ts` and `ThriftFiltersPanel.tsx`.
- `frontend/src/app/(dashboard)/thrift/page.tsx` - real browse/search/filter tab + "Sell & manage" owner tab (create/edit/archive, garment image picker, moderation/status badges, loading/error/empty/retry states).
- `frontend/src/lib/accountApi.ts` + `ProfileDangerZone.tsx` - `thrift_listings_deleted` field and updated deletion copy.
- `frontend/e2e/thrift-marketplace.spec.ts` - Playwright draft for publish/edit/archive/public browse/foreign-seller isolation.

**Verified so far for Q6:**
- Backend emulator test `backend/tests/test_thrift_emulator.py` -> **2 passed**.
- `ruff check backend` -> clean; `mypy backend/app` -> clean (26 files).
- Frontend `npx tsc --noEmit` -> pass; `npm run lint` -> 0 errors (remaining `no-img-element` warnings).

**Still open for Q6:**
- Backend process running during E2E was stale and returned 404 for the new `/api/v1/thrift` routes; all uvicorn processes were stopped, and the backend must be restarted fresh on `127.0.0.1:5000` before rerunning E2E.
- `frontend/e2e/thrift-marketplace.spec.ts` has **not yet passed**.
- OpenAPI snapshot (`docs/openapi.json` / `docs/api-contract.md`) has **not yet been regenerated** for Q6.
- Q6 docs updates (`TICKETS.md`, `PROGRESS.md`, `HANDOFF.md`, `docs/test-report.md`, `docs/security-review.md`, `docs/frontend-audit.md`, `docs/integrations.md`) and local commit are pending.
- Full Playwright regression suite has not been rerun after Q6 changes.

## 5. Remaining Playbook work (in execution order)

1. **Finish P1**
   - Q6 (finish verification, docs, commit).
   - T7.3 - wardrobe designs (`POST/GET/DELETE /designs`).
   - T3.3 + T3.5 - deterministic/manual colour palette data and refinements (no AI).
2. **P2 - Gate A core (highest-risk business logic)**
   - Q7 - persisted per-user cart, server totals, stock validation, client tamper resistance.
   - Q8 - immutable balanced double-entry wallet ledger, integer PKR minor units, idempotent operations, demo credit only via seeded system account.
   - Q9 - atomic checkout: stock + wallet debit + clearing credit + order + cancellation reversal.
   - Q10 - thrift sale settlement (buyer debit + seller credit + sold status), refunds, double-sale/self-purchase guards.
   - Q11 - dashboard + wallet UI backed by real API data.
   - T9.4 + Q13 - deterministic budget search (price filter first, then rank; above-budget alternatives separated).
   - Q12 - demo seed/reset/start script + Gate A browser demo checkpoint.
3. **P3** - size charts/recommendation, automatic colour analysis, Q14 non-AI gate.
4. **P4** - Gemini wrapper/mock mode, jobs, avatar/try-on/design/stylist; live calls remain blocked until explicit approval + key.
5. **P5** - payment sandbox, commerce hardening, AR spike, analytics/final readiness.

## 6. Approvals / blockers / housekeeping

- **No Gemini/live paid calls approved or made**; no key added.
- **No Git push approved**; all commits are local only.
- npm audit baseline (28 advisories: 10 moderate / 15 high / 3 critical) still pending review under the security ticket.
- Remaining static/demo UI (dashboard stats, tailor, wallet, color palette, AI stylist) is still queued against its own tickets.
- Working tree currently has uncommitted Q6 changes on top of `b5fa885`.
