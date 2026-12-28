# Data Model: DAU Quant Club Platform

**Feature**: `001-dau-quant-platform` | **Canonical Source for Field Constraints**

## Access Control Helper

- **`public.is_club_admin()`**: `BOOLEAN`, `SECURITY DEFINER` — returns `true` iff `auth.uid() IS NOT NULL` and `LOWER(auth.jwt() ->> 'email')` matches a row in `admin_users`.
- **RLS Rule Across All Public Tables**:
  - `SELECT` for `anon`/`authenticated`: allowed only on published/active rows (and `archived` rows for `radar_items`).
  - `ALL` (insert/update/delete/select drafts): allowed iff `public.is_club_admin()`.

---

## Entities & Field Constraints

### 1. `admin_users`
- `id`: `UUID` PK, default `gen_random_uuid()`
- `email`: `TEXT` NOT NULL, UNIQUE, lowercase normalized, valid email format (max 254 chars)
- `full_name`: `TEXT` NOT NULL (1–120 chars)
- `role`: `TEXT` NOT NULL, default `'editor'`, enum `('super_admin', 'editor')`
- `created_at`: `TIMESTAMPTZ` NOT NULL, default `NOW()`

### 2. `site_settings`
- `key`: `TEXT` PK, pattern `^[a-z0-9_]+$` (1–64 chars). Canonical keys:
  - `hero` (`{ kicker, headline_prefix, headline_highlight, cycling_phrases[], description, primary_cta, secondary_cta }`)
  - `telemetry` (`{ show_market_quotes: boolean, seminar_override?: string }`)
  - `marquee_items` (`string[]`)
  - `workbench` (`{ default_tab: 'stoch' | 'book' | 'puzzle', sigma_default: number }`)
  - `about` (`{ vision_md: string, how_to_join_md: string }`)
  - `social_links` (`{ join_url, discord_url, whatsapp_url, github_url, linkedin_url, email }`)
- `value_json`: `JSONB` NOT NULL
- `updated_at`: `TIMESTAMPTZ` NOT NULL, default `NOW()`

### 3. `announcements`
- `id`: `UUID` PK
- `message`: `TEXT` NOT NULL (1–220 chars)
- `link_url`: `TEXT` NULLABLE (valid `http(s)` or `/` path)
- `link_label`: `TEXT` NULLABLE (max 40 chars)
- `is_active`: `BOOLEAN` NOT NULL, default `TRUE`
- `created_at`: `TIMESTAMPTZ` NOT NULL, default `NOW()`

### 4. `radar_items`
- `id`: `UUID` PK
- `slug`: `TEXT` NOT NULL, UNIQUE, `^[a-z0-9-]+$` (max 120 chars)
- `title`: `TEXT` NOT NULL (3–180 chars)
- `organizer`: `TEXT` NOT NULL (2–120 chars)
- `category`: `TEXT` NOT NULL, enum `('competition', 'internship', 'fellowship', 'challenge')`
- `eligibility`: `TEXT` NOT NULL (2–120 chars)
- `team_size`: `TEXT` NULLABLE (max 40 chars, e.g. `'1-4'`, `'Solo'`)
- `location_mode`: `TEXT` NOT NULL, default `'Online'`, enum `('Online', 'On-Campus', 'Hybrid', 'In-Person')`
- `deadline_at`: `TIMESTAMPTZ` NULLABLE (`NULL` represents Rolling)
- `event_start_at`: `TIMESTAMPTZ` NULLABLE
- `official_url`: `TEXT` NOT NULL (valid `https://` or `http://`)
- `summary`: `TEXT` NULLABLE (max 600 chars)
- `tags`: `TEXT[]` NOT NULL, default `'{}'`
- `status`: `TEXT` NOT NULL, default `'pending_review'`, enum `('pending_review', 'active', 'archived', 'rejected')`
- `source_name`: `TEXT` NOT NULL, default `'manual'`
- `source_hash`: `TEXT` NULLABLE, UNIQUE (64-char SHA-256 hex for automated items)
- `created_at`, `updated_at`: `TIMESTAMPTZ` NOT NULL

