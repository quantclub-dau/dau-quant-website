import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { catalog } from "@/lib/catalog";
import { ist } from "@/lib/league-scores";
import {
  award,
  phase,
  roundSchema,
  roundTable,
  seasonTable,
} from "@/lib/quant";
import { outcome } from "@/lib/quant-rules";
import { sums, today } from "@/lib/drill";
import { leagueHome, student } from "@/lib/student";
import { Figure } from "@/components/Figure";
import Countdown from "./Countdown";
import SeasonBoard from "./Season";
import { NameForm, Rename, SignIn, Start } from "./Join";
import { Calibration, Slots } from "./Charts";
import { leaveSession } from "./actions";
import "./quant.css";

export const metadata = {
  title: "Quant League",
  description:
    "Weekly maths and probability questions for students at Dhirubhai Ambani University, with season standings and worked solutions.",
};
// Leave out a loading.tsx here. With React 19.2 it sometimes left the refreshed
// page waiting forever after a student saved their name.
export const dynamic = "force-dynamic";

// The award ladder itself: what a 50 point question pays on each attempt.
function Ladder() {
  return (
    <figure className="lg-ladder">
      <svg
        viewBox="0 0 300 170"
        role="img"
        aria-label="A 50 point question pays 50 on the first attempt, 40 on the second and 30 on the third."
      >
        <path className="lg-guides" d="M0 140H300" />
        {[1, 2, 3].map((n) => {
          const v = award(50, n),
            h = v * 2.1;
          return (
            <g key={n} transform={"translate(" + (n - 1) * 104 + ",0)"}>
              <rect
                x="6"
                y={140 - h}
                width="80"
                height={h}
                rx="3"
                opacity={1.18 - n * 0.24}
              />
              <text x="46" y={140 - h - 9}>
                {v}
              </text>
              <text x="46" y="161" className="lg-axis">
                {["First", "Second", "Third"][n - 1]}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption>Points for a 50 point question, by attempt</figcaption>
    </figure>
  );
}
export default async function League({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const [home, account, { settings }] = await Promise.all([
    leagueHome(),
    student(),
    catalog(),
  ]);
  const me = account?.me;
  if (!home)
    return (
      <div className="wrap inner" role="alert">
        <h1>Quant League</h1>
        <p>The League could not be loaded. Your answers and scores are safe.</p>
        <Link href="/league" className="btn">
          Retry
        </Link>
      </div>
    );
  const now = Date.parse(home.now);
  const live = home.rounds.findLast((r) => phase(r, now) === "open");
  const next = home.rounds.findLast((r) => phase(r, now) === "upcoming");
  const current = live ?? next;
  const seasons = [...new Set(home.rounds.map((r) => r.season))];
  const season =
    typeof query.season === "string" && seasons.includes(query.season)
      ? query.season
      : (live?.season ??
        home.rounds.find((r) => phase(r, now) === "closed")?.season ??
        seasons[0]);
  const table = seasonTable(home, season ?? "");
  const past = home.rounds.filter(
    (r) => r.season === season && phase(r, now) === "closed",
  );
  const numbers = new Map(table.rounds.map((r, i) => [r.slug, i + 1]));
  const final = past.find((r) => r.kind === "final");
  const champions = final
    ? roundTable(home, final.slug).filter((r) => r.place === 1 && r.total > 0)
    : [];
  const mine = table.rows.find((r) => r.id === me?.id);
  const entered = !!live && !!me?.rounds.some((r) => r.slug === live.slug);
  // Shows a returning student that a question was added since their last visit.
  const opened =
    entered && account
      ? roundSchema.safeParse(
          (await account.db.rpc("quant_round", { round_slug: live.slug })).data,
        ).data
      : undefined;
  const left =
    opened?.questions?.filter((q) => !outcome(q).done).length ?? null;
  // Newcomers read this before the standings. Players find it further down.
  const rules = (
    <section className="band lg-rules" id="rules">
      <div>
        <h2>How it works</h2>
        {!me?.name && (
          <ol className="lg-steps">
            <li>Sign in with your DAU Google account and choose a name.</li>
            <li>Answer the questions any time before the round closes.</li>
            <li>See the solutions and your place once it closes.</li>
          </ol>
        )}
        <Ladder />
      </div>
      <dl>
        <dt>Harder questions earn more</dt>
        <dd>
          A round stays open for days, and new questions can appear until it
          closes. There is no timer, and speed never decides a place. Equal
          points share a place.
        </dd>
        <dt>A second try costs a little</dt>
        <dd>
          Number questions give three attempts, worth 100%, 80% and 60%.
          Questions with several correct options give two. Single choice gives
          one.
        </dd>
        <dt>The numbers are yours</dt>
        <dd>
          Some questions give each student different values, so a friend’s
          answer won’t fit. Discuss the method after the round closes.
        </dd>
        <dt>The final decides the champion</dt>
        <dd>
          Each semester ends with a short supervised final on campus. Season
          points break a tie. Coordinators who can see answers play without a
          rank.
        </dd>
      </dl>
    </section>
  );
  return (
    <>
      <section className="grid-bg lg-hero">
        <div className="wrap">
          <div>
            {season && <p className="kicker">{season}</p>}
            <h1>Quant League</h1>
            <p>
              New questions every week on probability, strategy and markets.
              Work on paper, take your time, and climb the season table.
            </p>
            {me?.eligible && (
              <div className="lg-who">
                {me.name ? (
                  <>
                    <span>
                      Playing as <strong>{me.name}</strong>
                      {me.staff && " (unranked)"}
                    </span>
                    <Rename name={me.name} />
                  </>
                ) : (
                  <span>Signed in</span>
                )}
                <form action={leaveSession}>
                  <button className="lg-link">Sign out</button>
                </form>
              </div>
            )}
          </div>
          <div className="lg-live">
            {query.signin && !me?.eligible && (
              <p role="alert" className="lg-alert">
                {query.signin === "domain"
                  ? "The League is for DAU students. Sign in with your @dau.ac.in account."
                  : "Sign-in didn’t finish. Try again."}
              </p>
            )}
            {current ? (
              <>
                <p className="lg-status" data-live={!!live || undefined}>
                  {live
                    ? live.kind === "final"
                      ? "Season final is open"
                      : "Open now"
                    : "Next round"}
                </p>
                <h2>{current.title}</h2>
                <Slots questions={current.questions} />
                <Countdown
                  key={current.slug + (live ? "-open" : "")}
                  to={live ? live.closes_at : current.opens_at}
                  now={home.now}
                  label={live ? "Closes in" : "Opens in"}
                />
                <small className="lg-when">
                  {live
                    ? "Closes " + ist(live.closes_at)
                    : "Opens " + ist(current.opens_at)}
                </small>
              </>
            ) : (
              <>
                <h2>
                  {past.length
                    ? "The next round is being written"
                    : "The first round hasn’t been announced yet"}
                </h2>
                <p>
                  {me?.name
                    ? "You’re in. Your name is saved for the first round."
                    : home.waiting
                      ? "Warm up with a practice problem or the two-minute drill."
                      : "Sign in now to choose your name, then practise while you wait."}
                </p>
              </>
            )}
            {!me?.eligible ? (
              !home.waiting ? (
                <SignIn next={live?.slug} />
              ) : (
                <Link className="btn" href="/problems">
                  Try a practice problem <ArrowRight aria-hidden />
                </Link>
              )
            ) : !me.name ? (
              <NameForm suggestion={account!.suggestion} />
            ) : live ? (
              entered ? (
                <>
                  <Link className="btn primary" href={"/league/" + live.slug}>
                    Continue the round <ArrowRight aria-hidden />
                  </Link>
                  {left !== null && (
                    <small className="lg-when">
                      {left
                        ? left +
                          (left === 1 ? " question" : " questions") +
                          " left to answer"
                        : "You’ve answered every question so far"}
                    </small>
                  )}
                </>
              ) : (
                <Start slug={live.slug} final={live.kind === "final"} />
              )
            ) : (
              <Link className="btn" href="/problems">
                Practise while you wait <ArrowRight aria-hidden />
              </Link>
            )}
          </div>
        </div>
      </section>
      <div className="wrap lg">
        {champions.length > 0 && (
          <section className="lg-champion">
            <p className="kicker">
              {champions.length > 1 ? "Joint champions" : "Champion"}, {season}
            </p>
            <h2>{champions.map((c) => c.name).join(" and ")}</h2>
            <Link className="accent" href={"/league/" + final!.slug}>
              See the final
            </Link>
          </section>
        )}
        {!me?.name && rules}
        <section className="band" id="season">
          <div className="section-head">
            <h2>Season table</h2>
            {seasons.length > 1 ? (
              <nav className="lg-seasons" aria-label="Seasons">
                {seasons.map((s) => (
                  <Link
                    key={s}
                    href={"/league?season=" + encodeURIComponent(s) + "#season"}
                    aria-current={s === season ? "page" : undefined}
                  >
                    {s}
                  </Link>
                ))}
              </nav>
            ) : (
              <p>
                Your best three quarters of the rounds count, so one busy week
                never ends a season.
              </p>
            )}
          </div>
          {table.rows.length ? (
            <SeasonBoard key={season} season={table} me={me?.id} />
          ) : (
            <div className="lg-none">
              <h3>Standings start after the first round closes</h3>
              <p>Every player with an answer in the round appears here.</p>
            </div>
          )}
        </section>
        {me?.name && (mine || me.calibration.length > 0) && (
          <section className="band lg-me">
            <div className="section-head">
              <h2>Your season</h2>
              <p>This chart is shown only to you.</p>
            </div>
            <div className="lg-me-grid">
              {mine && (
                <dl>
                  <div>
                    <dt>Place</dt>
                    <dd>
                      {mine.place}
                      <small> of {table.rows.length}</small>
                    </dd>
                  </div>
                  <div>
                    <dt>Points</dt>
                    <dd>{mine.total}</dd>
                  </div>
                  <div>
                    <dt>Rounds in a row</dt>
                    <dd>{mine.streak}</dd>
                  </div>
                </dl>
              )}
              <Calibration points={me.calibration} />
            </div>
          </section>
        )}
        {past.length > 0 && (
          <section className="band">
            <div className="section-head">
              <h2>Past rounds</h2>
              <p>Every closed round stays open for practice with solutions.</p>
            </div>
            <div className="lg-past">
              {past.map((r) => (
                <Link key={r.slug} href={"/league/" + r.slug}>
                  <span className="lg-num">
                    {r.kind === "final" ? "F" : numbers.get(r.slug)}
                  </span>
                  <span className="lg-past-name">
                    <strong>{r.title}</strong>
                    <small>
                      {r.kind === "final" ? "Season final, " : ""}
                      {r.scores.length}{" "}
                      {r.scores.length === 1 ? "player" : "players"}
                    </small>
                  </span>
                  <span className="lg-mini" aria-hidden>
                    {r.questions.slice(0, 3).map((q, i) => (
                      <Figure key={i} topic={q.topic ?? ""} />
                    ))}
                  </span>
                  <ArrowRight aria-hidden />
                </Link>
              ))}
            </div>
          </section>
        )}
        {me?.name && rules}
        <section className="band lg-between">
          <span className="lg-sum" aria-hidden>
            {sums(today(now))().text}
          </span>
          <div>
            <h2>Two-minute drill</h2>
            <p>
              Mental maths against the clock. Everyone gets the same set each
              day. It’s practice, so it never changes your League points.
            </p>
            <Link className="btn" href="/league/drill">
              Try today’s set <ArrowRight aria-hidden />
            </Link>
          </div>
        </section>
        {settings.league.show_coding_board && (
          <section className="band lg-between">
            <h2>Prefer to code it?</h2>
            <div>
              <p>
                The coding board follows the club’s Codeforces contests. It has
                its own standings, separate from the League.
              </p>
              <Link className="btn" href="/league/coding">
                Open the coding board <ArrowRight aria-hidden />
              </Link>
            </div>
          </section>
        )}
      </div>
    </>
  );
}
