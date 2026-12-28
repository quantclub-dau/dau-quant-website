---
description: "Dependency-ordered task list for DAU Quant Club Platform"
---

# Tasks: DAU Quant Club Platform & Centralized Hub

**Input**: Design documents from `specs/001-dau-quant-platform/`  
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/api-and-actions.md`, `quickstart.md`, `.specify/memory/constitution.md`

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Maps task to User Story (`US1`–`US7`) from `spec.md`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Initialize Next.js codebase, tooling, and environment templates for the 2–3 person team

- [ ] T001 Initialize Next.js 15 (App Router, TypeScript strict, Tailwind CSS) project at repository root (`package.json`, `tsconfig.json`, `next.config.ts`)
- [ ] T002 [P] Install core dependencies (`@supabase/ssr`, `@supabase/supabase-js`, `framer-motion`, `lucide-react`, `cmdk`, `zod`, `katex`, `rehype-katex`, `remark-math`, `remark-gfm`, `remark-parse`, `rehype-pretty-code`, `shiki`, `unified`, `sonner`, Radix primitives) in `package.json`
- [ ] T003 [P] Configure ESLint, Prettier, Playwright, and `typecheck` scripts in `package.json` and `.eslintrc.json`
- [ ] T004 [P] Create `.env.example` documenting `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, and `CRON_SECRET`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core database schema, RLS security, Zod validation, math rendering, and dark-native shell required before any user story

**⚠️ CRITICAL**: Complete Phase 2 before parallelizing user stories across the team

- [ ] T005 Create `supabase/migrations/0001_initial_schema.sql` implementing `is_club_admin()`, all 10 entities + RLS policies per `data-model.md` (`AdminUser.role`, `SiteSetting.key`, `Announcement.message`, `RadarItem.status`, `Problem.code`, `Resource.resource_type`, `RoadmapStep.track`, `Session.session_type`, `SessionPhoto.public_id`, `BlogPost.category`, `TeamMember.cohort`)
- [ ] T006 [P] Create `supabase/seed.sql` with initial `site_settings` defaults (`hero`, `telemetry`, `marquee_items`, `workbench`, `about`, `social_links`) and sample Semester 1 seed records
- [ ] T007 [P] Implement Supabase browser, server, and middleware auth clients plus `requireClubAdmin()` guard in `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`, `src/lib/supabase/middleware.ts`, and `src/lib/supabase/admin-guard.ts`
- [ ] T008 [P] Implement Zod validation schemas matching `data-model.md` constraints in `src/lib/schemas/` (`radar.ts`, `problem.ts`, `resource.ts`, `roadmap.ts`, `session.ts`, `blog.ts`, `team.ts`, `settings.ts`)
- [ ] T009 [P] Implement server-side Markdown + KaTeX + Shiki rendering pipeline in `src/lib/markdown.ts`
- [ ] T010 [P] Implement Cloudinary signature and deletion helpers in `src/lib/cloudinary.ts`
- [ ] T011 Configure V4+V6 Dark-Native Hybrid theme tokens (`#07080B`, `#0D1016`, `#171C26`, `52px` blueprint grid, `Inter` + `JetBrains Mono`, Light/Dark toggle, `<MotionConfig reducedMotion="user">`) in `src/app/globals.css` and `src/app/layout.tsx`
- [ ] T012 [P] Implement `GET /api/health` keep-alive endpoint per `contracts/api-and-actions.md` in `src/app/api/health/route.ts`

**Checkpoint**: Database schema, auth guards, math pipeline, and dark-native layout shell ready — user stories can now run in parallel

---

## Phase 3: User Story 1 — Math-First Homepage & Interactive Quant Workbench (Priority: P1) 🎯 MVP

**Goal**: Deliver the math-first landing page with dynamic club data, live telemetry, and interactive 3-tab Quant Workbench

**Independent Test**: Load `/` unauthenticated; verify live DB counts, editable `site_settings` copy, and all 3 Quant Workbench tabs (`Stochastic Lab`, `Order Book`, `Daily Puzzle`) operate with zero console errors

