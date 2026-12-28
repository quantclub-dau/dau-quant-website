# Feature Specification: DAU Quant Club Platform & Centralized Hub

**Feature Branch**: `001-dau-quant-platform`  
**Created**: 2026-12-11  
**Status**: Ready for Planning  
**Input**: User description: "Centralized quantitative sciences learning, competition, problem-solving, research, and club management platform for DAU Quant Club (Dhirubhai Ambani University, Gandhinagar) covering Math, Computation, and Quantitative Finance, with full zero-hardcoding admin control."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Explore Math-First Club Hub & Interactive Workbench (Priority: P1)

A DAU student visits the homepage for the first time or returns weekly to check the club's upcoming seminar, active competition deadlines, and weekly math puzzle, and interacts directly with the hero workbench (sampling stochastic paths, inspecting order-book depth, or verifying an answer to the daily puzzle).

**Why this priority**: The homepage is the primary landing experience and establishes the club's math-first quant identity while giving students immediate interactive utility instead of a static brochure.

**Independent Test**: Load the homepage without authentication, verify that the announcement/telemetry strip, hero copy, live computed club counters, `2x2` module grid, and all three interactive workbench tabs function accurately and reflect changes saved by an administrator.

**Acceptance Scenarios**:

1. **Given** published club content and site settings exist, **When** a visitor loads the homepage on desktop or mobile, **Then** they see the active announcement/telemetry bar, club metrics reflecting current counts, and zero hardcoded placeholder text.
2. **Given** a visitor is viewing the homepage workbench, **When** they click "Sample Paths", switch to the Order Book view, or submit an answer in the Daily Puzzle tab, **Then** the simulation regenerates empirical paths, displays depth levels, or validates the submitted answer against the weekly pick without page reload.
3. **Given** the homepage is open, **When** a League round is open or coming up, **Then** a "This week" section names it with its closing or opening time and links to it, beside the weekly problem. With no round, it explains the League and links there.

---

### User Story 2 - Discover & Export Quant Contests and Opportunities (Priority: P1)

A student browses the Contests & Opportunities Radar to filter upcoming mathematics competitions, datathons, trading challenges, fellowships, and internships by category, eligibility, and urgency, and exports deadlines to their personal calendar.

**Why this priority**: Time-sensitive deadlines are the single strongest driver of weekly repeat student visits.

**Independent Test**: Filter listings on `/radar` by category and eligibility, confirm expired items move automatically to the archive view, and download a valid `.ics` calendar file for an item or subscribe to the full club feed.

**Acceptance Scenarios**:

1. **Given** active and expired listings exist, **When** a student opens `/radar`, **Then** active items are ordered by nearest deadline with urgency indicators (`<= 3 days` highlighted) and expired items appear only under the Archived filter.
2. **Given** an active contest or opportunity has a scheduled deadline, **When** a student clicks the calendar export action, **Then** a valid calendar file or calendar deep link is generated with accurate IST/UTC timestamps and official registration URL.

---

### User Story 3 - Administer All Content, Media & Site Copy Without Code (Priority: P1)

An authorized club lead signs into `/admin`, uploads event photos or slide PDFs, updates homepage copy or marquee topics, creates/edits problems, sessions, roadmaps, or articles, and approves or rejects automatically ingested opportunity drafts.

**Why this priority**: Without code-free administration, the platform stalls whenever technical leads are busy with exams or graduate.

**Independent Test**: Sign in with an authorized club account, modify a site setting, upload a photo and PDF, create a new radar item, and approve a pending draft—verifying all updates appear on public routes while unauthorized users are blocked from `/admin`.

**Acceptance Scenarios**:

1. **Given** an unauthenticated user or a user not on the authorized admin allowlist attempts to open `/admin`, **When** the route is requested, **Then** access is denied and no draft or unpublished content is exposed.
2. **Given** an authorized admin creates or updates a session with uploaded photos and slide PDF, or updates homepage site settings, **When** they save, **Then** the uploaded media, PDF link, and updated copy become visible on the public site without modifying code or redeploying.
3. **Given** automated discovery has queued a new opportunity with `pending_review` status, **When** an admin clicks Approve or Reject, **Then** approved items appear on `/radar` immediately and rejected items do not re-appear on subsequent sync runs.

---

### User Story 4 - Follow Role-Based Learning Roadmaps & Resource Library (Priority: P2)

A student interested in becoming a Quant Researcher, Quant Trader, or Quant Developer—or starting from Pure Math & Probability Core—follows a structured Beginner-to-Advanced roadmap and filters the underlying curated resource library by topic, format, and difficulty.

