"use client";
import { useEffect, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ist } from "@/lib/league-scores";
import { phase } from "@/lib/quant";
import {
  readVersions,
  slugify,
  week,
  writeVersions,
  type LeagueAdminData,
  type QuestionDoc,
  type Report,
  type RoundDoc,
} from "@/lib/quant-admin";
import {
  importRounds,
  moderate,
  previewQuestion,
  removeRound,
  report,
  saveRound,
} from "./quant-actions";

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
const kinds = {
  number: "Number, three attempts",
  single: "One correct option, one attempt",
  multi: "Several correct options, two attempts",
};
const blank = (points: number): QuestionDoc => ({
  title: "",
  topic: "Probability",
  kind: "number",
  points,
  statement_md: "",
  options: [],
  answer: "",
  tolerance: 0.001,
  variants: [],
  solution_md: "",
});
const local = (iso: string) =>
  new Date(Date.parse(iso) + 19800000).toISOString().slice(0, 16);
const states = { upcoming: "Scheduled", open: "Open", closed: "Closed" };

function Preview({ question }: { question: QuestionDoc }) {
  const [node, set] = useState<ReactNode>();
  const [busy, start] = useTransition();
  return (
    <div>
      <button
        type="button"
        className="btn small"
        disabled={busy}
        onClick={() =>
          start(async () => {
            set(
              await previewQuestion(question).catch(
                () => "Preview unavailable.",
              ),
            );
          })
        }
      >
        {busy ? "Rendering…" : node ? "Refresh preview" : "Preview question"}
      </button>
      {node && (
        <div className="live-preview" aria-label="Question preview">
          {node}
        </div>
      )}
    </div>
  );
}
function QuestionFields({
  q,
  n,
  fixed,
  change,
}: {
  q: QuestionDoc;
  n: number;
  fixed: boolean;
  change: (next: Partial<QuestionDoc>) => void;
}) {
  const marked = Array.isArray(q.answer) ? q.answer : [];
  const [versions, write] = useState(() => writeVersions(q.variants));
  const [options, list] = useState(() => q.options.join("\n"));
  const parsed = readVersions(versions);
  return (
    <fieldset className="lq-question">
      <legend>Question {n}</legend>
      <div className="lq-row">
        <label>
          Title
          <input
            value={q.title}
            maxLength={100}
            onChange={(e) => change({ title: e.target.value })}
          />
        </label>
        <label>
          Topic
          <input
            list="league-topics"
            value={q.topic}
            maxLength={60}
            onChange={(e) => change({ topic: e.target.value })}
          />
        </label>
        <label>
          Points
          <input
            type="number"
            min={0}
            max={100}
            step={5}
            value={q.points}
            onChange={(e) => change({ points: Number(e.target.value) })}
          />
        </label>
      </div>
      <label>
        Answer type
        <select
          value={q.kind}
          disabled={fixed}
          onChange={(e) => {
            const kind = e.target.value as QuestionDoc["kind"];
            write("");
            change({
              kind,
              variants: [],
              answer: kind === "number" ? "" : [],
            });
          }}
        >
          {Object.entries(kinds).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label>
        Question text
        <textarea
          rows={6}
          value={q.statement_md}
          onChange={(e) => change({ statement_md: e.target.value })}
        />
        <small>Write maths between dollar signs, such as $x^2$.</small>
      </label>
      {q.kind === "number" ? (
        <>
          <div className="lq-row">
            <label>
              Answer
              <input
                value={String(q.answer)}
                disabled={q.variants.length > 0}
                placeholder="7/8"
                onChange={(e) => change({ answer: e.target.value })}
              />
            </label>
            <label>
              Accept within ±
              <input
                type="number"
                min={0}
                step="any"
                value={q.tolerance}
                onChange={(e) => change({ tolerance: Number(e.target.value) })}
              />
            </label>
          </div>
          <label>
            Different numbers for each student (optional)
            <textarea
              rows={4}
              value={versions}
              placeholder={"n = 3, p = 1/2 -> 7/8\nn = 4, p = 1/2 -> 15/16"}
              onChange={(e) => {
                write(e.target.value);
                const next = readVersions(e.target.value);
                if (next)
                  change({
                    variants: next,
                    ...(next.length ? { answer: next[0].answer } : {}),
                  });
              }}
            />
            <small role={parsed ? undefined : "alert"}>
              {parsed
                ? "One version per line. Write {{n}} in the text and solution where the number goes." +
                  (parsed.length ? " " + parsed.length + " versions." : "")
                : "Each line needs names, values and an answer, such as n = 3 -> 7/8."}
            </small>
          </label>
        </>
      ) : (
        <>
          <label>
            Options, one per line
            <textarea
              rows={4}
              value={options}
              onChange={(e) => {
                list(e.target.value);
                const next = e.target.value
                  .split("\n")
                  .map((s) => s.trim())
                  .filter(Boolean);
                change({
                  options: next,
                  answer: marked.filter((i) => i < next.length),
                });
              }}
            />
          </label>
          <div className="lq-correct" role="group" aria-label="Correct options">
            {q.options.map((o, i) => (
              <label key={i}>
                <input
                  type="checkbox"
                  checked={marked.includes(i)}
                  onChange={(e) =>
                    change({
                      answer: e.target.checked
                        ? q.kind === "single"
                          ? [i]
                          : [...marked, i].sort()
                        : marked.filter((x) => x !== i),
                    })
                  }
                />
                {String.fromCharCode(65 + i)} is correct
              </label>
            ))}
          </div>
        </>
      )}
      <label>
        Solution
        <textarea
          rows={5}
          value={q.solution_md}
          onChange={(e) => change({ solution_md: e.target.value })}
        />
        <small>Students see this after the round closes.</small>
      </label>
      <Preview question={q} />
    </fieldset>
  );
}
function RoundEditor({
  initial,
  entered,
  onClose,
}: {
  initial: RoundDoc;
  entered: number;
  onClose: (message: string) => void;
}) {
  const [doc, set] = useState(initial);
  const [named, name] = useState(!!initial.id);
  const [dirty, touch] = useState(false);
  const [error, fail] = useState("");
  const [busy, start] = useTransition();
  const change = (next: Partial<RoundDoc>) => {
    touch(true);
    fail("");
    set((d) => ({ ...d, ...next }));
  };
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const fixed = entered > 0;
  // Solutions are public once a round closes, so late questions would not be fair.
  const [over] = useState(
    () => entered > 0 && Date.parse(initial.closes_at) <= Date.now(),
  );
  const last = doc.questions.at(-1);
  function label(next: Partial<RoundDoc>) {
    const d = { ...doc, ...next };
    change({
      ...next,
      ...(named ? {} : { slug: slugify(d.season + " " + d.title) }),
    });
  }
  return (
    <form
      className="lq-editor"
      onSubmit={(e) => {
        e.preventDefault();
        if (
          fixed &&
          !confirm(
            entered +
              " students have opened this round. Changing an answer or points updates their scores. Save?",
          )
        )
          return;
        start(async () => {
          const r = await saveRound(doc).catch(() => ({
            error: "Connection failed. Retry.",
            regraded: 0,
          }));
          if (r.error) return fail(r.error);
          onClose(
            "Saved." +
              (r.regraded ? " Regraded " + r.regraded + " answers." : ""),
          );
        });
      }}
    >
      <h2 className="entry-name">{doc.title || "New round"}</h2>
      {fixed && (
        <p className="lq-note">
          {entered} {entered === 1 ? "student has" : "students have"} opened
          this round. You can still correct wording, answers, points and
          solutions. Set points to 0 to cancel a question.{" "}
          {over
            ? "It has closed, so put new questions in the next round."
            : "You can also add questions until it closes."}
        </p>
      )}
      <fieldset disabled={busy}>
        <div className="lq-row">
          <label>
            Round title
            <input
              required
              maxLength={100}
              value={doc.title}
              onChange={(e) => label({ title: e.target.value })}
            />
          </label>
          <label>
            Season
            <input
              required
              list="quant-seasons"
              maxLength={60}
              placeholder="Spring 2027"
              value={doc.season}
              onChange={(e) => label({ season: e.target.value })}
            />
          </label>
          <label>
            Page address
            <input
              required
              value={doc.slug}
              onChange={(e) => {
                name(true);
                change({ slug: e.target.value });
              }}
            />
          </label>
        </div>
        <div className="lq-row">
          <label>
            Type
            <select
              value={doc.kind}
              disabled={fixed}
              onChange={(e) =>
                change({ kind: e.target.value as RoundDoc["kind"] })
              }
            >
              <option value="weekly">Weekly round</option>
              <option value="final">Supervised final</option>
            </select>
          </label>
          <label>
            Opens (IST)
            <input
              type="datetime-local"
              required
              value={local(doc.opens_at)}
              onChange={(e) =>
                e.target.value &&
                change({
                  opens_at: new Date(e.target.value + "+05:30").toISOString(),
                })
              }
            />
          </label>
          <label>
            Closes (IST)
            <input
              type="datetime-local"
              required
              value={local(doc.closes_at)}
              onChange={(e) =>
                e.target.value &&
                change({
                  closes_at: new Date(e.target.value + "+05:30").toISOString(),
                })
              }
            />
          </label>
        </div>
        {doc.kind === "final" && (
          <label>
            Room code
            <input
              value={doc.code ?? ""}
              minLength={4}
              maxLength={20}
              autoComplete="off"
              onChange={(e) => change({ code: e.target.value })}
            />
            <small>
              Read this out in the room when the final starts. Don’t send it in
              a group chat.
            </small>
          </label>
        )}
        {doc.questions.map((q, i) => (
          <div key={q.id ?? i}>
            <QuestionFields
              q={q}
              n={i + 1}
              fixed={fixed && !!q.id}
              change={(next) => {
                touch(true);
                fail("");
                set((d) => ({
                  ...d,
                  questions: d.questions.map((x, j) =>
                    i === j ? { ...x, ...next } : x,
                  ),
                }));
              }}
            />
          </div>
        ))}
        {!over && (
          <div className="actions">
            {doc.questions.length < 12 && (
              <button
                type="button"
                className="btn small"
                onClick={() =>
                  change({ questions: [...doc.questions, blank(20)] })
                }
              >
                Add question
              </button>
            )}
            {doc.questions.length > 1 && !(fixed && last?.id) && (
              <button
                type="button"
                className="btn small danger"
                onClick={() =>
                  confirm("Remove the last question?") &&
                  change({ questions: doc.questions.slice(0, -1) })
                }
              >
                Remove last question
              </button>
            )}
          </div>
        )}
        <div className="field-row toggle">
          <label>
            Publish this round
            <input
              type="checkbox"
              checked={doc.published}
              onChange={(e) => change({ published: e.target.checked })}
            />
          </label>
        </div>
        <p>
          A published round shows its title and opening time. Questions stay
          hidden until it opens. After it closes, they join the problem bank by
          themselves. Unpublish the round to take them out.
        </p>
        <div className="save-bar">
          <p role={error ? "alert" : "status"}>
            {error || (dirty ? "Unsaved changes" : "")}
          </p>
          <button className="btn primary">
            {busy ? "Saving…" : "Save round"}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() =>
              (!dirty || confirm("Discard your unsaved changes?")) &&
              onClose("")
            }
          >
            Cancel
          </button>
        </div>
      </fieldset>
    </form>
  );
}
const spoken = (a: string | number[]) =>
  typeof a === "string"
    ? a
    : a.map((i) => String.fromCharCode(65 + i)).join(" + ");
