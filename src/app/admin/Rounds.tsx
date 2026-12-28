"use client";
import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ist } from "@/lib/league-scores";
import { phase } from "@/lib/quant";
import { week, type LeagueAdminData, type RoundDoc } from "@/lib/quant-admin";
import type { Done } from "./EntryForm";
import { removeRound, saveRound } from "./quant-actions";
import RoundEditor, { blank } from "./RoundEditor";
import { Import, Players, Results } from "./RoundTools";

const topics = [
  "Expected value",
  "Probability",
  "Combinatorics",
  "Linear algebra",
  "Game theory",
  "Market making",
  "Mental math",
  "Stochastic processes",
];
type Round = LeagueAdminData["rounds"][number];
// The next Monday to Sunday that no other round uses.
function freeWeek(rounds: Round[], now: number) {
  for (let later = 0; later < 60; later++) {
    const w = week(now, later);
    if (
      !rounds.some(
        (r) =>
          Date.parse(r.opens_at) < Date.parse(w.closes_at) &&
          Date.parse(r.closes_at) > Date.parse(w.opens_at),
      )
    )
      return w;
  }
  return week(now);
}

export default function Rounds({ data }: { data: LeagueAdminData }) {
  const query = useSearchParams(),
    path = usePathname(),
    router = useRouter();
  const go = (to = "") => window.history.pushState(null, "", path + to);
  const [done, tell] = useState<Done>();
  const [error, fail] = useState("");
  const [busy, start] = useTransition();
  // Rounds stay locked until the saved copy arrives, so nobody edits an old one.
  const refresh = () => start(() => router.refresh());
  const now = Date.parse(data.now);
  const seasons = [...new Set(data.rounds.map((r) => r.season))];
  const create = query.get("new") === "1";
  const open = data.rounds.find((r) => r.id === query.get("edit"));
  const lists = (
    <>
      <datalist id="quant-seasons">
        {seasons.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
      <datalist id="league-topics">
        {topics.map((t) => (
          <option key={t} value={t} />
        ))}
      </datalist>
    </>
  );
  if (create || open) {
    const initial: RoundDoc = open ?? {
      slug: "",
      kind: "weekly",
      title: "",
      season: seasons[0] ?? "",
      ...freeWeek(data.rounds, now),
      published: false,
      code: "",
      questions: [blank()],
    };
    return (
      <>
        {lists}
        <RoundEditor
          key={open?.id ?? "new"}
          initial={initial}
          entered={open?.entered ?? 0}
          onClose={(d) => {
            tell(d);
            fail("");
            // One navigation closes the form and brings the saved rounds.
            if (d) return start(() => router.push(path));
            go();
            window.scrollTo({ top: 0, behavior: "instant" });
          }}
        />
      </>
    );
  }
  function act(work: () => Promise<{ error?: string }>, done: Done) {
    fail("");
    tell(undefined);
    start(async () => {
      const r = await work().catch(() => ({
        error: "Connection failed. Try again.",
      }));
      if (r.error) return fail(r.error);
      tell(done);
      refresh();
    });
  }
  function publish(r: Round) {
    const opened = Date.parse(r.opens_at) <= Date.now();
    if (
      confirm(
        "Publish “" +
          r.title +
          "”? " +
          (opened
            ? "Students can answer it straight away."
            : "Students see its title now, and the questions on " +
              ist(r.opens_at) +
              "."),
      )
    )
      act(() => saveRound({ ...r, published: true }), {
        text: "“" + r.title + "” is published.",
        href: "/league/" + r.slug,
      });
  }
  const by =
    (key: "opens_at" | "closes_at", way: 1 | -1) => (a: Round, b: Round) =>
      way * (Date.parse(a[key]) - Date.parse(b[key]));
  const live = (r: Round, state: string) =>
    r.published && phase(r, now) === state;
  const parts: [string, Round[], string][] = [
    [
      "Open now",
      data.rounds.filter((r) => live(r, "open")).sort(by("closes_at", 1)),
      "",
    ],
    [
      "Coming up",
      data.rounds
        .filter((r) => !r.published || live(r, "upcoming"))
        .sort(by("opens_at", 1)),
      "Nothing is planned. Write the next round so the League doesn’t stop.",
    ],
    [
      "Finished",
      data.rounds.filter((r) => live(r, "closed")).sort(by("closes_at", -1)),
      "",
    ],
  ];
  const line = (r: Round) =>
    !r.published
      ? Date.parse(r.closes_at) <= now
        ? "Its dates have passed. Edit them before you publish."
        : "Students can’t see it. Planned for " + ist(r.opens_at) + "."
      : phase(r, now) === "upcoming"
        ? "Opens " + ist(r.opens_at) + ". Closes " + ist(r.closes_at) + "."
        : phase(r, now) === "open"
          ? "Closes " + ist(r.closes_at) + "."
          : "Closed " + ist(r.closes_at) + ".";
  return (
    <section className="lq">
      {lists}
      {(done || error) && (
        <p className="notice" role={error ? "alert" : "status"}>
          {error || done?.text}{" "}
          {!error && done?.href && (
            <Link href={done.href} prefetch={false}>
              See it
            </Link>
          )}
        </p>
      )}
      <div className="toolbar">
        <button
          className="btn primary"
          onClick={() => {
            tell(undefined);
            go("?new=1");
          }}
        >
          Write a new round
        </button>
      </div>
      {parts.map(([name, rounds, none]) =>
        rounds.length || none ? (
          <div className="lq-part" key={name}>
            <h2>{name}</h2>
            {rounds.map((r) => (
              <div className="lq-item" key={r.id}>
                <div className="record">
                  <div className="record-name">
                    <strong>{r.title}</strong>
                    <small>{line(r)}</small>
                    <small>
                      {r.season}
                      {r.kind === "final" && ", supervised final"},{" "}
                      {r.questions.length}{" "}
                      {r.questions.length === 1 ? "question" : "questions"}
                    </small>
                  </div>
                  <span
                    className="badge"
                    data-state={
                      r.published
                        ? { upcoming: "scheduled", open: "live", closed: "" }[
                            phase(r, now)
                          ]
                        : "draft"
                    }
                  >
                    {r.published
                      ? {
                          upcoming: "Scheduled",
                          open: "Open",
                          closed: "Closed",
                        }[phase(r, now)]
                      : "Draft"}
                  </span>
                  <div className="actions">
                    {!r.published && !r.entered && (
                      <button
                        className="btn small danger"
                        disabled={busy}
                        onClick={() =>
                          confirm(
                            "Permanently delete “" +
                              r.title +
                              "” and its questions? This can’t be undone.",
                          ) &&
                          act(() => removeRound(r.id), {
                            text: "“" + r.title + "” is deleted.",
                          })
                        }
                      >
                        Delete
                      </button>
                    )}
                    {r.published && (
                      <Link
                        className="btn small"
                        prefetch={false}
                        href={"/league/" + r.slug}
                      >
                        View
                      </Link>
                    )}
                    <button
                      className="btn small open"
                      disabled={busy}
                      onClick={() => {
                        tell(undefined);
                        go("?edit=" + r.id);
                      }}
                    >
                      Edit<span className="sr-only"> {r.title}</span>
                    </button>
                    {!r.published && Date.parse(r.closes_at) > now && (
                      <button
                        className="btn small primary"
                        disabled={busy}
                        onClick={() => publish(r)}
                      >
                        Publish
                      </button>
                    )}
                  </div>
                </div>
                {r.entered > 0 && <Results key={r.entered} round={r} />}
              </div>
            ))}
            {!rounds.length && <p className="blank">{none}</p>}
          </div>
        ) : null,
      )}
      <div className="lq-part">
        <h2>Tools</h2>
        <Players players={data.players} />
        <Import season={seasons[0] ?? ""} />
      </div>
    </section>
  );
}
