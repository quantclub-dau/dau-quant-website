import { cache } from "react";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { configured } from "./catalog";
export async function authClient() {
  const jar = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => jar.getAll(),
        setAll(values) {
          try {
            values.forEach(({ name, value, options }) =>
              jar.set(name, value, options),
            );
          } catch {
            /* Server components cannot set cookies. */
          }
        },
      },
    },
  );
}
import {
  adminPath,
  areaName,
  areas,
  canOpen,
  canPublish,
  roles,
  type MenuGroup,
} from "@/app/admin/sections";
import { z } from "zod";
export async function member() {
  if (!configured) return null;
  const db = await authClient();
  const { data, error } = await db.auth.getUser();
  if (error || !data.user?.email || !data.user.email_confirmed_at) return null;
  const role = z.enum(roles).safeParse((await db.rpc("club_role")).data);
  return role.success ? { db, role: role.data, user: data.user } : null;
}
export async function clubAdmin() {
  const account = await member();
  return account && canPublish(account.role) ? account.db : null;
}
// Reads one switch directly, so a mistake elsewhere in the content cannot lock the editor.
export const codingBoard = cache(
  async (db: Awaited<ReturnType<typeof authClient>>) => {
    const { data } = await db.from("site_settings").select("key,value_json");
    return (
      data?.find((r) => r.key === "league")?.value_json?.show_coding_board ===
      true
    );
  },
);
// The sections this account can open. The coding board keeps its address but leaves
// the menu while visitors can't see it.
export async function adminMenu(
  { db, role }: NonNullable<Awaited<ReturnType<typeof member>>>,
  current?: string,
): Promise<MenuGroup[]> {
  const coding = current === "coding" || (await codingBoard(db));
  return areas
    .map(({ label, entries }) => ({
      label,
      links: entries
        .map((keys) =>
          keys.filter((k) => canOpen(role, k) && (k !== "coding" || coding)),
        )
        .filter((tabs) => tabs.length)
        .map((tabs) => ({
          name:
            tabs.length > 1 && tabs[0] === "resources"
              ? "Learning"
              : areaName(tabs[0]),
          href: adminPath(tabs[0]),
          tabs,
        })),
    }))
    .filter((g) => g.links.length);
}
