# DAU Quant Club — Technical Infrastructure, Product & Engineering Master Plan (Finalized)

**Organization:** DAU Quant Club, Dhirubhai Ambani University (formerly DA-IICT), Gandhinagar, India  
**Identity:** Full Quantitative Sciences Club — **High-Rigor Mathematics, Probability, Computation & Quantitative Finance**  
**Stage:** Post-Semester 1 (Founding Cohort)  
**Build Team:** 2–3 Students (1 Team Lead + 1–2 Developers/Content Leads)  
**Budget Target:** ₹0/month recurring infrastructure cost  
**Repository:** `madhavthesiya/dau-quant-website` (Private during development)

---

## Locked Architecture, UI & Product Decisions

| Decision Area | Locked Choice | Notes |
| :--- | :--- | :--- |
| **Visual Design** | **V4 + V6 Dark-Native Hybrid (Math-First Full Quant)** | Stepped obsidian surfaces (`#07080B` → `#0D1016` → `#171C26`), `52px` blueprint grid, highlighted `[Compute.]` hero framing (`Prove. Model. [Compute.]`), kinetic `✦` marquee (`Probability · Combinatorics · Stochastic Calculus · Game Theory · Optimization · Quant Finance`), tinted `2×2` module grid, club/puzzle telemetry strip (optional NSE toggle in `/admin/settings`), and **Interactive Quant Workbench** (`Stochastic Lab` \| `Order Book` \| `Daily Puzzle`). |
| **Framework & UI** | **Next.js (App Router) + TypeScript + Tailwind CSS + Framer Motion + shadcn/ui + KaTeX** | Full-stack SSR/ISR + Server Actions in one repo; `framer-motion` for purposeful scroll/tab/typewriter transitions. |
| **Hosting & Backend** | **Vercel Hobby** (`*.vercel.app` initially, `quant.daiict.ac.in` / custom domain later) | Avoids Render Free's 15-min idle / ~60s cold-start lag. Scheduled jobs run via **GitHub Actions**. |
| **Database & Auth** | **Supabase (PostgreSQL + Google OAuth / Magic Link)** | Protected `/admin` gated by an `admin_users` allowlist table + RLS. Includes a 3-day GitHub Actions `/api/health` keep-alive ping to prevent Supabase's 7-day inactivity pause during semester breaks. |
| **Media & PDFs** | **Cloudinary (Free Tier)** | Signed browser uploads from `/admin` for event/session photos, team portraits, blog covers, and session slide PDFs. |
| **Launch Scope** | **Complete Platform** (no rushed MVP cuts) | Includes Contests & Opportunities Radar, Learning Roadmaps + Resource Library, Session Archive & Photo Galleries, Quant Problem Bank, Blogs & Research, About & Team, Full `/admin` CMS, and Automated Radar Review Queue. |

---

## 1. Research & Competitive Benchmarking

### 1.1 Indian University Quant Clubs (UI, Content & Codebase Lessons)

