import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { member } from "@/lib/admin";
import defaults from "@/data/catalog.json";
import Settings from "../Settings";
import LeagueAdmin from "../LeagueAdmin";
import { readable, settings, tables } from "@/lib/schema";
import {
  sections,
  isSection,
  canOpen,
  canPublish,
  type Section,
} from "../sections";
import { signOut } from "../actions";
import Editor, { type Field } from "../Editor";
import { Management, type Account } from "../Overview";
import { z } from "zod";

export default async function Dashboard({
  params,
  searchParams,
}: {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<{ new?: string; view?: string }>;
}) {
  const account = await member();
  if (!account) redirect("/admin/login");
  const [{ path = [] }, query] = await Promise.all([params, searchParams]);
  const name = path[0] ?? "overview";
  const links = [
    "overview",
    "league",
    ...Object.keys(sections),
    "activity",
    "access",
  ].filter((k) => canOpen(account.role, k));
  if (!links.includes(name) || path.length > 1) notFound();
  return (
    <>
      <div className="line mt-8 admin-title">
        <div>
          <span className="label kicker">{readable(account.role)}</span>
          <h1>Club editor</h1>
        </div>
        <form action={signOut}>
          <button className="btn small">Sign out</button>
        </form>
      </div>
      <div className="split admin-grid">
        <nav
          className="track-list admin-links"
          aria-label="Coordinator sections"
        >
          {links.map((k) => (
            <Link
              key={k}
              href={k === "overview" ? "/admin" : "/admin/" + k}
              aria-current={k === name ? "page" : undefined}
            >
              {k === "league" ? "Quant League" : readable(k)}
            </Link>
          ))}
        </nav>
        {name === "league" ? (
          <LeagueAdmin db={account.db} />
        ) : isSection(name) ? (
          <Content
            account={account}
            name={name}
            create={query.new === "1"}
            review={query.view === "review"}
          />
        ) : (
          <Management
            account={account}
            area={name}
            deleted={query.view === "deleted"}
          />
        )}
      </div>
    </>
  );
}
async function Content({
  account,
  name,
  create,
  review,
}: {
  account: Account;
  name: Section;
  create: boolean;
  review: boolean;
}) {
  const { db, user, role } = account;
  const writer = !canPublish(role);
  const table = sections[name];
  const [records, choices] = await Promise.all([
    writer
      ? db
          .from(table)
          .select("*")
          .eq("draft_owner", user.id)
          .eq("published", false)
      : name === "radar"
        ? db.from(table).select("*").order("created_at", { ascending: false })
        : db.from(table).select("*"),
    Promise.all(
      (name === "readings"
        ? ["resources", "roadmap_steps"]
        : name === "photos"
          ? ["sessions"]
          : []
      ).map((t) => db.from(t).select("id,title")),
    ),
  ]);
  if (records.error || choices.some((c) => c.error))
    throw Error("Unable to load editor");
  if (table === "site_settings")
    return (
      <Settings
        existing={records.data.map((r) => r.key)}
        initial={z.object(settings).parse({
          ...defaults.settings,
          ...Object.fromEntries(records.data.map((r) => [r.key, r.value_json])),
        })}
      />
    );
  const fields: Field[] = Object.entries(tables[table].shape)
    .filter(
      ([key]) =>
        key !== "id" &&
        (!writer ||
          !["published", "is_weekly_pick", "published_at"].includes(key)),
    )
    .map(([key, schema]) => {
      const json = z.toJSONSchema(schema, { unrepresentable: "any" });
      const prop = json.anyOf?.[0] ?? json;
      const ref =
        key === "resource_id" || key === "session_id"
          ? 0
          : key === "step_id"
            ? 1
            : -1;
      return {
        key,
        type: String(prop.type),
        options: prop.enum as string[] | undefined,
        required: !schema.isOptional(),
        choices: choices[ref]?.data ?? undefined,
      };
    });
  return (
    <Editor
      key={name + String(create) + String(review)}
      writer={writer}
      create={create}
      review={review}
      fields={fields}
      section={name}
      rows={records.data}
    />
  );
}
