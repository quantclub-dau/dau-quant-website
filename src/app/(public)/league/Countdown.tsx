"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
const pad = (n: number) => String(n).padStart(2, "0");
function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return [
    ["days", Math.floor(s / 86400)],
    ["hrs", Math.floor(s / 3600) % 24],
    ["min", Math.floor(s / 60) % 60],
    ["sec", s % 60],
  ] as const;
}
// Counts from the server's clock, so a wrong device clock cannot mislead anyone.
export default function Countdown({
  to,
  now,
  label,
}: {
  to: string;
  now: string;
  label: string;
}) {
  const router = useRouter();
  const total = Date.parse(to) - Date.parse(now);
  const [left, tick] = useState(total);
  useEffect(() => {
    const start = performance.now();
    let refreshed = false;
    const update = () => {
      const rest = total - (performance.now() - start);
      tick(rest);
      if (rest <= -1500 && !refreshed) {
        refreshed = true;
        router.refresh();
      }
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [total, router]);
  return (
    <div className="lg-clock" role="timer" aria-label={label}>
      <small>{label}</small>
      <div>
        {parts(left)
          .filter(([unit, v]) => unit !== "days" || v > 0)
          .map(([unit, v]) => (
            <span key={unit}>
              <b>{pad(v)}</b>
              {unit}
            </span>
          ))}
      </div>
    </div>
  );
}
