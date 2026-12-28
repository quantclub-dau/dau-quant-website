import { clubAdmin } from "@/lib/admin";
import { z } from "zod";
import { createHash } from "node:crypto";
export async function POST(req: Request) {
  const db = await clubAdmin();
  if (!db) return new Response(null, { status: 401 });
  const input = z
    .object({
      public_id: z
        .string()
        .regex(/^dau-quant\/(team|blog|sessions|pdfs)\/[a-zA-Z0-9_.-]+$/),
      resource_type: z.enum(["image", "raw"]),
    })
    .safeParse(await req.json().catch(() => null));
  if (!input.success) return new Response(null, { status: 400 });
  const { public_id, resource_type } = input.data;
  const {
    CLOUDINARY_API_SECRET: secret,
    CLOUDINARY_API_KEY: apiKey,
    CLOUDINARY_CLOUD_NAME: cloud,
  } = process.env;
  if (!secret || !apiKey || !cloud) return new Response(null, { status: 503 });
  const refs = await Promise.all(
    [
      ["team_members", "avatar_public_id"],
      ["blog_posts", "cover_public_id"],
      ["sessions", "slides_pdf_public_id"],
      ["session_photos", "public_id"],
      ["resources", "pdf_public_id"],
    ].map(([table, key]) =>
      db.from(table).select("id").eq(key, public_id).limit(1),
    ),
  );
  if (refs.some((r) => r.error || r.data?.length))
    return Response.json({ deleted: false }, { status: 409 });
  const retained = await db.rpc("retained_media", { asset: public_id });
  if (retained.error || retained.data !== false)
    return Response.json({ deleted: false }, { status: 409 });
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = createHash("sha256")
    .update(
      "invalidate=true&public_id=" +
        public_id +
        "&timestamp=" +
        timestamp +
        secret,
    )
    .digest("hex");
  try {
    const result = await fetch(
      "https://api.cloudinary.com/v1_1/" +
        cloud +
        "/" +
        resource_type +
        "/destroy",
      {
        method: "POST",
        body: new URLSearchParams({
          api_key: apiKey,
          public_id,
          timestamp,
          invalidate: "true",
          signature,
        }),
        signal: AbortSignal.timeout(10000),
      },
    );
    if (result.ok && ["ok", "not found"].includes((await result.json()).result))
      return Response.json({ deleted: true });
  } catch {}
  return Response.json({ deleted: false }, { status: 502 });
}
