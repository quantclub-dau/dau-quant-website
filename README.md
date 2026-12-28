# Quant Club DAU — Website & Learning Hub

Official platform repository for **Quant Club DAU** — **High-Rigor Mathematics, Probability, Computation & Quantitative Finance** at Dhirubhai Ambani University (formerly DA-IICT), Gandhinagar, India.

> **Status** — The Next.js application runs locally with the team roster, practice bank and study notes. See the [launch guide and work split](docs/launch.md). See [setup and verification](docs/frontend.md) for optional database and media configuration, launch dependencies and tests.
>
> See [PLAN.md](./PLAN.md) for the finalized product, UI/UX, Supabase schema, Cloudinary integration, automation pipeline, and development roadmap.

## Locked Technical Stack
- **Frontend & Backend:** Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui + KaTeX
- **Hosting:** Vercel (`*.vercel.app` initially, `quant.daiict.ac.in` / custom domain later)
- **Database & Auth:** Supabase (PostgreSQL + Google OAuth / Magic Link with `admin_users` allowlist)
- **Media & PDFs:** Cloudinary (Event/Session photos, Team portraits, Blog covers, Slide PDFs)
- **Automation & Ops:** GitHub Actions (ATS/community contest sync, 3-day Supabase keep-alive, weekly DB backup)

## Repository Contents (Current)
- `src/app` — public pages, coordinator tools and API routes
- `src/data/catalog.json` — starter curriculum for offline development and database seeding
- `supabase/` — initial database migration and optional seed data
- `tests/e2e/` — Playwright flows, viewport and accessibility checks
- `PLAN.md` — Master product plan, research benchmarks, UI/UX specs, SQL schema, and 7-phase roadmap
- `.specify/memory/constitution.md` — Spec-Kit project constitution (non-negotiable governance & architectural rules)
- `specs/001-dau-quant-platform/` — Full Spec-Kit specification (`spec.md`), technical plan (`plan.md`), `research.md`, `data-model.md`, API `contracts/`, `quickstart.md`, and 46-task checklist (`tasks.md`)
- `.agents/skills/` — GitHub Spec-Kit skills integrated natively for Google Antigravity (`/speckit-constitution`, `/speckit-specify`, `/speckit-plan`, `/speckit-tasks`, `/speckit-implement`, etc.)
- `docs/CONTRIBUTING.md` — Team workflow, branching rules, and content contribution standards
- `docs/HANDOVER.md` — Batch handover checklist to ensure zero knowledge loss across cohorts
- `.github/ISSUE_TEMPLATE/` — Structured intake templates for contests/opportunities and quant problems