- [ ] T013 [P] [US1] Implement `GET /api/market-quotes` with 2.5s timeout and graceful fallback per `contracts/api-and-actions.md` in `src/app/api/market-quotes/route.ts`
- [ ] T014 [P] [US1] Build `TelemetryBar` and sticky blurred `Navbar` (with active announcement banner from `Announcement.is_active`) in `src/components/layout/TelemetryBar.tsx` and `src/components/layout/Navbar.tsx`
- [ ] T015 [P] [US1] Build `StochasticLab` (`W_t ~ N(0, t)` canvas with `±2σ` envelope and `↻ Sample Paths`), `OrderBook` depth ladder, and `DailyPuzzle` (`Problem.quick_answer` checker) inside `src/components/workbench/`
- [ ] T016 [US1] Build `QuantWorkbench` tabbed shell connecting `StochasticLab`, `OrderBook`, and `DailyPuzzle` in `src/components/workbench/QuantWorkbench.tsx` (depends on T015)
- [ ] T017 [P] [US1] Build `MarqueeRibbon` and tinted `2×2` `CheckerboardGrid` (`01/Radar`, `02/Roadmaps`, `03/Sessions`, `04/Problems`) in `src/components/public/MarqueeRibbon.tsx` and `src/components/public/CheckerboardGrid.tsx`
- [ ] T018 [US1] Assemble Homepage in `src/app/(public)/page.tsx` reading `site_settings` (`SiteSetting.key`), `announcements`, live DB metrics (`04` tracks, problem count, active contests, sessions), and `problems.is_weekly_pick`

**Checkpoint**: User Story 1 independently functional and deployable as visual MVP

---

## Phase 4: User Story 2 — Contests & Opportunities Radar & `.ics` Calendar (Priority: P1)

**Goal**: Enable filtering of math/quant competitions, datathons, trading challenges, fellowships & internships with rolling/expiry support and `.ics` calendar export

**Independent Test**: Filter `/radar` by `RadarItem.category`, eligibility, and active/archived status; download `.ics` from `/api/calendar.ics`

- [ ] T019 [P] [US2] Implement iCalendar generator (`VCALENDAR`/`VEVENT`) in `src/lib/ics.ts` and `GET /api/calendar.ics` in `src/app/api/calendar.ics/route.ts` per `contracts/api-and-actions.md`
- [ ] T020 [P] [US2] Build `RadarFilters`, `DeadlineBadge` (`<= 3d` urgency + `Rolling` handling for `RadarItem.deadline_at IS NULL`), and calendar export popover in `src/components/public/RadarTable.tsx`
- [ ] T021 [US2] Implement `/radar` page (`src/app/(public)/radar/page.tsx`) querying `radar_items` where `RadarItem.status IN ('active', 'archived')` and separating expired entries automatically

**Checkpoint**: Students can browse live competitions/internships and subscribe via `.ics`

---

## Phase 5: User Story 3 — Zero-Hardcoding `/admin` CMS & Cloudinary Media Pipeline (Priority: P1)

**Goal**: Give authorized club leads complete control over every content table, Cloudinary photo/PDF upload, site settings, and automated Radar approvals without editing code

**Independent Test**: Verify unauthorized access redirects to `/admin/login`; sign in with `AdminUser` email, upload an image + PDF, update `site_settings`, approve a `pending_review` item, and verify instant public reflection via `revalidatePath()`

- [ ] T022 [P] [US3] Implement `POST /api/admin/cloudinary-sign` and `POST /api/admin/cloudinary-delete` per `contracts/api-and-actions.md` in `src/app/api/admin/cloudinary-sign/route.ts` and `src/app/api/admin/cloudinary-delete/route.ts`
- [ ] T023 [P] [US3] Build `/admin/login` (Google OAuth / Magic Link) and protected `/admin/layout.tsx` sidebar navigation in `src/app/admin/login/page.tsx` and `src/app/admin/layout.tsx`
- [ ] T024 [P] [US3] Build reusable `CloudinaryUploader` (images + PDFs with orphan delete trigger) and `MarkdownKaTeXEditor` (with live KaTeX preview) in `src/components/admin/`
- [ ] T025 [US3] Build `/admin` overview dashboard (Pending Review badge, counts) in `src/app/admin/page.tsx`
- [ ] T026 [P] [US3] Implement Server Actions (`src/app/admin/radar/actions.ts`) and `/admin/radar/page.tsx` with Pending Review Approve/Reject workflow (`RadarItem.status`) and `revalidatePath('/radar')`
- [ ] T027 [P] [US3] Implement Server Actions and CRUD views for Sessions + multi-photo gallery (`Session.slides_pdf_public_id`, `SessionPhoto.public_id`) in `src/app/admin/sessions/`
- [ ] T028 [P] [US3] Implement Server Actions and CRUD views for Problems (`Problem.code`, `Problem.is_weekly_pick`, `Problem.quick_answer`) in `src/app/admin/problems/`
- [ ] T029 [P] [US3] Implement Server Actions and CRUD views for Resources (`Resource.pdf_public_id`) and Roadmaps (`RoadmapStep.track`) in `src/app/admin/resources/` and `src/app/admin/roadmaps/`
- [ ] T030 [P] [US3] Implement Server Actions and CRUD views for Research Articles (`BlogPost.published`), Team (`TeamMember.cohort`), Announcements, and Site Settings (`SiteSetting.key`) in `src/app/admin/research/`, `src/app/admin/team/`, `src/app/admin/announcements/`, and `src/app/admin/settings/`

