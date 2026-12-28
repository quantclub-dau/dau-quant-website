import { XMLParser } from "fast-xml-parser";
import { z } from "zod";
import { pathToFileURL } from "node:url";
const https = z
  .url({ protocol: /^https$/ })
  .refine((s) => !new URL(s).username && !new URL(s).password);
const boards = z
  .array(
    z.object({
      provider: z.enum(["greenhouse", "lever", "ashby", "rss"]),
      board: z.string(),
      organizer: z.string().trim().min(1),
      category: z
        .enum(["internship", "challenge", "competition", "fellowship"])
        .default("internship"),
    }),
  )
  .min(1);
export function listings(source, payload) {
  const { provider, organizer, category } = source;
  let rows = [];
  if (provider === "rss") {
    if (/<!DOCTYPE|<!ENTITY/i.test(payload)) throw Error("Unsupported feed");
    const feed = new XMLParser({
      processEntities: false,
      parseTagValue: false,
    }).parse(payload);
    const items = feed.rss?.channel?.item;
    rows = (items ? [items].flat() : []).map((p) => [p.title, p.link]);
  } else {
    const data = JSON.parse(payload);
    if (provider === "greenhouse")
      rows = data.jobs.map((p) => [p.title, p.absolute_url, p.location?.name]);
    if (provider === "lever")
      rows = data.map((p) => [p.text, p.hostedUrl, p.categories?.location]);
    if (provider === "ashby")
      rows = data.jobs
        .filter((p) => p.isListed !== false)
        .map((p) => [p.title, p.jobUrl, p.location]);
  }
  return rows
    .filter(
      ([title, url]) =>
        typeof title === "string" &&
        title.trim() &&
        title.length <= 180 &&
        https.safeParse(url).success &&
        (provider === "rss" ||
          /\b(intern(ship)?s?|fellow(ship)?s?)\b/i.test(title)) &&
        /quant|trad(er|ing)|research|math|probability|data scien|algorithm|software engineer|machine learning/i.test(
          title,
        ),
    )
    .map(([title, official_url, location]) => ({
      title,
      official_url,
      organizer,
      category,
      location_mode: location || "See listing",
      eligibility: "Check organizer requirements",
      source_name: provider,
    }));
}
async function read(source) {
  const { provider, board } = source;
  const slug =
    provider === "rss"
      ? null
      : z
          .string()
          .regex(/^[a-zA-Z0-9_-]+$/)
          .parse(board);
  const url =
    provider === "rss"
      ? https.parse(board)
      : {
          greenhouse:
            "https://boards-api.greenhouse.io/v1/boards/" + slug + "/jobs",
          lever: "https://api.lever.co/v0/postings/" + slug + "?mode=json",
          ashby: "https://api.ashbyhq.com/posting-api/job-board/" + slug,
        }[provider];
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, {
        redirect: "error",
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) throw Error("Feed returned " + res.status);
      const payload = await res.text();
      if (payload.length > 12000000) throw Error("Feed too large");
      return listings(source, payload);
    } catch (e) {
      if (attempt === 2) throw e;
      await new Promise((resolve) => setTimeout(resolve, 1500 * (attempt + 1)));
    }
  }
}
async function run() {
  const sources = boards.parse(JSON.parse(process.env.RADAR_SOURCES || "[]"));
  const all = [];
  let failed = false;
  for (const source of sources) {
    try {
      all.push(...(await read(source)));
    } catch {
      failed = true;
      console.error("Unable to read", source.organizer, source.provider);
    }
  }
  console.log(all.length, "candidates");
  if (!process.argv.includes("--dry-run")) {
    const url = new URL(
      "/api/cron/ingest-radar",
      https.parse(process.env.SITE_URL),
    );
    const secret = z.string().min(1).parse(process.env.CRON_SECRET);
    for (let i = 0; i < all.length; i += 50) {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + secret,
        },
        body: JSON.stringify({ items: all.slice(i, i + 50) }),
        redirect: "error",
        signal: AbortSignal.timeout(20000),
      });
      if (!response.ok) throw Error("Import returned " + response.status);
      console.log(await response.json());
    }
  }
  if (failed) process.exitCode = 1;
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) await run();
