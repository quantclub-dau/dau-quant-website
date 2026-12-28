import { areaName } from "@/app/admin/sections";
import { adminMenu, member } from "@/lib/admin";
// Lists only what this account may open. It grants nothing: every admin page checks the role again.
export async function GET() {
  const account = await member();
  const groups = account
    ? (await adminMenu(account)).map((g) => ({
        label: g.label,
        links: g.keys.map((k) => ({
          name: areaName(k),
          href: k === "overview" ? "/admin" : "/admin/" + k,
        })),
      }))
    : [];
  return Response.json(
    { groups },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
