import { configured, publicClient } from "@/lib/catalog";
export async function GET() {
  if (configured) {
    const { error } = await publicClient()
      .from("site_settings")
      .select("key", { head: true, count: "exact" });
    if (!error)
      return Response.json({
        ok: true,
        db: "connected",
        timestamp: new Date().toISOString(),
      });
  }
  return Response.json({ ok: false, error: "db_unreachable" }, { status: 503 });
}
