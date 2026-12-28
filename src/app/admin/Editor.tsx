"use client";
import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { save } from "./actions";
import EntryForm, { type Done, type Field } from "./EntryForm";
import {
  arrange,
  details,
  layouts,
  publicPath,
  reach,
  reachName,
  starter,
  title,
  type Reach,
  type Row,
} from "./entries";
import GalleryUpload from "./GalleryUpload";
import type { Section } from "./sections";

export default function Editor({
  writer,
  section,
  fields,
  rows,
}: {
  writer: boolean;
  section: Exclude<Section, "settings">;
  fields: Field[];
  rows: Row[];
}) {
  // The address says which entry is open, so Back closes it and links can point at it.
  const query = useSearchParams(),
    path = usePathname(),
    router = useRouter();
  const go = (to = "") => window.history.pushState(null, "", path + to);
  const [filter, choose] = useState<Reach | "">(
      query.get("view") === "review" ? "review" : "",
    ),
    [words, search] = useState(""),
    [done, tell] = useState<Done>(),
    [error, fail] = useState(""),
    [busy, start] = useTransition();
  // Rows stay locked until the saved copy arrives, so nobody edits an old one.
  const refresh = () => start(() => router.refresh());
  const { one } = layouts[section];
  const choices = Object.fromEntries(fields.map((f) => [f.key, f.choices]));
  const create = query.get("new") === "1";
  const open = rows.find((r) => r.id && r.id === query.get("edit"));
  if (create || open)
    return (
      <EntryForm
        key={create ? "new" : String(open!.id)}
        section={section}
        writer={writer}
        create={create}
        initial={create ? starter(section, rows) : open!}
        rows={rows}
        fields={fields}
        onClose={(d) => {
          tell(d);
          fail("");
          // One navigation closes the form and brings the saved list. Closing first and
          // refreshing after let the two race, and the list sometimes stayed old.
          if (d) return start(() => router.push(path));
          go();
          window.scrollTo({ top: 0, behavior: "instant" });
        }}
      />
    );
  function act(row: Row, mode: "update" | "delete", text: string) {
    fail("");
    tell(undefined);
    start(async () => {
      try {
        const problem = await save(section, row, mode);
        if (problem) return fail(problem);
        tell({ text });
        refresh();
      } catch {
        fail("Couldn’t save. Check your connection and try again.");
      }
    });
  }
  const states = [...new Set(rows.map(reach))].filter((s) => s !== "always");
  const matching = arrange(rows).filter(
    (r) =>
      (!filter || reach(r) === filter) &&
      (title(r, choices) + " " + details(r, choices) + " " + r.slug)
        .toLowerCase()
        .includes(words.toLowerCase().trim()),
  );
  return (
    <div>
      {section === "photos" && (
        <GalleryUpload rows={rows} sessions={choices.session_id ?? []} />
      )}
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
        {rows.length > 6 && (
          <input
            type="search"
            placeholder={"Find a " + one}
            aria-label={"Find a " + one}
            value={words}
            onChange={(e) => search(e.target.value)}
          />
        )}
        {states.length > 1 || filter ? (
          <select
            aria-label="Show"
            value={filter}
            onChange={(e) => choose(e.target.value as Reach | "")}
          >
            <option value="">Show all ({rows.length})</option>
            {(Object.keys(reachName) as Reach[])
              .filter((s) => states.some((x) => x === s) || s === filter)
              .map((s) => (
                <option key={s} value={s}>
                  {reachName[s]} ({rows.filter((r) => reach(r) === s).length})
                </option>
              ))}
          </select>
        ) : null}
        {section !== "photos" && (
          <button
            className="btn primary"
            disabled={busy}
            onClick={() => {
              tell(undefined);
              go("?new=1");
            }}
          >
            {section === "research"
              ? "Write an article"
              : "Add " + (/^a/.test(one) ? "an " : "a ") + one}
          </button>
        )}
      </div>
      {matching.map((row, i) => {
        const state = reach(row),
          name = title(row, choices);
        return (
          <div
            className="record"
            key={String(row.id ?? "" + row.step_id + row.resource_id + i)}
          >
            {section === "photos" && (
              <Image
                src={String(row.image_url)}
                alt=""
                width={80}
                height={60}
                unoptimized
              />
            )}
            <div className="record-name">
              <strong>{name}</strong>
              <small>{details(row, choices)}</small>
            </div>
            {reachName[state] ? (
              <span className="badge" data-state={state}>
                {writer && state === "review" ? "In review" : reachName[state]}
              </span>
            ) : (
              <span />
            )}
            <div className="actions">
              {row.status === "pending_review" && (
                <>
                  <a
                    className="btn small"
                    href={String(row.official_url)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Check source
                  </a>
                  <button
                    disabled={busy}
                    className="btn small"
                    onClick={() =>
                      act(
                        { ...row, status: "rejected" },
                        "update",
                        "“" + name + "” is rejected.",
                      )
                    }
                  >
                    Reject
                  </button>
                  <button
                    disabled={busy}
                    className="btn small primary"
                    onClick={() =>
                      act(
                        { ...row, status: "active" },
                        "update",
                        "“" + name + "” is on the site.",
                      )
                    }
                  >
                    Publish
                  </button>
                </>
              )}
              {state === "live" && publicPath(section, row).split("/")[2] && (
                <Link
                  className="btn small"
                  prefetch={false}
                  href={publicPath(section, row)}
                >
                  View
                </Link>
              )}
              {section === "readings" ? (
                !writer && (
                  <button
                    disabled={busy}
                    className="btn small danger"
                    onClick={() =>
                      confirm(
                        "Remove “" +
                          name +
                          "” from this step? The resource itself stays.",
                      ) && act(row, "delete", "“" + name + "” is removed.")
                    }
                  >
                    Remove
                  </button>
                )
              ) : writer && row.submitted ? null : (
                <button
                  disabled={busy}
                  className="btn small open"
                  onClick={() => {
                    tell(undefined);
                    go("?edit=" + row.id);
                  }}
                >
                  {row.submitted ? "Review" : "Edit"}
                  <span className="sr-only"> {name}</span>
                </button>
              )}
            </div>
          </div>
        );
      })}
      {!matching.length && (section !== "photos" || rows.length > 0) && (
        <p className="blank">
          {filter || words
            ? "Nothing matches. Clear the search or show all."
            : "Nothing here yet. Add the first " + one + "."}
        </p>
      )}
    </div>
  );
}
