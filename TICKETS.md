# Priority ticket board - all pending statuses are TODO

Section 8A controls execution. Reference phase numbers are not priorities. Update status, dependencies, evidence and commit per ticket.

Status: `DONE` = acceptance evidence recorded; `IN PROGRESS` = partial slice; `TODO` = not started; `BLOCKED` = approval/dependency missing.

## P0 - Audit, minimal environment, API/auth foundation; T8.4 initially only shared client and auth.
- [x] T0.0 - DONE: preserved Next.js App Router; baseline audit in `docs/frontend-audit.md`; `npm ci`, lint (0 errors, 9 documented warnings), `tsc`, `npm run build` and Chromium smoke pass; secret-safe history scan 24 commits/0 hits.
- [x] T0.0a - DONE: toolchain recorded in `docs/integrations.md`; Node 22.14.0, Python 3.12.14, Java 17.0.21, pinned `firebase-tools@14.27.0`; Auth/Firestore/Storage emulators started and exercised.
- [x] T0.1 - DONE: root README, `.gitignore`, `.env.example`, FastAPI skeleton and `backend/pyproject.toml` with ruff/pytest/mypy config; `pytest` and `ruff check` pass.
- [x] T0.2 - DONE: FastAPI `/health`, env settings, structured logging, CORS and `{error:{code,message}}` handlers covered by tests.
- [x] T0.3 - DONE: Bearer Firebase ID-token dependency, Admin Auth/Firestore/Storage handles, switchable emulator config; emulator integration tests pass (valid token 200, missing token 401).
- [x] T0.5 - DONE: OpenAPI export to `docs/openapi.json` and `docs/api-contract.md`; contract drift test passes.
- [x] T8.3 - DONE: no client Gemini SDK/direct AI call or API key in frontend source/config/build output; backend config holds `GEMINI_API_KEY` only in ignored env.
- [x] T8.4 - DONE (initial scope): single env-based Axios client attaches Firebase ID tokens and handles 401; auth, guard, profile and password screens wired; remaining screens follow their own tickets.

