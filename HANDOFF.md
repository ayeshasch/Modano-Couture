# Agent handoff - CP-011 (2026-12-30)

## Now
- Goal: open house demo on Saturday 2 January 2027, one account, try-on first. No payment gateway.
- Start with `start-demo.cmd` (see README). It saves on stop and reloads on start.
- Working in the browser, sample mode: avatar, try-on, colours from a photo, stylist, sizes, shop with Modano merch, cart, wallet, refunds, thrift buying, sketches, tailor requests.
- **Waiting on Ayesha:** a new Gemini key (Ayesha stays with Gemini, not OpenAI). Google refuses the saved one: its service account is deleted or disabled. No live picture has been made and nothing was spent. When they say it is saved: check the key for free, make test pictures in the separate copy, then set `GEMINI_MOCK=false`.
- Limit: 10 US dollars in total, avatar and try-on only. The server stops at 9. Never raise it without their word.
- `backend/.env` is back on `GEMINI_MOCK=true`; the live feature list and limit are already in it.

## Clothes taken from any photo, Ayesha's own pictures (2027-01-01, later)
- Any photo of clothes can be added in Wardrobe, on Try-On and in the stylist chat, also one of a model wearing them (`useAddGarment` in `components/studio/AddGarment.tsx`; WebP and AVIF are converted in the browser). The member can say which piece they want.
- `POST /garment-images/{id}/separate` has the live AI make a clothes-only picture (`garment_extract.py`), counted under `tryon` in the same limit, about 4 cents, never paid twice. The photo is kept; `DELETE` on the same path goes back to it. A picture used in a listing cannot be changed, and a listing made with an AI picture says so to buyers.
- With live AI off the photo is saved as it is. Cutting the clothes out on the computer was tried and not shipped: it destroys beige, white and patterned clothes.
- The try-on prompt also lifts the piece off a model, so try-on does not depend on separating first.
- 24 clothes pictures from Ayesha's `wardrobe_images.zip` are in `backend/app/assets/clothes`: 20 thrift listings and 4 wardrobe samples. They replace the drawn thrift pieces and the 8 earlier samples; `seed_demo.py` swaps them in existing demo data on the next start. The originals are 249 pixels wide, except the saree and the contrast-stitch shirt, which use the full-size versions.
- The stylist no longer picks a saree or lehenga for the office, and prefers them for weddings.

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

# Agent handoff - CP-010 (2026-12-25)

## State
- **Gate:** none verified yet. Gate A not yet verified end to end.
- **Active ticket:** None — Q6 (Thrift listing CRUD) is **VERIFIED** and ready for next ticket **T7.3** (wardrobe designs).
- **Completed tickets:** P0 foundation T0.0/T0.0a/T0.1/T0.2/T0.3/T0.5/T8.3/T8.4 (initial scope); P1 Q1, T1.1, T1.2, Q2 (implements T1.3), Q3, Q4, Q5, Q6.
- **Next ready tickets:** T7.3 wardrobe designs (`POST/GET/DELETE /designs`), T3.3 + T3.5 manual palette, then P2 Q7-Q13/Q12.
- **Architecture retained:** Next.js App Router in `frontend/`, FastAPI in `backend/`, Firebase Auth/Firestore/Storage emulators (`demo-modano`), no paid AI calls.

## Passwords / data stores
- Passwords live only in **Firebase Auth** (client SDK for signup/signin/reset/update; Admin SDK verification on backend). This repo never stores password hashes or a password table.
- Firestore collections currently: `profiles/{uid}`, `photos/{id}`, `garment_images/{id}`, `products/{id}` (60 sample products + seller-owned products), and (Q6, uncommitted) `thrift_listings/{id}`.
- Storage prefixes: `users/{uid}/photos/...`, `users/{uid}/garments/...`.
- No database migration framework/package exists yet; `backend/scripts/seed_catalog.py` only seeds/reset the sample catalog (`--reset`, refuses non-emulator unless `--allow-production`). No `firestore.indexes.json` yet.

## Verified completed state through Q5 (`b5fa885`)
- Auth/profile/photos/account deletion/garment uploads/sample catalog/seller product CRUD and `/seller` Seller Studio were verified before commit.
- Evidence at `b5fa885`: backend suite **46 passed**, ruff clean, mypy clean (24 files), frontend `tsc --noEmit` pass, lint 0 errors, build pass, Playwright suite **8 passed**.
- Endpoints live: `/health`, `/api/v1/me`, `/api/v1/profile` GET/PUT, `/api/v1/photos`, `/api/v1/media/photos/{id}`, `/api/v1/account` DELETE, `/api/v1/garment-images` POST/GET + DELETE `/{id}`, `/api/v1/media/garment-images/{id}`, `/api/v1/products` GET + `/{id}`, `/api/v1/seller/products` GET/POST + `/{id}` GET/PUT + `/{id}/archive` POST.
- Seller Studio `/seller`, catalog `/brands`, wardrobe `/wardrobe`, auth/profile/account pages are API-driven with real persisted data. Dashboard/wallet/thrift-buy/tailor/color-palette/AI-stylist remain queued; Q6 `/thrift` is written but uncommitted.

