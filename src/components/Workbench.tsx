"use client";
import { Answer } from "./Practice";
import { useMemo, useState, useId, useRef, useEffect } from "react";
import Link from "next/link";
import { RefreshCw, ArrowRight } from "lucide-react";
import type { Catalog } from "@/lib/schema";

function simulate(seed: number, gbm: boolean, sigma: number) {
  let state = seed;
  function normal() {
    const next = () => {
      state = (state * 16807) % 2147483647;
      return state / 2147483647;
    };
    return Math.sqrt(-2 * Math.log(next())) * Math.cos(2 * Math.PI * next());
  }
  const project = (w: number, t: number) =>
    gbm ? Math.exp(sigma * w - 0.5 * sigma * sigma * t) : sigma * w;
  const times = Array.from({ length: 151 }, (_, i) => i / 150);
  const paths = Array.from({ length: 25 }, () => {
    let w = 0;
    return times.map((t) => {
      if (t) w += normal() / Math.sqrt(150);
      return project(w, t);
    });
  });
  const finals = paths.map((p) => p[150]);
  const mean = finals.reduce((a, b) => a + b, 0) / 25;
  const variance = finals.reduce((a, x) => a + (x - mean) ** 2, 0) / 24;
  const bands = [-2, 2].map((k) =>
    times.map((t) => project(k * Math.sqrt(t), t)),
  );
  const values = paths.concat(bands).flat(),
    limit = Math.max(...values, -Math.min(...values));
  const min = gbm ? 0 : -limit;
  function line(p: number[]) {
    return p
      .map(
        (v, i) =>
          (i ? "L" : "M") +
          (times[i] * 760).toFixed(1) +
          " " +
          (12 + (236 * (limit - v)) / (limit - min)).toFixed(1),
      )
      .join("");
  }
  return { variance, paths: paths.map(line), bands: bands.map(line) };
}
function Lab({ sigma }: { sigma: number }) {
  const [seed, reseed] = useState(2357),
    [gbm, set] = useState(false);
  const clip = useId();
  const graph = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const el = graph.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.classList.add("sampled");
        observer.disconnect();
      },
      { threshold: 0.35 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const chart = useMemo(() => simulate(seed, gbm, sigma), [seed, gbm, sigma]);
  return (
    <div className="experiment">
      <div>
        <h3>{gbm ? "Geometric Brownian motion" : "Brownian motion"}</h3>
        <p>
          {gbm
            ? "Start at 1 and model proportional changes with zero drift."
            : "Start at zero and add independent, normally distributed steps."}{" "}
          Compare 25 paths over one unit of time.
        </p>
        <label className="check">
          <input
            type="checkbox"
            checked={gbm}
            onChange={(e) => set(e.target.checked)}
          />{" "}
          Geometric model
        </label>
        <button
          className="btn"
          onClick={() => reseed(Math.floor(Math.random() * 2147483645) + 1)}
        >
          <RefreshCw />
          Sample paths
        </button>
      </div>
      <div className="chart">
        <div className="line">
          <span>{gbm ? "Log-space " : ""}±2σ bounds</span>
          <span aria-live="polite">Variance {chart.variance.toFixed(3)}</span>
        </div>
        <svg
          ref={graph}
          role="img"
          aria-label="25 simulated paths and two standard deviation bounds"
          viewBox="0 0 760 260"
          preserveAspectRatio="none"
        >
          <defs>
            <clipPath id={clip}>
              <rect
                key={seed + String(gbm)}
                className="time-window"
                width="760"
                height="260"
              />
            </clipPath>
          </defs>
          <g clipPath={"url(#" + clip + ")"}>
            {chart.paths.map((d, i) => (
              <path
                key={i}
                d={d}
                stroke={i % 3 ? "var(--mint)" : "var(--blue)"}
                opacity={i === 0 ? 1 : 0.45}
                strokeWidth={i === 0 ? 2 : 1}
                fill="none"
              />
            ))}
          </g>
          {chart.bands.map((d) => (
            <path
              key={d}
              d={d}
              fill="none"
              stroke="currentColor"
              strokeDasharray="5 5"
            />
          ))}
        </svg>
        <div className="line">
          <span>t = 0</span>
          <span>t = 1</span>
        </div>
      </div>
    </div>
  );
}
const bids = [120, 190, 310, 230, 410],
  asks = [80, 210, 225, 435, 110];
function Book() {
  const [size, set] = useState(5);
  const total = (rows: number[]) =>
    rows.slice(0, size).reduce((sum, v) => sum + v, 0);
  const b = total(bids),
    a = total(asks);
  return (
    <div className="experiment">
      <div>
        <h3>Order book depth</h3>
        <p>
          Simulated orders in shares. The midpoint is ₹100 and the spread is
          ₹0.02. Change the number of price levels to compare demand with
          supply.
        </p>
        <label>
          Price levels{" "}
          <select value={size} onChange={(e) => set(+e.target.value)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
      </div>
      <div>
        <table>
          <thead>
            <tr>
              {["Size", "Bid", "Ask", "Size"].map((t, i) => (
                <th key={i}>{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {bids.slice(0, size).map((v, i) => (
              <tr key={i}>
                <td className="depth bid">
                  <i aria-hidden style={{ width: v / 5 + "%" }} />
                  {v}
                </td>
                <td>{(99.99 - i * 0.01).toFixed(2)}</td>
                <td>{(100.01 + i * 0.01).toFixed(2)}</td>
                <td className="depth ask">
                  <i aria-hidden style={{ width: asks[i] / 5 + "%" }} />
                  {asks[i]}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p role="status">
          Volume imbalance {(((b - a) / (b + a)) * 100).toFixed(1)}%
        </p>
      </div>
    </div>
  );
}
function Puzzle({
  question,
  answer,
  slug,
}: {
  question: React.ReactNode;
  answer?: string | null;
  slug?: string;
}) {
  return (
    <div className="experiment">
      <div>{question}</div>
      <div>
        {answer && <Answer answer={answer} />}
        <Link
          className="accent"
          href={slug ? "/problems/" + slug : "/problems"}
        >
          {slug ? "Hint and solution" : "Browse problems"}{" "}
          <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  );
}
const tabs = [
  ["stoch", "Stochastic lab"],
  ["book", "Order book"],
  ["puzzle", "Weekly puzzle"],
] as const;
export default function Workbench({
  settings,
  children,
  answer,
  slug,
}: {
  settings: Catalog["settings"]["workbench"];
  children: React.ReactNode;
  answer?: string | null;
  slug?: string;
}) {
  const [tab, setTab] = useState(settings.default_tab);
  return (
    <section className="wrap bench" id="workbench">
      <div className="bench-head">
        <h2>Workbench</h2>
        <div className="segments" role="group" aria-label="Experiments">
          {tabs.map(([id, title]) => (
            <button
              key={id}
              aria-pressed={tab === id}
              onClick={() => setTab(id)}
            >
              {title}
            </button>
          ))}
        </div>
      </div>
      <div key={tab} className="panel">
        {tab === "stoch" ? (
          <Lab sigma={settings.sigma_default} />
        ) : tab === "book" ? (
          <Book />
        ) : (
          <Puzzle answer={answer} slug={slug} question={children} />
        )}
      </div>
    </section>
  );
}
