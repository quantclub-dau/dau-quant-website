import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { authClient } from "@/lib/admin";
import { configured } from "@/lib/catalog";
export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get("code");
  const jar = await cookies();
  const next = jar.get("league-next")?.value ?? "";
  jar.delete("league-next");
  if (code && configured) {
    const db = await authClient();
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (!error) {
      const { data } = await db.rpc("quant_me");
      if (data?.eligible)
        redirect(
          "/league" + (/^[a-z0-9-]{1,80}$/.test(next) ? "/" + next : ""),
        );
      // Never leave an account from another domain signed in.
      await db.auth.signOut({ scope: "local" });
      redirect("/league?signin=" + (data ? "domain" : "failed"));
    }
  }
  redirect("/league?signin=failed");
}
