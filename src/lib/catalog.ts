import { cache } from "react";
import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import local from "@/data/catalog.json";
import {
  catalogSchema,
  type Catalog,
  type SearchHit,
  readable,
} from "./schema";
import { closedQuestions } from "./closed-questions";
export const configured = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
);
export function publicClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
async function readDatabase() {
  const db = publicClient();
  const queries = {
    site_settings: db.from("site_settings").select("key,value_json"),
    problems: db
      .from("problems")
      .select("*")
      .eq("published", true)
      .order("code", { ascending: false }),
    resources: db
      .from("resources")
      .select("*")
      .eq("published", true)
      .order("title"),
    roadmap_steps: db
      .from("roadmap_steps")
      .select("*,resources(slug)")
      .order("phase_number")
      .order("step_order"),
    sessions: db
      .from("sessions")
      .select("*")
      .eq("published", true)
      .order("held_at", { ascending: false }),
    session_photos: db
      .from("session_photos")
      .select("*")
      .order("display_order"),
    blog_posts: db
      .from("blog_posts")
      .select("*")
      .eq("published", true)
      .order("published_at", { ascending: false }),
    radar_items: db
      .from("radar_items")
      .select("*")
      .in("status", ["active", "archived"])
      .order("deadline_at", { nullsFirst: false }),
    team_members: db.from("team_members").select("*").order("display_order"),
    announcements: db.from("announcements").select("*").eq("is_active", true),
  };
  const results = await Promise.all(
    Object.entries(queries).map(async ([key, query]) => {
      const { data, error } = await query;
      if (error) throw new Error("Unable to load " + key);
      return [key, data] as const;
    }),
  );
  const data = Object.fromEntries(results);
  return {
    ...data,
    settings: {
      ...local.settings,
      ...Object.fromEntries(
        data.site_settings.map((row) => [row.key, row.value_json]),
      ),
    },
    roadmap_steps: data.roadmap_steps.map((step) => ({
      ...step,
      links: step.resources.map((r: { slug: string }) => r.slug),
    })),
  };
}
// Shared between pages, because every page lists problems in its search box.
const leagueProblems = unstable_cache(
  () => closedQuestions(publicClient()),
  ["league-problems", process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""],
  { revalidate: 300, tags: ["league-problems"] },
);
export const catalog = cache(async (): Promise<Catalog> => {
  if (
    !configured &&
    (process.env.NEXT_PUBLIC_SUPABASE_URL ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  )
    throw new Error("Incomplete catalog configuration");
  const [data, league] = configured
    ? await Promise.all([
        readDatabase(),
        // Trouble in the League never takes the rest of the site down.
        leagueProblems().catch(() => []),
      ])
    : [local, []];
  const parsed = catalogSchema.parse(data) as Catalog;
  parsed.problems = [...league, ...parsed.problems.filter((p) => p.published)];
  parsed.resources = parsed.resources.filter((r) => r.published);
  parsed.sessions = parsed.sessions.filter((r) => r.published);
  parsed.blog_posts = parsed.blog_posts.filter(
    (r) =>
      r.published &&
      (!r.published_at || Date.parse(r.published_at) <= Date.now()),
  );
  parsed.announcements = parsed.announcements.filter((r) => r.is_active);
  parsed.radar_items = parsed.radar_items.filter((r) =>
    ["active", "archived"].includes(r.status),
  );
  return parsed;
});
export function searchIndex(c: Catalog): SearchHit[] {
  return [
    ...c.problems.map((p) => ({
      type: "problem",
      title: p.title,
      subtitle: (p.round ? "Quant League" : p.code) + " · " + readable(p.topic),
      href: "/problems/" + p.slug,
    })),
    ...c.resources.map((r) => ({
      type: "resource",
      title: r.title,
      subtitle: r.author_org ?? r.topic,
      href: r.url,
    })),
    ...c.sessions.map((s) => ({
      type: "session",
      title: s.title,
      subtitle: s.semester,
      href: "/sessions/" + s.slug,
    })),
    ...c.blog_posts.map((p) => ({
      type: "research",
      title: p.title,
      subtitle: p.authors.join(", "),
      href: "/research/" + p.slug,
    })),
    ...c.radar_items
      .filter(
        (r) =>
          r.status === "active" &&
          (!r.deadline_at || Date.parse(r.deadline_at) > Date.now()),
      )
      .map((r) => ({
        type: "radar",
        title: r.title,
        subtitle: r.organizer,
        href: r.official_url,
      })),
  ];
}
