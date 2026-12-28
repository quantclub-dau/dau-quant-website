import Link from "next/link";
import { ArrowRight, ArrowDown } from "lucide-react";
import Field from "@/components/Field";
import Quotes from "@/components/Quotes";
import { dateLabel, readable } from "@/lib/schema";
import Workbench from "@/components/Workbench";
import { MathText } from "@/components/MathText";
import { catalog } from "@/lib/catalog";
export default async function Home() {
  const c = await catalog(),
    { hero: h, workbench, marquee_items } = c.settings,
    p = c.problems.find((p) => p.is_weekly_pick);
  const now = Date.now();
  const session = c.sessions
    .filter((s) => s.is_upcoming && Date.parse(s.held_at) >= now)
    .sort((a, b) => Date.parse(a.held_at) - Date.parse(b.held_at))[0];
  const radar = c.radar_items
    .filter(
      (r) =>
        r.status === "active" &&
        r.deadline_at &&
        Date.parse(r.deadline_at) >= now,
    )
    .sort((a, b) => Date.parse(a.deadline_at!) - Date.parse(b.deadline_at!))[0];
  const pages = [
    ["Roadmaps", "Compare the maths and programming behind each role."],
    ["Problems", "Try a question before opening the hint or proof."],
    ["League", "Solve the weekly Codeforces problem and check the standings."],
    ["Resources", "Find books, courses and notes by topic and level."],
    ["Radar", "Check deadlines for contests and internships."],
  ];
  return (
    <>
      {c.settings.telemetry.show_market_quotes && <Quotes />}
      {(session || radar) && (
        <aside className="wrap actions py-4 text-sm">
          {session && (
            <Link href={"/sessions/" + session.slug}>
              Next session · {dateLabel(session.held_at)} · {session.title} ↗
            </Link>
          )}
          {radar && (
            <Link href="/radar">
              Closes {dateLabel(radar.deadline_at!)} · {radar.title} ↗
            </Link>
          )}
        </aside>
      )}
      <section className="hero grid-bg">
        <div className="wrap stage">
          <div className="intro">
            <div className="label kicker">{h.kicker}</div>
            <h1>
              {h.headline_prefix}
              <br />
              <em>{h.headline_highlight}</em>
            </h1>
            <p>{h.description}</p>
            <div className="actions">
              <Link href="/roadmaps" className="btn primary">
                {h.primary_cta}
                <ArrowRight />
              </Link>
              <a href="#workbench" className="bench-link">
                {h.secondary_cta} <ArrowDown size={16} aria-hidden />
              </a>
            </div>
          </div>
          <Field />
        </div>
      </section>
      {p && (
        <aside className="weekly-line" aria-label="Featured problem">
          <Link className="wrap" href={"/problems/" + p.slug}>
            <span className="label">Problem of the week</span>
            <strong>{p.title}</strong>
            <span className="weekly-topic">
              {readable(p.topic)} · {readable(p.difficulty)}
            </span>
            <ArrowRight aria-hidden size={20} />
          </Link>
        </aside>
      )}
      <Workbench settings={workbench} slug={p?.slug} answer={p?.quick_answer}>
        {p ? (
          <>
            <h3>{p.title}</h3>
            <MathText>{p.statement_md}</MathText>
          </>
        ) : (
          <p>No puzzle is featured this week.</p>
        )}
      </Workbench>
      <section className="wrap index">
        <div>
          <h2>What we study</h2>
          <p className="subjects">{marquee_items.join(" · ")}</p>
          <dl className="catalog-totals">
            {[
              [new Set(c.roadmap_steps.map((s) => s.track)).size, "Tracks"],
              [c.problems.length, "Problems"],
              [c.resources.length, "Resources"],
            ].map(([total, label]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{total}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          {pages.map(([name, desc]) => (
            <Link key={name} href={"/" + name.toLowerCase()}>
              <h3>{name}</h3>
              <p>{desc}</p>
              <ArrowRight size={20} aria-hidden />
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
