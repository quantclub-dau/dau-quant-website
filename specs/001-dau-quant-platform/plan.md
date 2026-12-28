# Implementation Plan: DAU Quant Club Platform & Centralized Hub

**Branch**: `001-dau-quant-platform` | **Date**: 2026-12-11 | **Spec**: [spec.md](./spec.md)

**Note**: Generated via Spec-Kit `/speckit-plan` workflow, aligning with `.specify/memory/constitution.md` and `PLAN.md`.

## Summary

Build the centralized DAU Quant Club platform (Dhirubhai Ambani University, Gandhinagar) covering **High-Rigor Mathematics, Probability, Computation & Quantitative Finance**. The platform uses a single full-stack **Next.js (App Router) + TypeScript** codebase deployed on **Vercel Hobby**, **Supabase** (PostgreSQL + Google/Magic-Link Auth + RLS) for zero-hardcoding dynamic content and `/admin` governance, **Cloudinary** for signed photo and slide PDF uploads, and **GitHub Actions** for CI, 3-day Supabase keep-alive, weekly DB backups, and twice-weekly ToS-compliant Radar ingestion. The UI implements the locked **V4 + V6 Dark-Native Hybrid** design system (`#07080B` blueprint grid, stepped obsidian surfaces, `Inter` + `JetBrains Mono`, KaTeX, Framer Motion, and the 3-tab Quant Workbench).

## Technical Context

**Language/Version**: TypeScript 5.x (`strict: true`), Node.js 20+ (Next.js 15 App Router), SQL (PostgreSQL 15+ via Supabase)  
**Primary Dependencies**: `next`, `react`, `tailwindcss`, `framer-motion`, `lucide-react`, `cmdk`, `zod`, `@supabase/ssr`, `@supabase/supabase-js`, `katex`, `rehype-katex`, `remark-math`, `shiki`, `sonner`, Radix UI primitives (`shadcn/ui`)  
**Storage**: Supabase PostgreSQL (11 core tables + RLS) + Cloudinary (photos & PDFs via signed browser uploads)  
**Testing** — TypeScript (`tsc --noEmit`), ESLint, Zod contract validation tests, Playwright E2E smoke tests (`/` workbench, `/radar` filters, `/problems/[slug]` accordions, `/admin` auth guard, `/api/calendar.ics`), Lighthouse performance and accessibility reports
**Target Platform**: Vercel Hobby (serverless Node/Edge SSR + ISR with on-demand `revalidatePath()`), desktop (`1280px–1440px`) and mobile (`360px+`) browsers  
**Project Type**: Full-stack web application + scheduled GitHub Actions ingestion scripts  
**Performance Goals** — LCP < 2.0s on 4G, zero layout shift on KaTeX math rendering and review of material regressions on comparable devices
**Constraints**: ₹0/month recurring cost; zero personal account dependencies; zero hardcoded club copy; automated Radar must never bypass anti-bot protections and must require `/admin` approval (`pending_review`)  
**Scale/Scope**: 2–3 student maintainers; ~100–1,000 campus/student visitors/month; 8 public route groups + protected `/admin` (9 sub-views) + 5 API route handlers

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Pre-Design Check | Post-Design Check |
| :--- | :--- | :--- |
| **I. Zero-Cost & Batch-Sustainable** | PASS — Vercel Hobby, Supabase Free (with 3-day `keepalive.yml`), Cloudinary Free, GitHub Actions (`₹0/mo`). | PASS — `quickstart.md` & `.github/workflows/` codify keep-alive & weekly `pg_dump`. |
| **II. Zero Hardcoded Content** | PASS — All 10 content entities + `site_settings` stored in Supabase and editable in `/admin`. | PASS — `data-model.md` defines `SiteSetting` keys with typed Zod defaults & `/admin/settings`. |
| **III. Security-First & ToS-Safe Automation** | PASS — Supabase Auth + `admin_users` RLS + `pending_review` approval gate. | PASS — `data-model.md` defines `SECURITY DEFINER` `is_club_admin()` function preventing RLS recursion; `CRON_SECRET` protects `/api/cron/ingest-radar`. |
| **IV. Full Quant Identity & Craft** | PASS — Math-first copy, `Stochastic Lab` (`W_t ~ N(0, t)` + `±2σ`), `Order Book`, `Daily Puzzle`, V4+V6 Dark-Native tokens. | PASS — UI contracts preserve `<MotionConfig reducedMotion="user">` and KaTeX SSR. |
| **V. Pragmatic Verification & Simplicity** | PASS — No code judge, no backtesting engine, no custom forum; strict TS + Zod + Playwright. | PASS — Every API/action contract has explicit Zod schema & smoke test coverage. |

## Project Structure

### Documentation (this feature)

