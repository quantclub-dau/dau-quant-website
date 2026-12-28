import Link from "next/link";
import { CalendarPlus } from "lucide-react";
import { catalog } from "@/lib/catalog";
import { dateLabel, readable } from "@/lib/schema";
import { Title, Entry, Empty } from "@/components/Editorial";
import { Directory } from "@/components/Directory";
export const metadata = { title: "Opportunity radar" };
export default async function Radar({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const [c, initial] = await Promise.all([catalog(), searchParams]);
  const now = Date.now(),
    archived = initial.view === "archived";
  const rows = c.radar_items.filter(
    (r) =>
      archived ===
      (r.status === "archived" ||
        (!!r.deadline_at && Date.parse(r.deadline_at) < now)),
  );
  return (
    <>
      <Title eyebrow="Opportunities" title="Quant radar">
        Find competitions, internships and fellowships. Check eligibility and
        registration on the organizer’s site.
      </Title>
      <div className="wrap inner">
        <div className="actions mb-8">
          {["Active", "Archived"].map((v, i) => (
            <Link
              key={v}
              className={"btn small " + (!!i === archived ? "primary" : "")}
              href={i ? "/radar?view=archived" : "/radar"}
            >
              {v}
            </Link>
          ))}
          <a className="btn small" href="/api/calendar.ics">
            <CalendarPlus />
            Calendar feed
          </a>
        </div>
        {rows.length ? (
          <Directory
            key={String(archived)}
            initial={initial}
            rows={rows.map((r) => {
              const days = r.deadline_at
                ? Math.ceil((Date.parse(r.deadline_at) - now) / 86400000)
                : null;
              return {
                title: r.title,
                href: r.official_url,
                desc: [r.organizer, r.location_mode, r.team_size, r.summary]
                  .filter(Boolean)
                  .join(" · "),
                meta: r.deadline_at
                  ? dateLabel(r.deadline_at) +
                    (days !== null && days <= 3 && !archived
                      ? " · " + days + "d left"
                      : "")
                  : "Rolling",
                fields: {
                  Category: [readable(r.category)],
                  Eligibility: [r.eligibility],
                },
                download:
                  r.deadline_at && !archived
                    ? "/api/calendar.ics?type=radar&id=" + r.id
                    : undefined,
                action: "Add to calendar",
              };
            })}
          />
        ) : (
          <Empty
            title={archived ? "No archived listings" : "No active listings"}
          >
            Browse the official competition sites below for schedules and
            updates.
          </Empty>
        )}
        <div className="split mt-16">
          <h2>Competition sites</h2>
          <div>
            <Entry
              href="https://prosperity.imc.com/"
              title="IMC Prosperity"
              subtitle="Trading challenge"
            />
            <Entry
              href="https://www.kaggle.com/competitions"
              title="Kaggle"
              subtitle="Data science competitions"
            />
          </div>
        </div>
      </div>
    </>
  );
}
