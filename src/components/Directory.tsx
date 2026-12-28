"use client";
import { useState } from "react";
import { usePractice } from "./Practice";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Search } from "lucide-react";
import { Empty } from "./Editorial";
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
  const solved = rows.filter((r) => marks[r.problem!]?.solved).length;
  const saved = rows.filter((r) => marks[r.problem!]?.saved).length;
  const keys = Object.keys(rows[0]?.fields ?? {});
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
  return (
    <>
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
            value={filters[k] ?? ""}
            onChange={(e) => update({ ...filters, [k]: e.target.value })}
          >
            <option value="">{k}</option>
            {[...new Set(rows.flatMap((r) => r.fields[k]))].sort().map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        ))}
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
          <div className="listing" key={row.href + row.title}>
            <Link href={row.href}>
              <span className="label">{row.meta}</span>
              <span className="list-main">
                {row.title}
                {row.problem &&
                  (marks[row.problem]?.solved || marks[row.problem]?.saved) && (
                    <small className="accent">
                      {[
                        marks[row.problem]?.solved ? "Solved" : "",
                        marks[row.problem]?.saved ? "Saved" : "",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </small>
                  )}
                {row.desc && <small>{row.desc}</small>}
              </span>
              <span className="tags">
                {Object.values(row.fields)
                  .flat()
                  .map((s, i) => (
                    <span key={i}>{s}</span>
                  ))}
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
    </>
  );
}
