# DAU Quant Club — Technical Infrastructure, Product & Engineering Master Plan

**Organization:** DAU Quant Club, Dhirubhai Ambani University (formerly DA-IICT), Gandhinagar, India  
**Stage:** Post-Semester 1 (Founding Cohort)  
**Build Team:** 2–3 Students (1 Team Lead + 1–2 Developers/Content Leads)  
**Budget Target:** ₹0/month recurring infrastructure cost (optional ~₹850–₹1,200/year only if purchasing a custom domain)

---

## Executive Summary & Critical Reality Check

Before writing a single line of code, it is worth stepping back as a founding product manager and software engineer to stress-test your initial 11-module vision against three realities of a 1-semester-old university club:

1. **The "Empty Shell" Trap:** Launching 11 sections on Day 1—when you only have 1 semester of sessions, 1–2 draft blog posts, and a handful of team bios—makes the club look inactive. A tight 5-module platform packed with high-signal, curated content signals far more credibility than a sprawling portal with "Coming Soon" placeholders.
2. **The Maintenance Cliff:** A 2–3 person team can build a complex custom admin panel, auth system, and database today—and then abandon maintaining it during end-semester exams, internships, or graduation. **Sustainability across batches is a design constraint, not an afterthought.**
3. **Static Brochure vs. Recurring Utility:** Most college club websites die after orientation because nothing changes on them. Students only return regularly for **time-sensitive triggers** (competition/internship deadlines, weekly probability puzzles) and **post-session artifacts** (slides, notebooks, problem sets right after a club meetup).

### Core Strategic Recommendations
- **Establish Club Operating Infrastructure First (Week 0):** Before coding the website, set up the GitHub Organization, official role-based email, university subdomain (`quant.daiict.ac.in`), shared Google Drive, and Discord/WhatsApp channels.
- **Consolidate 11 Modules into 6 High-Impact V1 Modules:** Merge overlapping concepts—for example, unify **Learning Roadmaps + Resource Library** into one structured curriculum engine, and unify **Contests + Opportunities** into a single filterable deadline radar. Defer **Blogs & Research** until you have at least 3 peer-reviewed student articles ready to publish.
- **Choose Boring, Zero-Cost, Handover-Proof Tech:** **Next.js (App Router) + TypeScript + Tailwind CSS + KaTeX** hosted on **Vercel Hobby** (or **Cloudflare Pages**), paired with either **Keystatic (Git-based CMS)** for zero-database simplicity or **Neon Serverless Postgres + Drizzle ORM** if your team wants SQL-backed instant edits and automated ingestion queues.

---

## 1. Research & Competitive Benchmarking

### 1.1 Indian University Quant & Finance Clubs

