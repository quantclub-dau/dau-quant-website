// Mental maths questions for the two-minute drill. The same seed always gives the same set.
export type Sum = { text: string; answer: number; kind: Kind };
export const kinds = {
  add: "Adding",
  take: "Subtracting",
  times: "Multiplying",
  split: "Dividing",
  percent: "Percentages",
  square: "Squares",
} as const;
export type Kind = keyof typeof kinds;
const small = [3, 4, 5, 6, 7, 8, 9, 11, 12];

export function sums(seed: number) {
  let s = (Math.imul(seed, 2654435761) ^ 0x9e3779b9) >>> 0;
  // Mulberry32: small, fast and identical in every browser.
  const random = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const from = (a: number, b: number) => a + Math.floor(random() * (b - a + 1));
  const order = Object.keys(kinds) as Kind[];
  let bag: Kind[] = [];
  return function next(): Sum {
    // Every six questions cover all six kinds once.
    if (!bag.length) {
      bag = [...order];
      for (let i = bag.length - 1; i > 0; i--) {
        const j = from(0, i);
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
    }
    const kind = bag.pop()!;
    if (kind === "add") {
      const a = from(12, 189),
        b = from(12, 189);
      return { kind, text: `${a} + ${b}`, answer: a + b };
    }
    if (kind === "take") {
      const b = from(12, 149),
        c = from(8, 149);
      return { kind, text: `${b + c} − ${b}`, answer: c };
    }
    if (kind === "times") {
      const a = small[from(0, 8)],
        b = from(12, 49);
      return { kind, text: `${b} × ${a}`, answer: a * b };
    }
    if (kind === "split") {
      const a = small[from(0, 8)],
        b = from(6, 39);
      return { kind, text: `${a * b} ÷ ${a}`, answer: b };
    }
    if (kind === "percent") {
      const rate = [5, 10, 15, 20, 25, 30, 40, 60, 75][from(0, 8)],
        whole = from(2, 24) * 20;
      return {
        kind,
        text: `${rate}% of ${whole}`,
        answer: (rate * whole) / 100,
      };
    }
    const a = from(11, 29);
    return { kind, text: `${a}²`, answer: a * a };
  };
}
// The date in India as a number, such as 20270104, so everyone shares one set a day.
export const today = (now: number) =>
  Number(
    new Date(now + 19800000).toISOString().slice(0, 10).replaceAll("-", ""),
  );
