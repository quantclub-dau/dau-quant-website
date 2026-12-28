import { notFound, redirect } from "next/navigation";
import { codingBoard, member } from "@/lib/admin";
import defaults from "@/data/catalog.json";
import Settings from "../Settings";
import LeagueAdmin from "../LeagueAdmin";
import Rounds from "../Rounds";
import { adminSchema } from "@/lib/quant-admin";
import { readable, settings, tables } from "@/lib/schema";
import {
  areas,
  sections,
  isSection,
  canOpen,
  canPublish,
  type Section,
} from "../sections";
import Shell from "../Shell";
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
  const groups = Object.entries(areas)
    .map(([label, keys]) => ({
      label,
      keys: keys.filter((k) => canOpen(account.role, k)),
    }))
    .filter((g) => g.keys.length);
  if (!groups.some((g) => g.keys.includes(name)) || path.length > 1) notFound();
  // The coding board keeps its address but leaves the menu while visitors can't see it.
  const coding = name === "coding" || (await codingBoard(account.db));
  return (
    <Shell
      groups={groups.map((g) => ({
        ...g,
        keys: g.keys.filter((k) => k !== "coding" || coding),
      }))}
      current={name}
      role={readable(account.role)}
      email={account.user.email!}
    >
      {name === "league" ? (
        <League db={account.db} />
      ) : name === "coding" ? (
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
    </Shell>
  );
}
async function League({ db }: { db: Account["db"] }) {
  const { data, error } = await db.rpc("quant_admin");
  if (error)
    return (
      <p role="alert">
        The League isn’t set up in this database yet. Apply migration
        0005_native_league.sql, then reload.
      </p>
    );
  return <Rounds data={adminSchema.parse(data)} />;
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
