# Progress - CP-010 (2026-12-25)

## Current position

- **Gate status:** Gate A NOT yet verified end to end. P0 foundation and P1 account/upload/wardrobe/catalog/seller-product slices are real and verified; remaining P1/P2 tickets pending.
- **Completed (verified):** P0 foundation tickets T0.0, T0.0a, T0.1, T0.2, T0.3, T0.5, T8.3, T8.4 (initial API client/auth scope); P1 tickets Q1, T1.1, T1.2, Q2 (implements T1.3), Q3, Q4, Q5, Q6.
- **Active ticket:** None (Q6 verified and committed).
- **Next ready tickets:** T7.3 wardrobe designs (`POST/GET/DELETE /designs`), T3.3/T3.5 manual palette, then P2 Q7-Q13/Q12. Q5 and Q6 are done; do not repeat them.

## What is working (real, persisted)

- FastAPI app at `http://127.0.0.1:5000` with `/health`, `/api/v1/me`, `/api/v1/profile` (`GET`, `PUT`), `/api/v1/photos` (`POST`), `/api/v1/media/photos/{photo_id}` (signed `GET`), `/api/v1/account` (`DELETE`), `/api/v1/garment-images` (`POST`, `GET`, `DELETE /{id}`), `/api/v1/media/garment-images/{id}` (signed `GET`), public `/api/v1/products` (`GET` browse/search/filter) and `/api/v1/products/{id}` (`GET`), standard error envelope, env-based CORS, structured request logs and OpenAPI contract export.
- Firebase Auth Bearer verification via Admin SDK with `check_revoked=True`; profile, photo, garment-image records and storage paths are keyed only by verified token uid.
- Profile schema with metric storage, cm/in and kg/lb normalisation, range validation, sizes, gender presentation, preferences, budget and consent flags.
- Next.js auth wired to real Firebase Auth: sign-up (display name saved), sign-in, forgot-password reset request, session restore, logout, password update and protected dashboard layout redirect. Password hashes and resets stay inside Firebase Auth; FastAPI/Firestore never store passwords.
- Profile page loads `GET /profile`, shows persisted name at top/header (no hardcoded Anusha), saves through `PUT /profile` preserving all editable fields, syncs Firebase displayName, and persists style preferences + photo/analytics consent flags through the same endpoint. Q2 Danger Zone deletes account/photos/garment images/Auth.
- Photo upload: `POST /api/v1/photos` checks auth + photo consent, decodes a real JPEG/PNG (untrusted filename/extension ignored), rejects disguised/corrupt/animated/non-JPEG-PNG/oversized/excessive-dimension images, re-encodes to strip EXIF/GPS/text chunks, applies orientation, stores both the sanitized blob under `users/{uid}/photos/{id}` and metadata in `photos/{id}`, and returns a short-lived HMAC-signed URL. Tampered/expired URLs are rejected; storage path is not exposed.
- Account deletion (Q2/T1.3): `DELETE /api/v1/account` removes the caller's profile, photo and garment-image metadata, every Storage blob under `users/{uid}/` and finally the Firebase Auth user (last, so partial failures can be retried safely). Withdrawing `consent_photo_processing` purges photo metadata/blobs and blocks new personal-photo uploads but preserves garment product images.
- Garment image upload (Q3): separate `garment_images` collection and `users/{uid}/garments/` prefix with explicit `purpose: "garment"`, `visibility: "private"`, no biometric consent requirement, owner-only list/delete (other users get 404), sanitized JPEG/PNG, and HMAC signatures domain-separated by media resource (`photo` vs `garment_image`). `/wardrobe` page in sidebar provides upload drag/drop, preview grid, signed previews on reload, delete, loading/empty/error states.
- Catalog browse and sample seed (Q4): deterministic 60-product synthetic catalogue in Firestore `products` (five sample ateliers, six categories, PKR integer minor units, sizes, stock, local sample SVG image, seller, outlet/location, explicit `is_sample=true` and non-live-availability `sample_notice`). `backend/scripts/seed_catalog.py` seeds idempotently and refuses non-emulator targets unless `--allow-production`. Public `GET /api/v1/products` supports multi-term search plus category/brand/style/colour/size/outlet/location/price bounds and pagination with facets; `GET /api/v1/products/{id}` returns detail. `/brands` page now loads real API data with URL-persisted search/filters (reload-safe), sample-data banner/cards, and loading/error/empty/retry states; Add to Cart disabled until Q7.
- Seller product management (Q5): `GET/POST /api/v1/seller/products`, `GET/PUT /api/v1/seller/products/{id}`, `POST /api/v1/seller/products/{id}/archive` are Bearer-protected and owner-scoped. Server validates name, category, style tags, sizes, PKR integer minor price, stock and ownership of a `purpose=garment` image, issues signed preview URLs, hides archived items from public catalog/detail/facets (409 on editing archived), blocks deleting an attached image (409 `image_in_use`) and deletes seller products on account deletion (`products_deleted`). `/seller` Seller Studio page provides publish/edit/archive forms and list; active seller products appear in `/brands` as non-sample seller listings.
- Avatar page connects `FaceScanCard` to real upload with consent warning, loading/error state and signed-URL preview. Profile -> Couture preferences persists style preferences and photo/analytics consent flags (default off).
- Sign-in/sign-up/forgot-password email placeholder is `murtaza@modano.com`; sign-up name placeholder is `Murtaza`.
- Firebase emulators (Auth/Firestore/Storage) run with pinned `firebase-tools@14.27.0`; default-deny Firestore/Storage rules are in place.

