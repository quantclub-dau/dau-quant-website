import { createHash, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { due } from "@/lib/league-scores";
import { refreshRound, rounds } from "@/lib/league-sync";
import { hasKeys } from "@/lib/codeforces";

export const maxDuration = 60;
const hash = (v: string) => createHash("sha256").update(v).digest();
export async function POST(req: Request) {
  const {
    CRON_SECRET: token,
    NEXT_PUBLIC_SUPABASE_URL: url,
    SUPABASE_SERVICE_ROLE_KEY: key,
  } = process.env;
  if (
    !token ||
    !timingSafeEqual(
      hash(req.headers.get("authorization") ?? ""),
      hash("Bearer " + token),
    )
  )
    return new Response(null, { status: 401 });
  if (!url || !key) return new Response(null, { status: 503 });
  const db = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const now = Date.now();
  let updated = 0,
    failed = 0;
  try {
    const pending = (await rounds(db)).filter((r) => due(r, now));
    if (pending.length && !hasKeys())
      return new Response(null, { status: 503 });
    for (const r of pending) {
      if (Date.now() - now > 39000) break;
      if (updated + failed) await new Promise((res) => setTimeout(res, 3100));
      try {
        await refreshRound(db, r);
        updated++;
      } catch {
        failed++;
      }
    }
    return Response.json(
      { updated, failed, remaining: pending.length - updated - failed },
      { status: failed ? 502 : 200 },
    );
  } catch {
    return new Response(null, { status: 503 });
  }
}
