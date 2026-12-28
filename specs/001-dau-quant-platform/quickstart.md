# Quickstart & End-to-End Validation Guide

**Feature**: `001-dau-quant-platform`

## Prerequisites
- Node.js 20+, `pnpm` (or `npm`)
- Supabase project (apply `supabase/migrations/0001_initial_schema.sql` and `supabase/seed.sql`)
- Cloudinary free account
- `.env.local` populated from `.env.example`

## Local Validation Scenarios

1. **Install & Type/Lint Gate**
   - Run `npm install && npm run typecheck && npm run lint && npm run build`.
   - Expected: Zero TypeScript or ESLint errors; static/ISR build succeeds.

2. **Public Zero-Hardcoding Smoke Check (US1, US4, US5, US6)**
   - Start local server (`npm run dev`).
   - Open `/` → verify telemetry strip, hero copy, `Stochastic Lab` (`↻ Sample Paths`), `Order Book`, and `Daily Puzzle` (`PROB-014` answer check) render and operate without console errors.
   - Open `/roadmaps`, `/resources`, `/sessions`, `/problems`, `/research`, `/about`.

3. **Admin Security & Cloudinary Media Flow (US3)**
   - Visit `/admin` logged out → verify redirect to `/admin/login`.
   - Sign in with an account NOT in `admin_users` → verify access denied.
   - Sign in with an email listed in `admin_users` → upload an image + PDF via Cloudinary uploader, edit `site_settings.hero`, and create a `radar_items` entry.
   - Revisit `/` and `/radar` → verify changes appear immediately without redeploying.

4. **Radar Expiry, Deduplication & `.ics` Feed (US2, US7)**
   - Call `POST /api/cron/ingest-radar` twice with the same payload (`CRON_SECRET` header) → verify second call reports `inserted: 0` and items remain `pending_review` until approved in `/admin/radar`.
   - Request `GET /api/calendar.ics` → verify `text/calendar` MIME type and valid `VCALENDAR` / `VEVENT` blocks.

5. **Automated tests and Lighthouse review**
   - Run `npx playwright test` → all smoke tests in `tests/e2e/smoke.spec.ts` pass.
   - Run mobile and desktop Lighthouse audits against `/` and `/problems`. Record the results alongside the test conditions. Compare with previous runs on the same device and investigate material regressions. There is no minimum score.