| Club / Institution | Reference Links | What They Do Well | What Is Realistic vs. Unrealistic for DAU Now |
| :--- | :--- | :--- | :--- |
| **IIT Bombay — Quant Club / Finance Club** | [quant.tech-iitb.org](https://quant.tech-iitb.org), [UGAC Finance Club](https://ugac.gymkhana.iitb.ac.in/Finance-Club/) | Structured beginner bootcamps (*Quant101*), *Summer of Tech* learning modules, firm-led sessions (e.g., Citadel Securities), and participation in IICPC Global QuantFest. | **Adopt:** Structured seasonal bootcamps (*Quant101* equivalent) and clean module indexing.<br>**Defer:** Direct HFT firm recruitment pipelines until your club builds competition track records. |
| **IIT Kharagpur — Quant Club** | [quantclubiitkgp.com](https://www.quantclubiitkgp.com), GitHub: `Quant-Club-IIT-Kharagpur` / `quantclub-iitkgp` | Strong beginner onboarding (*Summer of Quant*), open-source strategy notebooks (pairs trading, options), and publishing research articles on Medium. | **Adopt:** Hosting Jupyter notebooks on GitHub and cross-posting long-form articles on Medium/Substack initially rather than over-engineering a custom blog CMS. |
| **IIT Guwahati — Finance & Economics Club (FEC)** | [finnecoiitg.github.io](https://finnecoiitg.github.io/), GitHub: `finnecoiitg` | Cleanly segments into **FEC Quant**, **FEC Capital**, and **FEC De-Fi**, with open-source derivative modeling and options courses on GitHub Pages. | **Adopt:** Keeping open-source educational repositories cleanly separated from the main static/SSR club website. |
| **IIT Kanpur (FAC), IIT Roorkee (Finance Club), IIT Delhi (CAIC)** | [FAC GitHub](https://github.com/Finance-and-Analytics-Club-FAC-IITK), [fincweb.github.io](https://fincweb.github.io/), [caic.iitd.ac.in](https://caic.iitd.ac.in) | Flagship campus competitions (*R-Street Quant Challenge* at IITR, *Tryst Quant Trading Challenge* at IITD) and lightweight GitHub Pages sites. | **Adopt:** Running one signature campus quant/trading challenge per year to anchor your homepage.<br>**Defer:** Multi-track portfolio funds until governance is mature. |
| **BITS Pilani — Quant Club** | [bitsquant.org](https://bitsquant.org), [Substack (@quantclubbp)](https://substack.com/@quantclubbp) | Bridges academics and quant recruiting via *"How To Quant"* panels and a dedicated Substack for strategy breakdowns. | **Adopt:** Publishing research/breakdowns on Substack or MDX only when content cadence is steady. |
| **DAU / DA-IICT Campus Precedent** | [DA-IICT Student Clubs](https://www.daiict.ac.in/dean-students#tab-3), [AI Club DAU (`ai.daiict.ac.in`)](https://ai.daiict.ac.in/) | Active technical clubs at DAU already use official `*.daiict.ac.in` subdomains backed by modern serverless hosts (e.g., Vercel). | **Adopt Immediately:** Request `quant.daiict.ac.in` (or `quant.dau.ac.in`) through the Dean (Students) / IT office—₹0 cost and instant institutional credibility. |

### 1.2 International University Quant Clubs

| Club | Reference Links | Key Patterns Worth Borrowing |
| :--- | :--- | :--- |
| **Traders@MIT** | [traders.mit.edu](https://traders.mit.edu/) | Positions the club around one premier intercollegiate trading competition + minimalist, high-trust branding. |
| **Traders at Berkeley** | [traders.studentorg.berkeley.edu](https://traders.studentorg.berkeley.edu/) | Runs the **Quantitative Finance DeCal**—a semester-long structured syllabus with slides and readings. Directly validates our **Roadmap + Session Archive** approach. |
| **UChicago — TDG Quant Trading & Maroon Capital** | [dgqt.rso.uchicago.edu](https://dgqt.rso.uchicago.edu/), [mc.uchicago.edu](http://mc.uchicago.edu/) | Strong emphasis on *accessibility* for beginners alongside algorithmic strategy backtesting and career prep. |
| **Cornell Quant Fund & CATC** | [cornellquantfund.org](https://cornellquantfund.org/), [cornellalgo.com](https://www.cornellalgo.com/), GitHub: `Cornell-Quant-Fund` | Clean separation between public club education/outreach and internal research/engineering repositories. |

### 1.3 Quant Prep Platforms, Trackers & Competition Sources

- **Problem Practice Benchmarks:**
  - **[Brainstellar](https://brainstellar.com/):** Beloved for classic probability puzzles and brainteasers categorized by topic/difficulty, though static with no progress tracking. *Takeaway:* Great model for V1 Problem Bank (topic + difficulty + collapsible hint/solution).
  - **[QuantGuide](https://quantguide.io/):** Modern problem bank with structured filtering and user progress tracking. *Takeaway:* Keep progress tracking for Future/V2; focus on curation quality in V1.
  - **Tradermath & [OpenQuant](https://openquant.co/):** Specialized mental math speed drills, study guides, and quant job boards. *Takeaway:* A lightweight client-side mental-math speed drill is an easy, high-retention V2 feature.
- **Competition Benchmarks:**
  - **Global Student Quant Challenges:** **IMC Prosperity** (Python market-making & options simulation), **WorldQuant IQC / BRAIN** (alpha generation with cash prizes & consulting opportunities), **Citadel Datathon / Data Open** (financial data science), **Rotman International Trading Competition (RITC)** (real-time trading & risk management).
  - **India-Specific Sources:** **Unstop** (Goldman Sachs, AlphaGrep, Tower Research, and IIT fest challenges like *R-Street*, *Tryst*, *IICPC Global QuantFest*) and **Kaggle** (financial time-series / ML competitions).
- **Open-Source Opportunity Trackers:**
  - [`northwesternfintech/2027QuantInternships`](https://github.com/northwesternfintech/2027QuantInternships), [`quant-scraper/Quant-Internships-New-Grad`](https://github.com/quant-scraper/Quant-Internships-New-Grad), [`SimplifyJobs/Summer-Internships`](https://github.com/SimplifyJobs/Summer-Internships), and [`vishnunandan555/interntrack-india`](https://github.com/vishnunandan555/interntrack-india) demonstrate how GitHub Actions polling public ATS APIs (Greenhouse, Lever, Ashby) power reliable, community-maintained trackers.

### 1.4 Modern Quant Design Benchmarks

Leading proprietary trading firms (**[Jane Street](https://www.janestreet.com/)**, **Hudson River Trading**, **Two Sigma**, **Radix Trading**) follow an **"anti-marketing, high-signal"** design philosophy:
- Generous negative space, crisp `1px` borders, and restrained color palettes.
- Neutral, high-legibility sans-serif typography paired with **monospace accents** for metadata, code, and numerical readouts.
- Zero consumer-fintech fluff (no neon crypto gradients, no fake stock ticker animations, no stock-photo handshakes). The aesthetic communicates **precision and intellectual rigor**.

---

## 2. Critical Feature Evaluation & Prioritization

### 2.1 Honest Critique of Initial Module Ideas

1. **Quant Contest Tracker + Opportunities Board:** Structurally, both are *time-bound external listings with deadlines, eligibility, tags, and external URLs*. Maintaining two totally separate CRUD pipelines doubles editorial work for 2–3 people. **Recommendation:** Unify them under a single **"Opportunities & Contests Radar"** (one unified route `/radar` or `/opportunities` with top-level filter tabs: `All`, `Competitions`, `Internships & Fellowships`, `Workshops`), or share one underlying data schema with distinct views.
2. **Resource Library + Learning Roadmaps:** A Resource Library disconnected from Roadmaps becomes a graveyard of 100 random PDF links. **Recommendation:** Make **Learning Roadmaps** the curated guided view (*Quant Trader*, *Quant Researcher*, *Quant Developer*) that directly embeds and links items from the **Resource Library**. One source of truth, two ways to browse.
3. **Blogs & Research:** A blog with 1 post from 4 months ago hurts your brand. **Recommendation:** Launch V1 **without** an empty `/blog` tab. Instead, create a `/sessions` archive first (since you already ran Semester 1 sessions!), and unlock **Blogs & Research** in **V2** once 3+ student articles are written and edited.
4. **Admin Dashboard:** Building custom login, role guards, rich-text editors, and image uploaders from scratch takes 25–35 hours. **Recommendation:** Use a **Git-based CMS (Keystatic)** in V1 (zero auth code to maintain, instant PR review workflow), or a minimal single-table Admin view backed by GitHub OAuth only if you choose the Postgres route.

### 2.2 Prioritized Feature Matrix

| Tier | Feature / Module | Purpose & Recurring Student Value | Scope Notes |
| :--- | :--- | :--- | :--- |
| **V1 (Launch)** | **Homepage** | Positioning, next upcoming event/deadline banner, *Problem of the Week* spotlight, 3 Roadmap entry cards, latest session highlight. | Sharp, fast, zero filler stats. |
| **V1 (Launch)** | **Contests & Opportunities Radar** | Filterable board of national/international quant contests, internships, fellowships & hiring challenges with "Closing Soon" badges and `.ics` calendar export. | Unified schema; manual + PR submission in V1. |
| **V1 (Launch)** | **Learning Roadmaps + Resource Library** | Structured 3-track paths (*Trader*, *Researcher*, *Developer*) from Beginner → Advanced, powered by a filterable Resource index (topic, difficulty, format). | Shared underlying items; no broken links. |
| **V1 (Launch)** | **Session Archive & Events** | Upcoming workshops/events + chronological archive of Semester 1 & ongoing club sessions (slides, Colab/GitHub notebooks, recordings, prerequisites). | Immediate proof of club activity. |
| **V1 (Launch)** | **Quant Problem Bank (Lite)** | 30–50 curated probability, brainteaser, mental math, and interview questions with KaTeX math, topic/difficulty filters, and collapsible Hint + Solution. | No login, no code execution engine. |
| **V1 (Launch)** | **About, Team & Join** | Club mission, founding members, current core team, faculty mentor, and clear "How to Join / Contribute" CTA (Discord/WhatsApp/Form). | Clean grid, no inflated vanity metrics. |
| **V1 (Launch)** | **Editorial / Content Workflow** | Ability for core members to add/edit contests, sessions, problems, and resources without editing React components. | Keystatic Git-CMS (recommended) or minimal `/admin`. |
| **V2 (Months 2–4)** | **Semi-Automated Opportunity Pipeline** | Scheduled GitHub Action fetching public ATS boards (Greenhouse/Lever/Ashby) & open-source quant lists, creating Draft PRs or Pending DB rows for admin approval. | Human-in-the-loop required. |
| **V2 (Months 2–4)** | **Blogs & Research Section** | Student-written explainers, paper breakdowns, and club project writeups with KaTeX math & syntax-highlighted code. | Launch only once ≥ 3 articles are ready. |
| **V2 (Months 2–4)** | **Mental Math & EV Speed Drill** | Client-side 60-second timed arithmetic/expected-value trainer (Zetamac/Tradermath style) with local personal-best storage. | Zero backend cost; high daily engagement. |
| **V2 (Months 2–4)** | **Weekly Deadline Digest & Webhook Bot** | Automated Monday 9:00 AM IST Discord/Telegram alert listing deadlines closing within 14 days + Problem of the Week. | Drives recurring traffic back to the site. |
| **V2 (Months 2–4)** | **Project Showcase** | Curated gallery of club member quant projects (e.g., pairs trading, volatility surface modeling) linked to GitHub repos. | Launches after Semester 2 project cohorts finish. |
| **Future (Year 2+)** | **User Accounts & Progress Tracking** | Student login (`@daiict.ac.in` / `@dau.ac.in` Google SSO) to mark solved problems and bookmark resources. | Only needed once Problem Bank > 150 items. |
| **Future (Year 2+)** | **Campus Competition Leaderboard** | Dedicated microsite/module if DAU Quant Club hosts an annual inter-college quant/trading challenge. | Separate event concern from main site. |
| **Avoid** | **Online Code Judge / Backtester / Paper Trading** | Massive security/sandboxing, maintenance, and server-cost burden. Existing tools (LeetCode, QuantConnect, WorldQuant BRAIN) do this infinitely better. | Never build in-house at club scale. |
| **Avoid** | **Decorative Live Stock Tickers / Forums** | Hurts page performance, looks like a retail crypto site, and fragments discussions away from Discord/WhatsApp. | Explicitly exclude. |

---

## 3. UI/UX & Brand Identity Plan

### 3.1 Visual Identity: *"Academic Rigor Meets Quantitative Precision"*

- **Theme Philosophy:** Default to a crisp, editorial **Light Mode** ("Research Paper / Quantitative Monograph") with an optional **Dark Mode** ("Terminal") toggle. Avoid neon cyber-gradients, floating 3D blobs, glassmorphism overload, and decorative candlestick animations.
- **Color System:**
  - **Light Surface:** `#FAFAFA` (Canvas), `#FFFFFF` (Elevated Panel), `#E4E4E7` (`1px` structural hairlines)
  - **Light Ink:** `#09090B` (Primary), `#52525B` (Secondary metadata)
  - **Dark Surface:** `#09090B` (Canvas), `#111114` (Panel), `#27272A` (`1px` borders)
  - **Primary Accent (Institutional Emerald or Deep Cobalt):** `#0F766E` (Teal-700) / `#14B8A6` in dark mode—distinctive from generic startup blue, grounded in classic institutional finance.
  - **Semantic Status Colors (Strictly Functional):** `#DC2626` (`Closing ≤ 3d`), `#D97706` (`Closing ≤ 10d`), `#15803D` (`Open / Active`).
- **Typography:**
  - **Display & Body:** `Inter` or `IBM Plex Sans` (clean geometric/grotesque legibility; tight `-0.025em` tracking on headings).
  - **Monospace Metadata:** `JetBrains Mono` or `IBM Plex Mono` for Problem IDs (`PROB-012`), dates, team sizes, difficulty tags, and deadlines. Use `font-variant-numeric: tabular-nums` on all tables and countdowns so columns align vertically.
  - **Mathematics:** **KaTeX** rendered at build/server time for zero client layout shift in probability problems and roadmaps.
- **Purposeful Visualizations Only:**
  - A subtle geometric mathematical grid/lattice background motif in the Hero (CSS/inline SVG, `< 2 KB`).
  - Roadmap **Track Comparison Matrix** (showing relative weight of Probability, Statistics, Coding/C++/Python, and Market Microstructure across Trader, Researcher, and Developer).
  - Contest **Deadline Urgency Bar** showing time remaining until registration closes.

### 3.2 Sitemap & Page-by-Page Layout Specifications

```text
/                         → Homepage (High-signal hub)
/radar                    → Contests & Opportunities Radar (Competitions, Internships, Fellowships)
/roadmaps                 → Structured Role Paths (Quant Trader, Researcher, Developer)
/resources                → Filterable Curated Resource Library
/sessions                 → Upcoming Events + Past Session Archive (Slides, Notebooks, Recordings)
/problems                 → Quant Problem Bank (Topic, Difficulty, Role filters)
/problems/[slug]          → Individual Problem View (KaTeX prompt, collapsible Hint & Solution)
/about                    → Club Story, Core Team, Faculty Mentor, How to Join
/research                 → [V2] Student Blogs & Technical Writeups
/keystatic (or /admin)    → Protected Editorial / Content Management UI
```

#### Page-by-Page Layout Highlights
1. **Top Navigation Bar:** Sticky `56px` height, `1px` bottom border. Logo (`DAU QUANT`) on left; 5–6 concise links (`Radar`, `Roadmaps`, `Sessions`, `Problems`, `Resources`, `About`); right side has `⌘K` Quick Search trigger + Theme Toggle. Collapses to a clean drawer on mobile.
2. **Homepage (`/`):**
   - *Announcement Strip:* Single-line banner for the next club session or urgent contest deadline.
   - *Hero:* Crisp 2-column split—Left: clear positioning statement (*"Quantitative Finance, Probability & Systems Engineering at Dhirubhai Ambani University"*) + 2 CTAs (`Explore Roadmaps`, `Active Deadlines`); Right: live **"This Week at DAU Quant"** compact status panel (Next Event date, Active Contests count, *Problem of the Week* teaser).
   - *Role Entry Grid:* 3 clean bordered cards (*Quant Trader*, *Quant Researcher*, *Quant Developer*) showing core skills and link to `/roadmaps`.
   - *Deadlines & Latest Sessions Split:* 2-column table/list preview (Next 4 closing contests/opportunities + Last 3 club sessions with direct Slide/Notebook pills).
3. **Contests & Opportunities Radar (`/radar`):**
   - Filter bar: Category (`All`, `Competition`, `Internship`, `Fellowship`, `Workshop`), Eligibility (`Undergrad India`, `Global`, `Open to All`), Status (`Open`, `Closing Soon`, `Archived`).
   - Desktop: Dense, scannable **tabular layout** (Name + Organizer, Category, Eligibility, Team Size, Deadline + Days Left badge, Actions: `Apply ↗` + `+ .ics`).
   - Mobile: Automatically switches to stacked compact cards preserving deadline badges.
4. **Learning Roadmaps (`/roadmaps`):**
   - Role selector tabs (`Quant Trader`, `Quant Researcher`, `Quant Developer`).
   - Step-by-step vertical timeline (`Phase 1: Foundations` → `Phase 2: Core Theory` → `Phase 3: Applied & Interview Prep`), where each node expands inline to show learning objectives and linked Resource Library items.
5. **Session Archive & Events (`/sessions`):**
   - Top section: **Upcoming Club Events** (with RSVP link + `.ics` button).
   - Main section: **Semester Archive** grouped by semester (`Spring 2026`, `Autumn 2026`) with quick-action pills: `[Slides PDF]`, `[Colab / GitHub]`, `[Recording]`.
6. **Quant Problem Bank (`/problems` & `/problems/[slug]`):**
   - Filter bar: Topic (`Probability`, `Expected Value`, `Mental Math`, `Brainteaser`, `Market Making`, `Linear Algebra`), Difficulty (`Easy`, `Medium`, `Hard`), Role tag.
   - Clean list view with Problem ID, Title, Topic badge, Difficulty indicator. Clicking opens `/problems/[slug]` with KaTeX-rendered math, **Show Hint** accordion, and **Show Solution** accordion (collapsed by default).

---

## 4. Technical Architecture & CMS Evaluation

### 4.1 Technology Stack Evaluation

| Layer | Recommended Choice | Why It Fits a 2–3 Person Club Team | Alternatives Considered & Trade-offs |
| :--- | :--- | :--- | :--- |
| **Framework** | **Next.js (App Router) + TypeScript** | Industry standard among Indian CS undergrads; supports static/ISR pages (fast SEO), dynamic search/filtering, API routes (`.ics` generation), and optional admin routes in one repo. | **Astro:** Faster raw static output, smaller JS bundle, great if you have zero dynamic server needs—slightly steeper mental model for React-first student devs. |
| **Styling** | **Tailwind CSS + shadcn/ui (Radix primitives)** | Rapid, consistent UI without custom CSS bloat; accessible accordions, dialogs (`⌘K`), and tabs out of the box. | Custom CSS / Material UI: MUI looks overly "enterprise generic"; raw CSS slows down a small team. |
| **Math & Content** | **KaTeX (`rehype-katex`) + MDX / Zod** | Fast server-side math rendering; Zod guarantees malformed frontmatter/JSON fails at build time rather than crashing production. | MathJax: Heavier client runtime, slower rendering. |
| **Hosting** | **Vercel Hobby** *(or Cloudflare Pages)* | Zero-config Next.js deploys, preview URLs per PR, 100 GB bandwidth/month, 1M function invocations/month (non-commercial club use fits Hobby terms). | **Cloudflare Pages:** Unlimited static bandwidth + commercial use allowed, 500 builds/month; slightly more adapter config (`@opennextjs/cloudflare`) for Next.js SSR. |

### 4.2 Critical CMS Evaluation: Custom Admin vs. Headless CMS vs. Git-Based CMS

| Criteria | Option A: Git-Based CMS (**Keystatic** + MDX/YAML in GitHub) | Option B: Headless CMS (**Sanity.io** Free Tier) | Option C: Custom Admin Dashboard (**Next.js + Neon Postgres + Auth.js**) |
| :--- | :--- | :--- | :--- |
| **Dev Time (V1)** | **~4–6 hours** (config file + GitHub App OAuth) | **~10–14 hours** (schemas + GROQ queries + ISR webhooks) | **~25–35 hours** (DB schema, migrations, Auth, CRUD forms, validation) |
| **Recurring Cost** | **₹0** (100% stored in GitHub repo) | **₹0** (Free tier: 3 users, generous API quota) | **₹0** (Neon Free: 1 GB storage, 100 CU-hrs/mo) |
| **Maintenance & Handover** | **Easiest:** Content = files in repo. Zero external DB credentials to break. Built-in Git diff & rollback. | **Medium:** External studio & user-seat limit (3 users on free plan can pinch when 5 core members want edit access). | **Highest:** Must maintain auth secrets, DB migrations, and admin UI forms across graduating batches. |
| **Publish Latency** | Triggers a 45–60s Vercel/Cloudflare rebuild on save. | Near-instant via Next.js ISR / on-demand revalidation. | Instant database writes + `revalidatePath()`. |
| **Automation Fit** | GitHub Action opens a **Pull Request**; lead clicks "Merge" to publish! | Requires Sanity write token + API script. | GitHub Action inserts `pending_review` rows; lead clicks "Approve" in `/admin`. |

#### Architecture Verdict
- **Primary Recommendation (Best for 2–3 Students Launching Fast): Option A — Next.js + Keystatic (Git-Based CMS).**
  - Keystatic gives non-coding core members a clean browser-based form UI at `/keystatic` backed by GitHub login, while storing everything as validated Markdown/JSON/YAML directly in your repository.
  - **Zero database costs, zero 7-day inactivity pauses, zero separate backup scripts needed** (GitHub *is* the backup and audit log), and automated scrapers in V2 can simply open Pull Requests!
- **Alternative Recommendation (If Team Specifically Prefers a Custom SQL `/admin` Panel): Option C — Next.js + Neon Serverless Postgres + Drizzle ORM + Auth.js (GitHub OAuth).**
  - **Why Neon over Supabase here:** Supabase's free tier **automatically pauses projects after 7 consecutive days of zero database requests**, which reliably breaks college club websites during winter/summer semester breaks unless you rig keep-alive cron jobs. Neon scales compute to zero after 5 minutes of inactivity *without* permanently locking the database, includes **1 GB storage** and **100 CU-hours/month** free, and gives you SQL branching for safe student PR testing.
  - Note: Even if you launch V1 with Keystatic, the **PostgreSQL Schema in Section 6.4** is designed cleanly so you can migrate or add Neon in V2 if dynamic features (like user progress tracking) are ever introduced.

### 4.3 Security, Auth & Automated Backups
- **Admin Authentication:** Never build email/password auth or store password hashes. Restrict `/keystatic` or `/admin` exclusively via **GitHub OAuth** checked against an explicit `ADMIN_GITHUB_IDS` allowlist or GitHub Org team membership (`DAU-Quant-Club/core-maintainers`).
- **Automated Backups:**
  - *Option A (Keystatic):* Every edit is a Git commit; mirror weekly or rely on distributed Git clones.
  - *Option C (Neon Postgres):* Weekly scheduled GitHub Action running `pg_dump` encrypted/committed to a private backup repository or uploaded to the club's Google Drive.

---

## 5. Contest, Opportunity & Event Automation Strategy

### 5.1 Honest Reality Check on Scraping
Attempting to scrape corporate career portals (Goldman Sachs, Tower Research, Citadel) or anti-bot protected Indian platforms (such as Unstop) via headless browsers (Puppeteer/Playwright) will violate Terms of Service, break constantly when HTML changes, and eat up hours of student debugging time.

### 5.2 Sustainable "Human-in-the-Loop" Hybrid Pipeline

1. **Automated Structured Ingestion (Safe & Free via GitHub Actions):**
   - **Public ATS JSON Endpoints:** Most global quant firms (Jane Street, HRT, Optiver, IMC, DRW, Citadel, etc.) host job boards on **Greenhouse**, **Lever**, or **Ashby**, which expose clean public JSON APIs (e.g., `https://boards-api.greenhouse.io/v1/boards/{company}/jobs`).
   - **Open-Source Community Feeds:** Poll established repos like `northwesternfintech/2027QuantInternships` or `vishnunandan555/interntrack-india` via raw GitHub API/JSON diffs.
   - **RSS / Public Competition Feeds:** Poll Kaggle RSS/API or Devpost feeds for data science / quant-adjacent challenges.
2. **Manual High-Signal Curation (15 Minutes / Week):**
   - India-specific contests (**Unstop**, **IIT Fest challenges**, **WorldQuant IQC**, **IMC Prosperity**) are low-volume (2–5 notable items per month) and best curated by one Core Member using a quick **"Submit Opportunity" template** (GitHub Issue Form or Google Form → triggers draft PR).
3. **Deduplication, Expiry & Approval Workflow:**
   - **Deterministic Key:** Compute `source_hash = sha256(canonical_url.toLowerCase().trim())` (or `source + ":" + external_id`) to guarantee zero duplicate entries across scheduled runs.
   - **Mandatory Approval Gate:** Scheduled workflow runs twice a week (Mon/Thu 06:00 IST). New discoveries are **never published directly**—they either land in a **Draft PR** (Option A) or in a `pending_review` table (Option C). An admin reviews eligibility (especially India/remote eligibility!) and approves in 30 seconds.
   - **Auto-Expiry:** Items with `deadline_at < now()` automatically move from `Active` to `Archived` (or show an `Expired` badge) via date comparison at render/build time—zero manual cleanup required.
4. **Calendar Integration & Reminders (Highest ROI Feature):**
   - **Per-Item `.ics` & Google Calendar Link:** Every contest and club event provides a 1-click `.ics` download and `Add to Google Calendar` URL.
   - **Subscribable Club Feed (`/api/calendar.ics`):** Students subscribe once in Google/Apple Calendar to automatically receive all upcoming DAU Quant Club sessions and major contest deadlines.
   - **Weekly Digest (V2):** A Monday 09:00 IST GitHub Action queries active items closing within 14 days and posts a clean formatted digest to the club's Discord webhook (and copy-pasteable WhatsApp summary).

---

## 6. Development Roadmap (5-Week V1 Plan for 2–3 Students)

### 6.1 Team Roles & Division of Responsibilities

Assuming a **3-person team** (if 2 people, **Lead** absorbs Dev 2's backend/automation tasks and both share initial content seeding):
- **Member 1 — Tech Lead & Architect (You):** Repo setup, Next.js architecture, CMS/DB layer, Zod schemas, `.ics` calendar engine, deployment, PR reviews.
- **Member 2 — Frontend & UI/UX Engineer:** Design system (Tailwind tokens, typography, dark/light theme), responsive layouts, KaTeX rendering, Problem Bank accordions, `⌘K` search modal, mobile polish.
- **Member 3 — Content & Automation Lead:** Seed initial data (Semester 1 sessions, 30–50 problems, 3 roadmaps, 10–15 active contests/opportunities), write GitHub Action ingestion/expiry scripts, manage DAU subdomain/Drive/Discord setup.

### 6.2 Phased Implementation Schedule

| Phase | Timeline | Tasks & Deliverables | Est. Hours | Dependencies |
| :--- | :--- | :--- | :--- | :--- |
| **Phase 0: Club Infra & Content Prep** | **Week 0** | Create `DAU-Quant-Club` GitHub org, official email, request `quant.daiict.ac.in`, structure Google Drive, launch Discord/WhatsApp, compile Semester 1 slides/notebooks + 30 problems + roadmap links in a spreadsheet/MD drafts. | **12–15 hrs** | None (Start immediately) |
| **Phase 1: Repo & Design System** | **Week 1** | Initialize Next.js (TS, Tailwind, ESLint, Prettier), configure `Inter` + `JetBrains Mono` + KaTeX, build header/footer/theme toggle, responsive grid tokens, and homepage skeleton. | **18–22 hrs** | Phase 0 (GitHub Org) |
| **Phase 2: Content Engine, Roadmaps & Sessions** | **Week 2** | Configure Keystatic (or Neon + Drizzle), define Zod schemas, build `/roadmaps` (3 tracks), `/resources` (filterable), `/sessions` (upcoming + Semester 1 archive), and `/about`. | **22–26 hrs** | Phase 1 |
| **Phase 3: Radar, Problem Bank & Calendar** | **Week 3** | Build `/radar` (filterable contests/opportunities + deadline urgency badges), `/problems` & `/problems/[slug]` (KaTeX + Hint/Solution accordions), and `/api/calendar.ics` endpoint. | **24–28 hrs** | Phase 2 (Schemas) |
| **Phase 4: Search, Editorial Polish & QA** | **Week 4** | Implement `⌘K` global search across problems/resources/contests, SEO metadata (`sitemap.xml`, `robots.txt`, OpenGraph tags), Playwright smoke tests, and Lighthouse performance/accessibility fixes. | **18–22 hrs** | Phase 3 |
| **Phase 5: Content Hydration & Campus Launch** | **Week 5** | Populate all verified V1 content, verify every external link, connect `quant.daiict.ac.in` DNS, internal team bug bash, publish launch announcement on campus channels. | **12–16 hrs** | Phase 4 + Content from Phase 0 |
| **V1 Total** | **5 Weeks** | **Production V1 Launch** | **~106–129 hrs** | *(~7–9 hrs/week per person for a 3-person team)* |
| **Phase 6 (V2): Automation & Retention** | **Weeks 6–10** | GitHub Action ATS/community feed sync (Draft PRs / review queue), Discord Monday digest bot, Mental Math client-side drill, `/research` blog (once ≥3 articles exist). | **25–35 hrs** | V1 Live + Stable Cadence |

### 6.3 Recommended Folder Structure (Next.js App Router)

```text
dau-quant-website/
├── .github/
│   ├── workflows/
│   │   ├── ci.yml                 # Lint, Typecheck, Schema validation, Build
│   │   └── sync-radar.yml         # [V2] Scheduled ATS/GitHub opportunity fetcher -> PR
│   └── ISSUE_TEMPLATE/
│       └── submit-opportunity.yml # Form for members to suggest contests/internships
├── content/                       # Git-CMS (Keystatic) MDX/JSON/YAML source of truth
│   ├── problems/                  # PROB-001.mdx ...
│   ├── radar/                     # Contests, internships, fellowships (.yaml/.json)
│   ├── resources/                 # Curated books, courses, papers
│   ├── roadmaps/                  # trader.yaml, researcher.yaml, developer.yaml
│   ├── sessions/                  # Semester workshops & recordings
│   └── team/                      # Core team, founding batch, mentors
├── docs/
│   ├── CONTRIBUTING.md            # How juniors add problems/sessions
│   └── HANDOVER.md                # Account ownership, DNS, deployment runbook
├── public/
│   └── assets/                    # Club logo, OG image, session PDFs (if small)
├── src/
│   ├── app/
│   │   ├── (site)/
│   │   │   ├── page.tsx           # Homepage
│   │   │   ├── radar/page.tsx     # Contests & Opportunities
│   │   │   ├── roadmaps/page.tsx  # 3 Role Paths
│   │   │   ├── resources/page.tsx # Filterable Resource Library
│   │   │   ├── sessions/page.tsx  # Events & Session Archive
│   │   │   ├── problems/
│   │   │   │   ├── page.tsx       # Problem Bank index
│   │   │   │   └── [slug]/page.tsx
│   │   │   └── about/page.tsx     # About & Team
│   │   ├── api/
│   │   │   └── calendar.ics/route.ts  # Dynamic iCalendar feed
│   │   └── keystatic/[[...params]]/page.tsx  # Editorial UI (or /admin)
│   ├── components/
│   │   ├── ui/                    # Primitives (Badge, Accordion, Command, Table)
│   │   ├── layout/                # Navbar, Footer, ThemeToggle, CommandSearch
│   │   └── features/              # ProblemCard, DeadlineBadge, RoadmapTimeline
│   ├── db/                        # [Only if choosing Option C: Drizzle schema & client]
│   └── lib/
│       ├── content.ts             # Typed loaders + Zod validation
│       ├── ics.ts                 # Calendar event generator
│       └── search.ts              # Lightweight client search index builder
├── keystatic.config.ts
├── next.config.ts
├── package.json
└── tsconfig.json
```

### 6.4 PostgreSQL Database Schema (Ready If Choosing Option C / V2 Scale-Up)

If you opt for **Neon Postgres + Drizzle ORM** (or add a DB in V2 for automated ingestion queues and user progress), use this normalized schema:

```sql
-- 1. Contests, Internships, Fellowships & Workshops
CREATE TABLE radar_items (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug            TEXT UNIQUE NOT NULL,
  title           TEXT NOT NULL,
  organizer       TEXT NOT NULL,
  category        TEXT NOT NULL CHECK (category IN ('competition', 'internship', 'fellowship', 'workshop')),
  eligibility     TEXT NOT NULL,                -- e.g. 'Undergrad India', 'Global', '2nd/3rd Year'
  team_size       TEXT,                         -- e.g. '1-4', 'Solo'
  location_mode   TEXT DEFAULT 'Online',        -- 'Online', 'On-Campus', 'Hybrid'
  deadline_at     TIMESTAMPTZ,
  event_start_at  TIMESTAMPTZ,
  official_url    TEXT NOT NULL,
  summary         TEXT,
  tags            TEXT[] DEFAULT '{}',
  status          TEXT NOT NULL DEFAULT 'pending_review'
                  CHECK (status IN ('pending_review', 'active', 'archived', 'rejected')),
  source_name     TEXT DEFAULT 'manual',        -- 'manual', 'greenhouse', 'github_sync'
  source_hash     TEXT UNIQUE,                  -- sha256 deduplication key
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_radar_status_deadline ON radar_items (status, deadline_at);

-- 2. Quant Problem Bank
CREATE TABLE problems (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code            TEXT UNIQUE NOT NULL,         -- e.g. 'PROB-001'
  slug            TEXT UNIQUE NOT NULL,
  title           TEXT NOT NULL,
  topic           TEXT NOT NULL,                -- 'probability', 'expected_value', 'brainteaser', 'mental_math', 'market_making'
  difficulty      TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
  role_tags       TEXT[] DEFAULT '{}',          -- {'trader', 'researcher'}
  statement_mdx   TEXT NOT NULL,
  hint_mdx        TEXT,
  solution_mdx    TEXT NOT NULL,
  source_credit   TEXT,                         -- e.g. 'Heard on The Street / Club Original'
  is_weekly_pick  BOOLEAN DEFAULT FALSE,
  published       BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_problems_topic_diff ON problems (topic, difficulty) WHERE published = TRUE;

-- 3. Curated Resource Library
CREATE TABLE resources (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug            TEXT UNIQUE NOT NULL,
  title           TEXT NOT NULL,
  author_org      TEXT,
  resource_type   TEXT NOT NULL CHECK (resource_type IN ('book', 'course', 'paper', 'video', 'repo', 'notes')),
  topic           TEXT NOT NULL,
  difficulty      TEXT NOT NULL CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  url             TEXT NOT NULL,
  description     TEXT NOT NULL,
  is_free         BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Learning Roadmaps (Links directly to Resources)
CREATE TABLE roadmap_steps (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  track           TEXT NOT NULL CHECK (track IN ('trader', 'researcher', 'developer')),
  phase_number    INT NOT NULL,                 -- 1: Foundations, 2: Core, 3: Applied
  step_order      INT NOT NULL,
  title           TEXT NOT NULL,
  objectives_mdx  TEXT NOT NULL,
  UNIQUE (track, phase_number, step_order)
);

CREATE TABLE roadmap_step_resources (
  step_id         UUID REFERENCES roadmap_steps(id) ON DELETE CASCADE,
  resource_id     UUID REFERENCES resources(id) ON DELETE CASCADE,
  PRIMARY KEY (step_id, resource_id)
);

-- 5. Club Sessions & Events Archive
CREATE TABLE sessions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug            TEXT UNIQUE NOT NULL,
  title           TEXT NOT NULL,
  semester        TEXT NOT NULL,                -- e.g. '2026-Spring', '2026-Autumn'
  session_type    TEXT NOT NULL CHECK (session_type IN ('workshop', 'guest_talk', 'competition', 'reading_group')),
  held_at         TIMESTAMPTZ NOT NULL,
  speakers        TEXT[] DEFAULT '{}',
  summary_mdx     TEXT NOT NULL,
  slides_url      TEXT,
  notebook_url    TEXT,
  recording_url   TEXT,
  is_upcoming     BOOLEAN DEFAULT FALSE
);

-- 6. Team & Mentors
CREATE TABLE team_members (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  role_title      TEXT NOT NULL,
  cohort          TEXT NOT NULL,                -- 'Founding Batch', '2026-27 Core', 'Faculty Mentor'
  batch_year      TEXT,
  github_url      TEXT,
  linkedin_url    TEXT,
  display_order   INT DEFAULT 100
);
```

### 6.5 Testing, Deployment & Cost Breakdown

- **Testing Strategy (Lean & Practical):**
  1. *Static Safety:* TypeScript `strict: true` + Zod runtime validation of every YAML/MDX/JSON content entry in CI (prevents broken builds from typoed dates or missing links).
  2. *Link Hygiene:* Automated link checker (`lychee` GitHub Action monthly) to catch dead external PDF/course URLs.
  3. *E2E Smoke Tests:* 4–5 Playwright checks in CI verifying `/`, `/radar` filtering, `/problems/[slug]` solution toggle, `/api/calendar.ics` valid response, and zero console errors.
  4. *Performance Gate:* Lighthouse CI target ≥ 95 Performance & Accessibility.
- **Deployment Strategy:**
  - `main` branch auto-deploys to Production on **Vercel Hobby** (or **Cloudflare Pages**).
  - Every Pull Request gets an automatic isolated **Preview URL** so non-technical team members can visually review new problems or opportunities before merging.
- **Estimated Infrastructure Cost:**

| Service | Tier | Monthly Cost | Annual Cost | Notes |
| :--- | :--- | :--- | :--- | :--- |
| Hosting (Vercel Hobby or Cloudflare Pages) | Free | ₹0 | ₹0 | 100 GB/mo bandwidth (Vercel) or unlimited static (Cloudflare). |
| Content Store (GitHub + Keystatic) or DB (Neon Free) | Free | ₹0 | ₹0 | 1 GB free Postgres on Neon if Option C; ₹0 unlimited text in Git if Option A. |
| Domain (`quant.daiict.ac.in` / `quant.dau.ac.in`) | University Subdomain | ₹0 | ₹0 | Optional custom `.org` / `.in` domain costs ~₹850–₹1,200/year. |
| Automation & CI/CD (GitHub Actions) | Free (Public Repo) | ₹0 | ₹0 | Unlimited minutes on public repos (2,000 mins/mo on private). |
| **Total** | — | **₹0 / month** | **₹0 / year** *(or ~₹1,000/yr with custom domain)* | Fully sustainable on zero club budget. |

### 6.6 Handover & Long-Term Maintenance Strategy
- **Rule of Zero Personal Accounts:** Never register Vercel, Cloudflare, Neon, or GitHub Apps under personal emails. Use the official club account (`quantclub@...`) as Org Owner, with at least **two** active student maintainers from *different* graduation years (e.g., one 3rd-year + one 2nd-year).
- **1-Page `HANDOVER.md`:** Checklist executed every April before 4th-year leads step down (rotate GitHub Org Owners, update Team page cohorts, transfer Drive ownership, verify DNS renewal).
- **Content SOP:** Anyone adding a session or problem follows a 5-minute template—never touching React layout code.

---

## 7. Foundational Club Technical Infrastructure (Build This in Week 0)

Before launching the website, establish these 6 lightweight operational pillars:

1. **Official Role-Based Email:** Request an official university alias (e.g., `quantclub@daiict.ac.in` or `@dau.ac.in`) via the Student Council / Dean (Students). Use this as the recovery and billing owner for *every* technical service.
2. **Domain Setup:** Request a university subdomain (`quant.daiict.ac.in`) pointing via `CNAME` to Vercel/Cloudflare. This avoids domain renewal headaches if batches forget to pay ₹1,000/year three years from now.
3. **GitHub Organization (`DAU-Quant-Club`):**
   - `dau-quant-website`: Main web platform.
   - `quant-sessions`: Cleanly organized by semester (`2026-sem1/`, `2026-sem2/`) holding Jupyter/Colab notebooks, starter templates, and assignment sheets.
   - `quant-projects`: Incubator repo for student team projects (pairs trading, option pricing, ML alpha research).
4. **Shared Knowledge & File Storage (Google Shared Drive + Notion):**
   - **Google Drive** (linked to club email): `01_Governance_SOPs/`, `02_Session_Decks_&_Recordings/`, `03_Branding_Kit/` (SVG logo, fonts, banner templates), `04_Outreach_&_Sponsors/`, `05_Handover/`.
   - **Notion (Free / Education Plan):** Internal editorial calendar, meeting minutes, and problem drafting board before items go onto the website.
5. **Dual-Channel Student Communication:**
   - **WhatsApp Community (Announcements-Only Group):** Essential at Indian universities for guaranteed reach before workshops and registration deadlines.
   - **Discord Server:** Structured async channels (`#announcements` synced with website webhook, `#probability-puzzles`, `#quant-coding`, `#contest-teammates`, `#internship-alerts`).
6. **Shared Credential Hygiene:** Store any shared logins/recovery codes in a free **Bitwarden** vault (or restricted Core-Lead encrypted folder) shared only with active Leads and rotated annually at handover.

---

## 8. Immediate Next Steps & Decision Checklist for Your Team Meeting

Discuss and lock these **5 decisions** with your 2–3 person team before writing code:

1. **CMS Choice:** Do you prefer **Option A (Keystatic Git-CMS — fastest V1 launch, ₹0 DB maintenance)** or **Option C (Neon Postgres + Drizzle + custom `/admin` — more SQL/backend engineering practice for your team)**?
2. **Domain:** Can you initiate the request for `quant.daiict.ac.in` (or `quant.dau.ac.in`) with the Dean (Students) / IT office this week?
3. **Initial Content Audit:** Who is responsible for collecting **Semester 1 session decks/notebooks**, **30 starter probability/interview problems**, and **10 active contests/opportunities** during Week 0?
4. **Hosting Platform:** Confirm **Vercel Hobby** (fastest Next.js DX) vs. **Cloudflare Pages** (unlimited static bandwidth).
5. **Role Split:** Confirm who owns **Tech Lead / Architecture**, **UI/UX & Frontend**, and **Content & Automation** for the 5-week sprint.
