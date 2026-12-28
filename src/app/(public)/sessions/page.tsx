import { catalog } from "@/lib/catalog";
import { Title, Entry, Empty } from "@/components/Editorial";
import { dateLabel, readable, type Rows } from "@/lib/schema";
import { CalendarPlus } from "lucide-react";
import Link from "next/link";
export const metadata = { title: "Sessions" };
export default async function Sessions() {
  const { sessions } = await catalog();
  const now = Date.now();
  const upcoming = sessions
      .filter((s) => s.is_upcoming && Date.parse(s.held_at) >= now)
      .reverse(),
    past = sessions.filter((s) => Date.parse(s.held_at) < now);
  function row(s: Rows["sessions"][number]) {
    return (
      <Entry
        key={s.slug}
        href={"/sessions/" + s.slug}
        title={s.title}
        subtitle={[readable(s.session_type), s.venue]
          .filter(Boolean)
          .join(" · ")}
        tag={dateLabel(s.held_at)}
      />
    );
  }
  return (
    <>
      <Title eyebrow="Club calendar" title="Sessions">
        Check upcoming workshops and talks, or revisit the materials from a past
        session.
      </Title>
      <div className="wrap inner split">
        <aside>
          <a className="btn" href="/api/calendar.ics">
            <CalendarPlus />
            Download calendar
          </a>
        </aside>
        <div>
          <h2>Upcoming</h2>
          {upcoming.length ? (
            upcoming.map(row)
          ) : (
            <Empty title="No upcoming sessions listed">
              You can still run an experiment in the{" "}
              <Link href="/#workbench">Quant Workbench</Link>.
            </Empty>
          )}
          <h2 className="mt-12">Archive</h2>
          {past.length ? (
            [...new Set(past.map((s) => s.semester))].map((semester) => (
              <section key={semester}>
                <h3>{semester}</h3>
                {past.filter((s) => s.semester === semester).map(row)}
              </section>
            ))
          ) : (
            <p>No past sessions have been published.</p>
          )}
        </div>
      </div>
    </>
  );
}
