# Research & Technical Decisions: DAU Quant Club Platform

**Feature**: `001-dau-quant-platform` | **Date**: 2026-12-11

## 1. Supabase RLS Recursion Prevention for `admin_users`

- **Decision**: Create a `SECURITY DEFINER` SQL function `public.is_club_admin()` in PostgreSQL that checks `EXISTS (SELECT 1 FROM public.admin_users WHERE LOWER(email) = LOWER(auth.jwt() ->> 'email'))` and reference `public.is_club_admin()` in all table RLS policies.
- **Rationale**: Direct subqueries on `admin_users` inside `admin_users` RLS policies cause infinite recursion in PostgreSQL (`42P17`), and repeating email subqueries across 10 tables is error-prone. A `SECURITY DEFINER` helper executes cleanly and is trivial for future batches to audit.
- **Alternatives considered**: Service-role-only writes bypassing RLS (rejected because defense-in-depth RLS ensures even accidental client calls cannot mutate data).

## 2. Cloudinary Asset Lifecycle & Orphan Cleanup

- **Decision**: Store both `*_url` and `*_public_id` columns on `session_photos`, `sessions` (slides PDF), `resources` (PDF), `blog_posts` (cover), and `team_members` (avatar), and expose `/api/admin/cloudinary-delete` invoked when an admin replaces or removes an asset.
- **Rationale**: Cloudinary Free gives 25 credits/month; leaving orphaned multi-megabyte PDFs and high-res event photos wastes storage and bandwidth over semesters.
- **Alternatives considered**: Upload-only without cleanup (rejected due to storage creep across batches).

## 3. Rolling Deadlines & Expiry Classification (`radar_items`)

- **Decision**: Treat `deadline_at IS NULL` as **Rolling / Open** on `/radar` (displayed under `Active` with a `Rolling` badge), and classify `deadline_at < NOW()` automatically as `Archived` in query filters (with an optional periodic status sync).
- **Rationale**: Many quantitative research fellowships and firm summer internships use rolling review without fixed closing timestamps.
- **Alternatives considered**: Making `deadline_at` `NOT NULL` (rejected because admins would have to invent fake dates).

## 4. Telemetry Bar Resilience & Math-First Default

- **Decision**: Default the top telemetry strip to club-native metrics (`Weekly Puzzle`, `Next Contest Deadline`, `Tracks`, `Next Seminar`) derived from Supabase + `site_settings`, while supporting an optional `telemetry_show_market_quotes` boolean in `site_settings` backed by `/api/market-quotes` (`revalidate: 300`, 2.5s fetch timeout, silent fallback).
- **Rationale**: Keeps the club's identity firmly math-first while retaining IIT-style optional market telemetry without ever blocking SSR or leaking external fetch failures.
- **Alternatives considered**: Blocking homepage SSR on Yahoo Finance API calls (rejected due to rate-limiting/timeout risk).

## 5. Markdown + KaTeX Rendering & Live Admin Preview

- **Decision**: Use `unified` + `remark-parse` + `remark-gfm` + `remark-math` + `rehype-katex` + `rehype-pretty-code` (`shiki`) for server-rendered Problem statements, Hints, Solutions, Roadmap objectives, and Research articles, plus a shared client preview wrapper inside `/admin` editors.
- **Rationale**: Server-rendered KaTeX avoids flash-of-unstyled-LaTeX on public pages, while the client preview lets non-coder leads verify math formulas before clicking Publish.
- **Alternatives considered**: MathJax client-only runtime (rejected due to slower mobile render and CLS).

## 6. On-Demand ISR Revalidation

- **Decision**: Public pages export `revalidate = 300` as a safety net, and every `/admin` Server Action mutation explicitly calls `revalidatePath()` for the affected routes (`/`, `/radar`, `/problems`, `/sessions`, `/roadmaps`, `/resources`, `/research`, `/about`).
- **Rationale**: Combines near-static edge speed and low Supabase query volume with instant visibility after admin edits.
- **Alternatives considered**: `force-dynamic` on every route (rejected because unnecessary DB hits increase latency and egress).
