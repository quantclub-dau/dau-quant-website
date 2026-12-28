import { dateLabel, readable } from "@/lib/schema";
import type { Section } from "./sections";

// How each section is named and laid out in the editor. Fields missing here still appear, last.
type Layout = {
  one: string;
  main: string[];
  side?: string[];
  more?: string[];
  // Named in the heading of the closed block, so people know what is inside.
  moreLabel?: string;
};
export const layouts: Record<Exclude<Section, "settings">, Layout> = {
  problems: {
    one: "problem",
    main: ["title", "statement_md", "quick_answer", "hint_md", "solution_md"],
    side: ["topic", "difficulty", "code", "is_weekly_pick"],
    more: ["role_tags", "source_credit", "slug"],
    moreLabel: "Tags, source and page address",
  },
  sessions: {
    one: "session",
    main: ["title", "held_at", "venue", "speakers", "summary_md"],
    side: ["session_type", "semester", "is_upcoming"],
    more: [
      "rsvp_url",
      "slides_pdf_url",
      "recording_url",
      "notebook_url",
      "slug",
    ],
    moreLabel: "Sign-up link, slides, recording and page address",
  },
  photos: {
    one: "photo",
    main: ["session_id", "image_url", "caption"],
    side: ["display_order"],
  },
  research: {
    one: "article",
    main: ["title", "excerpt", "content_md"],
    side: ["authors", "category", "tags", "published_at"],
    more: ["cover_image_url", "slug"],
    moreLabel: "Cover picture and page address",
  },
  radar: {
    one: "listing",
    main: ["title", "organizer", "official_url", "summary"],
    side: ["category", "deadline_at", "eligibility", "location_mode"],
    more: ["event_start_at", "team_size", "tags", "slug"],
    moreLabel: "Start date, team size, tags and page address",
  },
  announcements: {
    one: "announcement",
    main: ["message", "link_url", "link_label"],
  },
  resources: {
    one: "resource",
    main: ["title", "author_org", "url", "description"],
    side: ["resource_type", "topic", "difficulty", "is_free"],
    more: ["pdf_url", "slug"],
    moreLabel: "PDF copy and page address",
  },
  roadmaps: {
    one: "step",
    main: ["title", "objectives_md"],
    side: ["track", "phase_number", "step_order"],
  },
  readings: { one: "reading", main: ["step_id", "resource_id"] },
  team: {
    one: "member",
    main: ["name", "role_title", "avatar_url", "linkedin_url", "github_url"],
    side: ["cohort", "batch_year", "display_order"],
  },
};
const names: Record<string, string> = {
  statement_md: "Question",
  hint_md: "Hint",
  solution_md: "Solution",
  summary_md: "What happens in it",
  content_md: "Article",
  objectives_md: "What to do in this step",
  quick_answer: "Answer",
  excerpt: "Short introduction",
  slug: "Page address",
  role_tags: "Suits these roles",
  source_credit: "Where the question comes from",
  is_weekly_pick: "Problem of the week",
  is_upcoming: "List under upcoming sessions",
  is_free: "Free to read",
  held_at: "Date and time",
  published_at: "Publish later",
  deadline_at: "Deadline",
  event_start_at: "Event starts",
  location_mode: "Place",
  official_url: "Official page",
  author_org: "Author or publisher",
  resource_type: "Kind",
  resource_id: "Resource",
  step_id: "Roadmap step",
  session_id: "Session",
  phase_number: "Phase",
  step_order: "Position in the phase",
  display_order: "Position in the list",
  role_title: "Role in the club",
  cohort: "Group",
  batch_year: "Batch",
  link_url: "Link",
  link_label: "Text of the link",
  url: "Link",
  image_url: "Picture",
  avatar_url: "Photo",
  cover_image_url: "Cover picture",
  slides_pdf_url: "Slides (PDF)",
  pdf_url: "PDF copy",
  notebook_url: "Notebook link",
  recording_url: "Recording link",
  rsvp_url: "Sign-up link",
  github_url: "GitHub",
  linkedin_url: "LinkedIn",
};
export const fieldName = (key: string) => names[key] ?? readable(key);
export const hints: Record<string, string> = {
  slug: "The end of the link. Lowercase letters, numbers and hyphens.",
  code: "The next free number is filled in for you.",
  quick_answer: "A number or fraction. Students can check theirs against it.",
  statement_md: "Write maths between dollar signs, such as $x^2$.",
  excerpt: "One or two sentences shown in the list of articles.",
  published_at: "Leave empty to publish straight away.",
  is_upcoming: "It moves to past sessions by itself after the date.",
  message: "Up to 220 characters.",
  link_url: "A page on this site, such as /league, or a full https:// link.",
  display_order: "Lower numbers come first.",
  official_url: "Students apply here, so open it once to check.",
};

