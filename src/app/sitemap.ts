import type { MetadataRoute } from "next";
import { site } from "@/lib/site";
import { catalog } from "@/lib/catalog";
export const revalidate = 300;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const c = await catalog();
  return [
    "/",
    "/about",
    "/research",
    "/problems",
    "/sessions",
    "/radar",
    "/league",
    ...(c.settings.league.show_coding_board ? ["/league/coding"] : []),
    "/league/drill",
    "/resources",
    "/roadmaps",
    "/privacy",
    "/terms",
    ...c.sessions.map((s) => "/sessions/" + s.slug),
    ...c.blog_posts.map((s) => "/research/" + s.slug),
    ...c.problems.map((s) => "/problems/" + s.slug),
  ].map((path) => ({ url: new URL(path, site).href }));
}
