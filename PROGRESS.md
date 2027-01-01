# Progress - CP-011 (2026-12-30)

## 2027-01-01, later: clothes from any photo and Ayesha's pictures
- DONE in sample mode: separate clothes from a photo, attach a clothes photo in the chat and on Try-On, 20 thrift pieces and 4 wardrobe samples from Ayesha's zip. Server tests (with a stand-in for Google) and browser tests cover them.
- NOT VERIFIED: no live picture has been made, because Google refuses the saved key.

## Now
- Goal: open house demo on Saturday 2 January 2027, one account, try-on first. No payment gateway.
- Start with `start-demo.cmd` (see README). It saves on stop and reloads on start.
- Working in the browser, sample mode: avatar, try-on, colours from a photo, stylist, sizes, shop with Modano merch, cart, wallet, refunds, thrift buying, sketches, tailor requests.
- **Waiting on Ayesha:** billing on the Gemini key. A real call returned 429 with free plan limit 0 for `gemini-3.1-flash-image`. No picture has been made and nothing was spent.
- Limit: 10 US dollars in total, avatar and try-on only. The server stops at 9. Never raise it without her word.
- `backend/.env` is back on `GEMINI_MOCK=true`; the live feature list and limit are already in it.

## Stylist shows any idea on the member, thrift area (2027-01-01)
- Stylist has three choices. "Any idea" (default) turns words into a piece and shows it on the saved avatar; it is not tied to the shop. "My wardrobe" uses only the member's named clothes. "The shop" is the old catalogue search. Words such as "from my wardrobe" or "under 5000" also decide. Code: `answer`, `imagine`, `from_wardrobe` in `stylist_service.py`.
- With no garment named, it picks one by occasion and frame, in the member's best colour. A piece it cannot draw is refused while AI is a sample; live AI makes it from the words.
- `POST /tryon` accepts `garment_source: "idea"` with `idea` text. Live, that is one paid picture per idea (no separate design picture when there is an avatar). Asking again for the same idea is not paid twice. The adult confirmation is asked once per visit to the page.
- Wardrobe pieces can be renamed (`PUT /garment-images/{id}`); the stylist goes by those names. "Sell" opens Thrift with the piece filled in.
- Thrift listings carry the seller's rating of fabric, colour and stitching (1 to 5). Old listings have none.
- "Other thrift shops" takes a search to Google, OLX, SWAG KICKS, eBay, Vestiaire Collective and Vinted as plain links. Their items are not shown inside Modano: Google's Custom Search JSON API is closed to new customers and ends on 2027-01-01, and eBay's Browse API needs eBay's approval for real use.
- Colour page: words about the photo disappear once the colours are changed by hand, and strongly yellow or blue light gives a tip.

## Whole photo, adjustable avatar, face colours, design chat, real clothes (2026-12-31)
- Photos are shown and used whole on every page and in samples (they were cropped to the top on Try-On and in sample pictures). Live avatars get the whole photo plus a close-up of the face, and are told to lift the person out of the background.
- The first avatar copies body and height from the photo. Measurements are sent only after the member gives them. With live AI the same call returns a rough body estimate to start the sliders from. The first avatar is saved by itself; later ones wait for "Save this avatar". The saved one is used in Try-On, Wardrobe, Thrift, Shop and Tailor ("Draw this piece", then "See it on my avatar").
- The first clear photo sets the colour palette (never over colours already set). Asking the stylist "which colours suit my face" answers from it, with shop pieces and a cut suggestion from measurements.
- Red saree gave a sweater because garments the app did not know fell back to a top and "red" matched rust. Saree, lehenga, shalwar kameez, sherwani and abaya now have drawings (`scripts/build_drape_templates.py`). An unknown garment is refused, never swapped. The stylist keeps to the garment asked for, and draws designs in the chat.
- `design` is a new live feature (about 4 cents a picture, same 9 dollar stop). It is in `GEMINI_LIVE_FEATURES` but stays off while `GEMINI_MOCK=true`.
- Wardrobe: "Add sample clothes" adds 8 photo pieces cut from the project's own editorial pictures (AI-made). Garments have names. Design pictures are private and stay out of the clothes list.
- What each AI part reads: avatar = photo, face close-up, frame, measurements, skin correction. Try-on = saved avatar or photo, the piece's picture and name, measurements. Stylist = live shop stock, palette, measurements, budget. Design = the whole description. There is no vector database: the stylist looks up the shop directly, which suits 68 pieces.
- Not yet done: no live picture has ever been made. The key saved on 2026-12-31 is refused by Google (its service account is deleted or disabled).

