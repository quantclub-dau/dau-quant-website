import Link from "next/link";
import { ArrowRight, ArrowDown } from "lucide-react";
import Field from "@/components/Field";
import Quotes from "@/components/Quotes";
import { dateLabel, readable } from "@/lib/schema";
import Workbench from "@/components/Workbench";
import { MathText } from "@/components/MathText";
import { catalog } from "@/lib/catalog";
import { ist } from "@/lib/league-scores";
import { phase } from "@/lib/quant";
import { leagueHome } from "@/lib/student";
import Atlas from "@/components/Atlas";
import TrackMap from "@/components/TrackMap";
import { Entry } from "@/components/Editorial";
import { Figure } from "@/components/Figure";
import { Formula } from "@/components/Formula";
import { Level } from "@/components/Level";
const subjects = new Intl.ListFormat("en-IN");
export default async function Home() {
  const [c, league] = await Promise.all([catalog(), leagueHome()]);
  const { hero: h, workbench, marquee_items } = c.settings,
    p = c.problems.find((p) => p.is_weekly_pick);
  const now = Date.now();
  // Rounds arrive newest first, so the last match comes soonest.
  const open = league?.rounds.findLast((r) => phase(r, now) === "open");
  const coming = league?.rounds.findLast((r) => phase(r, now) === "upcoming");
  const round = open ?? coming;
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
  const lately = c.blog_posts.slice(0, 3);
  const surfaces = [
    "z=\\sum_{i=1}^{3} w_i\\,e^{-\\|S_i^{-1}(\\mathbf{x}-\\mu_i)\\|^2}",
    "z=0.22+0.82\\,\\frac{\\sin 10r}{10r}",
    "z=0.46+0.53\\,(x^2-y^2)",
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
            <div className="kicker">{h.kicker}</div>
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
          <Field
            formulas={surfaces.map((tex) => (
              <Formula key={tex} tex={tex} />
            ))}
          />
        </div>
      </section>
      <section className="weekly" aria-label="This week">
        <div className="wrap">
          <Link className="weekly-league" href="/league">
            <span className="weekly-tag">
              {open
                ? "Quant League, open now"
                : coming
                  ? "Quant League, next round"
                  : "Quant League"}
            </span>
            <strong>
              {round?.title ?? "Weekly questions for DAU students"}
            </strong>
            <p>
              {open
                ? "Answer in your own time and climb the season table. Closes " +
                  ist(open.closes_at) +
                  "."
                : coming
                  ? "Opens " +
                    ist(coming.opens_at) +
                    ". Sign in early and choose the name others will see."
                  : "Sign in with your university account and choose the name others will see. Practise until the next round opens."}
            </p>
            <span className="btn primary">
              {open ? "Play this round" : "Join the League"}{" "}
              <ArrowRight aria-hidden />
            </span>
          </Link>
          {p && (
            <Link className="weekly-problem" href={"/problems/" + p.slug}>
              <span className="weekly-tag">Problem of the week</span>
              <strong>{p.title}</strong>
              <MathText>{p.statement_md}</MathText>
              <span className="weekly-go">
                <span className="btn">
                  Solve it <ArrowRight aria-hidden />
                </span>
                <Level value={readable(p.difficulty)} />
              </span>
              <Figure topic={p.topic} />
            </Link>
          )}
        </div>
      </section>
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
      <section className="wrap band">
        <div className="section-head">
          <h2>What we study</h2>
          <p>{subjects.format(marquee_items)}. Pick a topic to practise it.</p>
        </div>
        <Atlas problems={c.problems} />
      </section>
      <section className="wrap band">
        <div className="section-head">
          <h2>One foundation, three roles</h2>
          <p>
            Learn the shared maths first, then follow the work a researcher,
            trader or developer does.
          </p>
        </div>
        <TrackMap steps={c.roadmap_steps} />
      </section>
      <section className="wrap band split home-more">
        <div>
          <h2>Around the club</h2>
          <div className="around">
            {[
              ["Sessions", "Workshops, talks and their slides"],
              ["Radar", "Contest and internship deadlines"],
              ["Resources", "Books and courses by level"],
              ["Roadmaps", "What to learn first, step by step"],
            ].map(([name, desc]) => (
              <Link key={name} href={"/" + name.toLowerCase()}>
                {name}
                <small>{desc}</small>
              </Link>
            ))}
          </div>
        </div>
        {lately.length > 0 && (
          <div>
            <h2>Read a short proof</h2>
            {lately.map((a) => (
              <Entry
                key={a.slug}
                href={"/research/" + a.slug}
                title={a.title}
                subtitle={a.excerpt}
              />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
