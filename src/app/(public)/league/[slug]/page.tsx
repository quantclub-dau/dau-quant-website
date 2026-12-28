import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { configured, publicClient } from "@/lib/catalog";
import { ist } from "@/lib/league-scores";
import { phase, roundSchema, roundTable } from "@/lib/quant";
import { leagueHome, student } from "@/lib/student";
import { MathText } from "@/components/MathText";
import Countdown from "../Countdown";
import Play from "../Play";
import { Slots, Spread } from "../Charts";
import { NameForm, SignIn, Start } from "../Join";
import "../quant.css";

type Props = { params: Promise<{ slug: string }> };
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const round = (await leagueHome())?.rounds.find((r) => r.slug === slug);
  return { title: round ? round.title + " · Quant League" : "Quant League" };
}
export default async function Round({ params }: Props) {
  const { slug } = await params;
  if (!configured || !/^[a-z0-9-]{1,80}$/.test(slug)) notFound();
  const [home, account] = await Promise.all([leagueHome(), student()]);
  const { data, error } = await (account?.db ?? publicClient()).rpc(
    "quant_round",
    { round_slug: slug },
  );
  // An installation without the League migration has no rounds.
  if (error?.code === "PGRST202") notFound();
  if (error) throw Error("Unable to load this round");
  if (!data) notFound();
  const round = roundSchema.parse(data);
  const summary = home?.rounds.find((r) => r.slug === slug);
  const state = phase(round, Date.parse(round.now));
  const me = account?.me;
  const table = home && state === "closed" ? roundTable(home, slug) : [];
  const own = me?.rounds.find((r) => r.slug === slug && r.played);
  const final = round.kind === "final";
  return (
    <article className="wrap inner lg-round">
      <Link href="/league" className="back">
        <ArrowLeft size={17} /> Quant League
      </Link>
      <div className="lg-round-head">
        <div>
          <p className="kicker">
            {round.season}
            {final && ", season final"}
          </p>
          <h1>{round.title}</h1>
          <p>
            {state === "closed"
              ? "Closed "
              : state === "open"
                ? "Closes "
                : "Opens "}
            {ist(state === "upcoming" ? round.opens_at : round.closes_at)}
          </p>
        </div>
        {state !== "closed" && (
          <Countdown
            key={state}
            to={state === "open" ? round.closes_at : round.opens_at}
            now={round.now}
            label={state === "open" ? "Closes in" : "Opens in"}
          />
        )}
      </div>
      {round.questions ? (
        <Play
          key={state}
          open={state === "open"}
          title={round.title}
          closes={ist(round.closes_at)}
          questions={round.questions.map((q, i) => ({
            ...q,
            body: <MathText>{q.statement}</MathText>,
            choices: q.options.map((o, j) => <MathText key={j}>{o}</MathText>),
            worked: q.solution ? <MathText>{q.solution}</MathText> : null,
            rate:
              summary?.questions[i]?.tried != null
                ? {
                    tried: summary.questions[i].tried!,
                    solved: summary.questions[i].solved ?? 0,
                  }
                : null,
          }))}
        />
      ) : (
        <div className="lg-gate">
          <div>
            {state === "upcoming" ? (
              <p>The questions appear here the moment the round opens.</p>
            ) : !me?.eligible ? (
              <>
                <h2>Sign in to see the questions</h2>
                <SignIn next={slug} />
              </>
            ) : !me.name ? (
              <>
                <h2>Choose your public name</h2>
                <NameForm suggestion={account!.suggestion} />
              </>
            ) : (
              <>
                <h2>Ready when you are</h2>
                <p>
                  Answer on your own until the round closes. Attempts are
                  counted on submitted answers only.
                </p>
                <Start slug={slug} final={final} />
              </>
            )}
          </div>
          {summary && <Slots questions={summary.questions} />}
        </div>
      )}
      {table.length > 0 && (
        <section className="lg-results">
          <h2>How the round went</h2>
          <div>
            <Spread
              scores={table.map((r) => r.total)}
              own={own?.points}
              max={(round.questions ?? []).reduce((n, q) => n + q.points, 0)}
            />
            <ol>
              {table.slice(0, 10).map((r) => (
                <li
                  key={r.id}
                  data-place={r.place <= 3 && r.total ? r.place : undefined}
                  data-me={r.id === me?.id || undefined}
                >
                  <b>{r.place}</b>
                  <span>{r.name}</span>
                  <strong>{r.total}</strong>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}
    </article>
  );
}
