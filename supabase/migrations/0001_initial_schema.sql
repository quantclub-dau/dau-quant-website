begin;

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

alter table public.problems add column quick_answer text;
alter table public.sessions add column slides_pdf_public_id text;
alter table public.blog_posts add column cover_public_id text;
alter table public.resources add column pdf_public_id text;
alter table public.team_members add column avatar_public_id text;

alter table public.admin_users enable row level security;
revoke all on public.admin_users from anon, authenticated;
create unique index admin_email on public.admin_users (lower(email));
create or replace function public.is_club_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.admin_users a join auth.users u on lower(u.email)=lower(a.email)
    where u.id=auth.uid() and u.email_confirmed_at is not null
      and lower(u.email)=lower(auth.jwt()->>'email')
  );
$$;
revoke all on function public.is_club_admin() from public;
grant execute on function public.is_club_admin() to authenticated;

alter table public.radar_items enable row level security;
revoke all on public.radar_items from anon, authenticated;
grant select on public.radar_items to anon, authenticated;
grant insert, update, delete on public.radar_items to authenticated;
create policy visitors on public.radar_items for select to anon, authenticated using (status in ('active','archived'));
create policy editors on public.radar_items for all to authenticated
  using ((select public.is_club_admin())) with check ((select public.is_club_admin()));

alter table public.problems enable row level security;
revoke all on public.problems from anon, authenticated;
grant select on public.problems to anon, authenticated;
grant insert, update, delete on public.problems to authenticated;
create policy visitors on public.problems for select to anon, authenticated using (published);
create policy editors on public.problems for all to authenticated
  using ((select public.is_club_admin())) with check ((select public.is_club_admin()));

alter table public.resources enable row level security;
revoke all on public.resources from anon, authenticated;
grant select on public.resources to anon, authenticated;
grant insert, update, delete on public.resources to authenticated;
create policy visitors on public.resources for select to anon, authenticated using (published);
create policy editors on public.resources for all to authenticated
  using ((select public.is_club_admin())) with check ((select public.is_club_admin()));

alter table public.roadmap_steps enable row level security;
revoke all on public.roadmap_steps from anon, authenticated;
grant select on public.roadmap_steps to anon, authenticated;
grant insert, update, delete on public.roadmap_steps to authenticated;
create policy visitors on public.roadmap_steps for select to anon, authenticated using (true);
create policy editors on public.roadmap_steps for all to authenticated
  using ((select public.is_club_admin())) with check ((select public.is_club_admin()));

alter table public.roadmap_step_resources enable row level security;
revoke all on public.roadmap_step_resources from anon, authenticated;
grant select on public.roadmap_step_resources to anon, authenticated;
grant insert, update, delete on public.roadmap_step_resources to authenticated;
create policy visitors on public.roadmap_step_resources for select to anon, authenticated using (exists (select 1 from public.resources where id=resource_id and published));
create policy editors on public.roadmap_step_resources for all to authenticated
  using ((select public.is_club_admin())) with check ((select public.is_club_admin()));

alter table public.sessions enable row level security;
revoke all on public.sessions from anon, authenticated;
grant select on public.sessions to anon, authenticated;
grant insert, update, delete on public.sessions to authenticated;
create policy visitors on public.sessions for select to anon, authenticated using (published);
create policy editors on public.sessions for all to authenticated
  using ((select public.is_club_admin())) with check ((select public.is_club_admin()));

alter table public.session_photos enable row level security;
revoke all on public.session_photos from anon, authenticated;
grant select on public.session_photos to anon, authenticated;
grant insert, update, delete on public.session_photos to authenticated;
create policy visitors on public.session_photos for select to anon, authenticated using (exists (select 1 from public.sessions where id=session_id and published));
create policy editors on public.session_photos for all to authenticated
  using ((select public.is_club_admin())) with check ((select public.is_club_admin()));

alter table public.blog_posts enable row level security;
revoke all on public.blog_posts from anon, authenticated;
grant select on public.blog_posts to anon, authenticated;
grant insert, update, delete on public.blog_posts to authenticated;
create policy visitors on public.blog_posts for select to anon, authenticated using (published);
create policy editors on public.blog_posts for all to authenticated
  using ((select public.is_club_admin())) with check ((select public.is_club_admin()));

alter table public.team_members enable row level security;
revoke all on public.team_members from anon, authenticated;
grant select on public.team_members to anon, authenticated;
grant insert, update, delete on public.team_members to authenticated;
create policy visitors on public.team_members for select to anon, authenticated using (true);
create policy editors on public.team_members for all to authenticated
  using ((select public.is_club_admin())) with check ((select public.is_club_admin()));

alter table public.announcements enable row level security;
revoke all on public.announcements from anon, authenticated;
grant select on public.announcements to anon, authenticated;
grant insert, update, delete on public.announcements to authenticated;
create policy visitors on public.announcements for select to anon, authenticated using (is_active);
create policy editors on public.announcements for all to authenticated
  using ((select public.is_club_admin())) with check ((select public.is_club_admin()));

alter table public.site_settings enable row level security;
revoke all on public.site_settings from anon, authenticated;
grant select on public.site_settings to anon, authenticated;
grant insert, update, delete on public.site_settings to authenticated;
create policy visitors on public.site_settings for select to anon, authenticated using (true);
create policy editors on public.site_settings for all to authenticated
  using ((select public.is_club_admin())) with check ((select public.is_club_admin()));

commit;
