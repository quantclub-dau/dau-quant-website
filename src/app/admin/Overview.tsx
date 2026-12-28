import Link from "next/link";
import {
  Bell,
  CalendarDays,
  FileText,
  Images,
  Library,
  Radar,
  Settings2,
  Sigma,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { dateLabel, readable } from "@/lib/schema";
import {
  canOpen,
  canPublish,
  sections,
  writerSections,
  type Section,
} from "./sections";
import type { member } from "@/lib/admin";
import { phase } from "@/lib/quant";
import { adminSchema } from "@/lib/quant-admin";
import { layouts } from "./entries";
import { Access, Recover, type Activity } from "./People";
export type Account = NonNullable<Awaited<ReturnType<typeof member>>>;

async function history({ db }: Account, deleted = false): Promise<Activity[]> {
  const result = await db.rpc("club_activity", { deletions: deleted });
  if (result.error) throw Error("Unable to read coordinator activity");
  return result.data ?? [];
}
export async function Management({
  account,
  area,
  deleted,
}: {
  account: Account;
  area: string;
  deleted: boolean;
}) {
  if (area === "access") {
    const list = await account.db.rpc("list_club_access");
    if (list.error) throw Error("Unable to load access list");
    return <Access people={list.data ?? []} email={account.user.email!} />;
  }
  if (area === "activity") {
    const changes = await history(account, deleted);
    return (
      <section>
        <div className="actions mb-5">
          <Link
            className={"btn small " + (!deleted ? "primary" : "")}
            href="/admin/activity"
          >
            All changes
          </Link>
          <Link
            className={"btn small " + (deleted ? "primary" : "")}
            href="/admin/activity?view=deleted"
          >
            Deleted, can be restored
          </Link>
        </div>
        <p>
          The latest 100 changes. To bring back photos or step readings, restore
          their session, step or resource first.
        </p>
        {changes.length ? (
          changes.map((c) => (
            <div key={c.id} className="ledger-row">
              <div>
                <strong>{c.label}</strong>
                <small>
                  {events[c.event] ?? readable(c.event.toLowerCase())} in{" "}
                  {readable(c.entity)} by {c.actor}, {stamp(c.changed_at)}
                </small>
              </div>
              {c.recoverable && <Recover entry={c} />}
            </div>
          ))
        ) : (
          <p className="blank">
            {deleted ? "Nothing has been deleted." : "No changes yet."}
          </p>
        )}
      </section>
    );
  }
  return <Overview account={account} />;
}
const events: Record<string, string> = {
  INSERT: "Added",
  UPDATE: "Changed",
  DELETE: "Deleted",
};
function stamp(at: string) {
  return (
    dateLabel(at) +
    ", " +
    new Date(at).toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      timeZone: "Asia/Kolkata",
    }) +
    " IST"
  );
}
const tasks: {
  key: string;
  icon: LucideIcon;
  name: string;
  text: string;
  to?: string;
}[] = [
  {
    key: "league",
    icon: Trophy,
    name: "Write a League round",
    text: "Questions, answers and dates for a week",
  },
  {
    key: "sessions",
    icon: CalendarDays,
    name: "Add a session",
    text: "A workshop, talk or competition",
  },
  {
    key: "problems",
    icon: Sigma,
    name: "Add a problem",
    text: "One question for the Problems page",
  },
  {
    key: "research",
    icon: FileText,
    name: "Write an article",
    text: "A concept, paper review or project",
  },
  {
    key: "resources",
    icon: Library,
    name: "Add a resource",
    text: "A book, course, paper or video",
  },
  {
    key: "radar",
    icon: Radar,
    name: "Share an opportunity",
    text: "A contest, internship or fellowship",
  },
  {
    key: "announcements",
    icon: Bell,
    name: "Post an announcement",
    text: "A short notice above every page",
  },
  {
    key: "photos",
    icon: Images,
    name: "Upload session photos",
    text: "Up to 20 pictures at a time",
    to: "/admin/photos",
  },
  {
    key: "settings",
    icon: Settings2,
    name: "Change homepage text",
    text: "Headings, contact links and switches",
    to: "/admin/settings",
  },
];
function Tasks({ role }: { role: Account["role"] }) {
  return (
    <nav className="tasks" aria-label="Common tasks">
      {tasks
        .filter((t) => canOpen(role, t.key))
        .map(({ key, icon: Icon, name, text, to }) => (
          <Link key={key} href={to ?? "/admin/" + key + "?new=1"}>
            <Icon size={20} aria-hidden />
            <span>
              <strong>{name}</strong>
              <small>{text}</small>
            </span>
          </Link>
        ))}
    </nav>
  );
}
type Waiting = { title: string; note: string; href: string; review: boolean };
const kind = (section: Section) =>
  section === "settings" ? "setting" : layouts[section].one;
