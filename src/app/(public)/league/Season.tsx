"use client";
import { useState, type PointerEvent } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, Search } from "lucide-react";
import type { Season } from "@/lib/quant";

type Row = Season["rows"][number];
const page = 25;
function Paths({
  rows,
  rounds,
  picked,
  pick,
  me,
}: {
  rows: Row[];
  rounds: Season["rounds"];
  picked?: string;
  pick: (id?: string) => void;
  me?: string | null;
}) {
  const [at, move] = useState<number>();
  const top = Math.max(100, ...rows.map((r) => r.total));
  const x = (i: number) => (100 * i) / rounds.length;
  const y = (v: number) => 100 - (94 * v) / top;
  const leader = rows[0]?.id;
  const shown = [...new Set([picked, me, leader])].filter((id) =>
    rows.some((r) => r.id === id),
  );
  // Name the highlighted lines at their right-hand ends, kept apart.
  const labels = shown
    .map((id) => rows.find((r) => r.id === id)!)
    .sort((a, b) => b.total - a.total)
    .reduce<{ row: Row; y: number }[]>((all, row) => {
      const last = all.at(-1)?.y ?? -Infinity;
      return [...all, { row, y: Math.max(y(row.total), last + 9) }];
    }, []);
  function follow(e: PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const i = Math.min(
      rounds.length,
      Math.max(
        1,
        Math.round(((e.clientX - box.left) / box.width) * rounds.length),
      ),
    );
    const v = ((e.clientY - box.top) / box.height) * 100;
    const near = rows.reduce((a, b) =>
      Math.abs(y(b.path[i - 1]) - v) < Math.abs(y(a.path[i - 1]) - v) ? b : a,
    );
    move(i);
    pick(near.id);
  }
  const active = rows.find((r) => r.id === picked);
  return (
    <figure className="lg-paths">
      <div className="lg-plot">
        <div className="lg-scale" aria-hidden>
          <span style={{ top: y(top) + "%" }}>{top}</span>
          <span style={{ top: y(top / 2) + "%" }}>{Math.round(top / 2)}</span>
          <span style={{ top: "100%" }}>0</span>
        </div>
        <div
          className="lg-area"
          onPointerMove={follow}
          onPointerDown={follow}
          onPointerLeave={() => {
            pick(undefined);
            move(undefined);
          }}
        >
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            role="img"
            aria-label={
              "Season points after each of " +
              rounds.length +
              " rounds for " +
              rows.length +
              " players. The table below lists the same totals."
            }
          >
            <path
              className="lg-guides"
              d={[top, top / 2, 0].map((v) => "M0 " + y(v) + "H100").join("")}
            />
            {[...rows]
              .sort((a, b) => +shown.includes(a.id) - +shown.includes(b.id))
              .map((r) => (
                <path
                  key={r.id}
                  d={
                    "M0 100" +
                    r.path.map((v, i) => "L" + x(i + 1) + " " + y(v)).join("")
                  }
                  data-tone={
                    r.id === picked
                      ? "picked"
                      : r.id === me
                        ? "me"
                        : r.id === leader
                          ? "leader"
                          : undefined
                  }
                />
              ))}
          </svg>
          <div className="lg-marks" aria-hidden>
            {rounds.map((r, i) =>
              rounds.length < 13 || i % 2 ? (
                <span key={r.slug} style={{ left: x(i + 1) + "%" }}>
                  {i + 1}
                </span>
              ) : null,
            )}
          </div>
          {active && at && (
            <span
              className="lg-tip"
              data-side={at > rounds.length / 2 ? "left" : "right"}
              style={{ left: x(at) + "%", top: y(active.path[at - 1]) + "%" }}
            >
              <b>{active.name}</b>
              {active.path[at - 1]} points after round {at}
            </span>
          )}
        </div>
        <div className="lg-ends" aria-hidden>
          {labels.map(({ row, y }) => (
            <span
              key={row.id}
              style={{ top: y + "%" }}
              data-tone={
                row.id === picked ? "picked" : row.id === me ? "me" : "leader"
              }
            >
              {row.id === me ? "You" : row.name}
            </span>
          ))}
        </div>
      </div>
      <figcaption>
        Points from each player’s best rounds, after rounds 1 to {rounds.length}
      </figcaption>
    </figure>
  );
}
export default function SeasonBoard({
  season: { rounds, rows, keep },
  me,
}: {
  season: Season;
  me?: string | null;
}) {
  const [picked, pick] = useState<string>();
  const [query, search] = useState("");
  const [limit, extend] = useState(page);
  const found = rows.filter((r) =>
    r.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const shown = found.slice(0, limit);
  const own = found.find((r) => r.id === me);
  if (own && !shown.includes(own)) shown.push(own);
  return (
    <>
      {rounds.length > 1 && (
        <Paths
          rows={rows}
          rounds={rounds}
          picked={picked}
          pick={pick}
          me={me}
        />
      )}
      <div className="lg-tools">
        <span role="status">
          {query.trim() ? found.length + " of " : ""}
          {rows.length} {rows.length === 1 ? "player" : "players"},{" "}
          {rounds.length} {rounds.length === 1 ? "round" : "rounds"}
          {keep < rounds.length && ", best " + keep + " count"}
        </span>
        {rows.length > 8 && (
          <label>
            <Search size={17} aria-hidden />
            <input
              type="search"
              aria-label="Find a player"
              placeholder="Find a player…"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
        )}
      </div>
      <table className="lg-table">
        <caption className="sr-only">Season standings</caption>
        <thead>
          <tr>
            <th scope="col">Place</th>
            <th scope="col">Player</th>
            <th scope="col" className="lg-wide">
              Rounds
            </th>
            <th scope="col" className="lg-wide">
              Streak
            </th>
            <th scope="col">Points</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((r) => (
            <tr
              key={r.id}
              data-me={r.id === me || undefined}
              data-place={r.place <= 3 && r.total ? r.place : undefined}
              onPointerEnter={() => pick(r.id)}
              onPointerLeave={() => pick(undefined)}
            >
              <td>
                <b>{r.place}</b>
                {r.moved !== 0 && (
                  <span className="lg-move" data-up={r.moved > 0}>
                    {r.moved > 0 ? (
                      <ArrowUp size={13} aria-hidden />
                    ) : (
                      <ArrowDown size={13} aria-hidden />
                    )}
                    <span className="sr-only">
                      {r.moved > 0 ? "Up " : "Down "}
                    </span>
                    {Math.abs(r.moved)}
                  </span>
                )}
              </td>
              <th scope="row">
                {r.name}
                {r.id === me && <small>You</small>}
              </th>
              <td className="lg-wide">
                <span className="lg-bars">
                  {r.points.map((p, i) => (
                    <Link
                      key={rounds[i].slug}
                      href={"/league/" + rounds[i].slug}
                      prefetch={false}
                      tabIndex={-1}
                      title={
                        "Round " +
                        (i + 1) +
                        ": " +
                        (p === null ? "not played" : p + " points") +
                        (r.dropped.has(i) ? ", not counted" : "")
                      }
                      data-dropped={r.dropped.has(i) || undefined}
                    >
                      <i style={{ height: (p ?? 0) + "%" }} />
                      <span className="sr-only">
                        Round {i + 1}: {p ?? "not played"}.
                      </span>
                    </Link>
                  ))}
                </span>
              </td>
              <td className="lg-wide">{r.streak}</td>
              <td>
                <strong>{r.total}</strong>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!shown.length && (
        <p className="lg-none">
          Nobody matches “{query.trim()}”.{" "}
          <button className="lg-link" onClick={() => search("")}>
            Clear search
          </button>
        </p>
      )}
      {found.length > limit && (
        <button className="btn small" onClick={() => extend(limit + 100)}>
          Show more players
        </button>
      )}
    </>
  );
}