**Why this priority**: Freshmen and sophomores need a clear progression path connecting math foundations to applied quant roles rather than an unorganized list of links.

**Independent Test**: Switch across all 4 roadmap tracks on `/roadmaps`, expand steps to view linked resources, and filter `/resources` by type, topic, and difficulty.

**Acceptance Scenarios**:

1. **Given** roadmap steps and linked resources are published across the 4 tracks (`foundations`, `researcher`, `trader`, `developer`), **When** a student selects a track, **Then** phases display in ordered progression with direct links to each step's curated resources.
2. **Given** a student visits `/resources`, **When** they filter by topic (e.g., Probability) and format (e.g., Book or Repo), **Then** matching free/paid resources render with direct access or downloadable PDFs.

---

### User Story 5 - Practice Quant & Math Interview Problems (Priority: P2)

A student filters the Quant Problem Bank by topic (Probability, Combinatorics, Stochastic Processes, Game Theory, Linear Algebra, Mental Math, Market Making) and difficulty, reads clean mathematical notation, and toggles collapsible hints and step-by-step solutions.

**Why this priority**: Bite-sized math and probability puzzles sustain daily/weekly engagement without requiring the operational risk of an online code judge.

**Independent Test**: Filter `/problems` by topic and difficulty, open `/problems/[slug]`, verify mathematical expressions render cleanly, and verify Hint and Solution remain hidden until explicitly toggled.

**Acceptance Scenarios**:

1. **Given** published problems exist across topics and difficulties, **When** a student opens `/problems/[slug]`, **Then** the problem statement renders mathematical formulas legibly and both Hint and Solution sections start collapsed.
2. **Given** one problem is marked as the weekly pick, **When** a visitor opens the homepage Daily Puzzle widget, **Then** that problem is featured automatically.
3. **Given** a student enters a correct answer, **When** it is checked, **Then** the problem is marked solved on that device and the page offers another problem. On a phone the answer box comes before the hint and solution.

---

### User Story 6 - Browse Session Archives, Event Galleries & Research Articles (Priority: P2)

Students access slides, Colab/GitHub notebooks, recordings, and event photo galleries from past and upcoming club workshops (`/sessions`), as well as student-authored technical articles and proof writeups (`/research`).

**Why this priority**: Preserves institutional knowledge across batches and showcases tangible club output.

**Independent Test**: View upcoming and semester-grouped past sessions on `/sessions`, open a session detail page to view its PDF slides and photo lightbox, and open a published article on `/research/[slug]`.

**Acceptance Scenarios**:

1. **Given** past sessions include attached slide PDFs, notebook links, and event photos, **When** a student opens `/sessions/[slug]`, **Then** they can preview/download slides, open external notebooks, and navigate through photos in a keyboard-accessible lightbox.
2. **Given** an admin saves a research article as a draft (`published = false`), **When** a public visitor opens `/research`, **Then** the draft is excluded until explicitly published.

---

### User Story 7 - Automated Opportunity Discovery & Global Navigation (Priority: P3)

A scheduled background workflow periodically gathers public competition and internship feeds, deduplicates against existing records, and queues new entries for admin review, while visitors can quickly find any problem, contest, session, resource, or article using global `Cmd+K` search and read about the founding team, mentors, and alumni (`/about`).

**Why this priority**: Reduces manual curation effort for leads and improves discoverability once content grows across semesters.

**Independent Test**: Trigger the ingestion workflow against sample feeds twice to verify deduplication (`source_hash`), verify new items arrive as `pending_review`, and use `Cmd+K` search to jump directly to matching items across all content types.

**Acceptance Scenarios**:

1. **Given** an automated sync encounters an opportunity URL already present in the system (including previously rejected ones), **When** the sync runs, **Then** no duplicate entry or re-opened rejected entry is created.
2. **Given** a visitor presses `Cmd+K` (or `Ctrl+K`) on any public page, **When** they type a query, **Then** matching results across Radar, Problems, Resources, Sessions, and Research appear grouped with direct navigation.

---

### Edge Cases

