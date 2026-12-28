"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { LeagueAdminData, Report } from "@/lib/quant-admin";
import { importRounds, moderate, report } from "./quant-actions";

const spoken = (a: string | number[]) =>
  typeof a === "string"
    ? a
    : a.map((i) => String.fromCharCode(65 + i)).join(" + ");
export function Results({
  round,
}: {
  round: LeagueAdminData["rounds"][number];
}) {
  const [rows, set] = useState<Report>();
  const [error, fail] = useState("");
  const [busy, start] = useTransition();
  const load = () =>
    start(async () => {
      const r = await report(round.id).catch(() => ({
        error: "Connection failed. Retry.",
        rows: undefined,
      }));
      fail(r.error ?? "");
      if (r.rows) set(r.rows);
    });
  function save() {
    // A leading quote stops a spreadsheet from running text as a formula.
    const cell = (v: unknown) =>
      '"' +
      String(v)
        .replace(/^([=+\-@\t\r])/, "'$1")
        .replaceAll('"', '""') +
      '"';
    const lines = [
      [
        "Name",
        "Email",
        "Ranked",
        "Points",
        ...round.questions.map((_, i) => "Q" + (i + 1) + " answers"),
      ],
      ...rows!.map((r) => [
        r.name,
        r.email,
        r.ranked ? "yes" : "no",
        r.points,
        ...round.questions.map((_, i) =>
          r.attempts
            .filter((a) => a.question === i + 1)
            .map((a) => spoken(a.answer) + (a.correct ? " (correct)" : ""))
            .join("; "),
        ),
      ]),
    ];
    const url = URL.createObjectURL(
      new Blob(["﻿" + lines.map((l) => l.map(cell).join(",")).join("\r\n")], {
        type: "text/csv",
      }),
    );
    Object.assign(document.createElement("a"), {
      href: url,
      download: round.slug + ".csv",
    }).click();
    URL.revokeObjectURL(url);
  }
  return (
    <details
      className="lq-results"
      onToggle={(e) => e.currentTarget.open && !rows && load()}
    >
      <summary>Results · {round.entered} entered</summary>
      {busy && <p role="status">Loading results…</p>}
      {error && <p role="alert">{error}</p>}
      {rows && (
        <>
          <div className="actions">
            <button className="btn small" onClick={load}>
              Refresh
            </button>
            {rows.length > 0 && (
              <button className="btn small" onClick={save}>
                Download CSV
              </button>
            )}
          </div>
          {rows.some((r) => r.attempts.some((a) => a.echo)) && (
            <p className="lq-note">
              “Fits another version” means a wrong answer matches a different
              student’s numbers. It is a reason to ask, not proof.
            </p>
          )}
          {rows.map((r) => (
            <div className="lq-result" key={r.email}>
              <div>
                <strong>{r.name}</strong>
                <small>
                  {r.email}
                  {!r.ranked && ", unranked"}
                </small>
              </div>
              <ul>
                {r.attempts.map((a) => (
                  <li key={a.question + "-" + a.n} data-right={a.correct}>
                    Q{a.question} {spoken(a.answer)}
                    {a.echo && <em>Fits another version</em>}
                  </li>
                ))}
              </ul>
              <b>{r.points}</b>
            </div>
          ))}
          {!rows.length && <p>Nobody has opened this round yet.</p>}
        </>
      )}
    </details>
  );
}
export function Players({ players }: { players: LeagueAdminData["players"] }) {
  const [query, search] = useState("");
  const [message, tell] = useState("");
  const [busy, start] = useTransition();
  const router = useRouter();
  const found = players.filter((p) =>
    (p.name + " " + p.email).toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <details className="lq-players">
      <summary>Players · {players.length}</summary>
      {players.length > 0 && (
        <input
          type="search"
          aria-label="Find a player"
          placeholder="Name or email"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      )}
      <p role="status">{message}</p>
      {found.slice(0, 100).map((p) => (
        <form
          key={p.id + p.name + p.hidden}
          className="lq-player"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            start(async () => {
              const r = await moderate(
                p.id,
                String(f.get("name")),
                f.has("hidden"),
              ).catch(() => ({ error: "Connection failed. Retry." }));
              tell(r.error ?? "Player saved.");
              if (!r.error) router.refresh();
            });
          }}
        >
          <label>
            <small>
              {p.email}, {p.rounds} {p.rounds === 1 ? "round" : "rounds"}
              {p.staff && ", unranked coordinator"}
            </small>
            <input name="name" defaultValue={p.name} maxLength={40} />
          </label>
          <label className="lq-hide">
            Hide
            <input type="checkbox" name="hidden" defaultChecked={p.hidden} />
          </label>
          <button className="btn small" disabled={busy}>
            Save player
          </button>
        </form>
      ))}
      {!players.length && <p>Students appear here after they choose a name.</p>}
    </details>
  );
}
export function Import({ season }: { season: string }) {
  const [message, tell] = useState({ error: false, text: "" });
  const [busy, start] = useTransition();
  const router = useRouter();
  return (
    <details className="lq-import">
      <summary>Import questions from a file</summary>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          start(async () => {
            try {
              const r = await importRounds(
                await (f.get("file") as File).text(),
                String(f.get("season")),
              );
              tell({
                error: !!r.error,
                text:
                  (r.error ? r.error + " " : "") +
                  (r.made
                    ? r.made +
                      (r.made === 1 ? " draft" : " drafts") +
                      " added, one week apart. Open each one, check its dates and publish it."
                    : ""),
              });
              router.refresh();
            } catch {
              tell({ error: true, text: "Couldn’t read that file. Retry." });
            }
          });
        }}
      >
        <p>
          Each round in the file becomes a draft, so students see nothing yet.
          Keep the file private, because it contains answers.
        </p>
        <div className="lq-row">
          <label>
            Question file
            <input
              type="file"
              name="file"
              required
              accept="application/json,.json"
            />
          </label>
          <label>
            Season
            <input
              name="season"
              required
              maxLength={60}
              list="quant-seasons"
              defaultValue={season}
            />
          </label>
        </div>
        <button className="btn small primary" disabled={busy}>
          {busy ? "Importing…" : "Import as drafts"}
        </button>
        <p role={message.error ? "alert" : "status"}>{message.text}</p>
      </form>
    </details>
  );
}