**State Transitions**:
- Manual create: `'active'` (or `'pending_review'`)
- Automated ingest: `'pending_review'` (never `'active'` directly)
- Admin approve: `'pending_review'` → `'active'`
- Admin reject: `'pending_review'` → `'rejected'` (`source_hash` preserved to block re-ingestion)
- Expiry view: `'active'` with `deadline_at < NOW()` renders under Archived

### 5. `problems`
- `id`: `UUID` PK
- `code`: `TEXT` NOT NULL, UNIQUE, pattern `^PROB-[0-9]{3,}$` (e.g. `PROB-014`)
- `slug`: `TEXT` NOT NULL, UNIQUE, `^[a-z0-9-]+$`
- `title`: `TEXT` NOT NULL (3–180 chars)
- `topic`: `TEXT` NOT NULL, enum `('probability', 'combinatorics', 'stochastic_processes', 'game_theory', 'linear_algebra', 'optimization', 'expected_value', 'mental_math', 'market_making', 'brainteaser')`
- `difficulty`: `TEXT` NOT NULL, enum `('easy', 'medium', 'hard')`
- `role_tags`: `TEXT[]` NOT NULL, default `'{}'`
- `statement_md`: `TEXT` NOT NULL (min 10 chars)
- `hint_md`: `TEXT` NULLABLE
- `solution_md`: `TEXT` NOT NULL (min 10 chars)
- `quick_answer`: `TEXT` NULLABLE (used by Daily Puzzle checker when `is_weekly_pick = TRUE`)
- `source_credit`: `TEXT` NULLABLE (max 120 chars)
- `is_weekly_pick`: `BOOLEAN` NOT NULL, default `FALSE`
- `published`: `BOOLEAN` NOT NULL, default `TRUE`
- `created_at`: `TIMESTAMPTZ` NOT NULL

### 6. `resources`
- `id`: `UUID` PK
- `slug`: `TEXT` NOT NULL, UNIQUE
- `title`: `TEXT` NOT NULL (2–180 chars)
- `author_org`: `TEXT` NULLABLE (max 120 chars)
- `resource_type`: `TEXT` NOT NULL, enum `('book', 'course', 'paper', 'video', 'repo', 'notes')`
- `topic`: `TEXT` NOT NULL (max 60 chars)
- `difficulty`: `TEXT` NOT NULL, enum `('beginner', 'intermediate', 'advanced')`
- `url`: `TEXT` NOT NULL
- `pdf_url`: `TEXT` NULLABLE
- `pdf_public_id`: `TEXT` NULLABLE (Cloudinary asset key)
- `description`: `TEXT` NOT NULL (max 500 chars)
- `is_free`: `BOOLEAN` NOT NULL, default `TRUE`
- `published`: `BOOLEAN` NOT NULL, default `TRUE`
- `created_at`: `TIMESTAMPTZ` NOT NULL

### 7. `roadmap_steps` & `roadmap_step_resources`
- `roadmap_steps`:
  - `id`: `UUID` PK
  - `track`: `TEXT` NOT NULL, enum `('foundations', 'researcher', 'trader', 'developer')`
  - `phase_number`: `INT` NOT NULL (`1..4`)
  - `step_order`: `INT` NOT NULL (`>= 1`)
  - `title`: `TEXT` NOT NULL (3–160 chars)
  - `objectives_md`: `TEXT` NOT NULL
  - UNIQUE `(track, phase_number, step_order)`
- `roadmap_step_resources`:
  - `step_id`: `UUID` FK → `roadmap_steps.id` ON DELETE CASCADE
  - `resource_id`: `UUID` FK → `resources.id` ON DELETE CASCADE
  - PK `(step_id, resource_id)`

