---
name: Next.js Integration
description: Integrate MODANO frontend screens through one typed API client and Firebase Auth while preserving the existing design.
---

# Next.js Integration

## Activate When
- Changing screens under `frontend/src/app` or components, adding API calls, auth state, loading/error UI, or job polling.

## Read First
- `docs/frontend-audit.md`, `docs/api-contract.md`, relevant `PLAYBOOK.md` ticket and `frontend/src/config/ApiConfig.tsx`.

## Context
- Next.js 16 App Router, React 19, TypeScript, Tailwind 4, Axios and Zustand. Keep the existing visual language and layouts.
- The shared API module must read `NEXT_PUBLIC_API_BASE_URL`, attach Firebase ID tokens, distinguish 401/403, handle errors and avoid logging sensitive responses.

## Implementation Rules
- Prefer small target edits over rewrites; do not change copy, spacing or palette unless required by the ticket.
- Never put Gemini keys or direct Gemini calls in the browser. Use backend `/api/v1` routes only.
- Replace timers, console logs and hardcoded user/transaction/product data only where the active ticket requires it; label unavailable AI controls instead of simulating them.
- Every async screen needs loading, empty and friendly error/retry states. Revoke object URLs created for previews.
- Use `NEXT_PUBLIC_` only for non-secret configuration.

## Required Tools
- Node/npm, TypeScript, ESLint, Next build, built-in browser or Playwright, backend API and Firebase emulators.

## Validation
- Run `npm run lint`, `npx tsc --noEmit`, `npm run build` and the relevant browser/E2E flow.
- Scan source and `.next` output for secret patterns; confirm no direct AI-domain requests.

## Common Failure Cases
- Importing missing stores or using `require()` in client modules.
- Treating a local default measurement as confirmed user data.
- Leaking raw API error bodies or tokens into console/logs.
- Changing design tokens to fix an integration issue.

## Definition of Done
- UI reads/writes real persisted API data, checks pass, browser smoke covers the slice and docs/contract are updated.
