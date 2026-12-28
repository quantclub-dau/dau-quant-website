import { cookies } from "next/headers";
import { cache } from "react";
import { authClient } from "./admin";
import { configured, publicClient } from "./catalog";
import { homeSchema, meSchema, type Home } from "./quant";

// Null when nobody is signed in. Visitors without a session cost no extra request.
export const student = cache(async () => {
  if (!configured) return null;
  if (!(await cookies()).getAll().some((c) => /^sb-.*auth-token/.test(c.name)))
    return null;
  const db = await authClient();
  const { data } = await db.auth.getUser();
  if (!data.user) return null;
  const me = meSchema.safeParse((await db.rpc("quant_me")).data);
  if (!me.success) return null;
  const given = data.user.user_metadata?.full_name;
  return {
    db,
    me: me.data,
    suggestion:
      typeof given === "string"
        ? given
            .replace(/[0-9<>@{}\\/]/g, "")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 40)
        : "",
  };
});
export type Student = NonNullable<Awaited<ReturnType<typeof student>>>;

export const empty: Home = {
  now: new Date(0).toISOString(),
  rounds: [],
  players: {},
};
// Null means the League could not be read. An installation without the League
// migration simply has no rounds yet.
export const leagueHome = cache(
  async (): Promise<(Home & { waiting?: boolean }) | null> => {
    const blank = { ...empty, now: new Date().toISOString(), waiting: true };
    if (!configured) return blank;
    try {
      const { data, error } = await publicClient().rpc("quant_home");
      if (error) return error.code === "PGRST202" ? blank : null;
      return homeSchema.parse(data);
    } catch {
      return null;
    }
  },
);
