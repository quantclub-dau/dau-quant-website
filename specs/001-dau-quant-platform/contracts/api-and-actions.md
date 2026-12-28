# API & Server Action Contracts: DAU Quant Club Platform

**Feature**: `001-dau-quant-platform`

## 1. Public HTTP Endpoints

### `GET /api/health`
- **Purpose**: Supabase anti-pause keep-alive & uptime check.
- **Query**: Executes lightweight `SELECT 1` / `count(*)` against `site_settings`.
- **Response `200`**: `{ ok: true, db: "connected", timestamp: ISO8601 }`
- **Response `503`**: `{ ok: false, error: "db_unreachable" }`

### `GET /api/calendar.ics`
- **Purpose**: Subscribable iCalendar feed (`text/calendar; charset=utf-8`).
- **Query**: Active `radar_items` (`deadline_at IS NOT NULL AND deadline_at >= NOW() - INTERVAL '7 days'`) + upcoming `sessions`. Optional query param `?id=<uuid>&type=radar|session` returns a single-event `.ics` download.
- **Headers**: `Content-Type: text/calendar; charset=utf-8`, `Cache-Control: public, s-maxage=300`.

### `GET /api/market-quotes`
- **Purpose**: Optional cached NSE/India VIX/USD-INR quotes when `site_settings.telemetry.show_market_quotes` is enabled.
- **Response `200`**: `{ quotes: Array<{ symbol, name, price, changePct }>, fallback: boolean }` (never throws 500; returns `fallback: true, quotes: []` on upstream failure).

### `GET /api/search?q=<query>`
- **Purpose**: Backing endpoint for `⌘K` global Command Palette (or preloaded index for small datasets).
- **Response `200`**: `{ results: Array<{ type: 'radar' | 'problem' | 'resource' | 'session' | 'research', title, subtitle, href }> }` (strictly published/active rows only; max 25 results).

---

## 2. Automation & Admin HTTP Endpoints

### `POST /api/cron/ingest-radar`
- **Auth**: Header `Authorization: Bearer <CRON_SECRET>` (constant-time check; `401` otherwise).
- **Body (Zod validated)**: `{ items: Array<{ title, organizer, category, eligibility, team_size?, location_mode?, deadline_at?, event_start_at?, official_url, summary?, tags?, source_name, source_hash }> }`
- **Behavior**: Inserts with `status = 'pending_review'` and `ON CONFLICT (source_hash) DO NOTHING`.
- **Response `200`**: `{ inserted: number, skipped_duplicates: number }`

### `POST /api/admin/cloudinary-sign`
- **Auth**: Verified Supabase session + `is_club_admin()` check (`401`/`403` otherwise).
- **Body**: `{ folder: 'dau-quant/sessions' | 'dau-quant/pdfs' | 'dau-quant/blog' | 'dau-quant/team', resource_type: 'image' | 'raw' | 'auto' }`
- **Response `200`**: `{ signature, timestamp, cloudName, apiKey, folder, resource_type }`

### `POST /api/admin/cloudinary-delete`
- **Auth**: Verified Supabase session + `is_club_admin()` check.
- **Body**: `{ public_id: string, resource_type: 'image' | 'raw' }`
- **Response `200`**: `{ deleted: boolean }`

---

## 3. Admin Server Actions (`src/app/admin/*/actions.ts`)

Every Server Action MUST:
1. Call `requireClubAdmin()` (verifies authenticated user in `admin_users`; throws/redirects on failure).
2. Parse input with the entity's **Zod schema** from `src/lib/schemas/`.
3. Execute mutation via Supabase server client (enforced by RLS).
4. Call `revalidatePath()` on impacted public and admin paths.
5. Return `{ ok: true, data }` or `{ ok: false, error: string }` (compatible with `sonner` toast feedback).

## Weekly League
Rejected requests return `{ "error": "..." }` with a message for the person. A caller without the required role gets database error `42501`.

| Function | Caller | Result |
| --- | --- | --- |
| `quant_home()` | Anyone | Published rounds, public names, and scores for closed rounds |
| `quant_round(round_slug)` | Anyone | Questions once the round has closed, or once the signed-in student has opened it |
| `quant_me()` | Signed in | Eligibility, public name, own rounds and own confidence record |
| `quant_join(public_name)` | Eligible | Creates or renames the player |
| `quant_enter(round_slug, room_code)` | Eligible | Opens a round. A final needs its code |
| `quant_submit(question, given, sure)` | Entered | Marks one attempt and returns the points earned |
| `quant_admin()`, `quant_save(doc)`, `quant_remove(target)`, `quant_moderate(target, public_name, conceal)`, `quant_report(target)` | Publishing coordinator | Manage rounds and players, and review attempts |

`GET /league/callback` completes student sign-in and signs out any account that is not eligible.