## Current uncommitted work: Q6 Thrift listing CRUD
Ticket acceptance (see `PLAYBOOK.md` around line 477): create/edit/archive own second-hand listing with condition, size, price, status, moderation state; no wallet credit for listing; second user can browse approved listing but cannot alter seller data; sold listing cannot be edited into stock.

### Files changed/added (working tree on top of `b5fa885`)
- `backend/app/thrift_service.py` (new) - validation, deterministic moderation, owner CRUD, public browse/facets, signed garment image URLs.
- `backend/app/routes_thrift.py` (new) - public `GET /api/v1/thrift`, `GET /api/v1/thrift/{id}`; Bearer-protected `GET/POST /api/v1/seller/thrift-listings`, `GET/PUT /api/v1/seller/thrift-listings/{id}`, `POST /api/v1/seller/thrift-listings/{id}/archive`.
- `backend/app/main.py` (modified) - registers thrift routers.
- `backend/app/garment_service.py` (modified) - delete guard now also blocks images referenced by `thrift_listings` (`409 image_in_use`).
- `backend/app/seller_product_service.py` (modified) - renamed shared helper to `require_owned_garment_image`.
- `backend/app/account_service.py` + `backend/app/routes_account.py` (modified) - account deletion removes user's `thrift_listings` and returns `thrift_listings_deleted` (via `_delete_docs_for_owner`).
- `backend/tests/test_thrift_emulator.py` (new) - emulator integration + moderation unit tests.
- `frontend/src/lib/thriftApi.ts` (new) - typed API client.
- `frontend/src/components/thriftComponents/ThriftProductCard.tsx` + `ThriftProductGrid.tsx` (modified) and deleted `types.ts`, `ThriftFiltersPanel.tsx`.
- `frontend/src/app/(dashboard)/thrift/page.tsx` (modified) - real API browse/search/filter and "Sell & manage" create/edit/archive UI.
- `frontend/src/lib/accountApi.ts` + `frontend/src/components/profileComponents/ProfileDangerZone.tsx` (modified) - `thrift_listings_deleted` + copy.
- `frontend/e2e/thrift-marketplace.spec.ts` (new, draft, **not passing yet**).

### Q6 backend behavior implemented
- `thrift_listings` docs contain `id`, `owner_uid`, `seller_id`, `seller_name`, `title`, `description`, `category` (SELLER_CATEGORIES), `condition` (`new_with_tags|like_new|good|fair`), `size` (ALLOWED_SIZES), `style_tags` (ALLOWED_STYLE_TAGS, max 4), `price_minor` (integer >0 <= MAX_PRICE_MINOR), `stock` (0/1), `currency: "PKR"`, `status` (`active|sold|archived`), `moderation_status` (`approved|pending|rejected`), `moderation_reason`, `garment_image_id`, `created_at/updated_at/archived_at/sold_at`, `image_url`.
- Deterministic moderation: prohibited terms (`replica`, `counterfeit`, `first copy`, `fake brand`, `fake designer`) -> `rejected`; contact details/links/email/social handles/long phone numbers -> `pending`; otherwise `approved`. Public browse/detail only show `approved` and (`active` stock 1 for browse; active/sold for detail). Pending/rejected/sold/archived are hidden from public browse.
- Edit guards: archived -> `409 listing_archived`; sold/stock 0 -> `409 listing_sold` (cannot restock/edit). Archive on sold -> `409 listing_sold`; archive is idempotent on already archived. Cross-seller read/edit/archive -> 404.
- Listing/edit/sell/archive writes no wallet/ledger/order collections. Q10 will later settle buyer debit + seller credit in one transaction.
- Account deletion count `thrift_listings_deleted` added.
- Q6 backend test file was run: **2 passed**.
- `ruff check backend`: clean; `mypy backend/app`: clean (26 files).

### Q6 frontend state
- `tsc --noEmit`: pass.
- `npm run lint`: 0 errors (remaining warnings are existing `no-img-element` notices etc.).
- E2E `frontend/e2e/thrift-marketplace.spec.ts` has **not passed yet**. Earlier failure: the running backend was stale and returned `404` for `/api/v1/thrift` and `/api/v1/seller/thrift-listings` because it was started without the new routes (uvicorn reload on Windows missed new route modules). All uvicorn processes were stopped afterwards.

