import { z } from "zod";
import { catalog } from "@/lib/catalog";
const feed = z.object({
  quotes: z
    .array(
      z.object({
        symbol: z.string().min(1).max(24),
        name: z.string().min(1).max(32),
        price: z.number().positive(),
        changePct: z.number(),
      }),
    )
    .min(1)
    .max(4),
});
export async function GET() {
  const { MARKET_QUOTES_URL: url, MARKET_QUOTES_TOKEN: token } = process.env;
  try {
    if (
      url &&
      new URL(url).protocol === "https:" &&
      (await catalog()).settings.telemetry.show_market_quotes
    ) {
      const r = await fetch(url, {
        headers: token ? { Authorization: "Bearer " + token } : {},
        next: { revalidate: 300 },
        redirect: "error",
        signal: AbortSignal.timeout(3500),
      });
      if (r.ok)
        return Response.json({
          ...feed.parse(await r.json()),
          fallback: false,
        });
    }
  } catch {}
  return Response.json({ quotes: [], fallback: true });
}