- **Rolling Deadlines:** Internships or fellowships without a fixed closing date (`deadline_at` empty) remain under Active with a "Rolling" label rather than auto-archiving.
- **External Telemetry Unavailability:** If live market quote fetching fails or times out, the top telemetry bar falls back gracefully to club puzzle/seminar status without delaying or crashing page load.
- **Orphaned Media Cleanup:** When an admin deletes an event photo or replaces a cover image/PDF, the system records the media identifier so stored assets can be removed cleanly without breaking public pages.
- **Empty Draft States:** Public modules such as `/research` or upcoming events handle zero active items gracefully with clean empty-state messaging instead of broken layouts.
- **Reduced Motion Preference:** Visitors with OS-level reduced-motion settings experience static transitions and paused marquee motion automatically.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST serve all public pages (`/`, `/radar`, `/roadmaps`, `/resources`, `/sessions`, `/problems`, `/research`, `/about`) dynamically from persisted records and `site_settings` with zero hardcoded club copy, team data, or links.
- **FR-002**: System MUST support full CRUD management in `/admin` for Contests/Opportunities, Problems, Resources, Roadmap Steps, Sessions/Events + Event Photos, Research Articles, Team Members, Announcements, and Site Settings.
- **FR-003**: System MUST restrict `/admin` access and all write operations strictly to authenticated users verified against the `admin_users` allowlist.
- **FR-004**: System MUST allow admins to upload event photos, portraits, cover images, and PDF documents directly from `/admin` using signed upload authorization, storing asset URLs and identifiers in the database.
- **FR-005**: System MUST render mathematical expressions cleanly in problems, roadmaps, sessions, and research articles, keeping problem hints and solutions collapsed by default.
- **FR-006**: System MUST provide an interactive homepage Quant Workbench featuring Stochastic Path Simulation, Order Book Depth visualization, and Daily Puzzle checking.
- **FR-007**: System MUST filter `/radar` entries by category, eligibility, and active/archived status, automatically treating past-deadline items as archived while keeping rolling items active.
- **FR-008**: System MUST expose a subscribable iCalendar (`.ics`) feed and per-item calendar export for active contests and upcoming club events.
- **FR-009**: Scheduled Radar ingestion MUST compute a deterministic `source_hash` from canonical URLs to prevent duplicate or re-queued rejected items, and MUST insert new discoveries strictly as `pending_review`.
- **FR-010**: System MUST provide global `Cmd+K` / `Ctrl+K` search across published Contests, Problems, Resources, Sessions, and Research articles.
- **FR-011**: System MUST support both Dark-first default presentation and a user-selectable Light mode toggle while respecting reduced-motion preferences.
- **FR-012**: System MUST enforce keep-alive health checks and scheduled automated backups to maintain uninterrupted availability on zero-cost infrastructure.

### Key Entities

- **AdminUser**: Authorized club maintainer identified by email and role (`super_admin` | `editor`).
- **SiteSetting**: Key-value configuration entry storing editable homepage copy, cycling taglines, marquee keywords, About vision, social/join links, and telemetry toggles.
- **Announcement**: Active or inactive top-bar club notice with optional action link.
- **RadarItem**: Competition, internship, fellowship, or challenge with organizer, eligibility, team size, deadline, official URL, deduplication `source_hash`, and review status (`pending_review` | `active` | `archived` | `rejected`).
- **Problem**: Numbered quantitative/math question with topic, difficulty, role tags, statement, optional hint, full solution, weekly-pick flag, and publish state.
- **Resource**: Curated book, course, paper, video, repository, or notes entry with topic, difficulty, URL, optional PDF URL, and free/paid flag.
- **RoadmapStep**: Ordered milestone within one of four tracks (`foundations` | `researcher` | `trader` | `developer`), linked many-to-many with Resources.
- **Session & SessionPhoto**: Club workshop, talk, competition, or reading group grouped by semester with slides PDF, notebook/recording/RSVP links, and ordered photo gallery items.
- **BlogPost**: Student-authored research or concept article with category, authors, tags, cover image, and draft/published workflow.
- **TeamMember**: Founding member, current core team member, faculty mentor, or alumni entry with cohort, portrait, and profile links.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Authorized club admins can publish a new contest, problem, or session (including uploading a PDF and 3 event photos) in under 3 minutes without editing code or waiting for a manual deployment.
- **SC-002**: 100% of public club copy, navigation links, announcements, and content items are editable through `/admin`.
- **SC-003** — Record desktop and mobile performance and accessibility audit results. Investigate regressions and verify keyboard use, contrast, layout stability and responsiveness on public routes.
- **SC-004**: Unauthorized requests to `/admin` or write endpoints are rejected 100% of the time; unpublished drafts and `pending_review` radar items never appear on public routes.
- **SC-005**: Repeated scheduled Radar ingestion runs produce zero duplicate entries and zero re-surfaced rejected entries.
- **SC-006**: The full platform operates at ₹0/month recurring infrastructure cost across hosting, database, media storage, and scheduled automation.

## Assumptions

- Initial club team consists of 2–3 student maintainers working under a single official club email account.
- Public students browse content without logging in. Authentication is required for `/admin` maintainers and for answering weekly League questions. Accounts for tracking practice progress remain deferred.
- Automated Radar ingestion targets only public ATS endpoints, open-source community feeds, and RSS feeds that permit automated reading; Indian platforms without public APIs (such as Unstop) are curated manually via `/admin` or GitHub Issue intake forms.

