# DAU Quant Club — Website & Learning Hub

Official platform repository for **DAU Quant Club** — **High-Rigor Mathematics, Probability, Computation & Quantitative Finance** at Dhirubhai Ambani University (formerly DA-IICT), Gandhinagar, India.

> **Status:** Planning & Architecture Locked (Ready for Phase 1)  
> See [PLAN.md](./PLAN.md) for the finalized product, UI/UX, Supabase schema, Cloudinary integration, automation pipeline, and development roadmap.

## Locked Technical Stack
- **Frontend & Backend:** Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui + KaTeX
- **Hosting:** Vercel (`*.vercel.app` initially, `quant.daiict.ac.in` / custom domain later)
- **Database & Auth:** Supabase (PostgreSQL + Google OAuth / Magic Link with `admin_users` allowlist)
- **Media & PDFs:** Cloudinary (Event/Session photos, Team portraits, Blog covers, Slide PDFs)
- **Automation & Ops:** GitHub Actions (ATS/community contest sync, 3-day Supabase keep-alive, weekly DB backup)

## Repository Contents (Current)
- `PLAN.md` — Finalized master plan, Supabase SQL schema, folder architecture, and phased roadmap
- `docs/CONTRIBUTING.md` — Team workflow, branching rules, and content contribution standards
- `docs/HANDOVER.md` — Batch handover checklist to ensure zero knowledge loss across cohorts
- `.github/ISSUE_TEMPLATE/` — Structured intake templates for contests/opportunities and quant problems
