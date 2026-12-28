// Vector studies beside the page titles.
const count = Array.from({ length: 9 }, (_, i) => i);
const wave = (f: (x: number) => number) =>
  Array.from({ length: 101 }, (_, i) => {
    const x = 20 + i * 3.8;
    return (i ? "L" : "M") + x + " " + f((i / 100) * 4 * Math.PI).toFixed(1);
  }).join("");
// A permutation of ten. Every new maximum is a record, as in the first research note.
const order = [3, 1, 5, 4, 7, 2, 6, 9, 8, 10];
const parts: Record<string, () => React.ReactNode> = {
  "Problem bank": () =>
    count.map((i) => (
      <g key={i} style={{ animationDelay: i * 53 + "ms" }}>
        {count.slice(0, i + 1).map((j) => {
          const x = 210 - i * 19 + j * 38,
            y = 12 + 22 * i;
          return (
            <g key={j}>
              <path
                d={i ? "M" + (x - 19) + " " + (y - 22) + "l19 22 19 -22" : ""}
                opacity=".26"
              />
              <circle cx={x} cy={y} r={3.6} fill="var(--bg)" />
            </g>
          );
        })}
      </g>
    )),
  "Resource library": () =>
    count.map((i) => (
      <path
        key={i}
        style={{ animationDelay: i * 44 + "ms" }}
        opacity={0.35 + 0.065 * i}
        fill="var(--bg)"
        d={"M65 " + (46 + i * 13) + "l170 -40 120 46 -170 41Z"}
      />
    )),
  // Two tones and their sum.
  Sessions: () => (
    <>
      <path opacity=".35" d={wave((x) => 38 - 18 * Math.sin(x))} />
      <path opacity=".35" d={wave((x) => 86 - 12 * Math.sin(3 * x))} />
      <path
        strokeWidth="2.2"
        d={wave((x) => 152 - 18 * Math.sin(x) - 12 * Math.sin(3 * x))}
      />
    </>
  ),
  Research: () =>
    order.map((v, i) => {
      const record = order.slice(0, i).every((u) => u < v);
      return (
        <g key={v} style={{ animationDelay: i * 45 + "ms" }}>
          <path
            opacity=".3"
            d={"M" + (30 + i * 40) + " 190V" + (190 - v * 17)}
          />
          <circle
            cx={30 + i * 40}
            cy={190 - v * 17}
            r="5.5"
            fill={record ? "currentColor" : "var(--bg)"}
          />
        </g>
      );
    }),
  // Points on a golden angle spiral, bright where the sweep has just passed.
  "Quant radar": () => (
    <>
      {[30, 60, 90].map((r) => (
        <circle key={r} cx="300" cy="100" r={r} opacity=".3" />
      ))}
      <path d="M300 100L363.6 36.4" />
      {Array.from({ length: 34 }, (_, i) => {
        const a = i * 2.39996,
          r = 14.5 * Math.sqrt(i + 0.6);
        const behind = (a + Math.PI / 4) % (2 * Math.PI);
        return (
          <circle
            key={i}
            stroke="none"
            fill="currentColor"
            cx={(300 + r * Math.cos(a)).toFixed(1)}
            cy={(100 + r * Math.sin(a)).toFixed(1)}
            r="2.6"
            opacity={(0.15 + 0.85 * Math.exp(-behind / 1.6)).toFixed(2)}
          />
        );
      })}
    </>
  ),
};
export function Diagram({ name }: { name: string }) {
  const Part = parts[name];
  return Part ? (
    <svg
      className="diagram"
      aria-hidden
      viewBox="0 0 420 200"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
    >
      {Part()}
    </svg>
  ) : null;
}
