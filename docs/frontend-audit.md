# Definitive frontend — static audit
Source: modano-frontend.zip. Next.js App Router, React 19.2.3, TypeScript, Tailwind 4, Axios, Zustand, Framer Motion, React Hook Form and Socket.IO client listed. package-lock.json exists. .env and .env.local are empty; .git history is included and not audited. No runtime/build verification. Preserve globals.css, layouts and component style.

| Route | Evidence / gap | Proposed API or integration |
|---|---|---|
| / | Landing page | Public navigation |
| /sign-in, /sign-up, /forgot-password | authComponents use simulated timers; Google login placeholder | Firebase Auth client SDK, token verification, reset |
| /dashboard | static activity, palette, stores, progress | GET /dashboard, /profile |
| /avatar | FaceScanCard callback not wired; TailoringMetrics timer; MannequinPreview static /img/avatar3.png; local metrics | PUT /profile, POST /photos, POST /avatar, GET /jobs/{id}, avatar history/rating |
| /color-palette | SEASON_DATA and Warm Autumn default | POST /color-analysis, PUT /profile/palette; manual overrides |
| /ai-personal-stylist | setTimeout chat, local photo URL, text-only triedOutfits | POST /stylist, /tryon, /design; jobs and wardrobe |
| /brands | static products, unused alignment toggle, console cart | GET /catalog, POST /shop/similar, /cart |
| /thrift | static products and local filters | GET/POST /thrift, saved items, checkout |
| /tailor | static tailors, blueprintInjected=true, console submission | conditional GET /tailors, POST /tailor-requests |
| /wallet | static cards, transactions and payout methods | GET /wallet, /wallet/transactions; no raw card data |
| /profile | local save and password/regeneration timers | GET/PUT /profile, Firebase password change, DELETE /account |

ApiConfig.tsx hardcodes localhost:5000/api/v1 and requires missing auth.store. Replace with env-based Axios client and Firebase ID token retrieval; distinguish 401 from 403, avoid logging sensitive responses. Dashboard layout has no visible auth guard. Verify all routes, callbacks, assets, external URLs, responsive layouts and accessibility locally. Add missing try-on/design/wardrobe UI within stylist flow; preserve existing aesthetic. API paths above are proposed, not implemented. Socket.IO not needed for polling; remove only after confirming unused. Do not blindly upgrade Next or dependencies; audit first.


V3 scheduling note: PLAYBOOK.md Section 8A supersedes earlier phase ordering and gate references. No implementation or test evidence added by this planning revision.

## Implementation status - 2026-12-24 (CP-009)

| Route | Current real behavior | Still pending |
|---|---|---|
| /sign-in, /sign-up, /forgot-password | Firebase Auth email/password sign-up/sign-in, password reset request, Murtaza placeholders, error envelopes | Optional Google provider (not in current tickets) |
| (dashboard) layout, Header, SideBar | Real auth guard, session restore, persisted profile/display name, logout | — |
| /profile | Real `GET/PUT /profile`, name/identity, password change, persisted style preferences and consent flags (withdrawal purges photos), Q2 Danger Zone deleting account/photos/Auth user | Measurements UI expansion |
| /avatar | Real photo upload via `POST /photos`, consent gate, loading/error, signed preview; metrics/mannequin still local/static illustrative | T3.5 manual palette integration; T5.5 avatar job/result; POST /avatar, jobs, history/rating |
| /wardrobe | Q3 real garment image upload, persisted owner-scoped list with signed previews, delete, loading/empty/error states | T7.3 saved designs (`POST/GET/DELETE /designs`) and later design studio integration |
| /dashboard | Static activity, palette, stores, progress | Q11 GET /dashboard, wallet/order data; T8.5 loading/error |
| /color-palette | SEASON_DATA and Warm Autumn default | T3.3/T3.5 manual palette, T3.4 POST /color-analysis, persistence |
| /ai-personal-stylist | setTimeout chat, local photo URL, text-only triedOutfits | T7.5 /stylist, /tryon, /design; jobs and wardrobe |
| /brands | Q4 real public catalog browse/search/filter from `GET /products` with URL-persisted filters, loading/error/empty/retry states, labelled sample banner/cards and active seller products; cart button still disabled until Q7 | Q7 cart, Q13/T9.3 budget/semantic search |
| /seller | Q5 Seller Studio: create/edit/archive seller-owned products from Wardrobe garment images, loading/empty/error/retry states, status badges | Q6 thrift listings, richer media, moderation/admin later |
| /thrift | static products and local filters | Q6 thrift listing CRUD, Q10 settlement, browse |
| /tailor | static tailors, blueprintInjected=true, console submission | conditional tailoring workflow (T12.1, needs approval) |
| /wallet | static cards, transactions and payout methods | Q8/Q9/Q10/Q15 wallet ledger, checkout, settlement, payment sandbox |


## Update - 2026-12-30 (CP-011, supersedes the table above)

- Now on real API data: dashboard, wallet, cart, colour palette, avatar, try-on, stylist, thrift buying, wardrobe designs, measurements, own tailor requests.
- Sample or simple by design: avatar and try-on pictures while `GEMINI_MOCK=true` (labelled as samples), stylist answers (rules), design sketch (drawn in code), tailor profiles (labelled samples).
- Removed because they showed invented data: `seasonData.ts`, `ColorSeasonHeader.tsx`, `ProfileStylingCTA.tsx`, `ProportionStatus.tsx`, header notifications, tailor ratings.
