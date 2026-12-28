"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  useEffect,
  useState,
  useTransition,
  type MouseEvent,
  type ReactNode,
} from "react";
import { ArrowUpRight, ChevronDown, Search, Trophy, Flame } from "lucide-react";
import { elapsed, ist, monthKey, standings } from "@/lib/league-scores";
import type { Round } from "@/lib/league";
import { Podium, PlayerMark, FormStrip } from "./Podium";
import { getEditorial } from "./editorial";

function monthName(m: string) {
  return new Date(m + "-01T00:00:00Z").toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}
const shortDate = (start: string) =>
  new Date(start).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
function Refresh({ round, now }: { round?: Round; now: number }) {
  const router = useRouter();
  useEffect(() => {
    if (!round || (round.finished && Date.parse(round.ends_at) <= now)) return;
    const boundary =
      Date.parse(round.starts_at) > now ? round.starts_at : round.ends_at;
    const wait = Date.parse(boundary) - now;
    const timer = setTimeout(
      () => router.refresh(),
      wait > 0 ? Math.min(300000, wait + 1000) : 300000,
    );
    return () => clearTimeout(timer);
  }, [round, now, router]);
  return null;
}
function Editorial({ round }: { round: Round }) {
  const [body, setBody] = useState<ReactNode>();
  const [pending, start] = useTransition();
  const [error, failed] = useState(false);
  function load() {
    failed(false);
    start(async () => {
      try {
        const content = await getEditorial(round.cf_id);
        if (!content) failed(true);
        else setBody(content);
      } catch {
        failed(true);
      }
    });
  }
  return (
    <details
      className="ql-solution"
      onToggle={(e) => {
        if (e.currentTarget.open && !pending && !body) load();
      }}
    >
      <summary>Editorial · {round.title}</summary>
      {pending && <p role="status">Loading solution…</p>}
      {error && (
        <p role="alert">
          Unable to load the editorial.{" "}
          <button className="accent" onClick={load}>
            Retry
          </button>
        </p>
      )}
      {body}
    </details>
  );
}
export default function Board({
  all,
  now,
  warmup,
}: {
  all: Round[];
  now: number;
  warmup?: string;
}) {
  const [query, set] = useState("");
  const params = useSearchParams();
  const q = {
    week: params.get("week"),
    month: params.get("month"),
    view: params.get("view"),
    season: params.get("season"),
  };
  const seasons = [...new Set(all.map((r) => r.season))];
  const season = q.season && seasons.includes(q.season) ? q.season : "";
  const rounds = all.filter((r) => !season || r.season === season);
  const view = q.view === "monthly" || q.view === "overall" ? q.view : "weekly";
  const started = rounds.filter((r) => Date.parse(r.starts_at) <= now);
  const upcoming = rounds.filter((r) => Date.parse(r.starts_at) > now).at(-1);
  const r: Round | undefined =
    rounds.find((r) => String(r.cf_id) === q.week) ??
    (started[0] && Date.parse(started[0].ends_at) > now
      ? started[0]
      : (upcoming ?? started[0]));
  const months = [...new Set(started.map((r) => monthKey(r.starts_at)))];
  const month =
    q.month && months.includes(q.month) ? q.month : (months[0] ?? "");
  const week = r?.cf_id;
  const weekly = view === "weekly",
    monthly = view === "monthly";
  const next = r && Date.parse(r.starts_at) > now;
  const closed = r && Date.parse(r.ends_at) <= now;
  const selected = weekly
    ? r
      ? [r]
      : []
    : monthly
      ? rounds.filter((r) => monthKey(r.starts_at) === month)
      : rounds;
  const rows = standings(selected, now, weekly);
  const group = (weekly ? r : selected[0])?.url.match(
    /^https:\/\/codeforces\.com\/group\/[a-zA-Z0-9_-]+(?=\/contest\/)/,
  )?.[0];
  const timeline = selected
    .filter((x) => Date.parse(x.starts_at) <= now)
    .slice(0, 12)
    .reverse();
  const visible = rows.filter((row) =>
    (row.handle + " " + (row.name ?? ""))
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const done =
    monthly &&
    month < monthKey(new Date(now).toISOString()) &&
    selected.every((r) => r.finished);
  const winners = done ? rows.filter((p) => p.rank === 1 && p.total > 0) : [];
  function href(v: string, period?: string | number, s = season) {
    const params = new URLSearchParams({ view: v });
    if (period) params.set(v === "weekly" ? "week" : "month", String(period));
    if (s) params.set("season", s);
    return "/league/coding?" + params.toString();
  }
  function change(url: string) {
    set("");
    window.history.pushState(null, "", url);
  }
  function follow(e: MouseEvent<HTMLAnchorElement>) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)
      return;
    e.preventDefault();
    change(e.currentTarget.href);
  }
  return (
    <section className="ql-board" aria-labelledby="standings">
      <Refresh round={weekly ? r : rounds.find((x) => !x.finished)} now={now} />
      <div className="ql-heading">
        <h2 id="standings">Leaderboard</h2>
        {!!seasons.length && (
          <select
            aria-label="Season"
            value={season}
            onChange={(e) => change(href(view, undefined, e.target.value))}
          >
            <option value="">All seasons</option>
            {seasons.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        )}
      </div>
      <div className="ql-toolbar">
        <div className="ql-tabs" role="group" aria-label="Leaderboard period">
          {(["weekly", "monthly", "overall"] as const).map((v) => (
            <a
              onClick={follow}
              href={href(
                v,
                v === view
                  ? weekly
                    ? week
                    : monthly
                      ? month
                      : undefined
                  : undefined,
              )}
              aria-current={view === v ? "page" : undefined}
              key={v}
            >
              {v[0].toUpperCase() + v.slice(1)}
            </a>
          ))}
        </div>
        {weekly && r && (
          <select
            aria-label="Round"
            value={week}
            onChange={(e) => change(href(view, e.target.value))}
          >
            {rounds.map((x) => (
              <option key={x.cf_id} value={x.cf_id}>
                {shortDate(x.starts_at)} · {x.title}
              </option>
            ))}
          </select>
        )}
        {monthly && !!month && (
          <select
            aria-label="Month"
            value={month}
            onChange={(e) => change(href(view, e.target.value))}
          >
            {months.map((m) => (
              <option key={m} value={m}>
                {monthName(m)}
              </option>
            ))}
          </select>
        )}
      </div>
      <div key={[season, view, week, month].join("-")} className="ql-enter">
        {weekly && r && (
          <div className="ql-round">
            <div>
              <span className="label">
                {next
                  ? "Upcoming"
                  : closed
                    ? r.finished
                      ? "Final"
                      : "Awaiting final sync"
                    : "Live"}{" "}
                · {r.season}
              </span>
              <h3>{r.title}</h3>
              <p>
                {next ? "Opens" : closed ? "Closed" : "Closes"}{" "}
                {ist(next ? r.starts_at : r.ends_at)}
              </p>
              <small>
                {r.delayed ? "Sync delayed · " : ""}
                {r.synced_at
                  ? "Last sync " + ist(r.synced_at)
                  : "Waiting for the first sync"}
              </small>
            </div>
            <div className="actions">
              {group && (
                <a
                  className="ql-group"
                  target="_blank"
                  rel="noreferrer"
                  href={group}
                >
                  Join CF group <ArrowUpRight size={15} aria-hidden />
                </a>
              )}
              <a
                href={r.url}
                target="_blank"
                rel="noreferrer"
                className={closed || next ? "btn" : "btn primary"}
              >
                {closed || next ? "View contest" : "Solve on Codeforces"}{" "}
                <ArrowUpRight aria-hidden />
              </a>
            </div>
          </div>
        )}
        {!weekly &&
          selected.some(
            (x) => (!x.finished && Date.parse(x.starts_at) <= now) || x.delayed,
          ) && (
            <p className="ql-note">
              Includes provisional or delayed results. Open a week to check its
              last sync.
            </p>
          )}
        {winners.length > 0 && (
          <div className="ql-winners">
            <Trophy size={22} />
            <strong>
              {monthName(month)} ·{" "}
              {winners.length === 1 ? "Winner" : "Joint winners"}
            </strong>
            {winners.map((w) => w.handle).join(", ")} · {winners[0].total} pts
          </div>
        )}
        {rows.length ? (
          <>
            {!query.trim() && <Podium rows={rows} weekly={weekly} />}
            <div className="ql-tools">
              <span role="status">
                {query.trim() ? visible.length + " of " : ""}
                {rows.length} {rows.length === 1 ? "player" : "players"} ·{" "}
                {weekly
                  ? rows.filter((p) => p.solves).length + " solved"
                  : selected.filter((x) => Date.parse(x.starts_at) <= now)
                      .length + " rounds"}
              </span>
              <label>
                <Search size={17} />
                <input
                  type="search"
                  aria-label="Find a player"
                  placeholder="Search name or handle…"
                  autoComplete="off"
                  spellCheck={false}
                  name="player"
                  value={query}
                  onChange={(e) => set(e.target.value)}
                />
              </label>
            </div>
            {!weekly && (
              <p className="ql-key">
                Last {timeline.length} rounds, oldest first · Gold for a bonus,
                teal for a solve, bronze for an attempt, grey for a missed
                round.
              </p>
            )}
            <div className="ql-columns ql-head" aria-hidden>
              <span>Rank</span>
              <span>Player</span>
              <span>{weekly ? "Solve time" : "Solves"}</span>
              <span>{weekly ? "Bonus" : "Streak"}</span>
              <span>Points</span>
              <span />
            </div>
            {visible.map((p) => (
              <details
                key={p.handle}
                id={"player-" + p.handle}
                data-place={p.total ? p.rank : undefined}
                className={
                  "ql-player" + (p.rank === 1 && p.total ? " ql-lead" : "")
                }
              >
                <summary className="ql-columns">
                  <span>
                    <span className="sr-only">Rank </span>
                    {String(p.rank).padStart(2, "0")}
                  </span>
                  <span>
                    <PlayerMark handle={p.handle} />
                    <strong>{p.name || p.handle}</strong>
                    {p.name && <small>@{p.handle}</small>}
                    <small className="ql-compact">
                      {weekly
                        ? elapsed(p.history[0].seconds) +
                          " · +" +
                          p.history[0].bonus +
                          " bonus"
                        : p.solves + " solved · Streak " + p.streak}
                    </small>
                  </span>
                  <span>
                    <span className="sr-only">
                      {weekly ? "Solve time" : "Solves"}{" "}
                    </span>
                    {weekly ? (
                      elapsed(p.history[0].seconds)
                    ) : (
                      <>
                        {p.solves}
                        <FormStrip player={p} rounds={timeline} />
                      </>
                    )}
                  </span>
                  <span>
                    <span className="sr-only">
                      {weekly ? "Bonus" : "Streak"}{" "}
                    </span>
                    {!weekly && p.streak >= 2 && (
                      <Flame className="ql-flame" aria-hidden size={16} />
                    )}
                    {weekly ? "+" + p.history[0].bonus : p.streak}
                  </span>
                  <strong>
                    {p.total}
                    <span className="sr-only"> points</span>
                  </strong>
                  <ChevronDown size={16} />
                </summary>
                <div className="ql-log">
                  <div>
                    <a
                      className="accent"
                      target="_blank"
                      rel="noreferrer"
                      href={"https://codeforces.com/profile/" + p.handle}
                    >
                      @{p.handle} ↗
                    </a>
                    <span>
                      {p.solves} solved in {p.history.length} rounds · Best
                      streak {p.best}
                    </span>
                  </div>
                  {p.history.map((h) => (
                    <div key={h.round.cf_id}>
                      <a
                        onClick={(e) => {
                          follow(e);
                          if (e.defaultPrevented)
                            document
                              .getElementById("standings")
                              ?.scrollIntoView();
                        }}
                        href={href("weekly", h.round.cf_id)}
                      >
                        {shortDate(h.round.starts_at)} · {h.round.title} ↗
                      </a>
                      <span>
                        {elapsed(h.seconds)} · {h.points ? 100 : 0} + {h.bonus}{" "}
                        = {h.points} pts
                      </span>
                    </div>
                  ))}
                </div>
              </details>
            ))}
            {!visible.length && (
              <div className="ql-blank">
                <h3>No matching players</h3>
                <button className="btn" onClick={() => set("")}>
                  Clear search
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="ql-blank">
            <h3>
              {!rounds.length
                ? weekly
                  ? "The first round hasn’t been announced yet."
                  : monthly
                    ? "No monthly results yet."
                    : "No season results yet."
                : next && weekly
                  ? "Standings open with the contest."
                  : "No eligible results yet."}
            </h3>
            <p>
              {weekly
                ? "Official solo entries will appear here after the next contest sync."
                : monthly
                  ? "Each month combines the rounds that started in that month."
                  : "Each solve adds to your total across the selected seasons."}
            </p>
            <Link
              className="accent"
              href={warmup ? "/problems/" + warmup : "/problems"}
            >
              Try a practice problem ↗
            </Link>
          </div>
        )}
      </div>
      {weekly && r?.editorial && <Editorial key={r.cf_id} round={r} />}
    </section>
  );
}
