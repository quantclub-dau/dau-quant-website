"use client";
import { useEffect, useRef, useState } from "react";
import { kinds, sums, today, type Kind, type Sum } from "@/lib/drill";

const length = 120;
const draw = sums(6);
const examples = Object.keys(kinds)
  .map(draw)
  .sort(
    (a, b) =>
      Object.keys(kinds).indexOf(a.kind) - Object.keys(kinds).indexOf(b.kind),
  );
type Done = { kind: Kind; ms: number; right: boolean };
type Past = { at: number; score: number; day: number };
const key = "dau-drill";
function history(): Past[] {
  try {
    const list = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(list)
      ? list.filter((p) => Number.isFinite(p?.score)).slice(-30)
      : [];
  } catch {
    return [];
  }
}
function Speeds({ done }: { done: Done[] }) {
  const rows = (Object.keys(kinds) as Kind[])
    .map((kind) => {
      const own = done.filter((d) => d.kind === kind);
      return {
        kind,
        count: own.length,
        mean: own.reduce((n, d) => n + d.ms, 0) / (own.length || 1) / 1000,
      };
    })
    .filter((r) => r.count)
    .sort((a, b) => b.mean - a.mean);
  const top = Math.max(...rows.map((r) => r.mean));
  return (
    <figure className="lg-speeds">
      <figcaption>Average seconds per question, slowest first</figcaption>
      <ul>
        {rows.map((r) => (
          <li key={r.kind}>
            <span>{kinds[r.kind]}</span>
            <i style={{ width: (100 * r.mean) / top + "%" }} />
            <b>{r.mean.toFixed(1)}</b>
          </li>
        ))}
      </ul>
    </figure>
  );
}
export default function Drill() {
  const [state, set] = useState<"ready" | "on" | "over">("ready");
  const [sum, ask] = useState<Sum>();
  const [text, write] = useState("");
  const [left, tick] = useState(length);
  const [done, record] = useState<Done[]>([]);
  const [past, recall] = useState<Past[]>([]);
  const next = useRef<() => Sum>(undefined);
  const shown = useRef(0);
  const box = useRef<HTMLInputElement>(null);
  const again = useRef<HTMLHeadingElement>(null);
  const score = done.filter((d) => d.right).length;

  useEffect(() => recall(history()), []);
  function begin(daily: boolean) {
    next.current = sums(daily ? today(Date.now()) : Date.now() % 2 ** 31);
    record([]);
    write("");
    tick(length);
    ask(next.current());
    set("on");
  }
  useEffect(() => {
    if (state !== "on") return;
    box.current?.focus();
    const start = performance.now();
    shown.current = start;
    const id = setInterval(() => {
      const rest = length - (performance.now() - start) / 1000;
      tick(Math.max(0, rest));
      if (rest <= 0) set("over");
    }, 200);
    return () => clearInterval(id);
  }, [state]);
  useEffect(() => {
    if (state !== "over") return;
    again.current?.focus();
    const list = [
      ...history(),
      { at: Date.now(), score, day: today(Date.now()) },
    ].slice(-30);
    try {
      localStorage.setItem(key, JSON.stringify(list));
    } catch {
      // Private browsing can refuse storage. The result still shows.
    }
    recall(list);
    // The score is final once the clock stops.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  function move(right: boolean) {
    const now = performance.now();
    const entry = { kind: sum!.kind, ms: now - shown.current, right };
    record((d) => [...d, entry]);
    shown.current = now;
    write("");
    ask(next.current!());
    box.current?.focus();
  }
  if (state === "on" && sum)
    return (
      <div className="lg-drill-on">
        <h1 className="sr-only">Two-minute drill</h1>
        <div className="lg-drill-top">
          <span>
            <b>{score}</b> right
          </span>
          <span role="timer" aria-label="Seconds left">
            <b>{Math.ceil(left)}</b> s
          </span>
        </div>
        <i className="lg-drill-line" aria-hidden>
          <i style={{ transform: "scaleX(" + left / length + ")" }} />
        </i>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (text && Number(text) !== sum.answer) write("");
          }}
        >
          <label>
            <span className="lg-sum" aria-live="polite">
              {sum.text}
            </span>
            <input
              ref={box}
              value={text}
              aria-label="Answer"
              inputMode="numeric"
              autoComplete="off"
              maxLength={7}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, "");
                write(v);
                if (v && Number(v) === sum.answer) move(true);
              }}
            />
          </label>
        </form>
        <div className="actions">
          <button className="lg-link" onClick={() => move(false)}>
            Skip
          </button>
          <button className="lg-link" onClick={() => set("ready")}>
            Stop
          </button>
        </div>
      </div>
    );
  const best = Math.max(0, ...past.map((p) => p.score));
  if (state === "over") {
    const before = Math.max(0, ...past.slice(0, -1).map((p) => p.score));
    return (
      <div className="lg-drill-over">
        <div>
          <h1 ref={again} tabIndex={-1}>
            {score} right
          </h1>
          <p>
            {past.length > 1 && score > before
              ? "Your best yet. The one to beat was " + before + "."
              : past.length > 1
                ? "Your best is " + before + "."
                : "That’s your first score. Now you have one to beat."}
          </p>
          <div className="actions">
            <button className="btn primary" onClick={() => begin(false)}>
              Go again
            </button>
            <button className="btn" onClick={() => begin(true)}>
              Repeat today’s set
            </button>
          </div>
        </div>
        {done.length > 0 && <Speeds done={done} />}
      </div>
    );
  }
  return (
    <div className="lg-drill-over">
      <div>
        <h1>Two&#8209;minute drill</h1>
        <p>
          Mental maths against the clock, the way trading firms test it. Type
          the answer and the next question appears by itself.
        </p>
        <div className="actions">
          <button className="btn primary" onClick={() => begin(true)}>
            Start today’s set
          </button>
          <button className="btn" onClick={() => begin(false)}>
            Random set
          </button>
        </div>
        <small>
          Everyone gets the same set each day, so you can compare with a friend.
          Practice only: scores stay on this device and never count for the
          League.
        </small>
      </div>
      {past.length === 0 ? (
        <ul className="lg-kinds" aria-label="What you’ll get">
          {examples.map((e) => (
            <li key={e.kind}>
              <span>{kinds[e.kind]}</span>
              <b>{e.text}</b>
            </li>
          ))}
        </ul>
      ) : (
        <figure className="lg-runs">
          <figcaption>
            Your last {past.length === 1 ? "drill" : past.length + " drills"}.
            Best {best}.
          </figcaption>
          <div>
            {past.map((p) => (
              <span
                key={p.at}
                title={p.score + " right"}
                data-best={p.score === best || undefined}
                style={{ height: (100 * p.score) / (best || 1) + "%" }}
              >
                <span className="sr-only">{p.score}</span>
              </span>
            ))}
          </div>
        </figure>
      )}
    </div>
  );
}
