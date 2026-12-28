import { codingBoard } from "@/lib/admin";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { dateLabel, readable } from "@/lib/schema";
import { canOpen, canPublish, sections, writerSections } from "./sections";
import type { member } from "@/lib/admin";
import { leagueHome } from "@/lib/student";
import { phase } from "@/lib/quant";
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
            Recent changes
          </Link>
          <Link
            className={"btn small " + (deleted ? "primary" : "")}
            href="/admin/activity?view=deleted"
          >
            Deleted entries
          </Link>
        </div>
        <p>
          Showing up to 100 changes. Restore a parent entry before its photos or
          reading links.
        </p>
        {changes.length ? (
          changes.map((c) => (
            <div key={c.id} className="ledger-row">
              <div>
                <small>
                  {readable(c.entity)} · {c.event.toLowerCase()}
                </small>
                <strong>{c.label}</strong>
                <small>
                  {c.actor} · {stamp(c.changed_at)}
                </small>
              </div>
              {c.recoverable && <Recover entry={c} />}
            </div>
          ))
        ) : (
          <p className="blank">No matching changes yet.</p>
        )}
      </section>
    );
  }
  return <Overview account={account} />;
}
function stamp(at: string) {
  return (
    dateLabel(at) +
    " · " +
    new Date(at).toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      timeZone: "Asia/Kolkata",
    }) +
    " IST"
  );
}
async function Overview({ account }: { account: Account }) {
  const { role, db } = account;
  const publisher = canPublish(role);
  if (!publisher)
    return (
      <section>
        <h2>My drafts</h2>
        <p>
          Save a draft while you work. Submit it when you’re ready for an editor
          to review it. Submitted drafts are locked until returned.
        </p>
        {writerSections
          .filter((k) => canOpen(role, k))
          .map((k) => (
            <Link key={k} className="ledger-row" href={"/admin/" + k}>
              <strong>{readable(k)}</strong>
              <ArrowRight size={19} />
            </Link>
          ))}
      </section>
    );
  const now = new Date().toISOString();
  const live = (table: string) =>
    db.from(table).select("id", { count: "exact", head: true });
  const [reviews, radar, dates, deadlines, scheduled, changes, league, shown] =
    await Promise.all([
      Promise.all(
        writerSections.map(async (section) => {
          const result = await db
            .from(sections[section])
            .select("id", { count: "exact", head: true })
            .eq("submitted", true);
          if (result.error) throw Error("Unable to count submissions");
          return { section, count: result.count ?? 0 };
        }),
      ),
      db
        .from("radar_items")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending_review"),
      db
        .from("sessions")
        .select("title,held_at")
        .eq("published", true)
        .eq("is_upcoming", true)
        .gte("held_at", now)
        .order("held_at")
        .limit(5),
      db
        .from("radar_items")
        .select("title,deadline_at")
        .eq("status", "active")
        .gt("deadline_at", now)
        .order("deadline_at")
        .limit(5),
      db
        .from("blog_posts")
        .select("title,published_at")
        .eq("published", true)
        .gt("published_at", now)
        .order("published_at")
        .limit(5),
      history(account),
      leagueHome(),
      Promise.all([
        live("sessions").eq("published", true),
        live("radar_items").eq("status", "active"),
        live("league_rounds").eq("published", true),
        live("problems").eq("published", true),
        live("blog_posts").eq("published", true),
        live("resources").eq("published", true),
      ]),
    ]);
  if ([radar, dates, deadlines, scheduled, ...shown].some((r) => r.error))
    throw Error("Unable to load the overview");
  const pending = [
    { section: "radar", count: radar.count ?? 0 },
    ...reviews,
  ].filter((r) => r.count);
  const agenda = [
    ...(dates.data ?? []).map((d) => ({
      title: d.title,
      at: d.held_at,
      label: "Session",
      path: "sessions",
    })),
    ...(deadlines.data ?? []).map((d) => ({
      title: d.title,
      at: d.deadline_at,
      label: "Deadline",
      path: "radar",
    })),
    ...(scheduled.data ?? []).map((d) => ({
      title: d.title,
      at: d.published_at,
      label: "Scheduled article",
      path: "research",
    })),
  ]
    .concat(
      (league?.rounds ?? []).flatMap((r) => {
        const state = phase(r, Date.now());
        return state === "closed"
          ? []
          : [
              {
                title: r.title,
                at: state === "open" ? r.closes_at : r.opens_at,
                label: state === "open" ? "League closes" : "League opens",
                path: "league",
              },
            ];
      }),
    )
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
    .slice(0, 5);
  const site = [
    ["sessions", "Sessions"],
    ["radar", "Radar listings"],
    ["coding", "Coding rounds"],
    ["problems", "Problems"],
    ["research", "Articles"],
    ["resources", "Resources"],
  ].map(([path, label], i) => ({ path, label, count: shown[i].count ?? 0 }));
  if (!(await codingBoard(db))) site.splice(2, 1);
  site.unshift({
    path: "league",
    label: "League rounds",
    count: league?.rounds.length ?? 0,
  });
  return (
    <section className="overview">
      <div className="quick">
        <Link className="btn small primary" href="/admin/sessions?new=1">
          Add session
        </Link>
        <Link className="btn small" href="/admin/research?new=1">
          Write article
        </Link>
        <Link className="btn small" href="/admin/problems?new=1">
          Add problem
        </Link>
        <Link className="btn small" href="/admin/league">
          Manage league
        </Link>
      </div>
      <div className="desk">
        <div className="desk-block">
          <h2>
            Needs review <em>{pending.reduce((n, r) => n + r.count, 0)}</em>
          </h2>
          {pending.length ? (
            pending.map((r) => (
              <Link
                key={r.section}
                className="ledger-row"
                href={"/admin/" + r.section + "?view=review"}
              >
                <strong>
                  {readable(r.section)} · {r.count}
                </strong>
                <ArrowRight size={18} />
              </Link>
            ))
          ) : (
            <p>All submissions have been reviewed.</p>
          )}
        </div>
        <div className="desk-block">
          <h2>Coming up</h2>
          {agenda.length ? (
            agenda.map((item) => (
              <Link
                className="ledger-row"
                href={"/admin/" + item.path}
                key={item.title + item.at}
              >
                <div>
                  <small>
                    {item.label} · {stamp(item.at)}
                  </small>
                  <strong>{item.title}</strong>
                </div>
                <ArrowRight size={18} />
              </Link>
            ))
          ) : (
            <p>No upcoming sessions, rounds, deadlines or articles.</p>
          )}
        </div>
        <div className="desk-block">
          <h2>Live on the site</h2>
          <div className="stock">
            {site.map((s) => (
              <Link key={s.path} href={"/admin/" + s.path}>
                <span>{s.label}</span>
                <b>{s.count || "None yet"}</b>
              </Link>
            ))}
          </div>
        </div>
        <div className="desk-block">
          <h2>Latest changes</h2>
          {!changes.length && <p>No changes recorded yet.</p>}
          {changes.slice(0, 4).map((c) => (
            <div className="ledger-row" key={c.id}>
              <div>
                <small>
                  {readable(c.entity)} · {c.event.toLowerCase()} ·{" "}
                  {stamp(c.changed_at)}
                </small>
                <strong>{c.label}</strong>
              </div>
            </div>
          ))}
          <Link href="/admin/activity" className="accent mt-4">
            View history and restore entries
          </Link>
        </div>
      </div>
    </section>
  );
}