function List({
  items,
}: {
  items: { title: string; note: string; href: string }[];
}) {
  return items.map((i) => (
    <Link className="ledger-row" href={i.href} key={i.href + i.title}>
      <div>
        <strong>{i.title}</strong>
        <small>{i.note}</small>
      </div>
    </Link>
  ));
}
async function drafts(
  { db, user, role }: Account,
  section: (typeof writerSections)[number],
): Promise<Waiting[]> {
  const all = db
    .from(sections[section])
    .select("id,title,submitted")
    .eq("published", false);
  const { data, error } = await (
    canPublish(role) ? all : all.eq("draft_owner", user.id)
  )
    .order("submitted", { ascending: false })
    .limit(20);
  if (error) throw Error("Unable to load drafts");
  return data.map((d) => ({
    title: d.title,
    review: d.submitted,
    note:
      readable(kind(section)) +
      (d.submitted
        ? canPublish(role)
          ? ", submitted for review"
          : ", with the editors"
        : ", draft"),
    href:
      "/admin/" +
      section +
      (d.submitted && !canPublish(role) ? "" : "?edit=" + d.id),
  }));
}
async function Overview({ account }: { account: Account }) {
  const { role, db } = account;
  const own = writerSections.filter((k) => canOpen(role, k));
  if (!canPublish(role)) {
    const mine = (await Promise.all(own.map((k) => drafts(account, k)))).flat();
    return (
      <section>
        <Tasks role={role} />
        <div className="desk-block">
          <h2>My drafts</h2>
          <List items={mine} />
          {!mine.length && (
            <p>
              Nothing yet. Start with a task above. When you submit a draft, an
              editor checks it and publishes it.
            </p>
          )}
        </div>
      </section>
    );
  }
  const now = new Date().toISOString();
  const [unpublished, radar, dates, scheduled, league] = await Promise.all([
    Promise.all(own.map((k) => drafts(account, k))),
    db
      .from("radar_items")
      .select("id,title,status", { count: "exact" })
      .eq("status", "pending_review")
      .limit(5),
    db
      .from("sessions")
      .select("id,title,held_at")
      .eq("published", true)
      .eq("is_upcoming", true)
      .gte("held_at", now)
      .order("held_at")
      .limit(5),
    db
      .from("blog_posts")
      .select("id,title,published_at")
      .eq("published", true)
      .gt("published_at", now)
      .order("published_at")
      .limit(5),
    db.rpc("quant_admin"),
  ]);
  if ([radar, dates, scheduled].some((r) => r.error))
    throw Error("Unable to load the overview");
  // Without the League tables the rest of this page still works.
  const rounds = league.error ? null : adminSchema.parse(league.data).rounds;
  const at = Date.now();
  const listings = radar.count ?? radar.data!.length;
  const waiting: Waiting[] = [
    ...(listings
      ? [
          {
            title:
              listings +
              (listings === 1 ? " Radar listing" : " Radar listings") +
              " to check",
            note: radar.data!.map((r) => r.title).join(", "),
            href: "/admin/radar?view=review",
            review: true,
          },
        ]
      : []),
    ...(rounds ?? [])
      .filter((r) => !r.published)
      .map((r) => ({
        title: r.title,
        note: "League round, draft",
        href: "/admin/league?edit=" + r.id,
        review: false,
      })),
    ...unpublished.flat(),
  ].sort((a, b) => +b.review - +a.review);
  const open = rounds?.find((r) => r.published && phase(r, at) === "open");
  const next = rounds
    ?.filter((r) => r.published && phase(r, at) === "upcoming")
    .sort((a, b) => Date.parse(a.opens_at) - Date.parse(b.opens_at))[0];
  const agenda = [
    ...(dates.data ?? []).map((d) => ({
      title: d.title,
      at: d.held_at,
      note: "Session",
      href: "/admin/sessions?edit=" + d.id,
    })),
    ...(scheduled.data ?? []).map((d) => ({
      title: d.title,
      at: d.published_at,
      note: "Article goes live",
      href: "/admin/research?edit=" + d.id,
    })),
  ]
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
    .slice(0, 5)
    .map((i) => ({ ...i, note: i.note + ", " + stamp(i.at) }));
  return (
    <section>
      <Tasks role={role} />
      <div className="desk">
        <div className="desk-block">
          <h2>Not on the site yet</h2>
          <List items={waiting.slice(0, 7)} />
          {waiting.length > 7 && (
            <p>
              {waiting.length - 7} more. Open a section and choose Draft to see
              them.
            </p>
          )}
          {!waiting.length && (
            <p>Everything is published. Drafts and submissions appear here.</p>
          )}
        </div>
        <div>
          {rounds && (
            <div className="desk-block">
              <h2>Quant League</h2>
              {open && (
                <List
                  items={[
                    {
                      title: open.title + " is open",
                      note:
                        "Closes " +
                        stamp(open.closes_at) +
                        ". " +
                        open.entered +
                        (open.entered === 1 ? " student" : " students") +
                        " so far.",
                      href: "/admin/league?edit=" + open.id,
                    },
                  ]}
                />
              )}
              {next && (
                <List
                  items={[
                    {
                      title: next.title + " is next",
                      note: "Opens " + stamp(next.opens_at),
                      href: "/admin/league?edit=" + next.id,
                    },
                  ]}
                />
              )}
              {!next && (
                <p>
                  {open
                    ? "No round is scheduled after this one."
                    : "No round is open or scheduled."}{" "}
                  <Link className="accent" href="/admin/league">
                    Plan the next round
                  </Link>
                </p>
              )}
            </div>
          )}
          <div className="desk-block">
            <h2>Coming up</h2>
            <List items={agenda} />
            {!agenda.length && <p>No sessions or scheduled articles.</p>}
          </div>
        </div>
      </div>
    </section>
  );
}