### 8. `sessions` & `session_photos`
- `sessions`:
  - `id`: `UUID` PK
  - `slug`: `TEXT` NOT NULL, UNIQUE
  - `title`: `TEXT` NOT NULL (3–180 chars)
  - `semester`: `TEXT` NOT NULL (e.g. `'2026-Spring'`)
  - `session_type`: `TEXT` NOT NULL, enum `('workshop', 'guest_talk', 'competition', 'reading_group')`
  - `held_at`: `TIMESTAMPTZ` NOT NULL
  - `venue`: `TEXT` NULLABLE (max 120 chars)
  - `speakers`: `TEXT[]` NOT NULL, default `'{}'`
  - `summary_md`: `TEXT` NOT NULL
  - `slides_pdf_url`, `slides_pdf_public_id`: `TEXT` NULLABLE
  - `notebook_url`, `recording_url`, `rsvp_url`: `TEXT` NULLABLE
  - `is_upcoming`: `BOOLEAN` NOT NULL, default `FALSE`
  - `published`: `BOOLEAN` NOT NULL, default `TRUE`
  - `created_at`: `TIMESTAMPTZ` NOT NULL
- `session_photos`:
  - `id`: `UUID` PK
  - `session_id`: `UUID` NOT NULL FK → `sessions.id` ON DELETE CASCADE
  - `image_url`: `TEXT` NOT NULL
  - `public_id`: `TEXT` NOT NULL
  - `caption`: `TEXT` NULLABLE (max 200 chars)
  - `display_order`: `INT` NOT NULL, default `0`
  - `created_at`: `TIMESTAMPTZ` NOT NULL

### 9. `blog_posts`
- `id`: `UUID` PK
- `slug`: `TEXT` NOT NULL, UNIQUE
- `title`: `TEXT` NOT NULL (3–180 chars)
- `excerpt`: `TEXT` NOT NULL (10–320 chars)
- `content_md`: `TEXT` NOT NULL
- `cover_image_url`, `cover_public_id`: `TEXT` NULLABLE
- `category`: `TEXT` NOT NULL, enum `('concept', 'paper_review', 'project', 'club_update')`
- `authors`: `TEXT[]` NOT NULL (min 1)
- `tags`: `TEXT[]` NOT NULL, default `'{}'`
- `published`: `BOOLEAN` NOT NULL, default `FALSE`
- `published_at`: `TIMESTAMPTZ` NULLABLE
- `created_at`, `updated_at`: `TIMESTAMPTZ` NOT NULL

### 10. `team_members`
- `id`: `UUID` PK
- `name`: `TEXT` NOT NULL (2–120 chars)
- `role_title`: `TEXT` NOT NULL (2–120 chars)
- `cohort`: `TEXT` NOT NULL, enum `('founding', 'current_core', 'faculty_mentor', 'alumni')`
- `batch_year`: `TEXT` NULLABLE (max 20 chars)
- `avatar_url`, `avatar_public_id`: `TEXT` NULLABLE
- `github_url`, `linkedin_url`: `TEXT` NULLABLE
- `display_order`: `INT` NOT NULL, default `100`

## Weekly League
- `quant_members`: one row per Auth user with a public name and a hidden switch. The email stays in `auth.users`.
- `quant_rounds`: slug, type (`weekly` or `final`), title, season, opening and closing times, publication and the final's room code.
- `quant_questions`: position, topic, type, points, statement, options, answer, tolerance, versions and solution.
- `quant_entries`: who opened a round, when, and whether they were ranked at that moment.
- `quant_attempts`: each submitted answer with its attempt number, result, optional confidence and time.
- `quant_code_tries`: counts room code guesses.

No API role can read these tables. `quant_home` and `quant_round` serve visitors. `quant_me`, `quant_join`, `quant_enter` and `quant_submit` serve a signed-in student. `quant_admin`, `quant_save`, `quant_remove`, `quant_moderate` and `quant_report` check for a publishing coordinator first.

## Coding board
league_players stores unique case-insensitive handles, optional public names and eligibility. league_rounds stores the contest ID, canonical URL, season, title, IST week derived from start, end, publication switches, editorial and a single replaceable snapshot of official solo results. league_snapshot exposes published results for enabled participants only and delays editorials until the round ends. league_gate serializes upstream requests across workers.

The transient cf_entries input is consumed by a write trigger, never stored. league_aliases maps retired handles to the canonical player so later syncs can reproduce historical results. Merging overlapping results keeps the fastest solve.
