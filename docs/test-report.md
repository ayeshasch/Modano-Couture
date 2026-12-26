# Test report - 2026-12-24 (CP-009, after T1.2, Q2 account deletion, Q3 garment images, Q4 catalog and Q5 seller products)

All results below were executed locally in this session. Full status: **Gate A not yet verified** (P0 + Q1/T1.1/T1.2/Q2/Q3/Q4/Q5 are verified; remaining Gate A journey tickets are pending).

## Backend

Command: `$env:RUN_EMULATOR_TESTS='1'; .\.venv\Scripts\python.exe -m pytest backend\tests -q -rs`

- Result: `46 passed` (unit + Auth/Firestore/Storage emulator integration + contract tests).
- Emulators: Auth `127.0.0.1:9099`, Firestore `127.0.0.1:8080`, Storage `127.0.0.1:9199`, UI `127.0.0.1:4000`.
- Covered: `/health`; standard 404/422/401 error envelope; missing/wrong auth scheme; emulator sign-up token accepted by `GET /api/v1/me`; profile PUT/GET persistence, unit conversion, validation and cross-user isolation; Firestore/Storage smoke; photo upload requiring auth + consent; disguised/corrupt/animated/GIF/WebP/oversized/excessive-dimension rejection; EXIF/GPS/PNG-text removal; EXIF orientation applied; PNG alpha/palette transparency preserved; storage under `users/{uid}/photos/`; signed URL returns sanitized bytes; tampered/expired signatures 403; cross-user storage isolation; production signing-secret guard; committed OpenAPI drift check.
- Q5 seller product coverage (`backend/tests/test_seller_products_emulator.py`): anonymous 401 on every route; server 422 validation for category, zero/negative/over-cap/non-numeric price, negative/over-cap stock, invalid style/size/colour/name, missing/foreign garment image 400 `invalid_garment_image`; valid create 201 with signed preview URL; owner list/detail; foreign seller gets empty list and 404 on read/update/archive without altering the record; built-in `sample-*` IDs cannot be mutated; attached image deletion returns 409 `image_in_use` and succeeds after image swap; active seller product visible in public catalog search/detail/facets; edit persists; archive is idempotent, hides from browse/detail/facets and blocks further edits (409); account deletion removes only that seller's products/images.
- Q4 catalog coverage (`backend/tests/test_catalog_emulator.py`): deterministic seeding of 60 clearly labelled sample products (`is_sample=true`, non-live-availability notice, `sample-*` IDs, PKR integer minor units, sizes/stock/image/seller present); reseeding is idempotent; public `GET /products` and `/products/{id}` need no auth; case-insensitive multi-term search; combined category/style/colour/size/brand/outlet/location filters; inclusive minor-unit price bounds and 422 for inverted bounds; pagination; zero-match response keeps facets; detail 200 and missing 404 `not_found`; committed OpenAPI contract regenerated.
- Q3 emulator coverage (`backend/tests/test_garment_images_emulator.py`, `test_media_signing.py`): anonymous upload/list/delete 401; malformed, disguised SVG-in-PNG and 5 MB+1 byte uploads return 400 `invalid_image` / 413 `file_too_large`; valid JPEG needs no photo consent, returns `purpose=garment`, `visibility=private` without `uid`/`storage_path`, strips EXIF/GPS, stores under `users/{uid}/garments/`, signed preview works and tamper returns 403; list is owner-scoped and persists; other user gets empty list and 404 on delete without affecting owner record/blob; owner delete removes metadata/blob and repeat delete returns 404; signed URL signatures are domain-separated between photo and garment resources; withdrawing photo consent purges personal photos but keeps garment images; account deletion returns `garment_images_deleted` and removes garment records/blobs for that user only.
- Q2/T1.3 emulator coverage (`backend/tests/test_account_emulator.py`): anonymous `DELETE /api/v1/account` 401; withdrawal of photo consent via `PUT /profile` purges that user's photo metadata and Storage blobs, preserves unrelated profile fields, invalidates the old signed preview (404), blocks later uploads 403 `photo_consent_required`, and leaves another user's photo intact; account deletion removes profile, photo records, all blobs, and the Firebase Auth user, rejects re-sign-in and reuse of the stale bearer token with 401, and leaves another user's profile/photo/blob untouched; deletion for an account without a profile returns success with zero counts.

