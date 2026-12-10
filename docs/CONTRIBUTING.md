# Contributing Guide — DAU Quant Club Website

## Team Workflow (2–3 Member Founding Cohort)
1. **Never push directly to `main`.** Always create a short-lived branch:
   - `feat/<short-name>` for features
   - `content/<short-name>` for problems, sessions, roadmaps, or radar updates
   - `fix/<short-name>` for bug fixes
   - `docs/<short-name>` for documentation
2. Open a Pull Request targeting `main` and get at least **1 review** from another maintainer before merging.
3. Keep PRs focused and small so Vercel/Cloudflare preview deployments are easy to test.

## Content Standards
- **Contests & Opportunities:** Verify official registration URL, deadline (with timezone, preferably IST/UTC), eligibility (India / Global / Undergrad), and team size before publishing.
- **Problems:** Every problem must include a clear topic tag, difficulty (`easy` | `medium` | `hard`), KaTeX-valid math notation, and a complete step-by-step solution.
- **Sessions:** Link slides and GitHub/Colab notebooks stored under the club's official `DAU-Quant-Club` org or official Drive rather than personal accounts.