## Demo start no longer needs the internet for the website (2026-12-31)
- A start failed because the rebuild could not download the fonts from Google. The fonts are now in `frontend/src/app/fonts`.
- `run-demo.ps1` keeps the last working website (`frontend/.next-last`) while it builds an update. If the build fails or is cut off, that version opens and the window says so. Tried with a deliberately broken file.

## One saved avatar, new placeholders (2026-12-31)
- Ayesha disliked the grey mannequin and the "SAMPLE PREVIEW" boards. `DressForm.tsx` now draws a tailor's form to the entered bust, waist and hips. Samples are the member's own photo with a small printed label. Old sample boards are hidden, not deleted.
- The newest avatar is the saved one unless the member picks another ("Use this avatar", `PUT /avatar/{id}/current`). Try-on starts with it for shop, thrift and wardrobe pieces, and the Wardrobe says so. A sample avatar is never sent to Google.

## New picture model (2026-12-31)
- Ayesha is moving to a new Gemini key and `GEMINI_IMAGE_MODEL=gemini-nano-banana-3`. Google's price page: 1.50 / 7.50 / 30.00 USD per million input / text and thinking / image tokens, about 0.034 USD per 1K picture before input and thinking. No free plan, so the key's project needs billing.
- `spend_guard.PRICES` lists the models that may be called. Any other name is refused before a call, so the old `gemini-3.1-flash-image` no longer works.
- To go live: `GEMINI_MOCK=false` with `GEMINI_LIVE_FEATURES=avatar,tryon`. `GEMINI_MOCK=true` blocks every real call whatever the other lines say. The limit stays 9 in the app, 10 in total.
- Fixed: a lost internet connection was counted as 0.15 USD spent, because Google's library changed its connection package.
- Checked: all server tests, and the request format against a stand-in on this computer. No real call has been made with this model.

## Every page refined (branch `atelier-refinement`, 2026-12-30)
- From Ayesha's design brief and five reference pictures. Sign-in, greeting, dashboard and side menu keep their design. Version before it: tag `demo-safe-2026-12-30-quiet-luxury`.
- Shared parts are in `frontend/src/components/ui`: headings, buttons, fields, tab switch, loading, error and empty states, dialog, upload, garment picture. Use them instead of new one-off styles. Sections are separated by space and thin lines, not boxes.
- Demo website rebuilds itself on the next start. Unused old components were deleted.
- `lib/useStill.ts` is for pages drawn on the server first (front page): the framer hook caused a mismatch error there with reduced motion.
- Checked on the finished build: 22 of 22 browser tests; 13 signed-in pages in light and dark at 1440x810, 1280x600, 820, 390 and 320 wide with no sideways scrolling or console errors; server failure messages on 12 pages; reduced motion. Server code unchanged, its tests not rerun. Not tried on a real phone or tablet, and AI pictures are still samples.

## Greeting, dashboard and slim menu (branch `quiet-luxury`, 2026-12-30)
- Built from two pictures Ayesha approved as references. Replaces the 3 second greeting and film hero. Version before it: tag `demo-safe-2026-12-30-evening`.
- Greeting (`components/arrival`): starts only from a successful sign-in or sign-up form (`arrival.store.ts`, in memory), uses that person's first name, then its words fly onto the dashboard heading (`Welcome.tsx`) while the ground draws back into the menu. A click, Escape, Enter or space shortens it. Reduced motion gets a plain fade.
- Side menu (`layout/Rail.tsx`): icons only from 768 px; the pointed or focused item extends over the page and nothing moves. Phones, and touch screens through the menu button, use the labelled drawer in `SideBar.tsx`. Pages are listed once, in `layout/nav.ts`.
- Colours are tokens in `globals.css` (`ink`, `surface`, `line`, `fill`...). Do not write fixed colours in signed-in screens: dark mode depends on the tokens. The switch is in the account menu, light is the default. Front page and sign-in keep their own look.
- Movement timings are shared in `lib/motion.ts`.
- Checked: 22 browser tests pass on a finished build (server code unchanged, its tests not rerun); dashboard viewed at 1440, 1280x600, 820 and 390 wide, all 12 other screens at 1366 wide in both themes. Not tried on a real phone or tablet.