## Verification evidence

- Backend emulator suite: `46 passed` (`RUN_EMULATOR_TESTS=1 pytest backend/tests -q -rs`), including catalog and seller-product ownership/validation/archive tests plus T1.2, Q2, Q3 coverage and contract drift test. `seed_catalog.py --reset` seeded 60 products into emulator.
- Backend `ruff check backend`: clean. `mypy backend/app`: clean (24 files).
- Frontend eslint: 0 errors, 8 warnings (remaining `no-img-element` notices and one Toast hook dependency warning). `tsc --noEmit`: pass. `npm run build`: pass (incl. `/seller`).
- Playwright `npm run test:e2e`: `7 passed` — account deletion, auth/profile, catalog browse/search/filter reload persistence, garment upload, photo upload.
- OpenAPI regenerated via `backend/scripts/export_openapi.py`; drift test passes.

## Changed files / contracts

- Backend: `backend/app/{main,deps,firebase,config,errors,logging_config,routes_auth,routes_profile,routes_photos,routes_account,routes_garment_images,routes_catalog,profile_models,profile_service,image_processing,photo_service,garment_service,media_signing,account_service,catalog_service,sample_catalog}.py`, `backend/scripts/{export_openapi,seed_catalog}.py`, tests under `backend/tests/`, `backend/pyproject.toml`, `backend/run.ps1`.
- Frontend: auth store/provider/firebase/error helpers, `src/lib/{profileApi,photoApi,accountApi,garmentApi,catalogApi}.ts`, `src/config/ApiConfig.tsx`, auth forms, dashboard layout/page, SideBar/Header, profile page + identity/preferences/password/danger-zone components, avatar page + FaceScanCard, wardrobe page, brands page + API-driven brands components, sample product SVGs under `public/sample-products/`, Playwright config/specs (`auth-profile`, `photo-upload`, `account-delete`, `garment-upload`, `catalog`, `seller-products`) and fixture.
- Root: `firebase.json`, `.firebaserc`, `firestore.rules`, `storage.rules`, `.env.example`, `README.md`, docs (`api-contract.md`, `openapi.json`, `frontend-audit.md`, `test-report.md`, `security-review.md`, `integrations.md`).
- API contract regenerated; contract drift test passes.

## Known gaps / blockers

- No live Gemini calls or paid tests; default `GEMINI_MOCK=true`. No approval requested yet.
- npm install baseline advisories (28: 10 moderate/15 high/3 critical) still need review.
- Static/demo UI remains on dashboard stats, thrift, tailor, wallet, color palette and stylist screens; each is queued in `TICKETS.md` and `docs/frontend-audit.md`.
- Garment image list ordering and catalog filtering/sorting run in Python because Firestore queries use minimal single-field filters; revisit with indexes when catalog/listing scale requires it.
- Local Git checkpoints only; no push.