## Completion pass
A visitor can check numerical responses, save problems and mark progress locally without an account. Include at least 30 worked exercises and three original study notes clearly distinguished from member publications. Surface only confirmed social links and published events. Editors can maintain settings without JSON. External jobs require configured credentials and imported listings require review.

## Coordinator workflows and beginner contribution
On public pages, a signed-in coordinator sees an Admin menu in the top bar in place of Get involved. It lists only the sections their role can open. Visitors and students see Get involved, which leads to League sign-in.

The coordinator home asks what the person wants to do and links straight to each common task. Below it come entries that are not on the site yet, the state of the League and what is coming up. Submissions and pending Radar listings come first.

- **CO-001**: Every list and form says in words whether students can see an entry.
- **CO-002**: Publishing and withdrawing are named buttons beside Save. The Enter key never publishes.
- **CO-003**: After each action, a message says what happened and links to the public page when there is one.
- **CO-004**: Rarely needed fields sit in a closed block that opens when one of them needs attention.
- **CO-005**: The page address names the open entry. Leaving with unsaved changes asks first.
- **CO-006**: The round editor lists what is missing before a round can be published.

A super admin can manage the allowlist without granting access to themself. Editors and conveners publish content. A contributor can draft articles and a core member can also draft problems, resources and sessions. They can submit only their own work for review. Editors can return submissions to the author. Keep review authors private. Log changes and allow recovery of deleted content. Support multi-file gallery uploads. Public readers see published counts, a branching track map and highlighted code. Collect visitor metrics only if explicitly enabled on the host.

## Weekly League
A DAU student signs in with a verified `@dau.ac.in` account, chooses a public name and answers the weekly questions. Visitors see round titles, standings and closed rounds without signing in.

- **LG-001**: Only verified `@dau.ac.in` accounts and coordinators can enter. Coordinators who can read answers are never ranked.
- **LG-002**: The database decides eligibility, opening and closing times, attempts and marks. No answer, solution or unopened question reaches a browser early.
- **LG-003**: Numbers allow three attempts at 100, 80 and 60 percent. Several correct options allow two. One correct option allows one.
- **LG-004**: A number question can give each student different values, fixed for that student.
- **LG-005**: A season counts each player's best three quarters of the weekly rounds. Equal totals share a place. Speed never affects a place.
- **LG-006**: A supervised final with a room code decides the champion. Season points break a tie.
- **LG-007**: University emails and student IDs appear only to publishing coordinators.
- **LG-008**: Confidence is optional, shown only to the student and never changes points. The site drops it from coordinator results.
- **LG-009**: Coordinators draft, import, preview, publish and correct rounds, and review attempts. A correction regrades every attempt.
- **LG-010**: The site works before the League migration is applied and shows an empty League.
- **LG-011**: The two-minute drill gives everyone the same daily set. It stores scores on the device and never affects the League.
- **LG-012**: `/privacy` and `/terms` describe the stored data and rules. Update them with any change to sign-in, storage or backups.
- **LG-013**: A round holds one to twelve questions. Coordinators can add questions until it closes, but cannot remove one after a student opens the round.

- **LG-014**: Questions from closed, published rounds appear in the problem bank within five minutes. Cancelled questions stay out, and unpublishing a round removes its questions. Nothing is copied, so corrections carry over.
- **LG-015**: A visitor without a player name reads how the League works before the standings. A player sees the round and standings first.

## Coding board
The Codeforces standings live at `/league/coding` and stay separate from the weekly League. They are hidden by default so students see one League. A publishing coordinator can show them from Settings. While hidden, the address and older `/league` links open the weekly League.

A student can find the weekly Codeforces contest, appear automatically after competing as an official solo entrant, inspect weekly, monthly and overall standings, filter by season, and examine solve history, streaks, winners and released editorials without creating a site account. Each IST week has one individual ICPC problem. Count official contestants only. Award 100 per solve plus 10, 7 or 5 to the first three eligible places. Share tied places. Exclude practice, virtual, team and manager entries.
Only publishing coordinators can manage registration, import a contest link, group rounds by season, preview results, publish, edit, withdraw, release solutions and trigger sync. Scheduled refresh must respect frozen standings, validate responses and retain the previous snapshot on failure.

The board highlights scoring places including ties and shows progress over rounds. Coordinators can hide and restore a handle across all rounds, edit optional names and consolidate renamed handles. Only published contests may supply a public group link.