## P1 - Working account, uploads, catalog, listings, wardrobe and manual palette; no AI required.
- [x] Q1 - DONE: real Firebase email sign-up/sign-in, reset email request, session restore, logout and protected dashboard guard; Playwright covers sign-up, reload, reset request, logout, anonymous redirect and sign-in with zero console/page errors.
- [x] T1.1 - DONE: `GET/PUT /api/v1/profile` scoped by token uid; metric validation/ranges and cm/in, kg/lb normalisation; consent and preference fields; profile name persisted and shown in header/profile after reload. Emulator isolation and validation tests pass.
- [x] T1.2 - DONE: `POST /api/v1/photos` + signed `GET /api/v1/media/photos/{id}`; requires Bearer token and `consent_photo_processing=true`; decodes real JPEG/PNG (rejects SVG/disguised/corrupt/animated/other formats, >5 MB or excessive dimensions), re-encodes to strip EXIF/GPS/text chunks and apply orientation, stores under `users/{uid}/photos/{id}` with `photos/{id}` metadata, returns an HMAC signed URL with 15-min TTL; tampering/expiry returns 403 and `storage_path` is never exposed. Avatar page + Profile -> Couture preferences connect upload/consent with loading/error/preview; Playwright verifies consent gate, persisted consent, server rejection of disguised PNG, successful upload, preview bytes without EXIF/GPS, tampered URL rejection, and 0 page/console errors in the happy path.
- [x] Q2 - DONE: implements T1.3. `DELETE /api/v1/account` deletes the caller's profile, `photos/{id}` metadata, all blobs under `users/{uid}/` and finally the Firebase Auth user; anonymous returns 401 and the deleted account can no longer sign in or use old tokens (`check_revoked=True`). Withdrawing `consent_photo_processing` via `PUT /api/v1/profile` eagerly purges that user's photos/blobs before saving the opt-out and subsequent uploads return 403. Profile page adds a confirmed Danger Zone with error handling/logout; emulator tests prove own data deleted, second user untouched, empty-user deletion, consent purge and rejected stale tokens; Playwright proves UI confirmation/cancel, real DELETE 200, redirect, and failed re-sign-in.
- [x] Q3 - DONE: `POST/GET /api/v1/garment-images` + owner-scoped `DELETE /api/v1/garment-images/{id}` + signed `GET /api/v1/media/garment-images/{id}`. Reuses the validated JPEG/PNG sanitizer and private Storage pipeline under `users/{uid}/garments/` with explicit `purpose=garment`, `visibility=private`, separate `garment_images` collection and domain-separated HMAC signatures; no photo consent required, unaffected by consent withdrawal. New `/wardrobe` sidebar page uploads/previews/lists/deletes real persisted garment images with loading/error/empty states; reload proves persistence. Backend tests cover anonymous 401, cross-user list/delete denial, malformed/disguised/oversized rejection, EXIF/GPS stripping, signed preview/tamper, consent-withdrawal preservation and account-deletion cleanup; Playwright proves upload, reload persistence, delete, client oversize rejection and server malformed rejection.
- [x] Q4 - DONE: public `GET /api/v1/products` browse/search/filter (q, category, brand, style, colour, size, outlet, location, inclusive integer minor-unit price bounds, pagination) + `GET /api/v1/products/{id}`; deterministic 60-product synthetic sample catalogue (`products` collection, seed script refuses non-emulator targets without explicit flag) with PKR minor units, sizes, stock, local sample SVG image, seller and explicit `is_sample`/`sample_notice` labels; `/brands` page replaced static data with API-driven search/filter controls, brand carousel, loading/error/empty/retry states, clearly labelled sample banner/cards and URL-persisted filters across reload; backend emulator tests cover seeding/idempotency, search, combined filters, price boundaries, pagination, detail/404, validation and labels; Playwright proves browse, search, reset, category+style filters persist across reload with zero errors.
- [x] Q5 - DONE: seller-owned product CRUD `GET/POST /api/v1/seller/products`, `GET/PUT /api/v1/seller/products/{id}`, `POST /api/v1/seller/products/{id}/archive`; all routes require Bearer auth and scope by verified token uid (other sellers and built-in sample IDs get 404). Server validates name, description, category in the six catalogue categories, style tags, PKR integer minor-unit price (>0, <=10,000,000.00), stock (0-9999), sizes, colour hex and that `garment_image_id` is a `purpose=garment` image owned by the caller; signed preview URLs are issued only after ownership check. Active seller products appear in public catalog browse/detail/facets with the seller's brand and are hidden when archived (archived items cannot be edited, 409; archive is idempotent). Deleting a garment image attached to a product is blocked (409 `image_in_use`); account deletion now also removes the user's seller products and returns `products_deleted`. `/seller` Seller Studio page provides create/edit/archive forms, size/style chips, garment image picker from Wardrobe, loading/empty/error/retry states, status badges and sidebar navigation. Backend emulator tests cover anonymous 401s, invalid price/stock/category/size/style/colour/name, foreign/missing image rejection, foreign-seller 404 isolation, sample protection, public catalog integration, image-in-use block, edit persistence, archive hiding, and account-deletion cleanup; Playwright proves upload -> publish -> reload -> edit -> reload -> foreign seller isolation -> archive hides from catalog with zero page/console errors.
- [x] Q6 - DONE: thrift listing CRUD `GET /api/v1/thrift`, `GET /api/v1/thrift/{id}`, and Bearer-protected `GET/POST /api/v1/seller/thrift-listings`, `GET/PUT /api/v1/seller/thrift-listings/{id}`, `POST /api/v1/seller/thrift-listings/{id}/archive`. Server validates condition, size, category, style tags, PKR integer minor-unit price, and owned `purpose=garment` image; deterministic moderation (`approved|pending|rejected`); sold/archived edit guards (`409`); cross-seller isolation (`404`); garment-image in-use guard (`409`); account-deletion cleanup (`thrift_listings_deleted`); no wallet/ledger writes. `/thrift` page provides public browse/search/filter and "Sell & manage" CRUD UI. Verified: 48 backend tests, ruff, mypy, `tsc --noEmit`, `npm run lint`, `npm run build`, and 9 Playwright E2E tests (including `thrift-marketplace.spec.ts`) pass.
- [x] T7.3 - DONE (2026-12-29): wardrobe designs save, list and delete (`/designs`).
- [x] T3.3 - DONE (2026-12-29): rule-based palette generator with rules kept as data.
- [x] T3.5 - DONE (2026-12-29): manual tone, undertone and contrast override on `/color-palette`; detection kept separately.

