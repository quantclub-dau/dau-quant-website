import { authClient, member } from "@/lib/admin";
import { configured } from "@/lib/catalog";
import { redirect } from "next/navigation";
export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get("code");
  if (code && configured) {
    const db = await authClient();
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (!error && (await member())) redirect("/admin");
    await db.auth.signOut({ scope: "local" });
  }
  redirect("/admin/login?denied=1");
}
