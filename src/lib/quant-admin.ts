import { z } from "zod";
const text = (max: number) => z.string().trim().min(1).max(max);
const time = z.iso.datetime({ offset: true });
const version = z.object({
  values: z.record(z.string().regex(/^[a-z][a-z0-9_]*$/), z.string().max(40)),
  answer: text(40),
});
export const question = z.object({
  id: z.uuid().nullish(),
  title: text(100),
  topic: text(60),
  kind: z.enum(["number", "single", "multi"]),
  points: z.int().min(0).max(100),
  statement_md: text(6000),
  options: text(600).array().max(8).default([]),
  answer: z.union([z.string().max(40), z.int().min(0).max(7).array()]),
  tolerance: z.number().min(0).max(1000000).default(0.001),
  variants: version.array().max(40).default([]),
  solution_md: z.string().trim().max(12000).default(""),
});
export const roundDoc = z.object({
  id: z.uuid().nullish(),
  slug: z
    .string()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
    .max(80),
  kind: z.enum(["weekly", "final"]),
  title: text(100),
  season: text(60),
  opens_at: time,
  closes_at: time,
  published: z.boolean(),
  code: z.string().trim().max(20).nullish(),
  questions: question.array().max(12),
});
export const adminSchema = z.object({
  now: time,
  rounds: roundDoc.extend({ id: z.uuid(), entered: z.number() }).array(),
  players: z
    .object({
      id: z.uuid(),
      name: z.string(),
      email: z.string(),
      hidden: z.boolean(),
      staff: z.boolean(),
      rounds: z.number(),
    })
    .array(),
});
// Confidence ratings are dropped here, so they never reach a coordinator’s browser.
export const reportSchema = z
  .object({
    name: z.string(),
    email: z.string(),
    ranked: z.boolean(),
    entered_at: time,
    points: z.number(),
    attempts: z
      .object({
        question: z.number(),
        n: z.number(),
        answer: z.union([z.string(), z.number().array()]),
        correct: z.boolean(),
        at: time,
        version: z.number(),
        echo: z.boolean(),
      })
      .array(),
  })
  .array();
// A question file holds the writing only. Dates and publishing are set in the editor.
export const importSchema = z.object({
  rounds: z
    .object({
      title: text(100),
      kind: z.enum(["weekly", "final"]).default("weekly"),
      questions: question.omit({ id: true }).array().min(1).max(12),
    })
    .array()
    .min(1)
    .max(20),
});
export type RoundDoc = z.infer<typeof roundDoc>;
export type QuestionDoc = z.infer<typeof question>;
export type LeagueAdminData = z.infer<typeof adminSchema>;
export type Report = z.infer<typeof reportSchema>;

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80)
    .replace(/-$/, "");
export const fill = (template: string, values: Record<string, string> = {}) =>
  Object.entries(values).reduce(
    (t, [k, v]) => t.replaceAll("{{" + k + "}}", v),
    template,
  );
// Monday 09:00 to Sunday 21:00 in India, a number of weeks after the coming Monday.
export function week(from: number, later = 0) {
  const ist = new Date(from + 19800000);
  const days = (8 - ist.getUTCDay()) % 7 || 7;
  const monday =
    Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() + days) -
    19800000 +
    later * 604800000;
  return {
    opens_at: new Date(monday + 9 * 3600000).toISOString(),
    closes_at: new Date(monday + 6 * 86400000 + 21 * 3600000).toISOString(),
  };
}
// One version per line, such as "n = 3, p = 1/2 -> 7/8".
export const writeVersions = (v: QuestionDoc["variants"]) =>
  v
    .map(
      (x) =>
        Object.entries(x.values)
          .map(([k, n]) => k + " = " + n)
          .join(", ") +
        " -> " +
        x.answer,
    )
    .join("\n");
export function readVersions(raw: string): QuestionDoc["variants"] | null {
  const lines = raw.split("\n").filter((l) => l.trim());
  const out = lines.map((l) => {
    const [left, answer, extra] = l.split("->").map((s) => s.trim());
    const pairs = left.split(",").map((p) => p.split("=").map((s) => s.trim()));
    return !answer ||
      extra !== undefined ||
      pairs.some(
        (p) => p.length !== 2 || !/^[a-z][a-z0-9_]*$/.test(p[0]) || !p[1],
      )
      ? null
      : { values: Object.fromEntries(pairs), answer };
  });
  return out.every((v) => v !== null) ? out : null;
}
