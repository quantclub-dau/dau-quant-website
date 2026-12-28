"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Lock, X } from "lucide-react";
import type { OpenQuestion } from "@/lib/quant";
import { award } from "@/lib/quant-rules";
import { Answer } from "@/components/Practice";
import { Figure } from "@/components/Figure";
import { submitAnswer } from "./actions";

export type Prepared = OpenQuestion & {
  body: ReactNode;
  choices: ReactNode[];
  worked: ReactNode;
  rate: { tried: number; solved: number } | null;
};
const levels = [
  [25, "Guess"],
  [50, "Leaning"],
  [75, "Confident"],
  [95, "Certain"],
] as const;
const letter = (i: number) => String.fromCharCode(65 + i);
const spoken = (a: string | number[]) =>
  typeof a === "string" ? a : a.map(letter).join(", ");
function decimal(text: string) {
  const m = text.replace(/\s/g, "").replace("−", "-").split("/");
  if (m.length > 2 || m.some((p) => !/^[+-]?(\d+\.?\d*|\.\d+)$/.test(p)))
    return null;
  const v = Number(m[0]) / Number(m[1] ?? 1);
  return Number.isFinite(v) ? v : null;
}
function outcome(q: OpenQuestion) {
  const hit = q.mine.find((a) => a.correct);
  return {
    hit,
    earned: hit ? award(q.points, hit.n) : 0,
    left: q.tries - q.mine.length,
    done: !!hit || q.mine.length >= q.tries,
  };
}
function Attempts({ q }: { q: OpenQuestion }) {
  return (
    <ol className="lg-attempts" aria-label="Attempts">
      <li aria-hidden>
        {q.tries === 1 ? "One attempt, worth" : "Points on each attempt"}
      </li>
      {Array.from({ length: q.tries }, (_, i) => {
        const a = q.mine[i];
        return (
          <li key={i} data-state={!a ? "left" : a.correct ? "right" : "wrong"}>
            {a ? (
              a.correct ? (
                <Check size={15} aria-hidden />
              ) : (
                <X size={15} aria-hidden />
              )
            ) : null}
            <span className="sr-only">
              {!a
                ? "Attempt left, worth "
                : a.correct
                  ? "Correct, "
                  : "Wrong, "}
            </span>
            {a ? spoken(a.answer) : award(q.points, i + 1)}
          </li>
        );
      })}
    </ol>
  );
}
function Respond({ q, onSaved }: { q: Prepared; onSaved: () => void }) {
  const [text, write] = useState(""),
    [chosen, choose] = useState<number[]>([]),
    [sure, rate] = useState<number | null>(null),
    [armed, arm] = useState(false),
    [note, tell] = useState<{ tone: string; text: string }>();
  const [busy, wait] = useState(false);
  const number = q.kind === "number";
  const value = decimal(text);
  const { left, done, hit, earned } = outcome(q);
  const last = left === 1;
  async function send() {
    if (busy) return;
    if (last && !armed) {
      if (number ? !text.trim() : !chosen.length) {
        tell({ tone: "error", text: "Enter an answer first." });
        return;
      }
      return arm(true);
    }
    wait(true);
    const r = await submitAnswer(q.id, number ? text : chosen, sure).catch(
      () => ({ error: "Couldn’t reach the League. Retry." }) as const,
    );
    wait(false);
    arm(false);
    if ("error" in r && r.error) return tell({ tone: "error", text: r.error });
    if ("correct" in r) {
      tell(
        r.correct
          ? { tone: "right", text: "Correct. " + r.earned + " points." }
          : {
              tone: "wrong",
              text: r.left
                ? "Not quite. " +
                  r.left +
                  (r.left === 1 ? " attempt" : " attempts") +
                  " left."
                : "Not correct. The solution opens when the round closes.",
            },
      );
      choose([]);
      rate(null);
    }
    onSaved();
  }
  if (done)
    return (
      <div className="lg-settled" data-right={!!hit || undefined}>
        {hit ? <Check aria-hidden /> : <Lock aria-hidden />}
        <div role="status">
          <strong>{hit ? earned + " points" : "No attempts left"}</strong>
          <p>
            {hit
              ? "Solved on attempt " +
                hit.n +
                " with " +
                spoken(hit.answer) +
                "."
              : "The solution opens when the round closes."}
          </p>
        </div>
      </div>
    );
  return (
    <form
      className="lg-answer"
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
    >
      <fieldset disabled={busy}>
        {number ? (
          <label className="lg-number">
            Your answer
            <input
              value={text}
              onChange={(e) => {
                write(e.target.value);
                arm(false);
                tell(undefined);
              }}
              autoComplete="off"
              spellCheck={false}
              maxLength={40}
              placeholder="0.875 or 7/8"
            />
            <small>
              {value !== null && text.includes("/")
                ? "= " + Number(value.toPrecision(8))
                : q.tolerance > 0
                  ? "Accepted within ±" + q.tolerance
                  : "Give the exact value"}
            </small>
          </label>
        ) : (
          <div
            className="lg-options"
            role={q.kind === "single" ? "radiogroup" : "group"}
            aria-label={
              q.kind === "single" ? "Choose one" : "Choose every correct option"
            }
          >
            <small>
              {q.kind === "single"
                ? "Choose one"
                : "Choose every correct option"}
            </small>
            {q.choices.map((c, i) => (
              <label key={i}>
                <input
                  type={q.kind === "single" ? "radio" : "checkbox"}
                  name={"q-" + q.id}
                  checked={chosen.includes(i)}
                  onChange={(e) => {
                    choose(
                      q.kind === "single"
                        ? [i]
                        : e.target.checked
                          ? [...chosen, i].sort()
                          : chosen.filter((x) => x !== i),
                    );
                    arm(false);
                    tell(undefined);
                  }}
                />
                <b aria-hidden>{letter(i)}</b>
                {c}
              </label>
            ))}
          </div>
        )}
        <div
          className="lg-sure"
          role="radiogroup"
          aria-label="How sure are you?"
        >
          <small>
            How sure are you? Optional, and it never changes points.
          </small>
          <div>
            {levels.map(([v, name]) => (
              <label key={v}>
                <input
                  type="radio"
                  name={"sure-" + q.id}
                  checked={sure === v}
                  onChange={() => rate(v)}
                />
                <span>
                  {name}
                  <b>{v}%</b>
                </span>
              </label>
            ))}
          </div>
        </div>
        <button className="btn primary" data-armed={armed || undefined}>
          {busy
            ? "Checking…"
            : armed
              ? "Yes, submit " + (number ? text.trim() : spoken(chosen))
              : "Submit answer"}
        </button>
        {armed && (
          <button type="button" className="lg-link" onClick={() => arm(false)}>
            Keep thinking
          </button>
        )}
      </fieldset>
      <p role="status" data-tone={note?.tone}>
        {armed ? "This is your last attempt." : note?.text}
      </p>
    </form>
  );
}
function Review({ q, played }: { q: Prepared; played: boolean }) {
  const { hit, earned } = outcome(q);
  const correct = Array.isArray(q.answer) ? q.answer : [];
  return (
    <div className="lg-review">
      {played && (
        <p>
          {hit
            ? "You solved this on attempt " +
              hit.n +
              " for " +
              earned +
              " points."
            : q.mine.length
              ? "You answered " +
                q.mine.map((a) => spoken(a.answer)).join(", then ") +
                "."
              : "You didn’t answer this one."}
        </p>
      )}
      {!played && q.kind === "number" && (
        <Answer key={q.id} answer={String(q.answer)} />
      )}
      {q.kind !== "number" && (
        <ul className="lg-options">
          {q.choices.map((c, i) => (
            <li key={i}>
              <b aria-hidden>{letter(i)}</b>
              {c}
            </li>
          ))}
        </ul>
      )}
      <details key={"solution-" + q.id} open={played}>
        <summary>Answer and solution</summary>
        <p className="lg-key">
          {q.kind === "number"
            ? String(q.answer)
            : correct.map(letter).join(", ")}
        </p>
        {q.worked}
      </details>
      {!!q.rate?.tried && (
        <div className="lg-rate">
          <span>
            {q.rate.solved} of {q.rate.tried}{" "}
            {q.rate.tried === 1 ? "player" : "players"} solved it
          </span>
          <i>
            <i style={{ width: (100 * q.rate.solved) / q.rate.tried + "%" }} />
          </i>
        </div>
      )}
    </div>
  );
}
// Says how far someone got and never what the answers were.
function Finish({
  title,
  closes,
  questions,
  total,
  max,
}: {
  title: string;
  closes: string;
  questions: Prepared[];
  total: number;
  max: number;
}) {
  const [note, tell] = useState("");
  async function copy() {
    const lines = questions.map((q, i) => {
      const { hit } = outcome(q);
      return (
        "Q" + (i + 1) + ": " + (hit ? "solved on try " + hit.n : "not solved")
      );
    });
    try {
      await navigator.clipboard.writeText(
        [
          title + ", " + total + " of " + max,
          ...lines,
          location.origin + location.pathname,
        ].join("\n"),
      );
      tell("Copied. It leaves out your answers.");
    } catch {
      tell("Copying is blocked in this browser.");
    }
  }
  return (
    <section className="lg-finish">
      <div>
        <h2>
          {total} of {max}
        </h2>
        <p>
          That’s your round. Solutions and standings open when it closes on{" "}
          {closes}.
        </p>
      </div>
      <div>
        <button className="btn" onClick={copy}>
          Copy result to share
        </button>
        <small role="status">{note}</small>
      </div>
    </section>
  );
}
export default function Play({
  questions,
  open,
  title,
  closes,
}: {
  questions: Prepared[];
  open: boolean;
  title: string;
  closes: string;
}) {
  const [i, go] = useState(() =>
    Math.max(0, open ? questions.findIndex((q) => !outcome(q).done) : 0),
  );
  const router = useRouter();
  const head = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  // Opening the page leaves focus alone. Choosing a question moves it there.
  useEffect(() => {
    if (moved.current) head.current?.focus();
  }, [i]);
  const q = questions[i];
  const played = questions.some((x) => x.mine.length);
  const total = questions.reduce((n, x) => n + outcome(x).earned, 0);
  const max = questions.reduce((n, x) => n + x.points, 0);
  function show(next: number) {
    moved.current = true;
    go(next);
  }
  return (
    <div className="lg-play">
      {open && questions.every((x) => outcome(x).done) && (
        <Finish {...{ title, closes, questions, total, max }} />
      )}
      <nav className="lg-rail" aria-label="Questions">
        {questions.map((x, j) => {
          const o = outcome(x);
          return (
            <button
              key={x.id}
              aria-current={i === j ? "step" : undefined}
              onClick={() => show(j)}
              data-state={o.hit ? "right" : o.done ? "spent" : undefined}
            >
              <span className="lg-num">
                {o.hit ? <Check size={17} aria-hidden /> : j + 1}
              </span>
              <span>
                {x.title}
                <small>
                  {o.hit
                    ? o.earned + " of " + x.points + " points"
                    : x.points + " points"}
                </small>
              </span>
            </button>
          );
        })}
        {(open || played) && (
          <p className="lg-total">
            <small>Your round</small>
            <strong>{total}</strong> of {max}
          </p>
        )}
      </nav>
      <section className="lg-question" key={q.id}>
        <div className="lg-question-head">
          <div>
            <p className="lg-topic">
              {q.topic}, {q.points} points
            </p>
            <h2 ref={head} tabIndex={-1}>
              {q.title}
            </h2>
          </div>
          <Figure topic={q.topic} />
        </div>
        <div className="statement">{q.body}</div>
        {open && q.personal && (
          <p className="lg-own">
            The numbers in this question are yours. Other students have
            different ones.
          </p>
        )}
        {open ? (
          <>
            <Attempts q={q} />
            <Respond q={q} onSaved={() => router.refresh()} />
          </>
        ) : (
          <Review q={q} played={played} />
        )}
        {i < questions.length - 1 && (
          <button className="lg-link lg-next" onClick={() => show(i + 1)}>
            Next question <ArrowRight size={16} aria-hidden />
          </button>
        )}
      </section>
    </div>
  );
}