export type Row = Record<string, unknown>;
export type Reach =
  "live" | "scheduled" | "review" | "draft" | "hidden" | "rejected" | "always";
// Whether students can see an entry. "Always" marks sections without drafts.
export function reach(row: Row): Reach {
  if (row.status === "active") return "live";
  if (row.status === "pending_review" || row.submitted) return "review";
  if (row.status === "rejected") return "rejected";
  if (row.status === "archived" || row.is_active === false) return "hidden";
  if (row.published === false) return "draft";
  if (row.published_at && Date.parse(String(row.published_at)) > Date.now())
    return "scheduled";
  return row.published || row.is_active ? "live" : "always";
}
export const reachName: Record<Reach, string> = {
  live: "On the site",
  scheduled: "Scheduled",
  review: "Needs review",
  draft: "Draft",
  hidden: "Off the site",
  rejected: "Rejected",
  always: "",
};
const whole = new Set(["problems", "sessions", "research"]);
export const publicPath = (section: Section, row: Row) =>
  whole.has(section)
    ? "/" + section + "/" + row.slug
    : ({
        photos: "/sessions",
        readings: "/roadmaps",
        announcements: "/",
        settings: "/",
        team: "/about",
      }[section as string] ?? "/" + section);

type Choices = Record<string, { id: string; title: string }[] | undefined>;
const named = (choices: Choices, key: string, id: unknown) =>
  choices[key]?.find((c) => c.id === id)?.title;
export function title(row: Row, choices: Choices = {}) {
  return String(
    row.title ??
      row.name ??
      row.message ??
      named(choices, "resource_id", row.resource_id) ??
      row.caption ??
      (row.image_url ? "Picture " + row.display_order : "Untitled"),
  );
}
export function details(row: Row, choices: Choices = {}) {
  const say = (v: unknown) =>
    typeof v === "string" && v ? readable(v) : undefined;
  const parts = row.step_id
    ? ["For " + (named(choices, "step_id", row.step_id) ?? "a removed step")]
    : row.session_id
      ? [named(choices, "session_id", row.session_id)]
      : row.held_at
        ? [dateLabel(String(row.held_at)), row.venue, say(row.session_type)]
        : row.track
          ? [
              say(row.track),
              "phase " + row.phase_number,
              "step " + row.step_order,
            ]
          : row.organizer
            ? [
                row.organizer,
                say(row.category),
                row.deadline_at
                  ? "closes " + dateLabel(String(row.deadline_at))
                  : "no deadline",
              ]
            : [
                row.code,
                say(row.topic),
                say(row.difficulty),
                say(row.resource_type),
                say(row.category),
                row.published_at && dateLabel(String(row.published_at)),
                row.role_title,
              ];
  return parts.filter(Boolean).join(", ");
}
// Newest or first-in-order entries come first, as they do on the site.
export function arrange(rows: Row[]) {
  const key = (r: Row) =>
    r.track
      ? [
          ["foundations", "researcher", "trader", "developer"].indexOf(
            String(r.track),
          ),
          Number(r.phase_number),
          Number(r.step_order),
        ]
      : typeof r.display_order === "number"
        ? [r.display_order]
        : r.held_at
          ? [-Date.parse(String(r.held_at))]
          : r.code
            ? [-Number(String(r.code).replace(/\D/g, ""))]
            : [0];
  return [...rows].sort((a, b) => {
    const x = key(a),
      y = key(b);
    const i = x.findIndex((n, j) => n !== y[j]);
    return i < 0 ? 0 : x[i] - y[i];
  });
}
// Sensible starting values, taken from what the club already wrote.
export function starter(section: Section, rows: Row[]): Row {
  const top = (key: string) =>
    Math.max(0, ...rows.map((r) => Number(r[key]) || 0));
  const row: Row = { id: crypto.randomUUID() };
  if (section === "problems")
    row.code =
      "PROB-" +
      String(
        Math.max(
          0,
          ...rows.map((r) => Number(String(r.code).replace(/\D/g, "")) || 0),
        ) + 1,
      ).padStart(3, "0");
  if (section === "sessions") {
    row.is_upcoming = true;
    row.semester = arrange(rows)[0]?.semester;
  }
  if (section === "resources") row.is_free = true;
  if (section === "team" || section === "photos")
    row.display_order = top("display_order") + 1;
  return row;
}