```text
specs/001-dau-quant-platform/
├── spec.md              # Feature specification & acceptance criteria
├── checklists/
│   └── requirements.md  # Spec quality validation checklist
├── plan.md              # This file (/speckit-plan output)
├── research.md          # Phase 0 technical decisions & edge-case resolutions
├── data-model.md        # Phase 1 canonical entities, constraints & RLS policies
├── quickstart.md        # Phase 1 runnable validation scenarios
├── contracts/
│   └── api-and-actions.md # Phase 1 HTTP routes & Admin Server Action contracts
└── tasks.md             # Phase 2 output (/speckit-tasks output)
```

### Source Code (repository root)

```text
dau-quant-website/
├── .github/
│   ├── workflows/
│   │   ├── ci.yml                 # Lint, Typecheck, Build, Playwright smoke tests
│   │   ├── keepalive.yml          # 3-day ping to /api/health (Supabase anti-pause)
│   │   ├── backup-db.yml          # Weekly pg_dump snapshot
│   │   └── sync-radar.yml         # Twice-weekly ATS/GitHub/RSS ingestion
│   └── ISSUE_TEMPLATE/
├── docs/
│   ├── CONTRIBUTING.md
│   └── HANDOVER.md
├── supabase/
│   ├── migrations/
│   │   └── 0001_initial_schema.sql
│   └── seed.sql
├── scripts/
│   └── sync-radar.ts
├── src/
│   ├── app/
│   │   ├── (public)/
│   │   │   ├── page.tsx
│   │   │   ├── radar/page.tsx
│   │   │   ├── roadmaps/page.tsx
│   │   │   ├── resources/page.tsx
│   │   │   ├── sessions/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [slug]/page.tsx
│   │   │   ├── problems/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [slug]/page.tsx
│   │   │   ├── research/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [slug]/page.tsx
│   │   │   └── about/page.tsx
│   │   ├── admin/
│   │   │   ├── layout.tsx
│   │   │   ├── login/page.tsx
│   │   │   ├── page.tsx
│   │   │   ├── radar/page.tsx
│   │   │   ├── sessions/page.tsx
│   │   │   ├── problems/page.tsx
│   │   │   ├── resources/page.tsx
│   │   │   ├── roadmaps/page.tsx
│   │   │   ├── research/page.tsx
│   │   │   ├── team/page.tsx
│   │   │   ├── announcements/page.tsx
│   │   │   └── settings/page.tsx
│   │   └── api/
│   │       ├── health/route.ts
│   │       ├── market-quotes/route.ts
│   │       ├── calendar.ics/route.ts
│   │       ├── search/route.ts
│   │       ├── cron/ingest-radar/route.ts
│   │       └── admin/
│   │           ├── cloudinary-sign/route.ts
│   │           └── cloudinary-delete/route.ts
│   ├── components/
│   │   ├── ui/
│   │   ├── layout/
│   │   ├── workbench/
│   │   ├── public/
│   │   └── admin/
│   └── lib/
│       ├── supabase/
│       ├── cloudinary.ts
│       ├── markdown.ts
│       ├── ics.ts
│       └── schemas/
└── tests/
    └── e2e/
        └── smoke.spec.ts
```

**Structure Decision**: Single Next.js App Router repository combining `(public)` SSR/ISR pages, protected `/admin` route group, API route handlers, and `supabase/migrations` + `scripts/` so 2–3 student maintainers share one type-safe codebase and one deployment target.

## Complexity Tracking

No Constitution violations require justification.

## Completion pass
Keep the typography and mathematical figure. Add a small practice toolbar, local-only progress, contextual links and reviewed upcoming activity. Reuse the catalog and Zod definitions for forms, snapshots and search. Add signed media cleanup, protected imports, optional quotes and operator workflows. Verify anonymous access and editor isolation separately.

## Coordinator workflow design
Use an additive SQL migration for verified user roles, draft ownership, scheduling, protected history and access management. Keep the existing editor role and all public URLs. Enforce both at the database boundary and in server actions. Test transitions with an isolated database and a browser fixture. Keep live setup separate. The junior owns one additional reviewed resource and its filter check, outside the critical path.

## Weekly League
Add separate tables with RLS on and no direct grants. Every read and write goes through security-definer functions with an empty search path. Mark answers in SQL so the site server never needs to hold them. Reuse Supabase Google sign-in with its own `/league/callback`, so coordinator sign-in is unchanged. Compute season places in one TypeScript module from the public snapshot. Test the SQL as each role, then run the built site against the same SQL in a browser.

## Coding board
Use a separate private roster and contest store with RLS and a narrow public snapshot RPC. Compute scores in TypeScript from one validated snapshot per round. Use signed Codeforces standings on the server. A protected GitHub Actions POST checks due rounds every 15 minutes. Add tests for authentication, automatic discovery, privacy, time boundaries, resync and score ties.

Resolve validated Codeforces entrants to stable IDs inside the round write. Never reset moderator choices. Reuse the scheduled and manual import path and preserve existing UUID snapshots.
