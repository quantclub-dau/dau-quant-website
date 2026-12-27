"use client";
import { useState, useEffect } from "react";
type Quote = { symbol: string; name: string; price: number; changePct: number };
export default function Quotes() {
  const [data, set] = useState<Quote[]>([]);
  useEffect(() => {
    const c = new AbortController();
    const load = () =>
      fetch("/api/market-quotes", { signal: c.signal })
        .then((r) => r.json())
        .then((d) => set(d.quotes ?? []))
        .catch(() => set([]));
    load();
    const timer = setInterval(load, 300000);
    return () => {
      clearInterval(timer);
      c.abort();
    };
  }, []);
  if (!data.length) return null;
  return (
    <aside className="wrap actions py-4 text-sm">
      <span className="label">Delayed quotes</span>
      {data.map((q) => (
        <span key={q.symbol}>
          {q.name} {q.price.toLocaleString("en-IN")} · {q.changePct.toFixed(2)}%
        </span>
      ))}
    </aside>
  );
}
