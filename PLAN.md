# DAU Quant Club — Technical Infrastructure, Product & Engineering Master Plan (Finalized)

**Organization:** DAU Quant Club, Dhirubhai Ambani University (formerly DA-IICT), Gandhinagar, India  
**Stage:** Post-Semester 1 (Founding Cohort)  
**Build Team:** 2–3 Students (1 Team Lead + 1–2 Developers/Content Leads)  
**Budget Target:** ₹0/month recurring infrastructure cost  
**Repository:** `madhavthesiya/dau-quant-website` (Private during development)

---

## Locked Architecture & Product Decisions

| Decision Area | Locked Choice | Notes |
| :--- | :--- | :--- |
| **Framework & UI** | **Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui + KaTeX** | Full-stack SSR/ISR + Server Actions in one repo. |
| **Hosting & Backend** | **Vercel Hobby** (`*.vercel.app` initially, custom/university domain later) | Avoids Render Free's 15-min idle / ~60s cold-start lag. Scheduled jobs run via **GitHub Actions**. |
| **Database** | **Supabase (PostgreSQL)** | Includes a lightweight GitHub Actions keep-alive ping every 3 days to prevent Supabase's 7-day inactivity pause during semester breaks. |
| **Media & PDFs** | **Cloudinary (Free Tier)** | Stores event/session photos, team portraits, blog cover images, and session slide PDFs (keeps Supabase's 5 GB egress / 1 GB bucket clean). |
| **Admin Auth & CMS** | **Custom `/admin` Dashboard + Supabase Auth** | Google OAuth / Magic Link gated by an `admin_users` allowlist table so non-coder club leads can manage all content, photos, and PDFs without touching code. |
| **Visual Theme** | **Light-first Editorial ("Research Paper") + Dark Mode Toggle** | Clean `1px` hairlines, `Inter` + `JetBrains Mono` (`tabular-nums`), KaTeX math. |
| **Launch Scope** | **Full Launch Scope** (no rushed MVP cuts) | Includes Blogs & Research, Event/Session Photo Galleries, and Automated Ingestion Review Queue alongside core modules. |

---

## 1. Research & Competitive Benchmarking

### 1.1 Indian University Quant & Finance Clubs

| Club / Institution | Reference Links | What They Do Well | Strategic Takeaway for DAU Quant Club |
| :--- | :--- | :--- | :--- |
| **IIT Bombay — Quant Club / Finance Club** | [quant.tech-iitb.org](https://quant.tech-iitb.org), [UGAC Finance Club](https://ugac.gymkhana.iitb.ac.in/Finance-Club/) | Structured beginner bootcamps (*Quant101*), *Summer of Tech* modules, firm sessions (e.g., Citadel Securities), and IICPC Global QuantFest participation. | **Adopt:** Structured seasonal bootcamps and clean module indexing. |
| **IIT Kharagpur — Quant Club** | [quantclubiitkgp.com](https://www.quantclubiitkgp.com), GitHub: `Quant-Club-IIT-Kharagpur` / `quantclub-iitkgp` | *Summer of Quant* beginner curriculum, open-source Python notebooks (pairs trading, options), and long-form articles/whitepapers. | **Adopt:** Hosting Jupyter notebooks on GitHub linked from Session Archive & Blogs. |
| **IIT Guwahati — Finance & Economics Club (FEC)** | [finnecoiitg.github.io](https://finnecoiitg.github.io/), GitHub: `finnecoiitg` | Cleanly segments into **FEC Quant**, **FEC Capital**, and **FEC De-Fi**, with open-source derivative modeling and options courses. | **Adopt:** Clean separation between educational code repos and the web platform. |
| **IIT Kanpur (FAC), IIT Roorkee, IIT Delhi, BITS Pilani** | [FAC GitHub](https://github.com/Finance-and-Analytics-Club-FAC-IITK), [fincweb.github.io](https://fincweb.github.io/), [caic.iitd.ac.in](https://caic.iitd.ac.in), [bitsquant.org](https://bitsquant.org) | Flagship campus challenges (*R-Street*, *Tryst*), *"How To Quant"* panels, and research publications. | **Adopt:** Anchor the club calendar around workshops, problem-solving, and competition prep. |
| **DAU / DA-IICT Campus Precedent** | [DA-IICT Student Clubs](https://www.daiict.ac.in/dean-students#tab-3), [AI Club DAU (`ai.daiict.ac.in`)](https://ai.daiict.ac.in/) | Active technical clubs at DAU use `*.daiict.ac.in` subdomains backed by Vercel. | **Plan:** Launch on `*.vercel.app`, then request `quant.daiict.ac.in` (or `quant.dau.ac.in`) CNAME from DAU IT/Dean Students. |

### 1.2 International Benchmarks, Platforms & Design Philosophy

- **University Benchmarks:** **[Traders@MIT](https://traders.mit.edu/)**, **[Traders at Berkeley](https://traders.studentorg.berkeley.edu/)** (structured *Quantitative Finance DeCal* syllabus), **[UChicago TDG](https://dgqt.rso.uchicago.edu/)** & **[Maroon Capital](http://mc.uchicago.edu/)**, and **[Cornell Quant Fund](https://cornellquantfund.org/)**.
- **Prep & Competition Ecosystem:**
  - Practice: **[Brainstellar](https://brainstellar.com/)**, **[QuantGuide](https://quantguide.io/)**, **Tradermath**, **[OpenQuant](https://openquant.co/)**.
  - Competitions: **IMC Prosperity**, **WorldQuant IQC / BRAIN**, **Citadel Datathon / Data Open**, **Rotman International Trading Competition (RITC)**, **Kaggle**, and **Unstop** (India-specific challenges).
  - Open-source trackers: [`northwesternfintech/2027QuantInternships`](https://github.com/northwesternfintech/2027QuantInternships), [`quant-scraper/Quant-Internships-New-Grad`](https://github.com/quant-scraper/Quant-Internships-New-Grad), [`SimplifyJobs/Summer-Internships`](https://github.com/SimplifyJobs/Summer-Internships), [`vishnunandan555/interntrack-india`](https://github.com/vishnunandan555/interntrack-india).
- **Visual Design Benchmark:** **[Jane Street](https://www.janestreet.com/)**, **Hudson River Trading**, **Two Sigma**, and **Radix Trading** — understated minimalism, generous whitespace, crisp `1px` borders, neutral sans-serif + monospace metadata, and zero retail crypto/fintech visual noise.

---

## 2. Launch Scope & Feature Prioritization

Since we are **not rushing** an early launch and have sufficient time to build a complete platform, the following scope balances **full feature completeness** with **zero bloat**:

### 2.1 Launch Modules (Full V1)
1. **Homepage (`/`):** Club positioning, urgent deadline/event banner, *Problem of the Week* spotlight, 3 Roadmap entry cards, latest session/blog highlights, and clean club overview.
2. **Contests & Opportunities Radar (`/radar`):** Unified, filterable directory covering **Competitions**, **Internships & Fellowships**, and **Hiring Challenges**, with eligibility, team size, deadline countdown badges (`Closing ≤ 3d`), `.ics` calendar export, and auto-archiving of expired listings.
3. **Learning Roadmaps (`/roadmaps`) + Resource Library (`/resources`):** Structured beginner-to-advanced paths for **Quant Trader**, **Quant Researcher**, and **Quant Developer**, directly linked to the filterable Resource Library (books, courses, lecture notes, papers, videos, GitHub repos).
4. **Session Archive & Events (`/sessions`):** Upcoming events (with RSVP link + `.ics` export) + chronological archive of past club sessions with **Slides PDF (Cloudinary)**, **Colab/GitHub notebooks**, **Recordings**, and **Event Photo Galleries (Cloudinary)**.
5. **Quant Problem Bank (`/problems` & `/problems/[slug]`):** Categorized probability, mental math, brainteasers, market-making, and quant interview questions with KaTeX math rendering and collapsible **Hint** & **Solution** accordions (no complex code judge).
6. **Blogs & Research (`/research` & `/research/[slug]`):** Student-written articles, paper breakdowns, quant concept explainers, and club project writeups with KaTeX math, syntax-highlighted code blocks, and Cloudinary cover images. *(Quality gate: populate ≥ 3 reviewed articles before launch).*
7. **About & Team (`/about`):** Club vision, founding batch, current core team (with Cloudinary portraits, GitHub/LinkedIn), faculty mentors, alumni, and "How to Join" links.
8. **Admin Dashboard (`/admin`):** Protected by Supabase Auth (Google OAuth / Magic Link + `admin_users` allowlist). Full CRUD + Draft/Published status for:
   - Contests & Opportunities (including **Review Queue** for automatically discovered items)
   - Learning Resources & Roadmap Steps
   - Sessions & Events (with multi-photo Cloudinary uploader + PDF upload)
   - Quant Problems (with live KaTeX preview)
   - Blog & Research Posts (Markdown/MDX editor + Cloudinary image upload)
   - Team Members & Homepage Announcements

### 2.2 V2 & Future Enhancements (Post-Launch)
- **V2 (Post-Launch Growth):** Client-side 60-second **Mental Math & EV Speed Drill** widget (no backend), **Monday Weekly Digest** bot posting closing deadlines to Discord/WhatsApp, **Member Project Showcase**.
- **Future (Year 2+):** Optional student login (`@daiict.ac.in` / `@dau.ac.in`) to track solved problems & bookmarks; campus trading competition leaderboard.
- **Explicitly Avoid:** Custom Python/C++ online code judge, custom backtesting/paper-trading engine, decorative live stock ticker widgets, custom discussion forums (use Discord/WhatsApp).

---

## 3. UI/UX & Brand Identity Plan

### 3.1 Visual System
- **Default Theme:** Light-first editorial ("Research Paper / Quantitative Monograph") with persistent Dark Mode ("Terminal") toggle.
- **Colors:**
  - Light: `#FAFAFA` canvas, `#FFFFFF` cards/panels, `#E4E4E7` `1px` borders, `#09090B` primary ink, `#52525B` muted ink.
  - Dark: `#09090B` canvas, `#111114` panels, `#27272A` `1px` borders.
  - Accent: `#0F766E` (Institutional Teal-700) in Light / `#14B8A6` in Dark.
  - Urgency Badges: `#DC2626` (`≤ 3 days`), `#D97706` (`≤ 10 days`), `#15803D` (`Open`).
- **Typography:** `Inter` or `IBM Plex Sans` for UI/prose; `JetBrains Mono` for Problem IDs (`PROB-012`), dates, tags, and `tabular-nums` alignment; **KaTeX** for mathematical formulas.
- **Cloudinary Galleries:** Clean, minimal 3-column grid inside `/sessions/[slug]` event recaps with lightbox preview—no flashy masonry/carousel clutter.

### 3.2 Sitemap
```text
/                         → Homepage
/radar                    → Contests & Opportunities Radar
/roadmaps                 → Quant Trader / Researcher / Developer Paths
/resources                → Filterable Resource Library
/sessions                 → Upcoming Events + Past Sessions & Event Photo Galleries
/sessions/[slug]          → Session Detail (Slides PDF, Notebook, Recording, Photos)
/problems                 → Quant Problem Bank
/problems/[slug]          → Problem View (KaTeX Prompt + Collapsible Hint/Solution)
/research                 → Blogs & Research Articles
/research/[slug]          → Article View (KaTeX + Code + Cover Image)
/about                    → Founding Team, Current Team, Faculty Mentors, Alumni
/admin                    → Protected Admin Dashboard (CRUD, Cloudinary Uploads, Review Queue)
```

---

## 4. Technical Architecture & Sustainability

### 4.1 Stack Breakdown
- **Frontend & Backend:** **Next.js (App Router) + TypeScript** deployed on **Vercel Hobby**. Dynamic public routes use ISR (`revalidate = 60` or on-demand `revalidatePath()` triggered automatically whenever an admin saves content in `/admin`!).
- **Database & Auth:** **Supabase (PostgreSQL + Supabase Auth)**.
  - **Row-Level Security (RLS):** Public `SELECT` allowed only on `published / active` rows; `INSERT / UPDATE / DELETE` restricted strictly to authenticated users present in `admin_users`.
  - **7-Day Inactivity Mitigation:** A lightweight GitHub Action runs every 3 days (`cron: "0 4 */3 * *"`) hitting a tiny `/api/health` endpoint that executes `SELECT 1` on Supabase—guaranteeing the free database never pauses during DAU winter/summer breaks.
- **Media Storage:** **Cloudinary Free Tier** (25 credits/month—plenty for club photos and PDFs).
  - Admin dashboard requests a short-lived signed upload signature from a protected Next.js Route Handler (`/api/admin/cloudinary-sign`), uploads directly from the browser to Cloudinary, and stores only the `secure_url` + `public_id` in Supabase.
- **Automated Backups:** Weekly GitHub Action running `pg_dump` against Supabase (read-only/backup secret) and storing compressed snapshots in a private backup branch/repo or club Google Drive.

### 4.2 Contest & Opportunity Automation Pipeline
1. **Scheduled GitHub Action (`sync-radar.yml`, runs twice weekly):**
   - Polls public **Greenhouse / Lever / Ashby** ATS JSON endpoints for target quant firms + open-source quant internship repos (`northwesternfintech/2027QuantInternships`, `interntrack-india`) + Kaggle RSS.
   - Normalizes title, organizer, URL, deadline, and eligibility, and computes `source_hash = sha256(canonical_url)`.
   - Calls a secret-authenticated Next.js endpoint (`/api/cron/ingest-radar`) or upserts directly into Supabase with `status = 'pending_review'` (`ON CONFLICT (source_hash) DO NOTHING`).
2. **Human-in-the-Loop Approval:** Admin logs into `/admin/radar`, sees the **Pending Review** badge, checks India/undergrad eligibility, and clicks **Approve** (immediately publishes + calls `revalidatePath('/radar')`) or **Reject** (marks `rejected` so the same `source_hash` is never re-queued).
3. **Auto-Expiry & Calendar:** Queries filter `deadline_at >= NOW()` for Active tabs and auto-move past items to Archived; `/api/calendar.ics` serves a live iCalendar feed of active contests and upcoming club events.

---

## 5. Development Roadmap (Complete Launch Plan for 2–3 Students)

Because there is **no rush for an early launch**, we divide work cleanly across **7 structured phases (~135–160 total person-hours, ~8–10 weeks at comfortable college pace of ~6–8 hrs/week per person)**:

### 5.1 Team Roles (3-Person Model)
- **Lead / Backend & Infra (You):** Next.js App Router setup, Supabase schema + RLS + Auth, `/admin` security, Cloudinary signing API, `.ics` feed, GitHub Actions automation, PR reviews.
- **Frontend & UI/UX Engineer:** Design tokens, Light/Dark theme, responsive tables/cards, KaTeX + MDX rendering, Problem Bank accordions, `⌘K` global search, photo lightbox.
- **Full-Stack / Content & Automation Engineer:** `/admin` CRUD forms, Cloudinary upload UI, ATS/RSS ingestion script, initial content seeding (Semester 1 materials, 30+ problems, 3 roadmaps, 3+ starter articles, team/event photos).

### 5.2 Phased Schedule

| Phase | Focus | Key Deliverables | Est. Hrs |
| :--- | :--- | :--- | :--- |
| **Phase 0: Club Infra** | Non-website foundation | `DAU-Quant-Club` GitHub org (or transfer later), official email, Google Shared Drive, Discord/WhatsApp setup, content & photo gathering. | **12–15 hrs** |
| **Phase 1: Core Setup & Design System** | Repo, DB & UI foundation | Next.js + TS + Tailwind + shadcn/ui + KaTeX; Supabase project + SQL migrations + RLS; Light/Dark layout shell, Navbar, Footer, Homepage skeleton. | **20–24 hrs** |
| **Phase 2: Admin Auth & Media Engine** | `/admin` foundation | Supabase Auth (Google/Magic Link) + `admin_users` allowlist guard; Cloudinary signed upload API + reusable Image/PDF uploader component; `/api/health` keep-alive. | **18–22 hrs** |
| **Phase 3: Curriculum & Sessions** | Roadmaps, Resources, Sessions | Public `/roadmaps`, `/resources`, `/sessions`, `/sessions/[slug]` (with Slides PDF & Photo Gallery), `/about` + corresponding `/admin` CRUD tabs. | **24–28 hrs** |
| **Phase 4: Radar, Problems & Blogs** | High-retention modules | Public `/radar` + `/api/calendar.ics`, `/problems` + `/problems/[slug]` (KaTeX + Hint/Solution), `/research` + `/research/[slug]` + corresponding `/admin` CRUD tabs. | **28–34 hrs** |
| **Phase 5: Automation & Search** | Ingestion & UX polish | GitHub Action ATS/community scraper -> `/admin` Pending Review queue; `⌘K` global search; SEO (`sitemap.xml`, OG images). | **16–20 hrs** |
| **Phase 6: QA, Content Seeding & Launch** | Polish & rollout | Playwright E2E smoke tests, Lighthouse ≥ 95 audit, seed full Semester 1 & 2 content + 30 problems + 3 articles + photos, deploy on Vercel, announce to campus. | **18–22 hrs** |

---

## 6. Supabase PostgreSQL Schema (Complete Launch Schema)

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
  pdf_url         TEXT,                         -- Optional Cloudinary PDF URL
  description     TEXT NOT NULL,
  is_free         BOOLEAN DEFAULT TRUE,
  published       BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Learning Roadmaps
CREATE TABLE roadmap_steps (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  track           TEXT NOT NULL CHECK (track IN ('trader', 'researcher', 'developer')),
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
  slides_pdf_url  TEXT,                         -- Cloudinary PDF URL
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
  image_url       TEXT NOT NULL,                -- Cloudinary URL
  public_id       TEXT NOT NULL,                -- Cloudinary public_id for cleanup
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
  cover_image_url TEXT,                         -- Cloudinary URL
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
  avatar_url      TEXT,                         -- Cloudinary URL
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
│   │   │   └── team/page.tsx
│   │   └── api/
│   │       ├── health/route.ts
│   │       ├── calendar.ics/route.ts
│   │       ├── cron/ingest-radar/route.ts
│   │       └── admin/cloudinary-sign/route.ts
│   ├── components/
│   │   ├── ui/
│   │   ├── layout/
│   │   ├── public/
│   │   └── admin/                 # CloudinaryUploader, MarkdownKaTeXEditor, DataTable
│   └── lib/
│       ├── supabase/              # server.ts, client.ts, middleware.ts, admin-guard.ts
│       ├── cloudinary.ts
│       ├── markdown.ts            # Remark + Rehype KaTeX pipeline
│       └── ics.ts
└── ...
```

---

## 8. Infrastructure Cost & Club Operational Setup

- **Monthly / Annual Cost:** **₹0 / month** across Vercel Hobby, Supabase Free (with 3-day keep-alive), Cloudinary Free, and GitHub Actions (public repo or within 2,000 free private mins/month). Domain starts free on `*.vercel.app` and later transitions to `quant.daiict.ac.in` (₹0).
- **Non-Website Infrastructure (Week 0):** Official club email (`quantclub@...`), `DAU-Quant-Club` GitHub org (for `quant-sessions` & `quant-projects`), Google Shared Drive, WhatsApp Announcements Community + Discord Server, and Bitwarden/shared password vault hygiene.
