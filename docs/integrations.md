# Integration registry — verified locally 2026-12-23

All verification below is local/read-only unless stated. MCP is optional development tooling, not a runtime dependency; no MCP receives user photos, secrets or production data.

## MCP status

OpenCode inspected: `opencode v2.6.5` (`C:\Users\ELITE LAPTOPS\AppData\Roaming\rune-opencode.stable\cli\2.6.5-x64-45ae07af7f82\opencode-cli.exe`). `opencode mcp list` reports **No MCP servers configured**. No project `opencode.json`/`opencode.jsonc` exists yet; global config has only OpenCode's `service.json`.

| MCP server | Required for MVP | Configured | Connected / invoked | Credentials (location, never value) | Fallback |
|---|---|---|---|---|---|
| Context7 | No | No | No — not configured | None for public remote endpoint; any future key in env only | Official docs via web fetch / local docs |
| Playwright MCP | No | No | No — not configured | None | Installed `@playwright/test` + Chromium; built-in browser tools |
| Firebase MCP | No | No | No — not configured | Emulator-only; no production credentials | Firebase CLI/emulators, official docs |
| Chrome DevTools MCP | No | No | No — not configured | None | Built-in browser tabs/CDP tools and Playwright |

### Proposed project-local configuration (not installed; requires approval)

Official OpenCode V2 docs (`https://opencode.ai/docs/mcp-servers/`) use `mcp.servers` and `permissions` arrays. Proposed `opencode.jsonc` candidates:

- `context7`: remote streamable HTTP at `https://mcp.context7.com/mcp` (optional OAuth/API key in env if rate limits require it).
- `playwright`: local `npx -y @playwright/mcp@latest` (pin the validated version after first run).
- `firebase`: local `npx -y firebase-tools mcp` (emulator-only project, verify current CLI syntax before enabling).
- `chrome-devtools`: local `npx -y chrome-devtools-mcp@latest` (pin after verification).

Do not install or enable these until the human approves. Verify each connection with `opencode mcp list` and one harmless tool call; record the resolved version and result here. If unavailable, continue with fallback tooling.

## Toolchain and runtime status

| Tool/service | Verified status | Credentials / notes / fallback |
|---|---|---|
| OpenCode + coding provider | `opencode v2.6.5`; CLI found at the Rune stable install path, not on PATH | Provider credentials managed by OpenCode, separate from MODANO keys |
| Context7 MCP | Not configured (see above) | Official docs/webfetch fallback |
| Playwright MCP | Not configured | `@playwright/test` installed in `frontend`; Chromium downloaded (`chromium-1260`, Chrome for Testing 161.0.8219.4) |
| Firebase MCP | Not configured | Firebase CLI/emulators fallback |
| Chrome DevTools MCP | Not configured | Built-in browser engine (Chromium 158.0.7.69) and Playwright fallback |
| Git | `git 2.50.1.windows.1`; unified root repo preserves frontend history; no push approved | Local commits only |
| Node/npm/Next | Node `v22.14.0`, npm `10.9.2`, Next `16.1.6`, React `19.2.3`; `npm ci` + Firebase SDK + Playwright added | npm warns recent Firebase packages declare Node >=24.12 and OpenTelemetry >=22.15; track compatibility and lockfile |
| Python/FastAPI | Python `3.12.14` `.venv`; FastAPI `0.168.4`, Uvicorn `0.58.0`, Pydantic `2.14.4`, pydantic-settings `2.16.4`, firebase-admin `7.8.0`, google-genai `3.12.0`, mediapipe `1.5.0`, OpenCV `5.1.0.95`, scikit-image `0.26.0`, pytest `9.2.0`, ruff `0.17.8`, mypy `2.5.0` installed | Python 3.13 exists globally but is outside Playbook target; use `.venv` |
| Firebase CLI/Java | Java OpenJDK `17.0.21`; `firebase-tools@16.0.1` refuses Java <25, so **pin `firebase-tools@14.27.0`** for emulators (15.x needs Java 21+, 16.x needs Java 25). Run with `npx --yes firebase-tools@14.27.0 emulators:start --project demo-modano --only "auth,firestore,storage"` | Emulator project `demo-modano` only; no real Firebase project credentials |
| Firebase JS/Admin SDK | Admin SDK and Firebase JS SDK verified against Auth/Firestore/Storage emulators; token-protected API and profile roundtrips pass | No production credentials; emulator hosts via env |
| google-genai | Installed in `.venv`; no live calls; `GEMINI_MOCK=true` default | Key only in ignored `.env`; never in frontend |
| MediaPipe/OpenCV/Pillow/NumPy/scikit-image | Installed in `.venv`; no runtime CV tests yet | Synthetic/public-domain fixtures only |
| Pytest/Ruff/mypy/pip-audit | pytest/ruff/mypy installed; pip-audit pending | Run per ticket and gate |
| Playwright test | `@playwright/test` installed and Chromium downloaded; 8 Playwright tests pass (auth/profile, photo consent/upload/rejection, garment upload/reload/delete/rejection, catalog browse/search/filter reload persistence, seller product publish/edit/archive/isolation, account deletion) | Used for Gate A/E2E after backend, emulators and seeded catalog are available |
| Payment provider | Not started (later P5) | Fake provider/sandbox only after approval; no real funds |
| WebXR | Not started (later P5/Q17) | Time-boxed spike with 2D fallback |

## Local environment notes

- Frontend baseline before feature edits: `npx tsc --noEmit` exit 0; `npm run build` exit 0; `npm run lint` exit 1 with 9 errors/17 warnings recorded for T0.0 follow-up.
- After P0/auth/profile slice: backend `ruff` and `mypy` clean, emulator suite `14 passed`; frontend lint exit 0 with 0 errors/9 warnings, `tsc` and build exit 0; Playwright `1 passed`.
- npm audit baseline after install: 28 vulnerabilities (10 moderate, 15 high, 3 critical) - review and address/record during security work; do not hide.
- Ports checked free before setup: 3000, 5000, 8080, 9099, 9199, 4400/4500, 9150.
- `.env`/`.env.local` in `frontend` were empty at audit; backend `.env` is now created locally from `.env.example` and ignored by Git. Never paste secrets into docs or chat.

V3 scheduling note: `PLAYBOOK.md` Section 8A supersedes earlier phase ordering and gate references.
