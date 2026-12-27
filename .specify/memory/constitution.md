# DAU Quant Club Platform Constitution

## Core Principles

### I. Zero-Cost & Batch-Sustainable Infrastructure (NON-NEGOTIABLE)
Every core runtime dependency MUST operate cleanly on ₹0/month free tiers (**Vercel Hobby**, **Supabase Free**, **Cloudinary Free**, **GitHub Actions**) with no single-point personal account ownership. All cloud services MUST be registered under the official club email and documented in `docs/HANDOVER.md` with automated safeguards against inactivity pauses (e.g., 3-day `/api/health` keep-alive for Supabase) and weekly automated database backups.
*Rationale:* Student-run clubs lose continuity when paid subscriptions expire or accounts live on a graduating senior's personal email.

### II. Zero Hardcoded Content — Admin-First Operability
All public club content—including contests/opportunities, problems, resources, roadmap steps, sessions, event photos, slide PDFs, research articles, team bios, announcements, and homepage/navigation copy (`site_settings`)—MUST be stored in **Supabase PostgreSQL** (with media/PDFs on **Cloudinary**) and editable through `/admin` without modifying source code or triggering manual code deployments.
*Rationale:* Incoming non-coding or busy student coordinators MUST be able to publish sessions, photos, and deadlines immediately.

### III. Security-First Admin & ToS-Compliant Automation
Administrative mutations MUST enforce **Supabase Auth** paired with a server-verified `admin_users` allowlist and strict **Row-Level Security (RLS)** policies (`SELECT` public only on published/active records; writes restricted to authorized admins). Automated Radar discovery MUST use only public ATS APIs (Greenhouse, Lever, Ashby), open-source community feeds, or RSS—never bypassing anti-bot protections or scraping ToS-restricted portals—and MUST enter `pending_review` status requiring explicit human approval before going live.
*Rationale:* Protects the club's credibility and keeps zero-cost infrastructure safe from abuse or spam.

### IV. Full Quant Identity — Math-First & Interactive Craft
The platform MUST represent an all-around Quant Club (**High-Rigor Mathematics, Probability, Computation & Quantitative Finance**) rather than a pure stock-trading site. The UI MUST adhere to the locked **V4 + V6 Dark-Native Hybrid** design system (stepped obsidian surfaces, subtle `52px` blueprint grid, `Inter` + `JetBrains Mono` with `tabular-nums`, server-rendered **KaTeX** mathematics, and interactive **Quant Workbench** tools) with `<MotionConfig reducedMotion="user">` and zero decorative AI/SaaS clutter.
*Rationale:* Authentic mathematical rigor and high-craft interactive tooling establish immediate credibility with DAU students and recruiters.

### V. Pragmatic Verification, Type Safety & Simplicity
All source code MUST pass `tsc --noEmit` (`strict: true`), ESLint, and **Zod** schema validation at API/Server Action boundaries. Unrequested complex subsystems (in-browser Python/C++ code judges, backtesting engines, custom discussion forums) MUST NOT be built. Every public route and critical admin flow MUST pass Playwright smoke checks. Record mobile and desktop Lighthouse results and investigate material regressions in load time, responsiveness, layout stability and accessibility. Scores are diagnostic and do not determine release eligibility.
*Rationale:* A 2–3 person student team succeeds by keeping scope disciplined and contracts strictly typed.

## Technical & Architectural Constraints

- **Stack:** Next.js (App Router) + TypeScript + Tailwind CSS + Framer Motion + shadcn/ui + KaTeX + Shiki, hosted on Vercel.
- **Data & Media:** Supabase (PostgreSQL + Auth + RLS) for structured data and auth; Cloudinary (signed server-side uploads via `/api/admin/cloudinary-sign`) for images and PDFs.
- **Automation:** GitHub Actions for CI/CD, 3-day Supabase keep-alive ping, weekly `pg_dump` backups, and twice-weekly Radar ingestion (`source_hash` deduplication).
- **Accessibility & Performance:** Keyboard-navigable `⌘K` search, photo lightbox, and Hint/Solution accordions; WCAG AA contrast across all dark-native surfaces and tinted module quadrants.

## Development Workflow & Quality Gates

- **Branching & Review:** Direct pushes to `main` are prohibited; all work proceeds via `feat/`, `content/`, or `fix/` branches with ≥ 1 maintainer PR review and green CI (`lint`, `typecheck`, `build`, Playwright smoke tests).
- **Spec-Driven Changes:** Major features MUST have an updated Spec-Kit specification (`spec.md`), design contract (`plan.md` / `data-model.md` / `contracts/`), and task checklist (`tasks.md`) before implementation.

## Governance

This Constitution supersedes ad-hoc architectural decisions across all repositories in DAU Quant Club. Amendments require a documented Pull Request updating `.specify/memory/constitution.md`, a semantic version bump (`MAJOR` for principle removals/redefinitions, `MINOR` for new principles/sections, `PATCH` for clarifications), and verification against `PLAN.md`.

**Version**: 1.1.0 | **Ratified**: 2026-12-11 | **Last Amended**: 2026-12-23
