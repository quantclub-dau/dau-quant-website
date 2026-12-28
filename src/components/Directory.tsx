"use client";
import { useState } from "react";
import { usePractice } from "./Practice";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  CircleCheck,
  Search,
} from "lucide-react";
import { Empty } from "./Editorial";
import { Figure } from "./Figure";
import { Level } from "./Level";
export type Listing = {
  problem?: string;
  title: string;
  href: string;
  meta: string;
  desc?: string;
  fields: Record<string, string[]>;
  download?: string;
  action?: string;
};
const graded = ["Difficulty", "Level"];
export function Directory({
  rows,
  initial,
}: {
  rows: Listing[];
  initial: Record<string, string>;
}) {
  const [filters, setFilters] = useState(() =>
    Object.fromEntries(
      Object.entries(initial).filter(
        ([key, value]) => key !== "view" && typeof value === "string",
      ),
    ),
  );
  function update(values: Record<string, string>) {
    const next = Object.fromEntries(
      Object.entries(values).filter(([, v]) => v),
    );
    setFilters(next);
    const params = new URLSearchParams(
      initial.view === "archived" ? { ...next, view: "archived" } : next,
    ).toString();
    window.history.replaceState(
      null,
      "",
      location.pathname + (params ? "?" + params : ""),
    );
  }
  const practice = !!rows[0]?.problem;
  const { marks } = usePractice(practice);
  const done = (r: Listing) => !!marks[r.problem!]?.solved;
  const solved = rows.filter(done).length;
  const saved = rows.filter((r) => marks[r.problem!]?.saved).length;
  const upNext = practice
    ? (rows.find((r) => marks[r.problem!]?.saved && !done(r)) ??
      rows.find((r) => !done(r)))
    : undefined;
  const keys = Object.keys(rows[0]?.fields ?? {});
  const topics = practice
    ? [...new Set(rows.flatMap((r) => r.fields.Topic))].sort()
    : [];
  const shown = rows.filter(
    (row) =>
      (!practice ||
        (filters.progress === "saved"
          ? marks[row.problem!]?.saved
          : filters.progress === "solved"
            ? marks[row.problem!]?.solved
            : filters.progress === "unsolved"
              ? !marks[row.problem!]?.solved
              : true)) &&
      keys.every((k) => !filters[k] || row.fields[k].includes(filters[k])) &&
      [row.title, row.meta, row.desc, ...Object.values(row.fields).flat()]
        .join(" ")
        .toLowerCase()
        .includes((filters.q ?? "").trim().toLowerCase()),
  );
  const list = (
    <div>
      {practice && (
        <div className="study-line">
          <progress
            aria-label="Problems solved"
            value={solved}
            max={rows.length}
          />
          <span>
            {solved} of {rows.length} solved
          </span>
          {upNext && (
            <Link className="up-next" href={upNext.href}>
              {solved ? "Continue with" : "Start with"} {upNext.title}
              <ArrowRight size={16} aria-hidden />
            </Link>
          )}
        </div>
      )}
      <div className="filters">
        <label>
          <Search size={18} />
          <input
            type="search"
            aria-label="Search this list"
            name="q"
            placeholder="Search by keyword…"
            autoComplete="off"
            value={filters.q ?? ""}
            onChange={(e) => update({ ...filters, q: e.target.value })}
          />
        </label>
        {keys.map((k) => (
          <select
            key={k}
            aria-label={k}
            className={practice && k === "Topic" ? "topic-select" : undefined}
            value={filters[k] ?? ""}
            onChange={(e) => update({ ...filters, [k]: e.target.value })}
          >
            <option value="">{k}</option>
            {[...new Set(rows.flatMap((r) => r.fields[k]))].sort().map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        ))}
        {practice && (
          <select
            aria-label="Practice progress"
            value={filters.progress || ""}
            onChange={(e) => update({ ...filters, progress: e.target.value })}
          >
            <option value="">All problems</option>
            <option value="saved">Saved ({saved})</option>
            <option value="unsolved">Unsolved</option>
            <option value="solved">Solved</option>
          </select>
        )}
      </div>
      <div className="line count">
        <span aria-live="polite">
          {shown.length} of {rows.length} results
        </span>
        {Object.values(filters).some(Boolean) && (
          <button onClick={() => update({})}>Clear filters</button>
        )}
      </div>
      {shown.length ? (
        shown.map((row) => (
          <div
            className={practice ? "listing drill" : "listing"}
            key={row.href + row.title}
          >
            <Link href={row.href}>
              {practice ? (
                <Figure topic={row.fields.Topic[0]} />
              ) : (
                <span className="label">{row.meta}</span>
              )}
              <span className="list-main">
                {row.title}
                {practice && (
                  <small>
                    {row.fields.Topic[0]}
                    <span className="code">{row.meta}</span>
                  </small>
                )}
                {row.desc && <small>{row.desc}</small>}
              </span>
              {practice && (
                <span className="state">
                  {marks[row.problem!]?.saved && (
                    <Bookmark size={18} role="img" aria-label="Saved" />
                  )}
                  {done(row) && (
                    <CircleCheck size={19} role="img" aria-label="Solved" />
                  )}
                </span>
              )}
              <span className="tags">
                {Object.entries(row.fields)
                  .filter(([k]) => !practice || graded.includes(k))
                  .flatMap(([k, values]) =>
                    values.map((v) =>
                      graded.includes(k) ? (
                        <Level key={k + v} value={v} />
                      ) : (
                        <span key={k + v}>{v}</span>
                      ),
                    ),
                  )}
              </span>
              {row.href.startsWith("/") ? <ArrowRight /> : <ArrowUpRight />}
            </Link>
            {row.download && (
              <a className="accent" href={row.download}>
                {row.action || "Download PDF"}
              </a>
            )}
          </div>
        ))
      ) : (
        <Empty title="No matches">
          Try a different keyword or clear the filters.
        </Empty>
      )}
    </div>
  );
  if (!practice) return list;
  return (
    <div className="practice-layout">
      <div className="topic-rail" role="group" aria-label="Topics">
        {topics.map((t) => {
          const group = rows.filter((r) => r.fields.Topic.includes(t));
          const count = group.filter(done).length;
          return (
            <button
              key={t}
              aria-pressed={filters.Topic === t}
              onClick={() =>
                update({ ...filters, Topic: filters.Topic === t ? "" : t })
              }
            >
              <Figure topic={t} />
              <span>
                {t}
                <small>
                  {count} of {group.length} solved
                </small>
              </span>
            </button>
          );
        })}
      </div>
      {list}
    </div>
  );
}
