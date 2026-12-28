"use client";
import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ist, elapsed, score } from "@/lib/league-scores";
import { type Player, type StoredRound } from "@/lib/league";
import { manageLeague } from "./league-actions";
import { preview } from "./preview";

function Form({
  action,
  label,
  children,
  id,
  warning,
  disabled = false,
}: {
  action: string;
  label: string;
  children?: ReactNode;
  id?: string;
  warning?: string;
  disabled?: boolean;
}) {
  const [busy, start] = useTransition(),
    [status, report] = useState<{ message?: string; error?: string }>({});
  const router = useRouter();
  return (
    <form
      className="league-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (warning && !confirm(warning)) return;
        const form = e.currentTarget,
          values = new FormData(form);
        report({});
        start(async () => {
          try {
            const result = await manageLeague(action, values);
            report(result);
            if (result.message && action === "import") form.reset();
            if (result.message || action === "sync") router.refresh();
          } catch {
            report({ error: "Connection failed. Retry." });
          }
        });
      }}
    >
      <fieldset disabled={busy}>
        {id && <input type="hidden" name="id" value={id} />}
        {children}
        <button
          className={
            "btn small " + (warning ? "danger" : children ? "primary" : "")
          }
          disabled={disabled}
        >
          {busy ? "Working…" : label}
        </button>
      </fieldset>
      {status.error ? (
        <p role="alert">{status.error}</p>
      ) : (
        <p role="status">{status.message}</p>
      )}
    </form>
  );
}
function Solution({ text }: { text: string }) {
  const [rendered, set] = useState<ReactNode>();
  const [pending, start] = useTransition();
  return (
    <div>
      <label>
        Editorial · Markdown and LaTeX
        <textarea
          name="editorial"
          defaultValue={text}
          rows={5}
          maxLength={16000}
          onChange={() => set(null)}
        />
      </label>
      <button
        className="btn small"
        type="button"
        disabled={pending}
        onClick={(e) => {
          const raw = String(
            new FormData(e.currentTarget.form!).get("editorial"),
          );
          start(async () => {
            try {
              set(await preview(raw));
            } catch {
              set("Preview unavailable.");
            }
          });
        }}
      >
        {pending ? "Rendering…" : "Preview editorial"}
      </button>
      {rendered}
    </div>
  );
}
function Contest({
  round: r,
  players,
  configured,
}: {
  round: StoredRound;
  players: Player[];
  configured: boolean;
}) {
  const entries = score(
    players
      .filter((p) => p.active && Object.hasOwn(r.results, p.id))
      .map((p) => ({ ...p, seconds: r.results[p.id] })),
  );
  return (
    <details>
      <summary>
        <span>
          {r.title}
          <small>
            {r.season} · {r.published ? "Published" : "Draft"} ·{" "}
            {r.auto_sync ? "Auto" : "Manual"} · {entries.length} visible ·{" "}
            {Object.keys(r.results).length - entries.length} hidden
            {r.last_error ? " · Sync failed" : ""}
          </small>
        </span>
      </summary>
      <div className="league-box">
        <p>
          {ist(r.starts_at)} – {ist(r.ends_at)}
        </p>
        <div className="actions">
          <a className="accent" href={r.url} target="_blank" rel="noreferrer">
            CF {r.cf_id} ↗
          </a>
          {r.published && (
            <Link className="accent" href={"/league?week=" + r.cf_id}>
              View standings ↗
            </Link>
          )}
        </div>
        <p>
          {r.finished ? "Final" : "Provisional"} ·{" "}
          {r.synced_at
            ? "Last successful sync " + ist(r.synced_at)
            : "Awaiting sync"}
        </p>
        {r.last_error && <p role="alert">{r.last_error}</p>}
        <Form action="sync" label="Sync now" id={r.id} disabled={!configured} />
        <details>
          <summary>Preview standings ({entries.length})</summary>
          {entries.length ? (
            entries.map((e) => (
              <div className="ledger-row" key={e.handle}>
                <strong>
                  #{e.place} · {e.handle}
                </strong>
                <span>
                  {elapsed(e.seconds)} · {e.points} pts
                </span>
              </div>
            ))
          ) : (
            <p>
              No visible solo results yet. Check the contest and hidden players,
              then sync again.
            </p>
          )}
        </details>
        <Form action="round" label="Save round" id={r.id}>
          <label>
            Round title
            <input
              name="title"
              required
              maxLength={150}
              defaultValue={r.title}
            />
          </label>
          <label>
            Season
            <input
              name="season"
              list="league-seasons"
              required
              defaultValue={r.season}
              maxLength={60}
            />
          </label>
          <Solution text={r.editorial} />
          <label>
            <input
              type="checkbox"
              name="release_editorial"
              defaultChecked={r.release_editorial}
            />{" "}
            Release editorial after the deadline
          </label>
          <label>
            <input
              type="checkbox"
              name="auto_sync"
              defaultChecked={r.auto_sync}
            />{" "}
            Include in scheduled sync
          </label>
          <label>
            <input
              type="checkbox"
              name="published"
              defaultChecked={r.published}
            />{" "}
            Publish round and standings
          </label>
        </Form>
        <Form
          action="delete"
          id={r.id}
          label="Delete round"
          warning="Permanently delete this round, editorial and scores? Uncheck Publish instead to withdraw it temporarily."
        />
      </div>
    </details>
  );
}
export default function LeaguePanel({
  players,
  rounds,
  configured,
  cron,
}: {
  players: Player[];
  rounds: StoredRound[];
  configured: boolean;
  cron: boolean;
}) {
  const [query, set] = useState("");
  const filtered = players.filter((p) =>
    (p.handle + " " + (p.name || ""))
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const seasons = [...new Set(rounds.map((r) => r.season))];
  return (
    <section className="league-admin">
      <div className="line">
        <h2>Quant League</h2>
        <Link className="accent" href="/league">
          Public view ↗
        </Link>
      </div>
      <p className="mt-4">
        Import a round once. Each sync updates results and picks up new
        contestants directly from Codeforces.
      </p>
      <p className="my-4">
        {configured
          ? "CF keys configured."
          : "Add CF_API_KEY and CF_API_SECRET to enable imports and syncing."}{" "}
        {cron
          ? "Scheduler credentials configured. Check the last sync time on each round."
          : "Automatic refresh needs the service key and cron secret."}
      </p>
      <datalist id="league-seasons">
        {seasons.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
      <details>
        <summary>
          Players · {players.filter((p) => p.active).length} active ·{" "}
          {players.filter((p) => !p.active).length} hidden
        </summary>
        <div className="league-box">
          <p>
            Every sync adds official solo contestants automatically, including
            those with no solve. Hiding a player removes their results from all
            rankings and keeps them hidden on future syncs. Restore them here at
            any time.
          </p>
          {!players.length && <p>Import a contest to see players here.</p>}
          {players.length > 0 && (
            <>
              <label>
                Find a player
                <input
                  type="search"
                  value={query}
                  onChange={(e) => set(e.target.value)}
                />
              </label>

              {filtered.map((p) => (
                <details key={p.id}>
                  <summary>
                    {p.handle} · {p.active ? "Active" : "Hidden"}
                  </summary>
                  <div className="league-box">
                    <Form action="player" id={p.id} label="Save player">
                      <label>
                        Display name
                        <input
                          name="name"
                          maxLength={80}
                          defaultValue={p.name ?? ""}
                        />
                      </label>
                      <label>
                        <input
                          type="checkbox"
                          name="active"
                          defaultChecked={p.active}
                        />{" "}
                        Eligible for public standings
                      </label>
                    </Form>
                    <details>
                      <summary>Combine a renamed handle</summary>
                      <p>
                        Only combine verified accounts belonging to the same
                        person. The current handle must have appeared in a sync.
                        If either handle is hidden, the combined player stays
                        hidden.
                      </p>
                      <Form
                        action="merge"
                        label="Combine histories"
                        id={p.id}
                        warning={
                          "Permanently move all scores for @" +
                          p.handle +
                          " to the specified handle? This also affects future syncs."
                        }
                      >
                        <label>
                          Current Codeforces handle
                          <input
                            name="target"
                            required
                            maxLength={24}
                            autoComplete="off"
                            spellCheck={false}
                          />
                        </label>
                      </Form>
                    </details>
                  </div>
                </details>
              ))}
              {!filtered.length && <p>No matching players.</p>}
            </>
          )}
        </div>
      </details>
      <details open={!rounds.length}>
        <summary>Import a contest</summary>
        <div className="league-box">
          <p>
            Use one individual ICPC problem per week, Monday through Sunday in
            India. The club account needs access. Use the same season name to
            group rounds. Tell contestants that published rounds show handles
            and results publicly. A group contest link also adds a public link
            to that group.
          </p>
          <Form action="import" label="Import draft" disabled={!configured}>
            <label>
              Codeforces contest URL
              <input
                type="url"
                name="url"
                required
                placeholder="https://codeforces.com/group/…/contest/…"
              />
            </label>
            <label>
              Season
              <input
                name="season"
                list="league-seasons"
                required
                maxLength={60}
                defaultValue={seasons[0] ?? ""}
                placeholder="Semester or season name"
              />
            </label>
          </Form>
        </div>
      </details>
      <h3 className="mt-10 mb-4">Rounds · {rounds.length}</h3>
      {rounds.length ? (
        rounds.map((r) => (
          <Contest
            key={r.id}
            round={r}
            players={players}
            configured={configured}
          />
        ))
      ) : (
        <p>Imported rounds will appear here for review.</p>
      )}
    </section>
  );
}
