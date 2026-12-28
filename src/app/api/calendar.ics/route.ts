import { catalog } from "@/lib/catalog";
import { z } from "zod";
const format = (date: Date) =>
  date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
const esc = (s: string) =>
  s.replace(/[\\,;]/g, "\\$&").replace(/[\r\n]+/g, "\\n");
function fold(line: string) {
  let bytes = 0,
    out = "";
  for (const c of line) {
    const n = Buffer.byteLength(c);
    if (bytes + n > 75) {
      out += "\r\n ";
      bytes = 1;
    }
    bytes += n;
    out += c;
  }
  return out;
}
export async function GET(req: Request) {
  const url = new URL(req.url);
  const parsed = z
    .object({ id: z.uuid(), type: z.enum(["radar", "session"]) })
    .safeParse(Object.fromEntries(url.searchParams));
  if (
    (url.searchParams.has("id") || url.searchParams.has("type")) &&
    !parsed.success
  )
    return new Response("Invalid calendar selection", { status: 400 });
  const { sessions, radar_items } = await catalog();
  const now = new Date();
  const events = [
    ...sessions
      .filter((s) => s.is_upcoming && Date.parse(s.held_at) >= now.getTime())
      .map((s) => ({
        type: "session",
        id: s.id,
        title: s.title,
        at: s.held_at,
        link: new URL("/sessions/" + s.slug, url).href,
      })),
    ...radar_items
      .filter(
        (r) =>
          r.status === "active" &&
          r.deadline_at &&
          Date.parse(r.deadline_at) >= now.getTime() - 7 * 86400000,
      )
      .map((r) => ({
        type: "radar",
        id: r.id,
        title: r.title + " deadline",
        at: r.deadline_at!,
        link: r.official_url,
      })),
  ].filter(
    (e) =>
      !parsed.success ||
      (e.id === parsed.data.id && e.type === parsed.data.type),
  );
  if (parsed.success && !events.length)
    return new Response("Event not found", { status: 404 });
  const data = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Quant Club DAU//Events//EN",
    ...events.flatMap((e) => [
      "BEGIN:VEVENT",
      "UID:" + e.type + "-" + e.id + "@dau-quant",
      "DTSTAMP:" + format(now),
      "DTSTART:" + format(new Date(e.at)),
      "SUMMARY:" + esc(e.title),
      "URL:" + e.link.replace(/[\r\n]/g, ""),
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n");
  return new Response(data, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Cache-Control": "public, s-maxage=300",
      "Content-Disposition": "attachment; filename=dau-quant.ics",
    },
  });
}
