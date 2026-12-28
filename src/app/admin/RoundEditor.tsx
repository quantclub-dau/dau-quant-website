"use client";
import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { Check, CircleAlert } from "lucide-react";
import { ist } from "@/lib/league-scores";
import { phase } from "@/lib/quant";
import {
  readVersions,
  slugify,
  writeVersions,
  type QuestionDoc,
  type RoundDoc,
} from "@/lib/quant-admin";
import { previewQuestion, saveRound } from "./quant-actions";
import type { Done } from "./EntryForm";
import { useUnsaved } from "./useUnsaved";

const kinds = {
  number: "A number (three tries)",
  single: "One correct option (one try)",
  multi: "Several correct options (two tries)",
};
export const blank = (): QuestionDoc => ({
  title: "",
  topic: "Probability",
  kind: "number",
  points: 20,
  statement_md: "",
  options: [],
  answer: "",
  tolerance: 0.001,
  variants: [],
  solution_md: "",
});
const local = (iso: string) =>
  new Date(Date.parse(iso) + 19800000).toISOString().slice(0, 16);
// "saving" stops a draft from being stored. "publishing" matters only once students see it.
function gap(
  q: QuestionDoc,
): { text: string; stops: "saving" | "publishing" } | null {
  const marked = Array.isArray(q.answer) ? q.answer : [];
  const text = !q.statement_md.trim()
    ? "needs its text"
    : q.kind === "number"
      ? !String(q.answer).trim() && !q.variants.length
        ? "needs an answer"
        : ""
      : q.options.filter((o) => o.trim()).length < 2
        ? "needs two or more options"
        : !marked.some((i) => q.options[i]?.trim())
          ? "needs a correct option"
          : "";
  if (text) return { text, stops: "saving" };
  return q.solution_md.trim()
    ? null
    : { text: "needs a solution", stops: "publishing" };
}
// Empty option rows are dropped, so the marked answers move with their options.
function tidy(q: QuestionDoc, i: number): QuestionDoc {
  const kept = q.options.flatMap((o, j) => (o.trim() ? [j] : []));
  return {
    ...q,
    title: q.title.trim() || "Question " + (i + 1),
    options: q.kind === "number" ? [] : kept.map((j) => q.options[j].trim()),
    answer: Array.isArray(q.answer)
      ? q.answer.map((j) => kept.indexOf(j)).filter((j) => j >= 0)
      : q.answer,
  };
}
function span(from: string, to: string) {
  const hours = Math.round((Date.parse(to) - Date.parse(from)) / 3600000);
  const days = Math.floor(hours / 24),
    rest = hours % 24;
  const say = (n: number, unit: string) =>
    n ? n + " " + unit + (n === 1 ? "" : "s") : "";
  return [say(days, "day"), say(rest, "hour")].filter(Boolean).join(" ");
}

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
  first,
  fixed,
  change,
}: {
  q: QuestionDoc;
  n: number;
  first: boolean;
  fixed: boolean;
  change: (next: Partial<QuestionDoc>) => void;
}) {
  const marked = Array.isArray(q.answer) ? q.answer : [];
  const [open, toggle] = useState(first);
  const [versions, write] = useState(() => writeVersions(q.variants));
  const parsed = readVersions(versions);
  const missing = gap(q);
  return (
    <details
      className="lq-question"
      id={"question-" + n}
      open={open}
      onToggle={(e) => toggle(e.currentTarget.open)}
    >
      <summary>
        <span>
          Question {n}
          {q.title && ": " + q.title}
          <small>
            {q.topic}, {q.points} points
          </small>
        </span>
        <span className="badge" data-state={missing ? "review" : "live"}>
          {missing ? missing.text.replace("needs", "Needs") : "Ready"}
        </span>
      </summary>
      <div className="lq-fields">
        <label>
          Question text
          <textarea
            rows={5}
            value={q.statement_md}
            onChange={(e) => change({ statement_md: e.target.value })}
          />
          <small>Write maths between dollar signs, such as $x^2$.</small>
        </label>
        <label>
          What kind of answer?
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
                options:
                  kind === "number"
                    ? []
                    : q.options.length
                      ? q.options
                      : ["", "", "", ""],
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
        {q.kind === "number" ? (
          <div>
            <label>
              Answer
              <input
                value={String(q.answer)}
                disabled={q.variants.length > 0}
                placeholder="7/8"
                aria-describedby={"answer-hint-" + n}
                onChange={(e) => change({ answer: e.target.value })}
              />
            </label>
            <small id={"answer-hint-" + n}>
              {q.variants.length
                ? "Each version below has its own answer."
                : "A number or a fraction."}
            </small>
          </div>
        ) : (
          <fieldset className="lq-options">
            <legend>
              Options. Tick{" "}
              {q.kind === "single" ? "the correct one" : "every correct one"}.
            </legend>
            {q.options.map((o, i) => {
              const letter = String.fromCharCode(65 + i);
              return (
                <div key={i}>
                  <input
                    type="checkbox"
                    aria-label={letter + " is correct"}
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
                  <b aria-hidden>{letter}</b>
                  <input
                    aria-label={"Option " + letter}
                    maxLength={600}
                    value={o}
                    onChange={(e) =>
                      change({
                        options: q.options.map((x, j) =>
                          i === j ? e.target.value : x,
                        ),
                      })
                    }
                  />
                </div>
              );
            })}
            {!fixed && q.options.length < 8 && (
              <button
                type="button"
                className="btn small"
                onClick={() => change({ options: [...q.options, ""] })}
              >
                Add an option
              </button>
            )}
          </fieldset>
        )}
        <label>
          Solution
          <textarea
            rows={4}
            value={q.solution_md}
            onChange={(e) => change({ solution_md: e.target.value })}
          />
          <small>Students see this after the round closes.</small>
        </label>
        <div className="lq-row">
          <label>
            Title
            <input
              value={q.title}
              maxLength={100}
              placeholder={"Question " + n}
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
        {q.kind === "number" && (
          <details className="more">
            <summary>Rounding and different numbers per student</summary>
            <div>
              <label>
                Accept answers within ±
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={q.tolerance}
                  onChange={(e) =>
                    change({ tolerance: Number(e.target.value) })
                  }
                />
              </label>
              <div>
                <label>
                  Different numbers for each student
                  <textarea
                    rows={4}
                    aria-describedby={"versions-hint-" + n}
                    value={versions}
                    placeholder={
                      "n = 3, p = 1/2 -> 7/8\nn = 4, p = 1/2 -> 15/16"
                    }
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
                </label>
                <small
                  id={"versions-hint-" + n}
                  role={parsed ? undefined : "alert"}
                >
                  {parsed
                    ? "One version per line. Write {{n}} in the text and solution where the number goes." +
                      (parsed.length ? " " + parsed.length + " versions." : "")
                    : "Each line needs names, values and an answer, such as n = 3 -> 7/8."}
                </small>
              </div>
            </div>
          </details>
        )}
        <Preview question={q} />
      </div>
    </details>
  );
}
export default function RoundEditor({
  initial,
  entered,
  onClose,
}: {
  initial: RoundDoc;
  entered: number;
  onClose: (done?: Done) => void;
}) {
  const [doc, set] = useState(initial);
  const [named, name] = useState(!!initial.id);
  const [dirty, touch] = useState(false);
  const [error, fail] = useState("");
  const [pending, start] = useTransition();
  // Stays locked after a save until the list replaces this form.
  const [finished, finish] = useState(false);
  const busy = pending || finished;
  const [now] = useState(() => Date.now());
  const heading = useRef<HTMLHeadingElement>(null);
  useUnsaved(dirty);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, []);
  const change = (next: Partial<RoundDoc>) => {
    touch(true);
    fail("");
    set((d) => ({ ...d, ...next }));
  };
  const fixed = entered > 0;
  const live = initial.published;
  // Solutions are public once a round closes, so late questions would not be fair.
  const over = fixed && Date.parse(initial.closes_at) <= now;
  const last = doc.questions.at(-1);
  const total = doc.questions.reduce((n, q) => n + (q.points || 0), 0);
  const backwards = Date.parse(doc.closes_at) <= Date.parse(doc.opens_at);
  function label(next: Partial<RoundDoc>) {
    const d = { ...doc, ...next };
    change({
      ...next,
      ...(named ? {} : { slug: slugify(d.season + " " + d.title) }),
    });
  }
  const checks: {
    text: string;
    ok: boolean;
    target: string;
    stops: "saving" | "publishing";
  }[] = [
    {
      text:
        doc.title.trim() && doc.season.trim()
          ? "Title and season"
          : "Add a title and a season",
      ok: !!(doc.title.trim() && doc.season.trim()),
      target: "round-title",
      stops: "saving",
    },
    {
      text: backwards
        ? "The round must close after it opens"
        : !live && Date.parse(doc.closes_at) <= now
          ? "The closing time has passed"
          : "Dates",
      ok: !backwards && (live || Date.parse(doc.closes_at) > now),
      target: "round-closes",
      stops: backwards ? "saving" : "publishing",
    },
    ...(doc.kind === "final"
      ? [
          {
            text:
              (doc.code ?? "").trim().length >= 4
                ? "Room code"
                : "Set a room code of 4 or more characters",
            ok: (doc.code ?? "").trim().length >= 4,
            target: "round-code",
            stops: "publishing" as const,
          },
        ]
      : []),
    ...doc.questions.map((q, i) => {
      const missing = gap(q);
      return {
        text: "Question " + (i + 1) + (missing ? " " + missing.text : ""),
        ok: !missing,
        target: "question-" + (i + 1),
        stops: missing?.stops ?? ("saving" as const),
      };
    }),
  ];
  function show(target: string) {
    const el = document.getElementById(target);
    if (el instanceof HTMLDetailsElement) el.open = true;
    el?.scrollIntoView({ block: "center" });
    (el?.querySelector("summary") ?? el)?.focus({ preventScroll: true });
  }
  function send(published: boolean) {
    const stop = checks.find(
      (c) => !c.ok && (published || c.stops === "saving"),
    );
    if (stop) {
      fail(
        stop.text +
          (published
            ? ", then you can publish."
            : stop.target.startsWith("question") && doc.questions.length > 1
              ? ". Finish or remove it to save the draft."
              : " before you save."),
      );
      return show(stop.target);
    }
    if (
      fixed &&
      !confirm(
        published
          ? entered +
              (entered === 1 ? " student has" : " students have") +
              " opened this round. Changing an answer or points updates their scores. Save?"
          : "Take this round off the site? The " +
              entered +
              " who opened it won’t see it or its points until you publish it again.",
      )
    )
      return;
    const row = {
      ...doc,
      published,
      questions: doc.questions.map(tidy),
    };
    start(async () => {
      const r = await saveRound(row).catch(() => ({
        error: "Connection failed. Try again.",
        regraded: 0,
      }));
      if (r.error) return fail(r.error);
      touch(false);
      finish(true);
      const title = "“" + row.title + "”";
      const state = phase(row, Date.now());
      onClose(
        published
          ? {
              text:
                (live
                  ? title + " is updated."
                  : title +
                    " is published. " +
                    (state === "open"
                      ? "Students can answer now."
                      : "Students see the title now, and the questions on " +
                        ist(row.opens_at) +
                        ".")) +
                (r.regraded ? " Regraded " + r.regraded + " answers." : ""),
              href: "/league/" + row.slug,
            }
          : {
              text:
                title +
                " is saved as a draft. Students can’t see it until you publish it.",
            },
      );
    });
  }
  return (
    <form
      className="lq-editor"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const by = (e.nativeEvent as SubmitEvent)
          .submitter as HTMLButtonElement | null;
        send(by?.value === "publish" || (by?.value !== "off" && live));
      }}
    >
      <button
        type="button"
        className="back"
        onClick={() =>
          (!dirty || confirm("Discard your unsaved changes?")) && onClose()
        }
      >
        Back to all rounds
      </button>
      <h2 className="entry-name" tabIndex={-1} ref={heading}>
        {doc.title || "New round"}
      </h2>
      <p className="entry-state">
        <span className="badge" data-state={live ? "live" : "draft"}>
          {live ? "Published" : initial.id ? "Draft" : "New"}
        </span>
        {live
          ? "Students can see this round. Your changes appear when you save."
          : "Students can’t see this round until you publish it."}
      </p>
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
      <fieldset className="lq-columns" disabled={busy}>
        <div className="lq-main">
          <section aria-labelledby="part-about">
            <h3 id="part-about">Name</h3>
            <div className="lq-row">
              <label>
                Round title
                <input
                  id="round-title"
                  maxLength={100}
                  value={doc.title}
                  onChange={(e) => label({ title: e.target.value })}
                />
              </label>
              <label>
                Season
                <input
                  list="quant-seasons"
                  maxLength={60}
                  placeholder="Spring 2027"
                  value={doc.season}
                  onChange={(e) => label({ season: e.target.value })}
                />
                <small>Rounds in one season share a leaderboard.</small>
              </label>
            </div>
            {doc.kind === "final" && (
              <label>
                Room code
                <input
                  id="round-code"
                  value={doc.code ?? ""}
                  maxLength={20}
                  autoComplete="off"
                  onChange={(e) => change({ code: e.target.value })}
                />
                <small>
                  Read this out in the room when the final starts. Don’t send it
                  in a group chat.
                </small>
              </label>
            )}
          </section>
          <section aria-labelledby="part-when">
            <h3 id="part-when">Dates</h3>
            <div className="lq-row">
              <label>
                Opens (IST)
                <input
                  type="datetime-local"
                  value={local(doc.opens_at)}
                  onChange={(e) =>
                    e.target.value &&
                    change({
                      opens_at: new Date(
                        e.target.value + "+05:30",
                      ).toISOString(),
                    })
                  }
                />
              </label>
              <label>
                Closes (IST)
                <input
                  id="round-closes"
                  type="datetime-local"
                  value={local(doc.closes_at)}
                  onChange={(e) =>
                    e.target.value &&
                    change({
                      closes_at: new Date(
                        e.target.value + "+05:30",
                      ).toISOString(),
                    })
                  }
                />
              </label>
            </div>
            {!backwards && (
              <p>
                Open for {span(doc.opens_at, doc.closes_at)}. It opens and
                closes by itself.
              </p>
            )}
          </section>
          <section aria-labelledby="part-questions">
            <h3 id="part-questions">
              Questions <small>{total} points in total</small>
            </h3>
            {doc.questions.map((q, i) => (
              <QuestionFields
                key={q.id ?? i}
                q={q}
                n={i + 1}
                first={!q.id && !q.statement_md}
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
            ))}
            {!over && (
              <div className="actions">
                {doc.questions.length < 12 && (
                  <button
                    type="button"
                    className="btn small"
                    onClick={() =>
                      change({
                        questions: [
                          ...doc.questions,
                          {
                            ...blank(),
                            topic: last?.topic || blank().topic,
                          },
                        ],
                      })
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
          </section>
          <details className="more">
            <summary>Supervised final and page address</summary>
            <div>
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
                <small>
                  A final is played in one room with a code, once a season.
                </small>
              </label>
              <label>
                Page address
                <input
                  value={doc.slug}
                  onChange={(e) => {
                    name(true);
                    change({ slug: e.target.value });
                  }}
                />
                <small>The end of the link, after /league/.</small>
              </label>
            </div>
          </details>
        </div>
        <aside className="lq-checks" aria-label="Ready to publish?">
          <h3>{live ? "This round" : "Ready to publish?"}</h3>
          <ul>
            {checks.map((c) => (
              <li key={c.target} data-ok={c.ok}>
                {c.ok ? <Check aria-hidden /> : <CircleAlert aria-hidden />}
                {c.ok ? (
                  c.text
                ) : (
                  <button type="button" onClick={() => show(c.target)}>
                    {c.text}
                  </button>
                )}
              </li>
            ))}
          </ul>
          <p>
            Questions stay hidden until the round opens. After it closes, they
            join the Problems page by themselves.
          </p>
        </aside>
        <div className="save-bar">
          <p role={error ? "alert" : "status"}>
            {error || (dirty ? "Unsaved changes" : "")}
          </p>
          {/* The first submit button also answers the Enter key, so it never publishes. */}
          <button className={live ? "btn primary" : "btn"} value="keep">
            {busy ? "Saving…" : live ? "Save changes" : "Save draft"}
          </button>
          {live ? (
            <button className="btn" value="off">
              Take off the site
            </button>
          ) : (
            <button className="btn primary" value="publish">
              Publish round
            </button>
          )}
        </div>
      </fieldset>
    </form>
  );
}