| Club / Institution | Reference Links | What Works & What We Adapted |
| :--- | :--- | :--- |
| **IIT Kharagpur — Quant Club** | [quantclubiitkgp.com](https://www.quantclubiitkgp.com), GitHub: `quantclub-iitkgp/qc-frontend` | Built with Next.js + Tailwind + Framer Motion + KaTeX + Shiki + Supabase + `react-pdf`. Uses a graph-paper background, live Indian market ticker (`SENSEX`, `NIFTY 50`, `USD/INR`), kinetic marquee, `2×2` module grid, and *Summer of Quant* / whitepapers. **Adapted:** Graph-paper blueprint grid, Indian market telemetry strip, kinetic marquee, and `2×2` structural grid—re-engineered for true dark-native contrast. |
| **IIT Bombay — Quant Club / Finance Club** | [quant.tech-iitb.org](https://quant.tech-iitb.org), [UGAC Finance Club](https://ugac.gymkhana.iitb.ac.in/Finance-Club/) | Dark `#0A0A0A` tech-club feel, animated typing headline, *Quant101* bootcamps, and firm collaborations. **Adapted:** Animated cycling discipline line (`Probability & Market Making`) and structured bootcamp indexing. |
| **IIT Guwahati — Finance & Economics Club** | [finnecoiitg.github.io](https://finnecoiitg.github.io/), GitHub: `finnecoiitg` | Clear vertical splits (**FEC Quant / Capital / De-Fi**) and open-source option/derivative course repos. **Adapted:** Keeping educational notebooks in dedicated org repos linked cleanly from `/sessions` and `/roadmaps`. |
| **BITS Pilani & IIT Kanpur / Roorkee / Delhi** | [bitsquant.org](https://bitsquant.org), [FAC GitHub](https://github.com/Finance-and-Analytics-Club-FAC-IITK), [fincweb.github.io](https://fincweb.github.io/), [caic.iitd.ac.in](https://caic.iitd.ac.in) | *"Quantitative research, trading and systems development"* clarity, *The Quant Journal* research articles, and campus quant challenges. |
| **DAU / DA-IICT Campus Precedent** | [DA-IICT Student Clubs](https://www.daiict.ac.in/dean-students#tab-3), [AI Club DAU (`ai.daiict.ac.in`)](https://ai.daiict.ac.in/) | Technical clubs at DAU use `*.daiict.ac.in` subdomains on Vercel. **Plan:** Launch on `*.vercel.app`, then point `quant.daiict.ac.in` (or `quant.dau.ac.in`). |

### 1.2 International & Industry Benchmarks
- **University Clubs:** **[Traders@MIT](https://traders.mit.edu/)**, **[Traders at Berkeley](https://traders.studentorg.berkeley.edu/)**, **[UChicago TDG](https://dgqt.rso.uchicago.edu/)** & **[Maroon Capital](http://mc.uchicago.edu/)**, **[Cornell Quant Fund](https://cornellquantfund.org/)**.
- **Prep & Competition Platforms:** **[Brainstellar](https://brainstellar.com/)**, **[QuantGuide](https://quantguide.io/)**, **Tradermath**, **[OpenQuant](https://openquant.co/)**; **IMC Prosperity**, **WorldQuant IQC / BRAIN**, **Citadel Datathon**, **Rotman ITC**, **Kaggle**, **Unstop**; GitHub trackers ([`northwesternfintech/2027QuantInternships`](https://github.com/northwesternfintech/2027QuantInternships), [`quant-scraper/Quant-Internships-New-Grad`](https://github.com/quant-scraper/Quant-Internships-New-Grad), [`SimplifyJobs/Summer-Internships`](https://github.com/SimplifyJobs/Summer-Internships), [`vishnunandan555/interntrack-india`](https://github.com/vishnunandan555/interntrack-india)).

---

## 2. Final Feature Scope & Prioritization

### 2.1 Launch Modules (Complete Platform)
1. **Homepage (`/`):**
   - Top club telemetry bar (`Weekly Puzzle`, `Next Contest Deadline`, `Tracks`, and pulsing `Next Seminar` indicator — with optional NSE/VIX quotes toggleable in `/admin/settings`).
   - Hero split: Bold typographic punch (`Prove. Model. [Compute.]` editable via `/admin/settings`), animated cycling subtitle (`Probability, Optimization & Quantitative Markets`), hairline-divided club metrics (`04` | `30+` | `06` | `Sem 1+`), and the **Interactive Quant Workbench** (`Stochastic Lab` \| `Order Book` \| `Daily Puzzle`).
   - Kinetic `✦` discipline marquee (`PROBABILITY`, `COMBINATORICS`, `STOCHASTIC CALCULUS`, `GAME THEORY`, `OPTIMIZATION`, `QUANT FINANCE`) + dark-native tinted `2×2` module grid (`01 / RADAR`, `02 / ROADMAPS`, `03 / SESSIONS`, `04 / PROBLEMS`) + latest Research/Events preview.
2. **Contests & Opportunities Radar (`/radar`):** Filterable directory of mathematics/quant competitions, datathons, trading challenges, research fellowships & internships with eligibility, team size, deadline urgency badges (`3d left`), auto-archiving of expired items, and `.ics` calendar export (`/api/calendar.ics`).
3. **Learning Roadmaps (`/roadmaps`) + Resource Library (`/resources`):** Structured beginner-to-advanced tracks starting from a **Math & Probability Core** into **Quant Researcher**, **Quant Trader**, and **Quant Developer**, backed by a shared filterable library of math textbooks, probability notes, courses, papers, videos, and GitHub repos.
4. **Session Archive & Events (`/sessions` & `/sessions/[slug]`):** Upcoming events (RSVP + `.ics`) and semester-grouped session archive with **Cloudinary Slides PDF viewer/download**, **Colab/GitHub notebooks**, **Recordings**, and **Event Photo Galleries (Cloudinary + lightbox)**.
5. **Quant Problem Bank (`/problems` & `/problems/[slug]`):** Topic/difficulty-filtered **Probability, Combinatorics, Stochastic Processes, Game Theory, Linear Algebra, Expected Value, Mental Math & Market-Making** questions rendered with **KaTeX** and collapsible **Hint / Solution** accordions (no online code judge).
6. **Blogs & Research (`/research` & `/research/[slug]`):** Student articles on mathematical proofs, stochastic modeling, paper breakdowns, quantitative finance concepts & project writeups with KaTeX math, Shiki syntax highlighting, and Cloudinary cover images *(quality gate: publish once ≥ 3 reviewed articles are ready)*.
7. **About & Team (`/about`):** Vision, founding batch, current core team (Cloudinary portraits, GitHub/LinkedIn), faculty mentors, alumni, and "How to Join" links.
8. **Admin Dashboard (`/admin`):** Protected by Supabase Auth (Google OAuth / Magic Link) + `admin_users` allowlist. Full CRUD + Cloudinary signed uploader (photos & PDFs) + **Pending Review Queue** for automated Radar discoveries.

### 2.2 V2 & Explicitly Excluded Features
- **Added in December 2026:** The weekly Quant League for `@dau.ac.in` accounts and a two-minute mental maths drill. See [the League guide](docs/quant-league.md).
- **V2 (Post-Launch):** **Monday Weekly Digest** Discord/WhatsApp bot, **Member Project Showcase**.
- **Future (Year 2+):** Optional `@daiict.ac.in` / `@dau.ac.in` progress tracking for student accounts; inter-college campus competition leaderboard.
- **Avoid:** Custom Python/C++ code execution judge, custom backtester/paper-trading engine, custom forums (use Discord/WhatsApp).

---

## 3. UI/UX & Dark-Native Design System (V4 + V6 Hybrid)

### 3.1 Color, Surface & Typography Tokens
- **Canvas & Surfaces (Stepped Dark Luminance):**
  - Base Canvas: `#07080B` with subtle `52px × 52px` blueprint grid (`rgba(255,255,255,0.03)`) + controlled top emerald/cobalt atmospheric radials (`7–8%` opacity).
  - Telemetry Strip / Recessed Tabs: `#050608` / `#090B10`.
  - Elevated Panels (Quant Workbench, Modals): `#0D1016` with `1px solid rgba(255,255,255,0.11)` + `inset 0 1px 0 rgba(255,255,255,0.07)`.
  - `2×2` Module Quadrant Tints: 5%–6.5% top-down gradient washes fading into `#090B0F` (Crimson `#EF4444` for Radar, Gold `#FBBF24` for Roadmaps, Cobalt `#3B82F6` for Sessions, Emerald `#10B981` for Problems).
- **Semantic & Accent Tokens:**
  - Primary Signal / Highlight Frame: Emerald `#10B981` / `#34D399`
  - Secondary Crest / Marquee / Typed Accent: Amber Gold `#FBBF24`
  - Session / Info Accent: Cobalt `#60A5FA`
  - Urgent Deadline (`≤ 3d`): `#FCA5A5` / `#F87171`
- **Typography:** `Inter` (UI & headings), `JetBrains Mono` (`tabular-nums` for telemetry, problem codes, deadlines, and section badges), and **KaTeX** for mathematics.
- **Motion (`framer-motion`):** Subtle hero entrance, cycling discipline subtitle (`3.2s` interval), smooth tab transitions in the Quant Workbench, and CSS marquee ribbon (respecting `prefers-reduced-motion`).

### 3.2 Sitemap
```text
/                         → Homepage (Telemetry + Hero + Quant Workbench + 2×2 Grid)
/radar                    → Contests & Opportunities Radar
/roadmaps                 → Quant Trader / Researcher / Developer Paths
/resources                → Filterable Resource Library
/sessions                 → Upcoming Events + Past Sessions & Cloudinary Photo Galleries
/sessions/[slug]          → Session Detail (Slides PDF, Notebook, Recording, Photos)
/problems                 → Quant Problem Bank
/problems/[slug]          → Problem View (KaTeX Prompt + Collapsible Hint/Solution)
/research                 → Blogs & Research Articles
/research/[slug]          → Article View (KaTeX + Shiki Code + Cover Image)
/about                    → Founding Team, Current Team, Faculty Mentors, Alumni
/admin                    → Protected Admin Dashboard (CRUD, Cloudinary Uploads, Review Queue)
```

### 3.3 Signature UI Elements, Components & Animations

Inspired by the best interactive elements across **IIT Kharagpur (`qc-frontend`)**, **IIT Bombay (`quant.tech-iitb.org`)**, **Traders@Berkeley**, **Traders@MIT**, and **Jane Street**:

- **Navigation & Global Chrome:**
  - **Club & Telemetry Bar (`TelemetryBar`):** Top strip showing Weekly Puzzle code, urgent contest countdown, track summary, and a pulsing live-seminar indicator (with optional NSE/VIX market quotes toggleable via `site_settings`).
  - **Blurred Sticky Navbar (`backdrop-blur-md`):** Houses `Σ DAU QUANT CLUB`, 6 concise links, `⌘K` Command Search trigger, Light/Dark toggle, and `Join Club ↗` CTA.
  - **`⌘K` Global Command Palette (`cmdk`):** Keyboard-first modal search indexing Contests, Problems, Resources, Sessions, and Research articles simultaneously.
  - **Reading Progress Bar + Scroll-to-Top:** Thin `2px` emerald progress line along the viewport top on long `/research/[slug]` and `/roadmaps` pages.
- **Hero & Quant-Native Interactive Elements:**
  - **Staggered Hero Entrance + Typewriter Discipline Line (`framer-motion`):** Fast `150ms` staggered text reveal (zero blocking splash screen) with cycling monospace subtitle and blinking cursor.
  - **Animated Stat Counters:** Smooth scroll-triggered count-up numbers in the hairline-divided hero metrics strip (`04` | `30+` | `06` | `Sem 1+`), queried live from Supabase.
  - **Tabbed Interactive Quant Workbench:**
    1. *Stochastic Lab (`<canvas>`):* Interactive 25-path Wiener / Brownian Motion simulator (`W_t ~ N(0, t)`) with theoretical `±2σ` envelope, optional GBM toggle, `↻ Sample Paths` trigger, and empirical variance readout.
    2. *Order Book Visualizer:* Simulated depth-bar bid/ask ladder displaying spread and order-book imbalance.
    3. *Daily Quant Puzzle:* Inline answer verification + conditional-expectation hint tied to `problems.is_weekly_pick`.
- **Content & Module Components:**
  - **Kinetic Discipline Marquee (`@devnomic/marquee` / CSS):** Smooth horizontal ribbon separated by `✦` markers that pauses gracefully on hover.
  - **Tinted `2×2` Architectural Module Grid:** Full-bleed hairline grid with `5%–6.5%` directional gradient washes and subtle border highlight + arrow shift (`→`) on hover.
  - **Filterable Radar Table + Countdown Urgency Badges:** Tabular desktop / stacked mobile view with `3d left` / `Open` pills, auto-archived expired rows, and a 1-click **`+ Google Calendar / .ics`** action popover.
  - **Interactive Roadmap Stepper & Role Comparison Matrix (`/roadmaps`):** Vertical milestone rail (`Phase 1` → `Phase 3`) with expandable resource drawers + a Trader vs. Researcher vs. Developer skill matrix.
  - **KaTeX Problem Drawer & Copy LaTeX (`/problems/[slug]`):** Smooth height-animated **Hint** & **Step-by-Step Solution** accordions (Radix + Framer Motion) and topic/difficulty badges.
  - **Cloudinary Photo Lightbox & Embedded PDF Slide Viewer (`/sessions/[slug]`):** 3-column photo grid with keyboard-navigable fullscreen lightbox (`←` / `→` / `Esc`), inline PDF slide preview/download, and Colab/GitHub quick-launch pills.
  - **Team Portrait Hover Cards (`/about`):** Cloudinary-optimized portraits (`f_auto,q_auto`) where hover smoothly reveals GitHub/LinkedIn links and batch tags.
  - **Motion & Performance Guardrails** — Respect `prefers-reduced-motion` in CSS and use `<MotionConfig reducedMotion="user">` for Framer Motion transitions. Review Lighthouse reports for performance and accessibility regressions.

---

## 4. Technical Architecture, Automation & Security

### 4.1 Stack & Infrastructure Safeguards
- **Next.js (App Router) + TypeScript** on **Vercel Hobby**: Uses ISR + on-demand `revalidatePath()` whenever `/admin` edits content.
- **Supabase (PostgreSQL + Auth + RLS):**
  - Public `SELECT` restricted to `published / active` rows; writes gated to `admin_users` allowlist via Supabase Auth (Google OAuth / Magic Link).
  - **7-Day Inactivity Prevention:** GitHub Action (`keepalive.yml`) pings `/api/health` (`SELECT 1`) every 3 days so the free DB never pauses during DAU breaks.
  - **Automated Backups:** Weekly `pg_dump` via GitHub Actions (`backup-db.yml`) stored safely in a private backup repo/Drive.
- **Cloudinary Media Pipeline:** Protected `/api/admin/cloudinary-sign` issues short-lived upload signatures; browser uploads photos/PDFs directly to Cloudinary and saves `secure_url` + `public_id` in Supabase.
- **Live Telemetry Endpoint (`/api/market-quotes`):** Server-cached (`revalidate: 300`) fetch for `NIFTY 50`, `SENSEX`, `INDIA VIX`, and `USD/INR` with graceful static fallback so the telemetry bar never blocks page render.

### 4.2 Contest & Opportunity Automation Pipeline
1. **Scheduled GitHub Action (`sync-radar.yml`, Mon & Thu 06:00 IST):** Polls public **Greenhouse / Lever / Ashby** ATS JSON APIs + open-source trackers (`northwesternfintech/2027QuantInternships`, `interntrack-india`) + Kaggle RSS.
2. **Deduplication & Review Gate:** Computes `source_hash = sha256(canonical_url)` and inserts new findings with `status = 'pending_review'` (`ON CONFLICT (source_hash) DO NOTHING`). Nothing publishes without 1-click approval in `/admin/radar`.
3. **Auto-Expiry & `.ics` Sync:** Past deadlines (`deadline_at < NOW()`) automatically move to Archived; `/api/calendar.ics` serves a live subscribable iCalendar feed.

---

## 5. Development Roadmap (Complete Launch Plan for 2–3 Students)

Designed for a comfortable college pace (~6–8 hrs/week per person across **7 phases**, **~145–170 total person-hours**, **~9–10 weeks**):

### 5.1 Team Responsibilities (3-Person Model)
- **Lead / Backend & Infra (You):** Next.js App Router setup, Supabase schema + RLS + Auth, `/admin` security, Cloudinary signing API, `.ics` & `/api/market-quotes`, GitHub Actions automation, PR reviews.
- **Frontend & UI/UX Engineer:** V4+V6 Dark-Native design tokens, `framer-motion` animations, **Interactive Quant Workbench** (`GBM` + `L2 Order Book` + `Daily Puzzle`), `2×2` grid, KaTeX + Shiki rendering, `⌘K` search, photo lightbox.
- **Full-Stack / Content & Automation Engineer:** `/admin` CRUD forms, Cloudinary multi-photo & PDF uploader UI, ATS/RSS ingestion script, initial content seeding (Semester 1 decks/notebooks, 30+ problems, 3 roadmaps, 3+ starter articles, photos).

### 5.2 Phased Implementation Schedule

| Phase | Focus | Key Deliverables | Est. Hrs |
| :--- | :--- | :--- | :--- |
| **Phase 0: Club Infra** | Non-website foundation | `DAU-Quant-Club` GitHub org (or transfer later), official email, Google Shared Drive, Discord/WhatsApp setup, gather Semester 1 materials & event photos. | **12–15 hrs** |
| **Phase 1: Core Shell & Design System** | Repo, DB & Dark-Native UI | Next.js + TS + Tailwind + Framer Motion + shadcn/ui + KaTeX; Supabase project + SQL schema + RLS; Telemetry bar, Navbar, Hero + Quant Workbench, `2×2` grid. | **24–28 hrs** |
| **Phase 2: Admin Auth & Media Engine** | `/admin` foundation | Supabase Auth (Google/Magic Link) + `admin_users` guard; Cloudinary signed upload API + reusable Photo/PDF uploader; `/api/health` keep-alive. | **18–22 hrs** |
| **Phase 3: Curriculum, Sessions & Team** | Core educational modules | Public `/roadmaps`, `/resources`, `/sessions`, `/sessions/[slug]` (Slides PDF + Photo Gallery), `/about` + corresponding `/admin` CRUD tabs. | **24–28 hrs** |
| **Phase 4: Radar, Problems & Research** | High-retention modules | Public `/radar` + `/api/calendar.ics`, `/problems` + `/problems/[slug]` (KaTeX + Hint/Solution), `/research` + `/research/[slug]` + corresponding `/admin` CRUD tabs. | **28–34 hrs** |
| **Phase 5: Automation & Search** | Ingestion & UX polish | GitHub Action ATS/community scraper -> `/admin` Pending Review queue; `⌘K` global search; SEO (`sitemap.xml`, OG images). | **16–20 hrs** |
| **Phase 6: QA, Content Seeding & Launch** | Polish & rollout | Playwright E2E smoke tests, desktop and mobile Lighthouse review, seed Semester 1 & 2 content + 30 problems + 3 articles + photos, deploy on Vercel, launch across DAU. | **18–22 hrs** |

---

## 6. Supabase PostgreSQL Schema

```sql
-- 0. Authorized Club Admins (Allowlist)
CREATE TABLE admin_users (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email        TEXT UNIQUE NOT NULL,
  full_name    TEXT NOT NULL,
  role         TEXT NOT NULL DEFAULT 'editor' CHECK (role IN ('super_admin', 'editor')),
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- 1. Contests, Internships, Fellowships & Hiring Challenges
CREATE TABLE radar_items (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug            TEXT UNIQUE NOT NULL,
  title           TEXT NOT NULL,
  organizer       TEXT NOT NULL,
  category        TEXT NOT NULL CHECK (category IN ('competition', 'internship', 'fellowship', 'challenge')),
  eligibility     TEXT NOT NULL,
  team_size       TEXT,
  location_mode   TEXT DEFAULT 'Online',
  deadline_at     TIMESTAMPTZ,
  event_start_at  TIMESTAMPTZ,
  official_url    TEXT NOT NULL,
  summary         TEXT,
  tags            TEXT[] DEFAULT '{}',
  status          TEXT NOT NULL DEFAULT 'pending_review'
                  CHECK (status IN ('pending_review', 'active', 'archived', 'rejected')),
  source_name     TEXT DEFAULT 'manual',
  source_hash     TEXT UNIQUE,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_radar_status_deadline ON radar_items (status, deadline_at);

-- 2. Quant Problem Bank
CREATE TABLE problems (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code            TEXT UNIQUE NOT NULL,
  slug            TEXT UNIQUE NOT NULL,
  title           TEXT NOT NULL,
  topic           TEXT NOT NULL,
  difficulty      TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
  role_tags       TEXT[] DEFAULT '{}',
  statement_md    TEXT NOT NULL,
  hint_md         TEXT,
  solution_md     TEXT NOT NULL,
  source_credit   TEXT,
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
  pdf_url         TEXT,
  description     TEXT NOT NULL,
  is_free         BOOLEAN DEFAULT TRUE,
  published       BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Learning Roadmaps
CREATE TABLE roadmap_steps (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  track           TEXT NOT NULL CHECK (track IN ('foundations', 'researcher', 'trader', 'developer')),
  phase_number    INT NOT NULL,
  step_order      INT NOT NULL,
  title           TEXT NOT NULL,
  objectives_md   TEXT NOT NULL,
  UNIQUE (track, phase_number, step_order)
);

CREATE TABLE roadmap_step_resources (
  step_id         UUID REFERENCES roadmap_steps(id) ON DELETE CASCADE,
  resource_id     UUID REFERENCES resources(id) ON DELETE CASCADE,
  PRIMARY KEY (step_id, resource_id)
);

-- 5. Sessions, Events & Event Photo Galleries
CREATE TABLE sessions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug            TEXT UNIQUE NOT NULL,
  title           TEXT NOT NULL,
  semester        TEXT NOT NULL,
  session_type    TEXT NOT NULL CHECK (session_type IN ('workshop', 'guest_talk', 'competition', 'reading_group')),
  held_at         TIMESTAMPTZ NOT NULL,
  venue           TEXT,
  speakers        TEXT[] DEFAULT '{}',
  summary_md      TEXT NOT NULL,
  slides_pdf_url  TEXT,
  notebook_url    TEXT,
  recording_url   TEXT,
  rsvp_url        TEXT,
  is_upcoming     BOOLEAN DEFAULT FALSE,
  published       BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE session_photos (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id      UUID REFERENCES sessions(id) ON DELETE CASCADE,
  image_url       TEXT NOT NULL,
  public_id       TEXT NOT NULL,
  caption         TEXT,
  display_order   INT DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Blogs & Research Articles
CREATE TABLE blog_posts (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug            TEXT UNIQUE NOT NULL,
  title           TEXT NOT NULL,
  excerpt         TEXT NOT NULL,
  content_md      TEXT NOT NULL,
  cover_image_url TEXT,
  category        TEXT NOT NULL CHECK (category IN ('concept', 'paper_review', 'project', 'club_update')),
  authors         TEXT[] NOT NULL,
  tags            TEXT[] DEFAULT '{}',
  published       BOOLEAN DEFAULT FALSE,
  published_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Team, Founding Members, Mentors & Alumni
CREATE TABLE team_members (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  role_title      TEXT NOT NULL,
  cohort          TEXT NOT NULL CHECK (cohort IN ('founding', 'current_core', 'faculty_mentor', 'alumni')),
  batch_year      TEXT,
  avatar_url      TEXT,
  github_url      TEXT,
  linkedin_url    TEXT,
  display_order   INT DEFAULT 100
);

-- 8. Homepage Announcements
CREATE TABLE announcements (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message         TEXT NOT NULL,
  link_url        TEXT,
  link_label      TEXT,
  is_active       BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- 9. Dynamic Site Settings (Zero Hardcoded Copy, Links, or Marquee Tags)
CREATE TABLE site_settings (
  key             TEXT PRIMARY KEY,             -- e.g. 'hero_headline', 'join_url', 'marquee_items', 'about_vision_md'
  value_json      JSONB NOT NULL,
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 7. Recommended Repository Folder Structure

```text
dau-quant-website/
├── .github/
│   ├── workflows/
│   │   ├── ci.yml                 # Lint, Typecheck, Build, Playwright
│   │   ├── keepalive.yml          # Pings /api/health every 3 days (Supabase anti-pause)
│   │   ├── backup-db.yml          # Weekly pg_dump backup
│   │   └── sync-radar.yml         # Scheduled ATS/community contest & internship sync
│   └── ISSUE_TEMPLATE/
├── docs/
│   ├── CONTRIBUTING.md
│   └── HANDOVER.md
├── scripts/
│   └── sync-radar.ts              # Ingestion script (Greenhouse/Lever/Ashby/GitHub/RSS)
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
│   │   ├── admin/                 # Protected by Supabase Auth + admin_users middleware
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx           # Overview & Pending Review count
│   │   │   ├── radar/page.tsx
│   │   │   ├── sessions/page.tsx
│   │   │   ├── problems/page.tsx
│   │   │   ├── resources/page.tsx
│   │   │   ├── research/page.tsx
│   │   │   ├── team/page.tsx
│   │   │   └── settings/page.tsx  # Hero copy, Join/Social links, About vision, Marquee tags
│   │   └── api/
│   │       ├── health/route.ts
│   │       ├── market-quotes/route.ts
│   │       ├── calendar.ics/route.ts
│   │       ├── cron/ingest-radar/route.ts
│   │       └── admin/cloudinary-sign/route.ts
│   ├── components/
│   │   ├── ui/                    # shadcn/ui primitives
│   │   ├── layout/                # TelemetryBar, Navbar, Footer, CommandSearch
│   │   ├── workbench/             # GBMSimulator, L2OrderBook, DailyPuzzle
│   │   ├── public/                # CheckerboardGrid, MarqueeRibbon, PhotoLightbox
│   │   └── admin/                 # CloudinaryUploader, MarkdownKaTeXEditor, DataTable
│   └── lib/
│       ├── supabase/              # server.ts, client.ts, middleware.ts, admin-guard.ts
│       ├── cloudinary.ts
│       ├── markdown.ts            # Remark + Rehype KaTeX + Shiki pipeline
│       └── ics.ts
└── ...
```

---

## 8. Infrastructure Cost & Non-Website Club Setup

- **Recurring Infrastructure Cost:** **₹0 / month** across Vercel Hobby, Supabase Free (with 3-day keep-alive), Cloudinary Free, and GitHub Actions. Domain starts free on `*.vercel.app` and later transitions to `quant.daiict.ac.in` (₹0).
- **Week 0 Club Foundation:** Official club email (`quantclub@...`), `DAU-Quant-Club` GitHub org (for `quant-sessions` & `quant-projects`), Google Shared Drive, WhatsApp Announcements Community + Discord Server, and Bitwarden/shared password vault hygiene.