function Results({ round }: { round: LeagueAdminData["rounds"][number] }) {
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
function Players({ players }: { players: LeagueAdminData["players"] }) {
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
function Import({ season }: { season: string }) {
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
                      " added, one week apart. Check the dates before publishing."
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
          Each round arrives as a draft. Keep the file private, because it
          contains answers.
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
export default function Rounds({ data }: { data: LeagueAdminData }) {
  const [edit, open] = useState<RoundDoc & { entered: number }>();
  const [message, tell] = useState("");
  const [busy, start] = useTransition();
  const router = useRouter();
  const now = Date.parse(data.now);
  const seasons = [...new Set(data.rounds.map((r) => r.season))];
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
  if (edit)
    return (
      <>
        {lists}
        <RoundEditor
          initial={edit}
          entered={edit.entered}
          onClose={(m) => {
            open(undefined);
            tell(m);
            router.refresh();
          }}
        />
      </>
    );
  return (
    <section className="lq">
      {lists}
      <div className="toolbar">
        <button
          className="btn primary"
          onClick={() =>
            open({
              slug: "",
              kind: "weekly",
              title: "",
              season: seasons[0] ?? "",
              ...week(now),
              published: false,
              code: "",
              questions: [blank(20)],
              entered: 0,
            })
          }
        >
          New round
        </button>
      </div>
      <p role="status">{message}</p>
      {data.rounds.map((r) => {
        const label = r.published ? states[phase(r, now)] : "Draft";
        return (
          <div className="lq-item" key={r.id}>
            <div className="record">
              <div className="record-name">
                <strong>{r.title}</strong>
                <small>
                  {r.season}
                  {r.kind === "final" && ", final"}. {ist(r.opens_at)} to{" "}
                  {ist(r.closes_at)}
                </small>
              </div>
              <span
                className="badge"
                data-state={
                  { Open: "Active", Closed: "Archived" }[label] ?? label
                }
              >
                {label}
              </span>
              <div className="actions">
                <button className="btn small" onClick={() => open(r)}>
                  Edit
                </button>
                {r.published && (
                  <Link className="btn small" href={"/league/" + r.slug}>
                    View
                  </Link>
                )}
                {!r.entered && (
                  <button
                    className="btn small danger"
                    disabled={busy}
                    onClick={() =>
                      confirm(
                        "Permanently delete “" +
                          r.title +
                          "” and its questions?",
                      ) &&
                      start(async () => {
                        const x = await removeRound(r.id).catch(() => ({
                          error: "Connection failed. Retry.",
                        }));
                        tell(x.error ?? "Deleted.");
                        router.refresh();
                      })
                    }
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
            {r.entered > 0 && <Results key={r.entered} round={r} />}
          </div>
        );
      })}
      {!data.rounds.length && (
        <p className="blank">
          No rounds yet. Write the first one, or import a question file.
        </p>
      )}
      <Import season={seasons[0] ?? ""} />
      <Players players={data.players} />
    </section>
  );
}
