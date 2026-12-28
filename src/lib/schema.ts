import { z } from "zod";
const text = z.string().trim().min(1);
const url = z.httpUrl();
const link = z.union([url, z.string().regex(/^\/(?![\/\\])[^\\]*$/)]);
const id = z.uuid();
const date = z.iso.datetime({ offset: true });
const entry = {
  slug: text.regex(/^[a-z0-9-]+$/),
  title: text.max(180),
  published: z.boolean(),
};
const strings = z.array(text);
export const tracks = {
  foundations: "Foundations",
  researcher: "Quant Researcher",
  trader: "Quant Trader",
  developer: "Quant Developer",
};
export const settings = {
  navigation: z.object({
    roadmaps: text.max(15),
    problems: text.max(15),
    league: text.max(15).default("League"),
    resources: text.max(15),
    sessions: text.max(15),
    radar: text.max(15),
    research: text.max(15),
    about: text.max(15),
  }),
  hero: z.object({
    kicker: text,
    headline_prefix: text,
    headline_highlight: text,
    description: text,
    primary_cta: text,
    secondary_cta: text,
  }),
  about: z.object({ vision_md: text, how_to_join_md: text }),
  marquee_items: strings.min(1).max(10),
  workbench: z.object({
    default_tab: z.enum(["stoch", "book", "puzzle"]),
    sigma_default: z.number().positive().max(5),
  }),
  telemetry: z.object({ show_market_quotes: z.boolean() }),
  league: z.object({ show_coding_board: z.boolean() }),
  social_links: z.object({
    instagram_url: url.optional(),
    join_url: url.optional(),
    discord_url: url.optional(),
    whatsapp_url: url.optional(),
    github_url: url.optional(),
    linkedin_url: url.optional(),
    email: z.email().optional(),
  }),
};
const image = z.url({
  protocol: /^https$/,
  hostname: /^res\.cloudinary\.com$/,
});
export const tables = {
  problems: z.object({
    ...entry,
    code: text.regex(/^PROB-\d{3,}$/),
    topic: text,
    difficulty: z.enum(["easy", "medium", "hard"]),
    role_tags: strings,
    statement_md: text.min(10),
    hint_md: text.nullish(),
    solution_md: text.min(10),
    quick_answer: text.nullish(),
    source_credit: text.nullish(),
    is_weekly_pick: z.boolean(),
  }),
  resources: z.object({
    ...entry,
    author_org: text.nullish(),
    topic: text,
    resource_type: z.enum([
      "book",
      "course",
      "paper",
      "video",
      "repo",
      "notes",
    ]),
    difficulty: z.enum(["beginner", "intermediate", "advanced"]),
    description: text,
    url,
    pdf_url: url.nullish(),
    pdf_public_id: text.nullish(),
    is_free: z.boolean(),
  }),
  roadmap_steps: z.object({
    track: z.enum(["foundations", "researcher", "trader", "developer"]),
    phase_number: z.int().min(1).max(4),
    step_order: z.int().positive(),
    title: text,
    objectives_md: text,
  }),
  roadmap_step_resources: z.object({ step_id: id, resource_id: id }),
  sessions: z.object({
    ...entry,
    id,
    semester: text,
    session_type: z.enum([
      "workshop",
      "guest_talk",
      "competition",
      "reading_group",
    ]),
    held_at: date,
    venue: text.nullish(),
    speakers: strings,
    summary_md: text,
    slides_pdf_url: url.nullish(),
    slides_pdf_public_id: text.nullish(),
    notebook_url: url.nullish(),
    recording_url: url.nullish(),
    rsvp_url: url.nullish(),
    is_upcoming: z.boolean(),
  }),
  session_photos: z.object({
    session_id: id,
    image_url: image,
    public_id: text,
    caption: text.nullish(),
    display_order: z.int(),
  }),
  team_members: z.object({
    name: text,
    role_title: text,
    cohort: z.enum(["founding", "current_core", "faculty_mentor", "alumni"]),
    batch_year: text.nullish(),
    avatar_url: z
      .union([
        image,
        z.string().regex(/^\/team\/[a-zA-Z0-9_-]+\.(jpg|png|webp|jpeg|avif)$/),
      ])
      .nullish(),
    avatar_public_id: text.nullish(),
    github_url: url.nullish(),
    linkedin_url: url.nullish(),
    display_order: z.int(),
  }),
  blog_posts: z.object({
    ...entry,
    excerpt: text,
    content_md: text,
    cover_image_url: image.nullish(),
    cover_public_id: text.nullish(),
    category: z.enum(["concept", "paper_review", "project", "club_update"]),
    authors: strings.min(1),
    tags: strings,
    published_at: date.nullish(),
  }),
  announcements: z.object({
    message: text.max(220),
    link_url: link.nullish(),
    link_label: text.nullish(),
    is_active: z.boolean(),
  }),
  radar_items: z.object({
    id,
    slug: entry.slug,
    title: text,
    organizer: text,
    category: z.enum(["competition", "internship", "fellowship", "challenge"]),
    eligibility: text,
    team_size: text.nullish(),
    location_mode: text,
    deadline_at: date.nullish(),
    event_start_at: date.nullish(),
    official_url: url,
    summary: text.nullish(),
    tags: strings,
    status: z.enum(["active", "pending_review", "rejected", "archived"]),
  }),
};
export type Rows = {
  [K in keyof typeof tables]: z.infer<(typeof tables)[K]>[];
};
// A closed League question joins the problem bank with the round it came from.
export type Problem = Rows["problems"][number] & {
  tolerance?: number;
  round?: { title: string; slug: string };
};
export type Catalog = Omit<
  Rows,
  "roadmap_step_resources" | "roadmap_steps" | "problems"
> & {
  problems: Problem[];
  roadmap_steps: (Rows["roadmap_steps"][number] & { links: string[] })[];
  settings: z.infer<ReturnType<typeof settingsSchema>>;
};
function settingsSchema() {
  return z.object(settings);
}
export const catalogSchema = z.object({
  problems: tables.problems.array(),
  resources: tables.resources.array(),
  announcements: tables.announcements.array(),
  radar_items: tables.radar_items.array(),
  sessions: tables.sessions.array(),
  session_photos: tables.session_photos.array(),
  team_members: tables.team_members.array(),
  blog_posts: tables.blog_posts.array(),
  roadmap_steps: tables.roadmap_steps.extend({ links: strings }).array(),
  settings: settingsSchema(),
});
export type SearchHit = {
  href: string;
  title: string;
  subtitle: string;
  type: string;
};
export const readable = (s: string) =>
  s.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase());
export const dateLabel = (s: string) =>
  new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(s));
