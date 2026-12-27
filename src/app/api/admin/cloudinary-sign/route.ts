import { clubAdmin } from "@/lib/admin";
import { createHash } from "node:crypto";
import { z } from "zod";
export async function POST(req: Request) {
  if (!(await clubAdmin())) return new Response(null, { status: 401 });
  const parsed = z
    .object({
      folder: z.enum([
        "dau-quant/sessions",
        "dau-quant/blog",
        "dau-quant/team",
        "dau-quant/pdfs",
      ]),
      resource_type: z.enum(["image", "raw", "auto"]),
    })
    .safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  const {
    CLOUDINARY_API_SECRET: secret,
    CLOUDINARY_CLOUD_NAME: cloudName,
    CLOUDINARY_API_KEY: apiKey,
  } = process.env;
  if (!secret || !apiKey || !cloudName)
    return new Response(null, { status: 503 });
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createHash("sha256")
    .update("folder=" + parsed.data.folder + "&timestamp=" + timestamp + secret)
    .digest("hex");
  return Response.json(
    { signature, timestamp, apiKey, cloudName, ...parsed.data },
    { headers: { "Cache-Control": "no-store" } },
  );
}
