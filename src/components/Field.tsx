"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const figures = [
  [
    "Gaussian mixture",
    "Three overlapping bell curves, each representing a cluster of observations.",
  ],
  [
    "Sinc function",
    "A central peak surrounded by concentric ripples with decreasing amplitude.",
  ],
  [
    "Saddle surface",
    "A hyperbolic paraboloid, curving up along one axis and down along the other.",
  ],
];
function height(x: number, y: number, index: number) {
  const bell = (cx: number, cy: number, sx: number, sy: number) =>
    Math.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2));
  if (index === 1) {
    const r = Math.hypot(x, y) * 10;
    return 0.22 + 0.82 * (r ? Math.sin(r) / r : 1);
  }
  if (index === 2) return 0.46 + 0.53 * (x * x - y * y);
  return (
    bell(0.16, -0.16, 0.35, 0.38) +
    0.52 * bell(-0.53, 0.02, 0.31, 0.42) +
    0.42 * bell(0.54, 0.52, 0.43, 0.28)
  );
}
// Orthographic projection. Draw far rows first to hide lines behind the peaks.
async function plot(
  canvas: HTMLCanvasElement,
  index: number,
  signal: AbortSignal,
  animate: boolean,
) {
  // Keep a clean mesh in the buffer. Only the visible canvas gets the live cross-section.
  const buffer = document.createElement("canvas");
  const ctx = buffer.getContext("2d");
  if (!ctx) return;
  const light = document.documentElement.dataset.theme === "light";
  const scale = Math.min(
    2,
    Math.max(1, (canvas.clientWidth * devicePixelRatio) / 800),
  );
  buffer.width = 800 * scale;
  buffer.height = 560 * scale;
  ctx.scale(scale, scale);
  const point = (x: number, y: number, z = 0) =>
    [408 + 264 * x - 150 * y, 379 + 56 * x + 105 * y - z * 288] as const;
  function line(
    a: readonly number[],
    b: readonly number[],
    color: string,
    width = 1,
  ) {
    ctx!.beginPath();
    ctx!.moveTo(a[0], a[1]);
    ctx!.lineTo(b[0], b[1]);
    ctx!.lineWidth = width;
    ctx!.strokeStyle = color;
    ctx!.stroke();
  }
  const ink = light ? "12,95,86" : "127,242,212";
  const rgba = (a: number) => "rgba(" + ink + "," + a + ")";
  for (let i = -12; i <= 12; i++) {
    const t = i / 10;
    line(point(t, -1.2), point(t, 1.2), rgba(0.13), 0.8);
    line(point(-1.2, t), point(1.2, t), rgba(0.13), 0.8);
  }
  const small = canvas.clientWidth < 540;
  const n = small ? 68 : 85;
  const grid = Array.from({ length: n + 1 }, (_, j) =>
    Array.from({ length: n + 1 }, (_, i) =>
      height(-1 + (2 * i) / n, -1 + (2 * j) / n, index),
    ),
  );
  const screen = canvas.getContext("2d");
  if (!screen) return;
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  const sweep = animate && motion.matches && !document.hidden;
  const began = performance.now();
  let start = began;
  if (sweep) {
    canvas.width = buffer.width;
    canvas.height = buffer.height;
  }
  const duration = small ? 540 : 720;
  for (let j = 0; j < n; j++) {
    if (
      sweep &&
      motion.matches &&
      !document.hidden &&
      j > 0 &&
      performance.now() - began < (duration * j) / n
    ) {
      screen.clearRect(0, 0, canvas.width, canvas.height);
      screen.drawImage(buffer, 0, 0);
      screen.save();
      screen.scale(scale, scale);
      screen.beginPath();
      for (let k = 0; k <= n; k++)
        screen.lineTo(...point(-1 + (2 * k) / n, -1 + (2 * j) / n, grid[j][k]));
      screen.strokeStyle = light ? "#00665b" : "#acfbea";
      screen.lineWidth = 1.8;
      screen.stroke();
      screen.restore();
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => resolve()),
      );
      if (signal.aborted) return;
      start = performance.now();
    } else if (performance.now() - start > 7) {
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      if (signal.aborted) return;
      start = performance.now();
    }
    const y = -1 + (2 * j) / n;
    for (let i = 0; i < n; i++) {
      const x = -1 + (2 * i) / n,
        d = 2 / n;
      const z = grid[j][i],
        zx = grid[j][i + 1],
        zy = grid[j + 1][i];
      const a = point(x, y, z),
        b = point(x + d, y, zx),
        c = point(x, y + d, zy),
        e = point(x + d, y + d, grid[j + 1][i + 1]);
      const t = Math.max(0, Math.min(1, z * 0.82 + 0.17 - (zx - z) * 3));
      const edge = Math.min(
        1,
        (1 - Math.max(Math.abs(x), Math.abs(y))) * 6 + 0.06,
      );
      ctx.beginPath();
      ctx.moveTo(...a);
      ctx.lineTo(...b);
      ctx.lineTo(...e);
      ctx.lineTo(...c);
      ctx.closePath();
      const fill = light
        ? [218 - 128 * t, 239 - 25 * t, 234 - 48 * t]
        : [5 + 4 * t, 26 + 90 * t * t, 33 + 74 * t * t];
      ctx.fillStyle = "rgba(" + fill.join(",") + "," + edge + ")";
      ctx.fill();
      const stroke = light
        ? "7,115,103"
        : 36 + t * 98 + "," + (162 + t * 93) + "," + (176 + t * 46);
      const color = "rgba(" + stroke + "," + edge * (0.49 + 0.5 * t) + ")";
      line(a, b, color, 0.74 + t * 0.55);
      line(a, c, color, 0.65 + t * 0.45);
      ctx.fillStyle = rgba(edge * (0.55 + t * 0.4));
      ctx.fillRect(a[0] - 0.8, a[1] - 0.8, 1.6, 1.6);
    }
  }
  const probes = [
    [
      [0.16, -0.16],
      [-0.53, 0.02],
      [0.54, 0.52],
    ],
    [
      [0, 0],
      [-0.72, -0.27],
      [0.77, 0],
    ],
    [
      [0.78, 0],
      [-0.65, 0],
      [0.1, 0.68],
    ],
  ][index];
  probes.slice(0, index ? 1 : 2).forEach(([x, y], i) => {
    const z = height(x, y, index),
      a = point(x, y, z),
      b = point(x, y, z + (i ? 0.23 : 0.115));
    ctx.setLineDash([3, 4]);
    line(a, b, rgba(0.85));
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(...a, 8, 0, Math.PI * 2);
    ctx.strokeStyle = rgba(0.55);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(...a, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = light ? "#00493d" : "#edfffa";
    ctx.fill();
    ctx.font = (small ? "21" : "15") + "px monospace";
    ctx.fillStyle = rgba(1);
    ctx.textAlign = "center";
    ctx.fillText("z = " + z.toFixed(2), b[0], b[1] - 8);
  });
  if (!sweep) {
    canvas.width = buffer.width;
    canvas.height = buffer.height;
  }
  screen.clearRect(0, 0, canvas.width, canvas.height);
  screen.drawImage(buffer, 0, 0);
}
export default function Field() {
  const [index, set] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let task: AbortController | undefined;
    const draw = (animate = false) => {
      task?.abort();
      task = new AbortController();
      void plot(canvas.current!, index, task.signal, animate);
    };
    draw(true);
    const refresh = () => draw();
    const obs = new MutationObserver(refresh);
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    const mq = matchMedia("(max-width: 620px)");
    mq.addEventListener("change", refresh);
    return () => {
      task?.abort();
      mq.removeEventListener("change", refresh);
      obs.disconnect();
    };
  }, [index]);
  return (
    <figure className="field">
      <canvas
        ref={canvas}
        width={800}
        height={560}
        role="img"
        aria-label={figures[index].join(". ")}
      />
      <figcaption>
        <button
          className="icon"
          aria-label="Previous figure"
          onClick={() => set((index + 2) % 3)}
        >
          <ChevronLeft />
        </button>
        <span aria-live="polite">
          <b>FIG. 0{index + 1}</b> {figures[index][0]}
        </span>
        <button
          className="icon"
          aria-label="Next figure"
          onClick={() => set((index + 1) % 3)}
        >
          <ChevronRight />
        </button>
      </figcaption>
    </figure>
  );
}
