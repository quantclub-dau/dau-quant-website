// One worked figure per topic. Each shape is computed from the mathematics it names.
import type { ReactNode } from "react";

const n = (v: number) => v.toFixed(1);
const line = (points: number[][]) =>
  points.map(([x, y], i) => (i ? "L" : "M") + n(x) + " " + n(y)).join("");
const range = (count: number) => Array.from({ length: count }, (_, i) => i);

// Waiting time for the first six. The mean of the distribution sits at t = 6.
function ExpectedValue() {
  return (
    <>
      {range(16).map((i) => {
        const h = 84 * (5 / 6) ** i;
        return (
          <rect
            key={i}
            className={i === 5 ? "fig-solid" : "fig-fill"}
            x={18 + i * 13}
            y={104 - h}
            width="9"
            height={h}
          />
        );
      })}
      <path className="fig-dash" d="M87.5 14V104" />
      <path d="M12 104H230" />
    </>
  );
}
// A unit square split by P(B), then by P(A | B) and P(A | not B).
function Probability() {
  return (
    <>
      <rect className="fig-solid" x="66" y="40" width="33" height="66" />
      <rect className="fig-fill" x="99" y="79" width="77" height="27" />
      <rect x="66" y="14" width="110" height="92" />
      <path d="M99 14V106M66 40H99M99 79H176" />
    </>
  );
}
// One monotone path across a five by three grid.
function Combinatorics() {
  const x = (i: number) => 50 + i * 28,
    y = (j: number) => 102 - j * 28;
  const route = [
    [0, 0],
    [2, 0],
    [2, 1],
    [3, 1],
    [3, 3],
    [5, 3],
  ];
  return (
    <>
      <path
        className="fig-faint"
        d={
          range(6)
            .map((i) => "M" + x(i) + " 18V102")
            .join("") +
          range(4)
            .map((j) => "M50 " + y(j) + "H190")
            .join("")
        }
      />
      <path
        className="fig-main"
        d={line(route.map(([i, j]) => [x(i), y(j)]))}
      />
      <circle className="fig-solid" cx="50" cy="102" r="4" />
      <circle className="fig-solid" cx="190" cy="18" r="4" />
    </>
  );
}
// A sampled random walk inside its two standard deviation envelope.
const walk = (() => {
  let state = 77,
    w = 0;
  return range(109).map((i) => {
    if (i) {
      state = (state * 16807) % 2147483647;
      w += state % 2 ? 1 : -1;
    }
    return [12 + i * 2, 60 - w * 2.4];
  });
})();
function Stochastic() {
  const bound = (sign: number) =>
    line(
      range(37).map((i) => [12 + i * 6, 60 + sign * 4.8 * Math.sqrt(i * 3)]),
    );
  return (
    <>
      <path className="fig-dash" d={bound(1) + bound(-1)} />
      <path className="fig-faint" d="M12 60H230" />
      <path className="fig-main" d={line(walk)} />
    </>
  );
}
// The integer grid under the matrix ((1.5, .5), (.5, 1.5)). Its eigenvectors keep their direction.
function LinearAlgebra() {
  const p = (x: number, y: number) => [
    120 + 24 * (1.5 * x + 0.5 * y),
    60 - 13 * (0.5 * x + 1.5 * y),
  ];
  return (
    <>
      <path
        className="fig-faint"
        d={range(5)
          .map((i) => i - 2)
          .map((k) => line([p(k, -2), p(k, 2)]) + line([p(-2, k), p(2, k)]))
          .join("")}
      />
      <path className="fig-main" d={line([p(0, 0), p(1.5, 1.5)])} />
      <path className="fig-second" d={line([p(0, 0), p(1.5, -1.5)])} />
      <circle className="fig-solid" cx="120" cy="60" r="3.5" />
    </>
  );
}
// Best responses in matching pennies meet at the mixed equilibrium.
function GameTheory() {
  return (
    <>
      <rect className="fig-faint" x="76" y="14" width="92" height="92" />
      <path className="fig-main" d="M76 106H122V14H168" />
      <path className="fig-second" d="M76 14V60H168V106" />
      <circle className="fig-solid" cx="122" cy="60" r="5" />
    </>
  );
}
// Cumulative depth on both sides of the spread.
function MarketMaking() {
  const sizes = [
    [12, 19, 14, 23, 16],
    [8, 13, 22, 18, 25],
  ];
  const [bid, ask] = sizes.map((side, s) => {
    let total = 0,
      x = s ? 128 : 112;
    const step = s ? 20 : -20;
    return side.reduce(
      (d, size) => {
        total += size;
        x += step;
        return d + "V" + (106 - total) + "H" + x;
      },
      "M" + x + " 106",
    );
  });
  return (
    <>
      <path className="fig-main fig-fill" d={bid + "V106Z"} />
      <path className="fig-second fig-fill" d={ask + "V106Z"} />
      <path className="fig-dash" d="M120 14V106" />
    </>
  );
}
// a² − b² rearranges into (a + b)(a − b).
function MentalMath() {
  return (
    <>
      <path className="fig-fill" d="M30 14H122V76H92V106H30Z" />
      <path className="fig-dash" d="M92 76V14M122 76V106H92" />
      <path className="fig-solid" d="M92 76H122V106H92Z" opacity=".35" />
      <rect className="fig-fill" x="146" y="14" width="62" height="92" />
      <path className="fig-dash" d="M146 76H208" />
    </>
  );
}
function Normal() {
  const curve = range(55).map((i) => [
    12 + i * 4,
    104 - 84 * Math.exp(-(((i - 27) / 9) ** 2) / 2),
  ]);
  return (
    <>
      <path className="fig-main fig-fill" d={line(curve)} />
      <path d="M12 104H230" />
    </>
  );
}
const figures: Record<string, () => ReactNode> = {
  expected_value: ExpectedValue,
  probability: Probability,
  combinatorics: Combinatorics,
  stochastic_processes: Stochastic,
  linear_algebra: LinearAlgebra,
  game_theory: GameTheory,
  market_making: MarketMaking,
  mental_math: MentalMath,
};
export const formulas: Record<string, string> = {
  expected_value: "\\mathbb{E}[T]=\\sum_{t\\ge 1}\\mathbb{P}(T\\ge t)",
  probability:
    "\\mathbb{P}(B\\mid A)=\\frac{\\mathbb{P}(A\\mid B)\\,\\mathbb{P}(B)}{\\mathbb{P}(A)}",
  combinatorics: "\\binom{m+n}{n}",
  stochastic_processes: "W_t\\sim\\mathcal{N}(0,t)",
  linear_algebra: "A\\mathbf{v}=\\lambda\\mathbf{v}",
  game_theory: "\\max_{p}\\min_{q}\\;p^{\\top}\\!Aq",
  market_making: "m=\\tfrac12(b+a)",
  mental_math: "a^2-b^2=(a+b)(a-b)",
};
export function Figure({ topic }: { topic: string }) {
  const Shape =
    figures[topic.toLowerCase().trim().replaceAll(" ", "_")] ?? Normal;
  return (
    <svg className="figure" viewBox="0 0 240 120" aria-hidden>
      <Shape />
    </svg>
  );
}