Command: `\.\.venv\Scripts\python.exe -m ruff check backend` -> `All checks passed!`

Command: `\.\.venv\Scripts\python.exe -m mypy backend\app` -> `Success: no issues found in 24 source files`

## Frontend

Command (from `frontend/`): `npx tsc --noEmit` -> exit 0, no output.

Command (from `frontend/`): `npm run lint` -> exit 0, `8 problems (0 errors, 8 warnings)` (remaining `@next/next/no-img-element` notices and one `Toast` hook dependency warning; not hidden).

Command (from `frontend/`): `npm run build` -> success (Next.js `16.1.6`), all app routes generated (incl. `/wardrobe`, API-driven `/brands` and `/seller`).

Command (from `frontend/`): `npm run test:e2e`

- Result: `8 passed` in Chromium (46.6s).
- `e2e/account-delete.spec.ts` (Q2): signs up a fresh user, enables and saves photo consent, uploads a valid JPEG (`POST /api/v1/photos` 201, preview visible), opens Profile Danger Zone, checks delete confirmation cancel path, confirms deletion (`DELETE /api/v1/account` 200 with `deleted=true`, `profile_deleted=true`, photos/blobs ≥1), lands on `/sign-in`, and fails to sign in with the deleted credentials ("Incorrect email or password."). No unhandled page errors.
- `e2e/auth-profile.spec.ts`: real sign-up, Murtaza header/greeting/profile, rename persistence after reload, logout, anonymous redirect, reset request, sign-in; zero page/console errors.
- `e2e/catalog.spec.ts` (Q4): after sign-up opens `/brands`, asserts `GET /api/v1/products` 200 with 60 items, `is_sample_catalog=true`, every item labelled `is_sample` with non-live-availability notice, visible sample banner/cards and PKR formatting; searches `sage linen` -> 2 exact matches + URL `q` persisted after reload; resets filters; filters `Knitwear` -> 10 items persisted after reload; combines with `Couture` -> 5 items persisted after reload with `aria-pressed`; zero page/console errors.
- `e2e/seller-products.spec.ts` (Q5): signs up a seller, uploads a garment image, publishes a product in `/seller` (`POST /seller/products` 201, PKR 8,500, stock 3, active, non-sample, signed image URL), verifies reload persistence from `GET /seller/products`, sees it in `/brands` search, edits name/price/stock (`PUT` 200) and verifies after reload, signs up a second seller who sees an empty studio and receives 404 attempting to edit the product via API, then archives and confirms it disappears from the public catalog; zero page/console errors.
- `e2e/photo-upload.spec.ts` happy path: consent gate, persisted consent, JPEG upload (201), signed preview, EXIF/GPS strings absent from downloaded bytes, tampered signature 403; zero page/console errors.
- `e2e/photo-upload.spec.ts` disguised PNG: server returns 400 `invalid_image`; UI shows validation error; no unhandled page errors (deliberate 400 produces expected browser failed-resource log, not asserted as zero).
- Fixture `frontend/e2e/fixtures/portrait-with-exif.jpg` is a synthetic 96x128 colour-block JPEG with EXIF/GPS, not a real person.

## Operational note

- During Q2 testing, uvicorn's `--reload` failed to pick up the new `routes_account` module and the old worker kept serving 404 for `DELETE /api/v1/account`; killing both reloader and child worker and starting `.\backend\run.ps1` fresh loaded the route (401 without auth). Do not trust reload alone after adding route modules on Windows.

## Secret-safe baseline check

- History scan before CP-006: 24 commits inspected with `git grep` across all revisions for Google API keys, private keys, literal `GEMINI_API_KEY` assignments and `sk-` keys; 0 matching files.
- Frontend source/config scan: only a comment in `frontend/.env.example` mentions `GEMINI_API_KEY`; no key value and no direct Gemini SDK call in client code.
- Logging: backend request logs capture method/path/status/duration only, never tokens, bodies, photos or keys.

## Not yet verified

- Q6 thrift, T7.3/T3.3/T3.5, Q7-Q13 cart/ledger/checkout/dashboard/demo gate, AI/Gemini live quality, Gate A/B/C. No live paid calls were made.