**Checkpoint**: 100% of public content and media is admin-editable with zero hardcoded club data

---

## Phase 6: User Story 4 — Role-Based Learning Roadmaps & Resource Library (Priority: P2)

**Goal**: Provide structured `Math Core`, `Quant Researcher`, `Quant Trader`, and `Quant Developer` paths connected directly to the filterable Resource Library

**Independent Test**: Switch all 4 tracks on `/roadmaps` (`RoadmapStep.track`) and filter `/resources` by topic, `Resource.resource_type`, and `Resource.difficulty`

- [ ] T031 [P] [US4] Build `RoadmapStepper` and `RoleSkillMatrix` components in `src/components/public/RoadmapStepper.tsx`
- [ ] T032 [US4] Implement `/roadmaps` (`src/app/(public)/roadmaps/page.tsx`) joining `roadmap_steps`, `roadmap_step_resources`, and `resources`
- [ ] T033 [P] [US4] Implement `/resources` (`src/app/(public)/resources/page.tsx`) with multi-facet client/URL filtering (`resource_type`, `topic`, `difficulty`, `is_free`)

---

## Phase 7: User Story 5 — Quant & Math Problem Bank (Priority: P2)

**Goal**: Enable topic/difficulty filtering and KaTeX problem practice with collapsed Hint and Solution accordions

**Independent Test**: Filter `/problems` by `Problem.topic` and `Problem.difficulty`, open `/problems/[slug]`, verify Hint & Solution start collapsed and render KaTeX cleanly

- [ ] T034 [P] [US5] Implement `/problems` index with topic, difficulty, and role-tag filters in `src/app/(public)/problems/page.tsx`
- [ ] T035 [US5] Implement `/problems/[slug]` detail page with KaTeX rendering, collapsible Hint/Solution accordions, and Copy LaTeX action in `src/app/(public)/problems/[slug]/page.tsx`

---

## Phase 8: User Story 6 — Session Archives, Event Galleries & Research Articles (Priority: P2)

**Goal**: Showcase upcoming events, past semester session materials (PDFs, notebooks, recordings, Cloudinary photo lightboxes), and published research articles

**Independent Test**: Open `/sessions/[slug]` to verify PDF viewer and keyboard photo lightbox (`←`/`→`/`Esc`); verify unpublished `BlogPost.published = false` drafts return 404 on `/research/[slug]`

- [ ] T036 [P] [US6] Build `PhotoLightbox` (keyboard-accessible Cloudinary gallery) and embedded PDF slide viewer in `src/components/public/PhotoLightbox.tsx` and `src/components/public/PdfSlideViewer.tsx`
- [ ] T037 [US6] Implement `/sessions` (upcoming + semester-grouped archive) and `/sessions/[slug]` in `src/app/(public)/sessions/page.tsx` and `src/app/(public)/sessions/[slug]/page.tsx`
- [ ] T038 [P] [US6] Implement `/research` and `/research/[slug]` with reading progress bar, KaTeX + Shiki rendering, and `BlogPost.published = TRUE` filtering in `src/app/(public)/research/page.tsx` and `src/app/(public)/research/[slug]/page.tsx`

---

## Phase 9: User Story 7 — Automated Radar Discovery, `⌘K` Search & About Page (Priority: P3)

**Goal**: Automate safe ATS/community contest discovery into `/admin` Review Queue, enable global `⌘K` search, and deliver the `/about` page

**Independent Test**: Run `sync-radar.ts` twice against mock/public feeds to confirm `RadarItem.source_hash` deduplication; press `Cmd+K` on `/` to search across all 5 content domains

- [ ] T039 [P] [US7] Implement `POST /api/cron/ingest-radar` (`CRON_SECRET` auth + `ON CONFLICT (source_hash) DO NOTHING`) in `src/app/api/cron/ingest-radar/route.ts`
- [ ] T040 [US7] Implement `scripts/sync-radar.ts` (Greenhouse/Lever/Ashby JSON + open-source quant lists + Kaggle RSS) and `.github/workflows/sync-radar.yml` (depends on T039)
- [ ] T041 [P] [US7] Implement `GET /api/search` (`contracts/api-and-actions.md`) and `CommandSearch` (`⌘K` `cmdk` dialog) in `src/app/api/search/route.ts` and `src/components/layout/CommandSearch.tsx`
- [ ] T042 [P] [US7] Implement `/about` page rendering `site_settings.about` and `team_members` grouped by `TeamMember.cohort` in `src/app/(public)/about/page.tsx`