## P2 - Cart, app-credit ledger, checkout, thrift sale, dashboard and demo gate.
- [x] Q7 - DONE (2026-12-29): cart add, quantity, remove by size (`/cart`).
- [x] Q8 - DONE (2026-12-29): double-entry ledger, derived balance, demo credit.
- [x] Q9 - DONE (2026-12-29): wallet checkout and cancel/refund; idempotent; last-item concurrency test passes.
- [x] Q10 - DONE (2026-12-29): thrift purchase moves buyer money to the seller in one transaction; refund covered.
- [x] Q11 - DONE (2026-12-29): dashboard and wallet use real data.
- [x] T9.4 - DONE (2026-12-29): budget filter runs in code before ranking.
- [ ] Q13 - IN PROGRESS: budget search works in shop and stylist; review against playbook acceptance still to do.
- [ ] Q12 - IN PROGRESS: browser walk-throughs pass in sample mode; formal Gate A checklist not run.

## P3 - Sizing, automatic colour analysis and deterministic shopping; manual fallback stays available.
- [ ] T4.1 - IN PROGRESS: one general size chart only; a sourced chart and sample brand charts are still needed.
- [x] T4.2 - DONE (2026-12-29): size matching with fit note and missing-measurement message.
- [x] T4.3 - DONE (2026-12-29): size recommendation endpoint used in shop and try-on.
- [ ] T3.1 - IN PROGRESS: face found with OpenCV, not MediaPipe landmarks; glasses and shadow handling is basic.
- [x] T3.2 - DONE (2026-12-29): CIELAB and ITA measurement; fairness fixtures from above 55 to below -30 degrees pass.
- [ ] T3.4 - IN PROGRESS: endpoint and retake guidance work; explanation text is not written by Gemini.
- [ ] Q14 - TODO

## P4 - AI wrapper, persistent jobs, live quality, avatar, try-on, design, stylist and AI MVP gate.
- [ ] T0.4 - IN PROGRESS: the old jobs endpoint reported success without doing work, so it was removed. Pictures are made in one request; no job worker exists.
- [x] T2.1 - DONE (2026-12-29): Gemini wrapper with sample mode; tests use a stand-in for Google.
- [x] T2.2 - DONE (2026-12-29): reuse of finished pictures, daily limit and total spending limit tested.
- [ ] T2.3 - TODO
- [ ] T2.4 - TODO
- [ ] T5.1 - IN PROGRESS: prompt written (`avatar_v2`); not yet judged on a real picture.
- [ ] T5.2 - IN PROGRESS: endpoint works in sample mode; live call refused by Google until billing is on (429, free plan limit 0).
- [ ] T5.3 - TODO
- [ ] T5.4 - TODO
- [ ] T5.5 - IN PROGRESS: screen connected to photo, measurements and result.
- [ ] T6.1 - IN PROGRESS: endpoint and screen work in sample mode for shop, thrift and wardrobe pieces; live picture waits for billing.
- [x] T6.2 - DONE (2026-12-29): size advice shown beside the try-on.
- [ ] T6.3 - TODO
- [ ] T6.4 - TODO
- [ ] T7.1 - IN PROGRESS: sketch is drawn by our own code from the description, not by Gemini.
- [ ] T7.2 - TODO
- [ ] T7.4 - TODO
- [ ] T7.5 - IN PROGRESS: stylist chat uses rules over the real catalogue, not Gemini.
- [ ] T9.2 - TODO
- [ ] T9.3 - TODO
- [ ] T8.1 - TODO
- [ ] T8.2 - TODO
- [ ] T8.5 - IN PROGRESS: demo screens have loading, empty and error states; not audited on every screen.
- [ ] T8.6 - IN PROGRESS: journey covered by `demo-flow.spec.ts` in sample mode, starting from the demo account.

## P5 - Payment sandbox, commerce hardening, AR and analytics; tailoring optional.
- [ ] Q15 - TODO
- [ ] Q16 - TODO
- [ ] Q17 - TODO
- [ ] Q18 - TODO
- [ ] T12.1 - IN PROGRESS: request form saves and lists own requests; tailors are sample profiles and no tailor side exists.
