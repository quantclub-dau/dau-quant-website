import { catalog, searchIndex } from "@/lib/catalog";
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim().toLowerCase() ?? "";
  return Response.json({
    results: [
      {
        title: "Quant League",
        subtitle: "Weekly, monthly and overall leaderboard",
        href: "/league",
        type: "page",
      },
      ...searchIndex(await catalog()),
    ]
      .filter((r) =>
        (r.title + " " + r.subtitle + " " + r.type).toLowerCase().includes(q),
      )
      .slice(0, 25),
  });
}
