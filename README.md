# MODANO Couture AI

Next.js App Router frontend (`frontend/`) + FastAPI backend (`backend/`) with Firebase Auth, Firestore and Storage (emulators by default). AI runs in sample mode by default. Real Gemini is allowed only for the avatar and try-on, inside a fixed spending limit.

## Start the demo

Double-click `start-demo.cmd`, or run:

```powershell
.\start-demo.cmd
```

Wait for "MODANO is ready", then open http://localhost:3000. The first start takes about two minutes.

- Demo sign-in: `ayesha@modano.com` / `DemoPassword123!`. Demo seller: `murtaza@modano.com`, same password. Both exist only in the local emulator.
- Stop with Ctrl+C or `.\start-demo.cmd -Stop`. This saves the data. If the window is closed instead, the next start saves it, as long as the computer stayed on.
- `-Fresh` starts with clean demo data and sets the old data aside. `-Rebuild` rebuilds the website after code changes.

Real pictures need billing on the Gemini key (the free plan allows zero image requests). In `backend\.env` set `GEMINI_IMAGE_MODEL=gemini-nano-banana-3`, `GEMINI_MOCK=false`, `GEMINI_LIVE_FEATURES=avatar,tryon` and `GEMINI_SPEND_CAP_USD=9`, then restart. Everything else stays in sample mode.

## Prerequisites

- Node.js 22 and npm
- Python 3.12 (`.venv` in repo root)
- Java 17 (Firebase emulators)
- Firebase CLI: pin `firebase-tools@14.27.0` (last 14.x line supporting Java 17; 15.x requires Java 21+, 16.x requires Java 25). Confirm with `java -version` = OpenJDK 17.0.21.

## Local setup

```powershell
# Backend environment
.\.venv\Scripts\python.exe -m pip install -e "backend[dev]"

# Frontend dependencies
Push-Location frontend
npm ci
Pop-Location

# Local env files (safe defaults; never commit real secrets)
Copy-Item .env.example backend\.env
```

Frontend env (`frontend/.env.local`):

```env
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:5000/api/v1
NEXT_PUBLIC_FIREBASE_API_KEY=demo-api-key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=demo-modano.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=demo-modano
NEXT_PUBLIC_FIREBASE_USE_EMULATOR=true
NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
```

## Run locally

```powershell
# Terminal 1: Firebase emulators (Auth, Firestore, Storage, UI at http://127.0.0.1:4000)
npx --yes firebase-tools@14.27.0 emulators:start --project demo-modano --only "auth,firestore,storage"

# Terminal 2: backend on http://127.0.0.1:5000
.\backend\run.ps1

# Terminal 3: frontend on http://localhost:3000
Push-Location frontend
npm run dev
Pop-Location

# Seed the deterministic 68-item sample catalogue (60 products and 8 Modano merch) (emulators must be running;
# emulator data is ephemeral, so rerun after an emulator restart)
.\.venv\Scripts\python.exe backend\scripts\seed_catalog.py --reset
```

`GET http://127.0.0.1:5000/health` should return `{"status":"ok",...}`.

## Tests

```powershell
# Fast backend tests (no emulator needed for /health and error envelope tests)
.\.venv\Scripts\python.exe -m pytest backend\tests

# Full backend suite with emulators running
$env:RUN_EMULATOR_TESTS = "1"
.\.venv\Scripts\python.exe -m pytest backend\tests
Remove-Item Env:RUN_EMULATOR_TESTS

# Lint and types
.\.venv\Scripts\python.exe -m ruff check backend
.\.venv\Scripts\python.exe -m mypy backend\app

# Frontend checks
Push-Location frontend
npm run lint
npx tsc --noEmit
npm run build

# Browser E2E (requires emulators, backend and frontend dev server running)
npm run test:e2e
Pop-Location

# Refresh API contract after route/schema changes
.\.venv\Scripts\python.exe backend\scripts\export_openapi.py
```

## Configuration and safety

- Never put `GEMINI_API_KEY` in frontend variables or commit `.env`/`.env.*` files.
- All Gemini calls go through the backend wrapper; default `GEMINI_MOCK=true`.
- Firestore and Storage rules default-deny; the backend enforces ownership checks.
- Git checkpoints are local only unless remote push is explicitly approved.
