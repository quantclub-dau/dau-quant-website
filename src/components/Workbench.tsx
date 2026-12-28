"use client";
import { Answer } from "./Practice";
import { useMemo, useState, useId, useRef, useEffect } from "react";
import Link from "next/link";
import { RefreshCw, ArrowRight } from "lucide-react";
import type { Catalog } from "@/lib/schema";

const steps = 120,
  sampled = 400,
  drawn = 48,
  bins = 21;
const times = Array.from({ length: steps + 1 }, (_, i) => i / steps);
// Each model is a function of one standard Brownian path, so changing the volatility keeps the sample.
function simulate(seed: number) {
  let state = seed;
  const next = () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
  return Array.from({ length: sampled }, () => {
    let w = 0;
    return times.map((t) => {
      if (t)
        w +=
          (Math.sqrt(-2 * Math.log(next())) * Math.cos(2 * Math.PI * next())) /
          Math.sqrt(steps);
      return w;
    });
  });
}
function measure(walks: number[][], gbm: boolean, sigma: number) {
  const project = (w: number, t: number) =>
    gbm ? Math.exp(sigma * w - 0.5 * sigma * sigma * t) : sigma * w;
  const top = gbm ? Math.max(3, Math.exp(1.9 * sigma)) : 3 * Math.max(1, sigma),
    low = gbm ? 0 : -top;
  const y = (v: number) =>
    (250 * (top - Math.max(low, Math.min(top, v)))) / (top - low);
  const trace = (p: number[]) =>
    p
      .map(
        (v, i) =>
          (i ? "L" : "M") + (times[i] * 560).toFixed(1) + " " + y(v).toFixed(1),
      )
      .join("");
  const finals = walks.map((p) => project(p[steps], 1));
  const mean = finals.reduce((a, b) => a + b, 0) / sampled;
  const variance =
    finals.reduce((a, v) => a + (v - mean) ** 2, 0) / (sampled - 1);
  const width = (top - low) / bins;
  const counts = Array.from({ length: bins }, () => 0);
  for (const v of finals)
    if (v >= low && v < top) counts[Math.floor((v - low) / width)]++;
  const density = (v: number) => {
    if (gbm && v <= 0) return 0;
    const z = gbm ? (Math.log(v) + sigma ** 2 / 2) / sigma : v / sigma;
    return (
      Math.exp((-z * z) / 2) / (Math.sqrt(2 * Math.PI) * sigma * (gbm ? v : 1))
    );
  };
  const model = Array.from({ length: 101 }, (_, i) => {
    const v = low + ((top - low) * i) / 100;
    return [v, density(v) * width * sampled];
  });
  const peak = Math.max(...counts, ...model.map((m) => m[1]));
  return {
    top,
    low,
    variance,
    theory: gbm ? Math.exp(sigma ** 2) - 1 : sigma ** 2,
    paths: walks
      .slice(0, drawn)
      .map((p) => trace(p.map((w, i) => project(w, times[i])))),
    bands: [-2, 2].map((k) =>
      trace(times.map((t) => project(k * Math.sqrt(t), t))),
    ),
    bars: counts.map((c, i) => ({
      y: y(low + (i + 1) * width),
      height: 250 / bins,
      width: (170 * c) / peak,
    })),
    curve: model
      .map(
        ([v, m], i) =>
          (i ? "L" : "M") +
          (580 + (170 * m) / peak).toFixed(1) +
          " " +
          y(v).toFixed(1),
      )
      .join(""),
  };
}
function Lab({ initial }: { initial: number }) {
  const [seed, reseed] = useState(2357),
    [gbm, set] = useState(false),
    [sigma, scale] = useState(initial);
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
  const walks = useMemo(() => simulate(seed), [seed]);
  const chart = useMemo(() => measure(walks, gbm, sigma), [walks, gbm, sigma]);
  return (
    <div className="experiment">
      <div className="controls">
        <h3>{gbm ? "Geometric Brownian motion" : "Brownian motion"}</h3>
        <p>
          {gbm
            ? "Start at 1 and model proportional changes with zero drift."
            : "Start at zero and add independent, normally distributed steps."}{" "}
          The bars count where {sampled} paths finish. The line is what the
          theory predicts.
        </p>
        <label className="dial">
          <span>
            Volatility σ <span className="value">{sigma.toFixed(2)}</span>
          </span>
          <input
            type="range"
            min={0.2}
            max={Math.max(2, initial)}
            step={0.05}
            value={sigma}
            onChange={(e) => scale(+e.target.value)}
          />
        </label>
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
          <span aria-live="polite">Variance {chart.variance.toFixed(3)}</span>
          <span>Theory {chart.theory.toFixed(3)}</span>
        </div>
        <div className="plot-area">
          <div className="scale" aria-hidden>
            {[chart.top, (chart.top + chart.low) / 2, chart.low].map((v, i) => (
              <span key={i}>{v.toFixed(1)}</span>
            ))}
          </div>
          <svg
            ref={graph}
            role="img"
            aria-label={
              drawn +
              " simulated paths within two standard deviation bounds, beside a histogram of " +
              sampled +
              " final values and the theoretical density"
            }
            viewBox="0 0 760 250"
            preserveAspectRatio="none"
          >
            <defs>
              <clipPath id={clip}>
                <rect
                  key={seed + String(gbm)}
                  className="time-window"
                  width="760"
                  height="250"
                />
              </clipPath>
            </defs>
            <g clipPath={"url(#" + clip + ")"} fill="none">
              {chart.paths.map((d, i) => (
                <path
                  key={i}
                  d={d}
                  stroke={i % 3 ? "var(--mint)" : "var(--blue)"}
                  opacity={i ? 0.36 : 1}
                  strokeWidth={i ? 1 : 2}
                />
              ))}
              {chart.bars.map((b, i) => (
                <rect
                  key={i}
                  className="tally"
                  x="580"
                  y={b.y + 1}
                  width={b.width}
                  height={b.height - 2}
                />
              ))}
              <path d={chart.curve} stroke="var(--gold)" strokeWidth="2" />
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
            <path d="M580 0V250" stroke="var(--border)" />
          </svg>
        </div>
        <div className="line legend">
          <span>t = 0</span>
          <span>{gbm ? "Log-space " : ""}±2σ dashed</span>
          <span>t = 1</span>
          <span>Final values</span>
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
      <div className="controls">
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
    <div className="experiment puzzle">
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
      <div className="section-head">
        <h2>Workbench</h2>
        <p>Change an assumption and compare the simulation with the theory.</p>
      </div>
      <div className="instrument">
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
        <div key={tab} className="panel">
          {tab === "stoch" ? (
            <Lab initial={settings.sigma_default} />
          ) : tab === "book" ? (
            <Book />
          ) : (
            <Puzzle answer={answer} slug={slug} question={children} />
          )}
        </div>
      </div>
    </section>
  );
}
