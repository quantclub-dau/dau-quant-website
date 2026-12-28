"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Rotate3d } from "lucide-react";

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
// Turn the surface about its vertical axis, then project it onto the 800 by 560 plot.
function view(degrees: number) {
  const t = (degrees * Math.PI) / 180,
    cos = Math.cos(t),
    sin = Math.sin(t);
  return {
    // Screen depth grows along these directions. Draw from the far side.
    nearX: 56 * cos + 105 * sin > 0,
    nearY: 105 * cos - 56 * sin > 0,
    point(x: number, y: number, z = 0) {
      const u = x * cos - y * sin,
        v = x * sin + y * cos;
      return [408 + 264 * u - 150 * v, 379 + 56 * u + 105 * v - z * 288];
    },
  };
}
const probes = [
  [
    [0.16, -0.16],
    [-0.53, 0.02],
  ],
  [[0, 0]],
  [[0.78, 0]],
];
function surface(
  ctx: CanvasRenderingContext2D,
  index: number,
  degrees: number,
  n: number,
  small: boolean,
) {
  const light = document.documentElement.dataset.theme === "light";
  const { point, nearX, nearY } = view(degrees);
  const at = (i: number) => -1 + (2 * i) / n;
  function line(a: number[], b: number[], color: string, width = 1) {
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  const ink = light ? "12,95,86" : "127,242,212";
  const rgba = (a: number) => "rgba(" + ink + "," + a + ")";
  const grid = Array.from({ length: n + 1 }, (_, j) =>
    Array.from({ length: n + 1 }, (_, i) => height(at(i), at(j), index)),
  );
  return {
    floor() {
      for (let i = -12; i <= 12; i++) {
        const t = i / 10;
        line(point(t, -1.2), point(t, 1.2), rgba(0.13), 0.8);
        line(point(-1.2, t), point(1.2, t), rgba(0.13), 0.8);
      }
    },
    row(k: number) {
      const j = nearY ? k : n - 1 - k;
      for (let q = 0; q < n; q++) {
        const i = nearX ? q : n - 1 - q;
        const x = at(i),
          y = at(j),
          d = 2 / n;
        const z = grid[j][i],
          zx = grid[j][i + 1],
          zy = grid[j + 1][i];
        const a = point(x, y, z),
          b = point(x + d, y, zx),
          c = point(x, y + d, zy),
          e = point(x + d, y + d, grid[j + 1][i + 1]);
        const slope = (zx - z) * (n / 85) * 3;
        const t = Math.max(0, Math.min(1, z * 0.82 + 0.17 - slope));
        const edge = Math.min(
          1,
          Math.max(0, 1 - Math.max(Math.abs(x), Math.abs(y))) * 6 + 0.06,
        );
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.lineTo(e[0], e[1]);
        ctx.lineTo(c[0], c[1]);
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
      }
    },
    front(target: CanvasRenderingContext2D, k: number) {
      const j = nearY ? k : n - k;
      target.beginPath();
      for (let i = 0; i <= n; i++) {
        const [x, y] = point(at(i), at(j), grid[j][i]);
        target.lineTo(x, y);
      }
      target.strokeStyle = light ? "#00665b" : "#acfbea";
      target.lineWidth = 1.8;
      target.stroke();
    },
    marks() {
      probes[index].forEach(([x, y], i) => {
        const z = height(x, y, index),
          a = point(x, y, z),
          b = point(x, y, z + (i ? 0.23 : 0.115));
        ctx.setLineDash([3, 4]);
        line(a, b, rgba(0.85));
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(a[0], a[1], 3.5, 0, Math.PI * 2);
        ctx.fillStyle = light ? "#00493d" : "#edfffa";
        ctx.fill();
        ctx.font = (small ? "21" : "15") + "px monospace";
        ctx.fillStyle = rgba(1);
        ctx.textAlign = "center";
        ctx.fillText("z = " + z.toFixed(2), b[0], b[1] - 8);
      });
    },
  };
}
function size(canvas: HTMLCanvasElement) {
  return Math.min(
    2,
    Math.max(1, (canvas.clientWidth * devicePixelRatio) / 800),
  );
}
// A coarse mesh keeps up with the pointer. The full mesh follows when it stops.
function turn(canvas: HTMLCanvasElement, index: number, degrees: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const scale = size(canvas),
    n = 42;
  canvas.width = 800 * scale;
  canvas.height = 560 * scale;
  ctx.scale(scale, scale);
  const s = surface(ctx, index, degrees, n, canvas.clientWidth < 540);
  s.floor();
  for (let k = 0; k < n; k++) s.row(k);
  s.marks();
}
async function plot(
  canvas: HTMLCanvasElement,
  index: number,
  degrees: number,
  signal: AbortSignal,
  animate: boolean,
) {
  const buffer = document.createElement("canvas"),
    ctx = buffer.getContext("2d"),
    screen = canvas.getContext("2d");
  if (!ctx || !screen) return;
  const scale = size(canvas),
    small = canvas.clientWidth < 540,
    n = small ? 68 : 85;
  buffer.width = 800 * scale;
  buffer.height = 560 * scale;
  ctx.scale(scale, scale);
  const s = surface(ctx, index, degrees, n, small);
  s.floor();
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  const sweep = animate && motion.matches && !document.hidden;
  const began = performance.now();
  let start = began;
  if (sweep) {
    canvas.width = buffer.width;
    canvas.height = buffer.height;
  }
  const duration = small ? 540 : 720;
  for (let k = 0; k < n; k++) {
    if (
      sweep &&
      motion.matches &&
      !document.hidden &&
      k > 0 &&
      performance.now() - began < (duration * k) / n
    ) {
      screen.clearRect(0, 0, canvas.width, canvas.height);
      screen.drawImage(buffer, 0, 0);
      screen.save();
      screen.scale(scale, scale);
      s.front(screen, k);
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
    s.row(k);
  }
  s.marks();
  if (!sweep) {
    canvas.width = buffer.width;
    canvas.height = buffer.height;
  }
  screen.clearRect(0, 0, canvas.width, canvas.height);
  screen.drawImage(buffer, 0, 0);
}
const wrap = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;
type Reading = { left: number; top: number; text: string };
export default function Field({ formulas }: { formulas: ReactNode[] }) {
  const [index, set] = useState(0),
    [degrees, rotate] = useState(0),
    [reading, read] = useState<Reading>();
  const canvas = useRef<HTMLCanvasElement>(null),
    angle = useRef(0),
    grab = useRef<{ x: number; from: number }>(undefined),
    redraw = useRef(() => {});
  useEffect(() => {
    let task: AbortController | undefined,
      frame = 0,
      settle = 0;
    const draw = (animate = false) => {
      task?.abort();
      task = new AbortController();
      void plot(canvas.current!, index, angle.current, task.signal, animate);
    };
    redraw.current = () => {
      task?.abort();
      cancelAnimationFrame(frame);
      clearTimeout(settle);
      frame = requestAnimationFrame(() =>
        turn(canvas.current!, index, angle.current),
      );
      settle = window.setTimeout(draw, 160);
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
      cancelAnimationFrame(frame);
      clearTimeout(settle);
      mq.removeEventListener("change", refresh);
      obs.disconnect();
    };
  }, [index]);
  function spin(to: number) {
    angle.current = wrap(to);
    rotate(Math.round(angle.current));
    read(undefined);
    redraw.current();
  }
  // Read the surface nearest the pointer, preferring the side facing the viewer.
  function probe(clientX: number, clientY: number) {
    const box = canvas.current!.getBoundingClientRect();
    const px = ((clientX - box.left) / box.width) * 800,
      py = ((clientY - box.top) / box.height) * 560;
    const { point } = view(angle.current);
    let best: { x: number; y: number; z: number; depth: number } | undefined;
    for (let i = -31; i <= 31; i++)
      for (let j = -31; j <= 31; j++) {
        const x = i / 32,
          y = j / 32,
          z = height(x, y, index),
          p = point(x, y, z);
        if (Math.hypot(p[0] - px, p[1] - py) > 11) continue;
        const depth = point(x, y)[1];
        if (!best || depth > best.depth) best = { x, y, z, depth };
      }
    if (!best) return read(undefined);
    const [left, top] = point(best.x, best.y, best.z);
    read({
      left: left / 8,
      top: top / 5.6,
      text:
        "f(" +
        best.x.toFixed(2) +
        ", " +
        best.y.toFixed(2) +
        ") = " +
        best.z.toFixed(2),
    });
  }
  function choose(next: number) {
    read(undefined);
    set(next);
  }
  return (
    <figure className="field">
      <div className="plot">
        <canvas
          ref={canvas}
          width={800}
          height={560}
          role="img"
          aria-label={figures[index].join(". ")}
          onPointerDown={(e) => {
            grab.current = { x: e.clientX, from: angle.current };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (grab.current)
              spin(grab.current.from - (e.clientX - grab.current.x) * 0.45);
            else if (e.pointerType === "mouse") probe(e.clientX, e.clientY);
          }}
          onPointerUp={() => (grab.current = undefined)}
          onPointerCancel={() => (grab.current = undefined)}
          onPointerLeave={() => read(undefined)}
        />
        {reading && (
          <span
            className="reading"
            aria-hidden
            style={{ left: reading.left + "%", top: reading.top + "%" }}
          >
            {reading.text}
          </span>
        )}
      </div>
      <figcaption>
        <div className="figure-name">
          <button
            className="icon"
            aria-label="Previous figure"
            onClick={() => choose((index + 2) % 3)}
          >
            <ChevronLeft />
          </button>
          <span aria-live="polite">{figures[index][0]}</span>
          <button
            className="icon"
            aria-label="Next figure"
            onClick={() => choose((index + 1) % 3)}
          >
            <ChevronRight />
          </button>
        </div>
        {formulas[index]}
        <label className="spin">
          <Rotate3d size={17} aria-hidden />
          <input
            type="range"
            min={-180}
            max={180}
            value={degrees}
            aria-label="Rotate the surface"
            aria-valuetext={degrees + " degrees"}
            onChange={(e) => spin(+e.target.value)}
          />
        </label>
      </figcaption>
    </figure>
  );
}