---

## Phase 10: Polish, Automation Ops & Verification

**Purpose**: Ensure ₹0/month reliability, SEO, automated smoke tests, and handover readiness

- [ ] T043 [P] Add `.github/workflows/ci.yml` (`lint`, `typecheck`, `build`, Playwright), `.github/workflows/keepalive.yml` (3-day `/api/health` ping), and `.github/workflows/backup-db.yml` (weekly `pg_dump`)
- [ ] T044 [P] Add dynamic `src/app/sitemap.ts`, `src/app/robots.ts`, and OpenGraph metadata across public routes
- [ ] T045 Create Playwright E2E smoke suite verifying `/`, `/radar`, `/problems/[slug]`, `/admin` auth guard, and `/api/calendar.ics` in `tests/e2e/smoke.spec.ts`
- [ ] T046 Run `specs/001-dau-quant-platform/quickstart.md` validation scenarios and review desktop and mobile Lighthouse performance and accessibility reports

---

## Dependencies & Execution Order

- **Phase 1 → Phase 2**: Blocking foundation (`T001`–`T012`). Once Phase 2 passes, a 3-person team works in parallel:
  - **Lead (Backend/Infra)**: `T013`, `T019`, `T022`, `T023`, `T026`, `T039`, `T043`
  - **Member 2 (Frontend/UI)**: `T014`–`T018`, `T020`–`T021`, `T031`–`T038`, `T041`–`T042`
  - **Member 3 (Admin/Content/Automation)**: `T024`–`T025`, `T027`–`T030`, `T040`, `T045`, content seeding
- **MVP Checkpoint**: Phase 1 + Phase 2 + Phase 3 (`US1`) + Phase 4 (`US2`) + Phase 5 (`US3`) form the core usable club platform; Phases 6–9 add educational depth and automation cleanly on top.

## Completion pass
- [x] Expand exercises and study notes, test progress, answers and navigation.
- [x] Complete editor settings, calendar inputs, media and session handling.
- [x] Verify import guard, review queue, provider fallback, SEO and operations configuration locally.
- [x] Run lint, typecheck, production build, browser and database tests. Document remaining live checks.
- [ ] Verify club-owned Supabase, Cloudinary and hosting, real session assets, scheduled imports and backup restoration in staging.

## Coordinator workflow pass
- [x] Implement verified roles, membership controls, ownership, submission review, post scheduling and recovery.
- [x] Build coordinator overview, gallery batch uploads, role comparison, published counts and code formatting.
- [x] Verify editor journeys, migration permissions, public production routes, handoff and junior starter task.

## Quant League
- [x] Add the public leaderboard, score breakdown, history, rules and contest links.
- [x] Add coordinator controls, database isolation and authenticated scheduled sync.
- [x] Verify local data, admin, responsive browser and regression tests.
- [x] Replace registration with automatic import, moderation and a responsive podium. Verify new entrants, privacy, ties and re-syncs.
- [ ] Verify a real club contest with club credentials in staging.

## Interface refresh
- [x] Add topic figures, the branching roadmap, the interactive surface, theory comparison and the problem workspace.
- [x] Rebuild the coordinator area with grouped navigation, status filters, live previews and unsaved-change warnings.
- [x] Run browser, accessibility, editor and data tests in both themes from 320px to 1440px.
- [ ] Check coordinator sign-in and one real edit on the deployed preview.

## Coordinator area for occasional users
- [x] Shorten the menu, keep related pages as tabs and start from tasks.
- [x] Show visibility in words and put Publish beside Save in every form.
- [x] Rebuild the round editor with a checklist, closed questions and option rows.
- [x] Cover publishing, withdrawing, Back and row clicks in the editor suite.

## Public journeys
- [x] Put the League round and weekly problem together on the homepage.
- [x] Order the problem page by how students solve, and lead on after a correct answer.
- [x] Explain the League to newcomers before the standings.
- [x] Keep the menu on missing pages and drop the repeated roadmap on phones.

## Weekly League
- [x] Add the League tables, functions and role tests.
- [x] Add student sign-in, the round workspace, season paths, standings and solutions.
- [x] Add the coordinator round editor, question import, results and player controls.
- [x] Move the Codeforces standings to a coding board that stays hidden until a coordinator turns it on.
- [x] Add the two-minute drill.
- [x] Test the full journey with fictional students in both themes, by keyboard and by touch.
- [x] Apply migration 0005 and add the League callback to the hosted project.
- [x] Allow one to twelve questions in a round, added at any time until it closes.
- [ ] Apply migration 0006 to the hosted project.
- [ ] Check a real `@dau.ac.in` sign-in and one private trial round before announcing the League.