### Exact immediate steps for next model
1. Inspect `git status --short` and read `WORK_UPDATE.md`, this file, `TICKETS.md` Q6, `PLAYBOOK.md` Q6/Q7.
2. Start backend fresh from `backend/` (do not use reload on Windows; ensure no stale python/uvicorn is holding port 5000):
   `..\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 5000`
   Verify `http://127.0.0.1:5000/health` returns 200 and `/api/v1/thrift` returns 200 (not 404).
3. Emulators are running on ports 4000 (UI), 8080 (Firestore), 9099 (Auth), 9199 (Storage); frontend dev server is running on port 3000. If any are down, restart emulators with `npx --yes firebase-tools@14.27.0 emulators:start --project demo-modano --only "auth,firestore,storage"` and frontend with `cd frontend; npm run dev`. Seed catalog if needed: `.\.venv\Scripts\python.exe backend\scripts\seed_catalog.py --reset`.
4. Run `cd frontend; npx playwright test e2e/thrift-marketplace.spec.ts --reporter=line`. Fix the spec or UI as needed. Note: current spec covers publish -> reload -> public search/filter -> edit -> reload -> archive -> foreign seller 404. Verify it also proves moderation pending/rejected behavior in UI/API and sold-cannot-restock if required; backend test already covers those.
5. Regenerate OpenAPI snapshot: `.\.venv\Scripts\python.exe backend\scripts\export_openapi.py`; regenerate/update `docs/api-contract.md` if script/docs require it; contract drift test must pass.
6. Run full verification:
   - Backend: `$env:RUN_EMULATOR_TESTS='1'; .\.venv\Scripts\python.exe -m pytest backend\tests -q -rs`, `ruff check backend`, `mypy backend\app`.
   - Frontend: `cd frontend; npx tsc --noEmit; npm run lint; npm run build; npm run test:e2e` (full suite, previous baseline 8 passed + new thrift spec).
   - Ensure zero page/console errors in Playwright.
7. Update `TICKETS.md` Q6 DONE with evidence, `PROGRESS.md`, `HANDOFF.md`, `WORK_UPDATE.md`, and relevant `docs/` (`test-report.md`, `security-review.md`, `frontend-audit.md`, `integrations.md`, `api-contract.md`, `openapi.json`) as needed.
8. Local commit only, e.g. `git add ... && git commit -m "feat: add thrift listing CRUD and marketplace"` (no push).
9. After Q6: proceed to T7.3 wardrobe designs, T3.3/T3.5 manual palette, then P2 Q7 cart -> Q8 ledger -> Q9 checkout -> Q10 thrift settlement -> Q11 dashboard/wallet -> T9.4/Q13 budget search -> Q12 Gate A demo. Always one vertical slice, tests, docs, local commit.

## Repo / environment facts
- Windows, PowerShell; repo root `C:\Users\ELITE LAPTOPS\Desktop\FYP_Girls\DEV`; Python venv `.venv`; backend deps installed; Node 22.14.0/npm 10.9.2; Java 17; pinned `firebase-tools@14.27.0`.
- Frontend API base in `.env.local` points to `http://127.0.0.1:5000/api/v1` (ignored file; do not expose secrets).
- Emulator Firestore contains 60 seeded sample products plus test-run users/products; tests reseed with `seed_catalog(reset=True)`.
- Windows uvicorn reload warning: adding route modules can leave stale child process; kill all uvicorn python processes and start fresh. Check port 5000 with `Get-NetTCPConnection -State Listen -LocalPort 5000`.
- No `firestore.indexes.json`; list/filter logic currently runs in Python where needed due minimal single-field Firestore filters.

## Blockers / approvals / known gaps
- No live Gemini key, no paid calls approved or made; default mock mode only. Do not call paid APIs without explicit approval.
- No Git push approved; local commits only.
- npm audit baseline 28 advisories (10 moderate/15 high/3 critical) still needs security-ticket review.
- Q6 is uncommitted and its Playwright test has not passed yet.
- Remaining static/demo screens (dashboard totals/cards/activity, wallet, tailor, color palette, AI stylist) are queued in their own tickets; do not claim them done.
- Gate A still requires Q6 + T7.3 + T3.3/T3.5 + Q7-Q13/Q12.

## Key commands
- Emulators: `npx --yes firebase-tools@14.27.0 emulators:start --project demo-modano --only "auth,firestore,storage"`
- Backend (from `backend/`): `..\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 5000`
- Backend tests: `$env:RUN_EMULATOR_TESTS='1'; .\.venv\Scripts\python.exe -m pytest backend\tests -q -rs`
- Lint/type: `.\.venv\Scripts\python.exe -m ruff check backend`; `.\.venv\Scripts\python.exe -m mypy backend\app`
- OpenAPI: `.\.venv\Scripts\python.exe backend\scripts\export_openapi.py`
- Seed catalog: `.\.venv\Scripts\python.exe backend\scripts\seed_catalog.py --reset`
- Frontend: `cd frontend; npx tsc --noEmit; npm run lint; npm run build; npm run test:e2e`
