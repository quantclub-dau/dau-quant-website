import { adminMenu, member } from "@/lib/admin";
// Lists only what this account may open. It grants nothing: every admin page checks the role again.
export async function GET() {
  const account = await member();
  const groups = account ? await adminMenu(account) : [];
  return Response.json(
    { groups },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
