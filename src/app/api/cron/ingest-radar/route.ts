import { createHash, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { tables } from "@/lib/schema";

const batch = z.object({
  items: tables.radar_items
    .omit({ id: true, slug: true, status: true })
    .extend({
      title: z.string().trim().min(1).max(180),
      source_name: z.string().trim().min(1).max(150),
      tags: z.array(z.string().trim().min(1).max(80)).max(12).default([]),
      location_mode: z.string().trim().min(1).default("See listing"),
      official_url: z
        .url({ protocol: /^https$/ })
        .max(2048)
        .refine((v) => {
          const u = new URL(v);
          return !u.username && !u.password;
        }),
    })
    .array()
    .min(1)
    .max(100),
});
function digest(s: string) {
  return createHash("sha256").update(s).digest();
}
export async function POST(req: Request) {
  const {
    CRON_SECRET: secret,
    SUPABASE_SERVICE_ROLE_KEY: key,
    NEXT_PUBLIC_SUPABASE_URL: url,
  } = process.env;
  if (
    !secret ||
    !timingSafeEqual(
      digest(req.headers.get("authorization") ?? ""),
      digest("Bearer " + secret),
    )
  )
    return new Response(null, { status: 401 });
  if (Number(req.headers.get("content-length")) > 512000)
    return new Response(null, { status: 413 });
  const raw = await req.text();
  if (raw.length > 512000) return new Response(null, { status: 413 });
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response(null, { status: 400 });
  }
  const result = batch.safeParse(body);
  if (!result.success) return new Response(null, { status: 400 });
  if (!url || !key) return new Response(null, { status: 503 });
  const rows = result.data.items.map((item) => {
    const link = new URL(item.official_url);
    for (const k of [...link.searchParams.keys()])
      if (/^(utm_|gh_src$|lever-source$)/i.test(k)) link.searchParams.delete(k);
    link.searchParams.sort();
    const source_hash = digest(link.href).toString("hex");
    return {
      ...item,
      slug: "radar-" + source_hash,
      status: "pending_review",
      source_hash,
    };
  });
  const db = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await db
    .from("radar_items")
    .upsert(rows, { onConflict: "source_hash", ignoreDuplicates: true })
    .select("id");
  if (error) return new Response(null, { status: 502 });
  return Response.json({
    inserted: data.length,
    skipped_duplicates: rows.length - data.length,
  });
}