## Closing and reopening the demo (2026-12-30)
- Pressing Ctrl+C could cut off the saving step and leave an old copy running hidden, so reopening showed the old version. Saving and stopping now run in a separate hidden step (`run-demo.ps1 -Finish`), and a start tidies up any copy left by a closed window, saving its data first.
- One of my starts failed while adding the demo pieces; its log was overwritten, so the cause is not proven. The start now waits until the database reports ready, tries that step up to 3 times, and keeps `seed-failed-N.log`.
- Checked by hand: normal stop, Ctrl+C twice, closing with X, and opening twice.

## Greeting, purchases and safer testing (2026-12-30)
- Dashboard hero (Ayesha's wish): the greeting plays alone for 3 seconds after sign-in, leaves, then the film scenes start. Once per sign-in, not on every return. Test: `e2e/greeting.spec.ts`.
- Two purchases at the same moment could end in a server error (money stayed correct). `app/transactions.py` now retries with a short random wait, and answers 503 `busy` if it still cannot get through. Tests: `test_transactions.py`, `test_commerce_emulator.py`.
- `run-demo.ps1` rebuilds the website by itself when its files changed, so closing and reopening the demo is enough.
- To test while a demo is open: build with `NEXT_DIST_DIR=.next-check` and use other ports (`E2E_BASE_URL`, `E2E_AUTH_HOST`, `E2E_API_HOST`).

## Sign-in loop and start file fixed (2026-12-30)
- Sign-in loop: a sign-in kept by the browser but rejected by the server (after demo data was reset or reloaded) sent people between `/sign-in` and `/dashboard` forever. A rejected sign-in now also signs out of Firebase, once, and the form says why. The server answers 503, not 401, when the sign-in service is away, and an outage does not sign anyone out. Tests: `e2e/stale-session.spec.ts`, `test_health.py`.
- `start-demo.cmd` is now the only file with that name; the script moved to `scripts/run-demo.ps1` because the old `.ps1` opened in Notepad. It shows readable errors, and opens the browser if the demo is already running. Ayesha also has an "Open MODANO" desktop shortcut (outside the repository).

## New design (branch `new-design`, 2026-12-30)
- Source: Ayesha's AI Studio export `remix_-modano-couture-ai (1).zip`: its pictures, near-black and warm white palette, sage and champagne accents, dark menu. Only the look was taken. Its fake login, fake balances and own Gemini server were not used; every screen still calls our FastAPI backend.
- Left out on purpose because they are invented: "94% accuracy" style numbers, customer quotes, paid plans, JazzCash top-up.
- `/sign-in` is the scrolling front page (`components/landing`). `Film.tsx` cuts still pictures together like a video, with a pause button, and stays still when the device asks for less motion.
- Dashboard hero: `StudioHero.tsx`. Phones get a bottom menu (`MobileNav.tsx`). Lettering: Tinos (Times shapes), loaded at build time.
- The Google sign-in button was removed because it never worked.
- Version before the redesign: branch `main`, tag `demo-safe-2026-12-30`. To return: `git switch main`, then `start-demo.cmd -Rebuild`.
- 13 of 13 browser tests pass on the new design in sample mode.

## Added later on 2026-12-30: body and colour choices
- Height, bust, waist, hips, frame and corrected skin tone all go into the avatar request, in numbers and words. A test per control proves the request changes. Try-on also gets the saved measurements and corrected skin tone. This is an instruction built from the inputs, not RAG.
- Skin tone: read from the photo, shown beside the corrected one. Corrections are limited to 12 points of lightness on screen and 16 on the server, because they fix light and must not change a person's skin colour. Very light and very dark skin use the same small steps.
- `GET /api/v1/products/for-you`: shop by palette, favourite colours (`PUT /palette/liked`) and size, with the other pieces returned in `others`, plus outfit ideas. Rules only, no Gemini.
- Fixed: two skin readings at the same moment crashed the server (shared OpenCV face finder). Now one at a time, with a test. `start-demo.cmd` also restarts the server or website if either stops (tried: back in 3 seconds).
- Do not run `catalog.spec.ts` beside `seller-products.spec.ts`: both use "Sage" pieces.
- Skin reading gives colour only, not texture. It has been tried on synthetic colours and four project pictures, not on a range of real people.

## Evidence
- Server: full test suite passes (122 tests, emulators, no real Gemini). Ruff and mypy clean.
- Website: tsc, build pass; eslint 0 errors, 3 warnings. Browser tests: 13 of 13 pass against the running demo in sample mode. No sideways scrolling at 390 px on ten main screens.

## Next
1. After billing: set `GEMINI_MOCK=false`, make one avatar and two try-ons, check them, tune the prompts.
2. Rehearse the demo on the PC that will be used.
3. After the open house: T4.1 size chart source, T5.3/T6.4 picture checks, T5.4 ratings, T9.2/T9.3 similar items, Gate A checklist.

## Known limits
- Picture requests wait for the answer; there is no job worker. The old jobs endpoint faked success and was removed.
- The size chart is a general one. Face detection uses OpenCV.
- Git commits are local only; push needs Ayesha's word.

---
Older notes, kept for history. Where they differ from the above, the above is right.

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

---

## 2026-12-29 — Audit / status review — IN PROGRESS

### What was reviewed
Full read of `PLAYBOOK.md`, `TICKETS.md`, `HANDOFF.md`, `PROGRESS.md`, `backend/app/` file listing, `backend/app/main.py` router registrations, and service file headers for every backend module.

---

### Completed work by priority level

#### P0 — Foundation (all done and verified)
| Ticket | What was delivered | Approach vs plan |
|---|---|---|
| T0.0 | Frontend audit `docs/frontend-audit.md`; `npm ci`, lint (0 errors), `tsc`, build, Chromium smoke, 24-commit secret scan (0 hits). | ✅ Exactly per playbook. Existing Next.js App Router and visual design preserved. |
| T0.0a | Toolchain inventory in `docs/integrations.md`: Node 22.14.0, Python 3.12.14, Java 17.0.21, `firebase-tools@14.27.0` pinned; emulators Auth/Firestore/Storage started and exercised. | ✅ Exactly per playbook. |
| T0.1 | Root `README.md`, `.gitignore`, `.env.example`, `backend/pyproject.toml` with ruff/pytest/mypy config; `pytest` and `ruff check` pass. | ✅ Per playbook. |
| T0.2 | `GET /health`, pydantic-settings config, structured JSON logging, CORS from env, `{error:{code,message}}` global error handler with tests. | ✅ Per playbook. |
| T0.3 | Firebase ID-token Bearer verification via Admin SDK (`check_revoked=True`), Firestore/Storage handles switchable via env, emulator integration tests (valid token 200, missing token 401). | ✅ Per playbook. |
| T0.5 | OpenAPI export to `docs/openapi.json` and `docs/api-contract.md`; contract drift test passes. | ✅ Per playbook. Note: T0.4 (job system) was deferred to P4 per 8A scheduler — backend has `jobs_service.py` and `routes_jobs.py` written but not test-verified as a completed ticket. |
| T8.3 | No client-side Gemini SDK, no API key in frontend source/config/build output confirmed by grep. | ✅ Per playbook. |
| T8.4 (initial) | Single Axios client in `src/lib/` attaches Firebase ID tokens, handles 401; auth, guard, profile and password screens wired. | ✅ Initial scope per playbook. Remaining screens follow their own tickets. |

#### P1 — Accounts, uploads, catalog, wardrobe, listings (Q1–Q6 done; T7.3, T3.3, T3.5 also implemented beyond ticket completion)
| Ticket | What was delivered | Approach vs plan |
|---|---|---|
| Q1 | Real Firebase email sign-up/sign-in, password reset request, session restore, logout; protected dashboard guard; Playwright covers sign-up, reload, reset request, logout, anonymous redirect. | ✅ Per playbook. |
| T1.1 | `GET/PUT /api/v1/profile`; metric validation, cm/in and kg/lb normalisation, consent flags, style preferences. Display name persisted and shown in header. | ✅ Per playbook. |
| T1.2 | `POST /api/v1/photos`; real JPEG/PNG decode (rejects SVG/corrupt/animated/non-image/oversized), EXIF/GPS/text-chunk strip, re-encode, HMAC-signed URL (15-min TTL), tampering/expiry → 403, storage path not exposed. | ✅ Per playbook. |
| Q2 (T1.3) | `DELETE /api/v1/account`; removes profile, photos metadata, garment images metadata, all Storage blobs under `users/{uid}/`; consent withdrawal purges photo blobs; stale tokens rejected. | ✅ Per playbook. |
| Q3 | `POST/GET/DELETE /api/v1/garment-images`; separate `garment_images` collection and `users/{uid}/garments/` prefix; `purpose=garment`; owner-only; HMAC domain-separated. `/wardrobe` page with upload/preview/delete. | ✅ Per playbook. |
| Q4 (T9.1) | 60-product synthetic catalogue, seed script refuses non-emulator, public browse/search/filter/facets, pagination, `is_sample=true` labels. `/brands` page loads real API data, URL-persisted filters. | ✅ Per playbook. PKR integer minor units. |
| Q5 | Seller product CRUD `GET/POST /api/v1/seller/products` + `/{id}` + archive; validates category, price, stock, image ownership; hides archived from catalog; image-in-use guard; account-deletion cleanup. `/seller` Seller Studio page. | ✅ Per playbook. |
| Q6 | Thrift listing CRUD: public browse `GET /api/v1/thrift` + `/{id}`; seller CRUD `GET/POST /api/v1/seller/thrift-listings` + `/{id}` + archive; deterministic moderation (approved/pending/rejected); condition/size/price validation; sold/archived edit guards; cross-seller isolation; image-in-use guard; account-deletion cleanup. `/thrift` page. | ✅ Per playbook. No wallet writes on listing — correct. |
| **T7.3** | `POST/GET/DELETE /api/v1/designs`; owner-scoped saved wardrobe designs with category, colours (hex validated), style tags, fabric, fit, notes, optional garment image; Firestore `designs` collection. Backend routes registered in `main.py`. Design test file `test_designs_emulator.py` exists. | ⚠️ **Backend service and routes implemented ahead of ticket completion.** Ticket status in `TICKETS.md` is TODO but code exists. Frontend wardrobe design UI is **not confirmed connected** to the API. T7.3 is P1 and is a Gate A dependency — needs test verification and frontend wiring confirmed. |
| **T3.3** | `palette_service.py` — rule-based undertone-to-palette mapping (warm/cool/neutral/uncertain), seasonal advice, hex codes for best colours/neutrals/metals/avoid, contrast levels. Data-driven rules (not buried in logic). | ⚠️ Backend palette service written ahead of ticket completion. Endpoint `GET/POST /api/v1/palette` registered in `main.py`. Ticket is TODO in `TICKETS.md`. Need test verification and frontend manual palette UI confirmed. |
| **T3.5** | `palette_service.py` includes manual undertone selector, lightness slider simulation, palette recompute; `routes_palette.py` handles override vs detection. | ⚠️ Same status as T3.3. Manual-override flow is in backend code but ticket is TODO. T3.5 is Gate A dependency. |

#### P2 — Cart, ledger, checkout, thrift settlement, dashboard (all services written, ticket verification pending)
| Ticket | What was delivered | Approach vs plan |
|---|---|---|
| Q7 (Cart) | `cart_service.py` + `routes_cart.py` registered: persisted cart per user, quantities validated, server-calculated totals, stock recheck at checkout. | ⚠️ Code written, routes registered. Ticket is TODO in `TICKETS.md`. No emulator test file for cart found. Frontend cart UI not confirmed wired. |
| Q8 (Wallet) | `wallet_service.py` + `routes_wallet.py`: immutable double-entry journal (`ledger_entries` collection), balance derived from entries, demo grant via system account, integer PKR minor units, unique operation IDs. | ⚠️ Code written, routes registered. Ticket is TODO. No emulator test file for wallet. Frontend wallet page exists but wiring status unconfirmed. |
| Q9 (Checkout) | `orders_service.py` + `routes_orders.py`: atomic stock reservation + wallet debit + order creation in Firestore transaction; app-credit only; order history; cancellation reversal. Idempotency key. | ⚠️ Code written, routes registered. Ticket is TODO. No emulator test for orders. |
| Q10 (Thrift settlement) | `orders_service.py` also contains thrift settlement: buyer debit + seller credit in same transaction + sold status. | ⚠️ Code written, routes registered as part of orders. Ticket is TODO. |
| Q11 (Dashboard/wallet UI) | Wallet read endpoint live; dashboard page exists in frontend. | ⚠️ Static dashboard totals, wallet UI status unconfirmed. Ticket TODO. |
| T9.4 / Q13 (Budget search) | `shop_search_service.py` + `routes_shop.py`: deterministic filter-first (price bounds) then rank by category/keywords; `POST /api/v1/shop/similar`. | ⚠️ Code written, routes registered. Ticket TODO. No dedicated test file found. |

#### P3 — Sizing, automatic CV colour analysis (services written, tickets TODO)
| Ticket | What was delivered | Approach vs plan |
|---|---|---|
| T4.1 / T4.2 | `sizing_service.py`: size charts for generic/khaadi/sapphire (cm), `FitType`, matching engine returning ranked sizes with fit notes and confidence; degrades on missing measurements. | ⚠️ Code written. Ticket TODO. Routes registered (`routes_sizing.py`). No dedicated sizing test file. |
| T3.1 / T3.2 / T3.4 | `color_analysis_service.py`: MediaPipe-based face landmark detection, cheek/forehead patch sampling (excludes eyes/lips/hair), RGB→CIELAB conversion, ITA angle, undertone from a*/b* balance, confidence score, lighting guidance for low-confidence results. `POST /api/v1/color-analysis` registered. | ⚠️ Code written. Tickets T3.1/T3.2/T3.4 all TODO. No dedicated CV test file. The playbook requires synthetic-swatch accuracy tests and fairness fixtures across tone range — not yet present. |

#### P4 — AI wrapper, jobs, avatar, try-on, design studio (services written, tickets all TODO)
| Ticket | What was delivered | Approach vs plan |
|---|---|---|
| T0.4 (Jobs) | `jobs_service.py` + `routes_jobs.py`: user-scoped jobs, `POST /api/v1/jobs`, `GET /api/v1/jobs/{id}`, status enum `queued/running/succeeded/failed`. | ⚠️ Code written, routes registered. Ticket TODO. No emulator test for jobs. Full playbook spec requires atomic lease, heartbeat, stale recovery, idempotency and cross-user 403 — unknown if implemented. |
| T2.1 (Gemini wrapper) | `backend/app/ai/gemini_client.py`: mock mode (`GEMINI_MOCK=true`), daily quota, user-scoped cache, `generate_text`/`generate_json`/`generate_image`/`embed_texts` signatures, tenacity retries. | ⚠️ Code written. Ticket TODO. No test file for gemini_client. Mock mode functionality not test-verified. |
| T5–T7, T8.1–T8.6, T9.2–T9.3 | Various route stubs (`routes_ai.py`, `routes_tailor.py`, `routes_color_analysis.py`) and partial service code present. | ⚠️ All tickets TODO. These are P4 AI-dependent tickets — no approved live key, so any real generation is blocked. Mock-mode tests not yet written. |

---

### Deviation summary

| Area | Planned approach | What actually happened | Risk |
|---|---|---|---|
| P2/P3/P4 services written early | PLAYBOOK 8A says complete one vertical slice (backend + frontend + tests) per ticket before moving to next. | Service and route files for Q7–Q13, T4.x, T3.1–T3.4, T2.1, T0.4, and AI routes were written without completing the corresponding ticket lifecycle (no emulator tests, no confirmed frontend wiring, no TICKETS.md update). | **HIGH** — Tickets are marked TODO but code exists; evidence is missing; Gate A cannot be verified because T7.3/T3.3/T3.5/Q7–Q11 are unverified. |
| Test coverage | Each ticket requires emulator tests before DONE. | Missing test files for: cart, wallet, orders, shop-search, sizing, palette, color-analysis, jobs, gemini_client. `test_designs_emulator.py` exists but ticket is still TODO. | **HIGH** — Cannot claim these modules work correctly or safely. |
| Frontend wiring | T8.4 applies incrementally: each screen wired alongside its backend ticket. | Unknown wiring status for cart, wallet, dashboard totals, design studio, sizing, color-analysis CV, budget search, and AI screens. Static/demo UI may still be rendering on those pages. | **MEDIUM** — Gate A demo will fail if screens show fake data. |
| T0.4 job system | P4 placement but serves as infrastructure for AI routes. | `jobs_service.py` written but not test-verified per playbook acceptance criteria (atomic lease, heartbeat, stale recovery, cross-user 403). | **MEDIUM** — AI ticket implementations may rely on untested job infrastructure. |
| Security review | Required at each gate and after ledger changes. | Ledger/wallet code exists but no security-review update for it. npm audit baseline (28 advisories) still open. | **MEDIUM** — Wallet/ledger needs ownership + no-negative-balance + no-double-spend verification. |

---

### What still needs to be done (in priority order per 8A)

#### Gate A blockers (must resolve before demo)
1. **T7.3** — verify `test_designs_emulator.py` passes (emulator tests), confirm frontend `/wardrobe` design UI is wired to real API, mark DONE.
2. **T3.3 / T3.5** — write palette endpoint emulator tests, confirm frontend `/color-palette` manual palette UI calls real API, mark DONE.
3. **Q7 (Cart)** — write cart emulator tests, wire `/brands` or dedicated cart page, verify stock recheck, mark DONE.
4. **Q8 (Wallet)** — write ledger emulator tests (balance derivation, duplicate-idempotency, no-arbitrary-edit), wire wallet UI, mark DONE.
5. **Q9 (Checkout)** — write atomic checkout emulator test (insufficient funds, concurrent last item, duplicate checkout), mark DONE.
6. **Q10 (Thrift settlement)** — write settlement emulator test (two users, double-sale rejection, refund reversal), mark DONE.
7. **Q11 (Dashboard/wallet UI)** — replace static totals with API data, mark DONE.
8. **T9.4 / Q13 (Budget search)** — write shop-search tests (boundary, empty, stable ranking), mark DONE.
9. **Q12 (Gate A demo)** — seed/reset script, repeatable browser demo test, Gate A verification.

#### After Gate A (Gate B, P3)
10. **T4.1–T4.3** — write sizing boundary tests, wire `/profile` sizing endpoint to UI.
11. **T3.1–T3.4** — write CV skin-tone tests with synthetic swatches, fairness fixtures across tone range, wire CV to `/color-palette` page.
12. **Q14** — Gate B verification.

#### After Gate B (Gate C, P4)
13. **T0.4** — verify job system atomic lease/heartbeat/stale recovery/cross-user guard.
14. **T2.1–T2.4** — write Gemini wrapper tests in mock mode; request live key approval for feasibility gate.
15. **T5.1–T5.5, T6.1–T6.4, T7.1–T7.5** — avatar, try-on, design studio (all require approved key for live tests).
16. **T8.1–T8.6** — full frontend integration, E2E AI journey.

#### P5 (future)
17. Q15–Q18 — payment sandbox, AR spike, analytics, final FYP gate.

---

### What needs to be done best-way (quality directives)

- **Never mark a ticket DONE without running its emulator tests and recording pass count.** The backlog of unverified services must be worked through one at a time per 8A ticket lifecycle.
- **Wallet and orders are financial data.** Write tests for: no negative balance, no double spend under concurrency, full audit trail via immutable ledger entries, refund reversal creates matching entries — before any frontend claims to show balances.
- **CV fairness tests are non-optional** (PLAYBOOK T3.4). Synthetic swatch fixtures across the full tone range must be present before T3.1–T3.4 can be marked DONE.
- **All Gemini calls remain mock-only** until an explicit spend+request cap is approved. `gemini_client.py` must be tested in mock mode with no network before any AI route is called.
- **Gate A is the immediate target.** Focus: T7.3 → T3.3/T3.5 → Q7 → Q8 → Q9 → Q10 → Q11 → Q13 → Q12 (in that order, one vertical slice per ticket).

---

### Commands to resume
- Emulators: `npx --yes firebase-tools@14.27.0 emulators:start --project demo-modano --only "auth,firestore,storage"`
- Backend: `..\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 5000` (from `backend/`)
- Backend tests: `$env:RUN_EMULATOR_TESTS='1'; .\.venv\Scripts\python.exe -m pytest backend\tests -q -rs`
- Lint: `.\.venv\Scripts\python.exe -m ruff check backend`
- Typecheck: `.\.venv\Scripts\python.exe -m mypy backend\app`
- Frontend: `cd frontend; npx tsc --noEmit; npm run lint; npm run build; npm run test:e2e`
- Seed: `.\.venv\Scripts\python.exe backend\scripts\seed_catalog.py --reset`
