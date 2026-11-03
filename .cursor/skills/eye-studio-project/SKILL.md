---
name: eye-studio-project
description: Develop and maintain the Eye Studio landing page at eye-studio.ru, preserving its established design, bilingual content, portfolio, and GHCR/SSH deployment. Use for this repository, not the Watch or WhoIsIt applications themselves.
---

# Eye Studio project

The repository is `/Users/freefaint/dev/eye`. Read the current files before edits;
the imported history describes earlier states. [History](references/history.md)
records accepted and cancelled requests and the original transcript location.
Read [operations](references/operations.md) for infrastructure or release work.

## Product and design

- React + TypeScript + Vite in `apps/frontend`, in a pnpm workspace. On
  2026-11-03 the user explicitly expanded the former frontend-only scope to
  client registration, monthly maintenance plans and eventual Sber/SBP payments.
  The API is Python stdlib + SQLite in `apps/backend`; deployment includes both.
- Brand/domain: Eye Studio, `eye-studio.ru`. Default email is
  `info@eye-studio.ru`, overridden by `VITE_CONTACT_EMAIL` at build time.
- Preserve locally bundled Manrope, the centered large eye logo and whitespace.
  The user requested more color and substance on 2026-11-03: use the orange
  accent and peach/lime/blue/lavender project and plan surfaces. Cloud/sky
  backgrounds remain cancelled. The orange full-width capabilities strip with
  repeated English service names was explicitly removed at the user’s request;
  do not reintroduce it. No invented reviews, metrics or customer claims.
- Preserve fixed navigation with a white-to-transparent lower gradient, header
  eye and shrinking hero logo. Mobile brand, account link, menu button and RU/EN
  must fit without wrapping; navigation opens through the mobile menu.
  Verify both languages and scrolled/unscrolled states when changing layout.
- Russian is the default; keep RU/EN content complete and `html.lang` in sync.
  Content lives in `src/App.tsx` and `src/content.ts`; locale is persisted locally.
- Services: turnkey websites; existing frontend/backend maintenance; iOS/Swift,
  Android/Kotlin and React Native; VPS/AWS and GitHub/GitLab CI/CD; design,
  branding/logos/layout; individual developers and small teams for outstaffing.
- Portfolio uses real local screenshots/branding in `public/project-*`:
  WhoIsIt (`whoisit.site`), Watch (`watch.net.ru`), Air Engine (`airengine.tech`).
  Air Engine is a 3D/WebGPU engine, not a generic “balls” project. Do not replace
  actual project visuals with invented mockups or reintroduce cancelled app
  store badge work. Check actual images before claiming their quality.
- Case pages: `/projects/whoisit`, `/projects/watch`, `/projects/airengine`.
  Screenshots were refreshed from live sites on 2026-11-03 and visually checked.
  WhoIsIt now emphasizes friends, video calls and live location, not anonymous
  roulette. Air Engine now presents optics and Ground; its source opening is
  planned, not already complete. Watch is synchronized viewing across devices.
- The contact form requires name, email, phone and message; company is optional.
  It currently composes a `mailto:` draft in the visitor's mail client. There is
  no server submission or delivery confirmation; describe this accurately.
  Unverified sample testimonials were removed during the redesign.

## Client accounts and plans

- `/register`, `/login`, `/account`, `/payment/return` use the same-origin API
  in `src/api.ts`. Customer accounts and sessions persist in SQLite, not browser
  localStorage. `apps/backend/OPERATIONS.md` describes local setup and release.
- The single price catalog is `apps/backend/plans.json`, imported by frontend
  and backend: 95,000 RUB fullstack; 195,000 frontend + backend; 495,000 frontend
  + backend + mobile + DevOps, per month. Describe actual tasks and agreed
  capacity, not unlimited work, invented hours or guarantees. Turnkey projects
  are separately scoped. User clarified these are monthly plans. English prices
  are fixed USD quotes: $995 / $1,995 / $4,995 (`priceUsd` in the catalog), not FX
  conversions. Show them in plans, registration and account selection. Sber
  checkout is RUB-only; disable USD checkout until a USD provider is configured.
  Historical order amounts retain the original currency regardless of locale.
- Order/API/bank amounts are integer kopecks. One verified bank payment adds
  one calendar month exactly once. There are no automatic recurring debits.
- User confirmed no Sber merchant credentials yet. Payments remain disabled
  without explicit `SBER_PAYMENTS_ENABLED` and bank configuration. Account UI
  must accurately show disabled/unknown status. Mock-bank tests are not a live
  bank certification. Do not enable payment collection without merchant setup.
- Cookies are HttpOnly/SameSite, Secure in production. Preserve Origin/custom
  header checks, password/session hashing, order ownership and idempotency.
  Never activate a subscription from a redirect, query parameter or screenshot.

## Working and checking

- Frontend implementation: `src/App.tsx`, `src/content.ts`, `src/api.ts`,
  `src/App.css`, `src/index.css`, `src/main.tsx`. Backend: `apps/backend/server.py`,
  catalog and tests. Prefer targeted edits to historical wholesale rewrites.
- Commands from the repo: `pnpm dev` (Vite configured for 5173), `pnpm build`,
  `pnpm lint`. Dependency changes use the pinned pnpm version in package.json.
- For application edits, run the relevant build/lint checks. For visual changes,
  inspect a rendered browser view at desktop and narrow mobile widths (including
  320px), both languages and header scroll states. A successful build does not
  establish visual correctness. Documentation-only work needs no application build.
- Backend checks: `python3 -m unittest discover -s apps/backend -v`. Use the
  mock bank, never real charges for routine verification. Docker build also
  runs backend tests against the deployed Python version. Validate compose and
  both image builds for infrastructure changes. Keep secrets/runtime DBs ignored.
- Do not restart the user's local preview as a substitute for fixing CSS.
  Check what is serving first. Old transcript ports 4173/4174 and a historical
  Vite `uv_interface_addresses` failure are not current environment facts.
- Keep commit messages free of agent attribution per the user's prior request.
  Report local commit, push, CI success and live verification separately.
  Current authorization determines which release actions to perform.
