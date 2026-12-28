"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { Bookmark, CircleCheck } from "lucide-react";

type Marks = Record<string, { saved?: boolean; solved?: boolean }>;
const storageKey = "dau-practice-v1";
function read(): Marks {
  const obj = JSON.parse(localStorage.getItem(storageKey) || "{}");
  return obj && typeof obj === "object" && !Array.isArray(obj) ? obj : {};
}
export function usePractice(enabled = true) {
  const [marks, set] = useState<Marks>({});
  const [offline, warn] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    const sync = () => {
      try {
        set(read());
      } catch {
        warn(true);
      }
    };
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [enabled]);
  function toggle(id: string, key: "saved" | "solved") {
    let next = marks;
    try {
      next = read();
    } catch {
      warn(true);
    }
    next = { ...next, [id]: { ...next[id], [key]: !next[id]?.[key] } };
    set(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      warn(true);
    }
  }
  return { marks, toggle, offline };
}
function number(s: string) {
  const parts = s.split("/");
  if (parts.length > 2 || parts.some((p) => !p.trim())) return NaN;
  return +parts[0] / Number(parts[1] ?? 1);
}
export function Answer({
  answer,
  tolerance = 0,
  onCorrect,
}: {
  answer: string;
  tolerance?: number;
  onCorrect?: () => void;
}) {
  const [feedback, set] = useState("");
  return (
    <form
      className="answer-check"
      onSubmit={(e) => {
        e.preventDefault();
        const v = String(new FormData(e.currentTarget).get("answer")).trim();
        const right =
          v.toLowerCase() === answer.trim().toLowerCase() ||
          Math.abs(number(v) - number(answer)) < tolerance + 0.00001;
        set(right ? "Correct!" : "Not yet. Try again or open the hint.");
        if (right) onCorrect?.();
      }}
    >
      <label htmlFor="answer">Your answer</label>
      <div className="line">
        <input
          id="answer"
          name="answer"
          required
          autoComplete="off"
          placeholder="Number or fraction"
          onChange={() => set("")}
        />
        <button className="btn primary">Check</button>
      </div>
      <p role="status">{feedback}</p>
    </form>
  );
}
export function Practice({
  id,
  answer,
  tolerance,
  next,
}: {
  id: string;
  answer?: string | null;
  tolerance?: number;
  next?: { title: string; href: string };
}) {
  const { marks, toggle, offline } = usePractice();
  const mark = marks[id];
  return (
    <section className="practice">
      {answer && (
        <Answer
          answer={answer}
          tolerance={tolerance}
          onCorrect={() => {
            if (!mark?.solved) toggle(id, "solved");
          }}
        />
      )}
      {mark?.solved && next && (
        <p>
          Next:{" "}
          <Link className="answer-next" href={next.href}>
            {next.title}
          </Link>
        </p>
      )}
      <div className="actions">
        <button
          className="btn small"
          aria-pressed={!!mark?.saved}
          onClick={() => toggle(id, "saved")}
        >
          <Bookmark />
          {mark?.saved ? "Saved" : "Save for later"}
        </button>
        <button
          className="btn small"
          aria-pressed={!!mark?.solved}
          onClick={() => toggle(id, "solved")}
        >
          <CircleCheck />
          {mark?.solved ? "Solved" : "Mark solved"}
        </button>
      </div>
      <small role="status">
        {offline
          ? "Storage unavailable. Changes may be lost."
          : "Progress stays on this device."}
      </small>
    </section>
  );
}
