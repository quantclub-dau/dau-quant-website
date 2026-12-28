import { z } from "zod";
import { counted, phase } from "./quant-rules.ts";
export { award, counted, phase } from "./quant-rules.ts";
const time = z.iso.datetime({ offset: true });
const kind = z.enum(["number", "single", "multi"]);
const round = z.object({
  slug: z.string(),
  kind: z.enum(["weekly", "final"]),
  title: z.string(),
  season: z.string(),
  opens_at: time,
  closes_at: time,
});
export const homeSchema = z.object({
  now: time,
  rounds: round
    .extend({
      questions: z.array(
        z.object({
          points: z.number(),
          kind,
          title: z.string().nullable(),
          topic: z.string().nullable(),
          tried: z.number().nullable(),
          solved: z.number().nullable(),
        }),
      ),
      scores: z.array(
        z.object({
          id: z.uuid(),
          points: z.number(),
          marks: z.record(z.string(), z.number()).nullable(),
        }),
      ),
    })
    .array(),
  players: z.record(z.string(), z.string()),
});
const given = z.union([z.string(), z.number().array()]);
export const roundSchema = round.extend({
  now: time,
  entered: z.boolean(),
  questions: z
    .array(
      z.object({
        id: z.uuid(),
        title: z.string(),
        topic: z.string(),
        kind,
        points: z.number(),
        statement: z.string(),
        options: z.string().array(),
        tolerance: z.number(),
        tries: z.number(),
        personal: z.boolean(),
        mine: z.array(
          z.object({
            n: z.number(),
            answer: given,
            correct: z.boolean(),
            sure: z.number().nullable(),
          }),
        ),
        answer: given.nullable(),
        solution: z.string().nullable(),
      }),
    )
    .nullable(),
});
export const meSchema = z.object({
  eligible: z.boolean(),
  staff: z.boolean(),
  id: z.uuid().nullable(),
  name: z.string().nullable(),
  hidden: z.boolean(),
  rounds: z.array(
    z.object({
      slug: z.string(),
      ranked: z.boolean(),
      points: z.number(),
      played: z.boolean(),
    }),
  ),
  calibration: z.array(
    z.object({ said: z.number(), right: z.number(), total: z.number() }),
  ),
});
export type Home = z.infer<typeof homeSchema>;
export type HomeRound = Home["rounds"][number];
export type OpenRound = z.infer<typeof roundSchema>;
export type OpenQuestion = NonNullable<OpenRound["questions"]>[number];
export type Me = z.infer<typeof meSchema>;

function rank<T extends { total: number }>(rows: T[]) {
  return rows
    .sort((a, b) => b.total - a.total)
    .map((row, i, all) => ({
      row,
      // Equal totals share a place. Time is never compared.
      place: all.findIndex((r) => r.total === row.total) + 1,
    }));
}
export function seasonTable(home: Home, season: string) {
  const now = Date.parse(home.now);
  const rounds = home.rounds
    .filter(
      (r) =>
        r.season === season &&
        r.kind === "weekly" &&
        phase(r, now) === "closed",
    )
    .sort((a, b) => Date.parse(a.opens_at) - Date.parse(b.opens_at));
  const ids = [...new Set(rounds.flatMap((r) => r.scores.map((s) => s.id)))];
  const people = ids.map((id) => {
    const points = rounds.map(
      (r) => r.scores.find((s) => s.id === id)?.points ?? null,
    );
    // Best rounds so far, recalculated after every round.
    const path = points.map((_, i) => {
      const best = points
        .slice(0, i + 1)
        .map((p) => p ?? 0)
        .sort((a, b) => b - a);
      return best.slice(0, counted(i + 1)).reduce((a, b) => a + b, 0);
    });
    const dropped = new Set(
      points
        .map((p, i) => ({ p: p ?? -1, i }))
        .sort((a, b) => b.p - a.p)
        .slice(counted(rounds.length))
        .map((x) => x.i),
    );
    let streak = 0;
    while (points.at(-1 - streak) != null) streak++;
    return {
      id,
      name: home.players[id] ?? "Player",
      points,
      path,
      dropped,
      streak,
      total: path.at(-1) ?? 0,
      before: path.at(-2) ?? 0,
    };
  });
  const earlier = new Map(
    rounds.length > 1
      ? rank(people.map((p) => ({ id: p.id, total: p.before }))).map((r) => [
          r.row.id,
          r.place,
        ])
      : [],
  );
  const rows = rank(people)
    .map(({ row, place }) => ({
      ...row,
      place,
      // Positive when a player has climbed since the previous round.
      moved: earlier.has(row.id) ? earlier.get(row.id)! - place : 0,
    }))
    .sort((a, b) => a.place - b.place || a.name.localeCompare(b.name));
  return { rounds, rows, keep: counted(rounds.length) };
}
export type Season = ReturnType<typeof seasonTable>;

export function roundTable(home: Home, slug: string) {
  const r = home.rounds.find((x) => x.slug === slug);
  if (!r) return [];
  const season = r.kind === "final" ? seasonTable(home, r.season).rows : [];
  const rows = r.scores.map((s) => ({
    ...s,
    name: home.players[s.id] ?? "Player",
    total: s.points,
    // Only a final is settled this way, on the points earned across the season.
    tie: season.find((p) => p.id === s.id)?.total ?? 0,
  }));
  return rows
    .map((row) => ({
      ...row,
      place:
        1 +
        rows.filter(
          (x) =>
            x.total > row.total || (x.total === row.total && x.tie > row.tie),
        ).length,
    }))
    .sort((a, b) => a.place - b.place || a.name.localeCompare(b.name));
}
