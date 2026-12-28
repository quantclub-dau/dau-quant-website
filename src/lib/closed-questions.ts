import type { SupabaseClient } from "@supabase/supabase-js";
import type { Problem } from "./schema";
import { homeSchema, phase, roundSchema } from "./quant.ts";

const letter = (i: number) => String.fromCharCode(65 + i);
const level = (points: number) =>
  points <= 20 ? "easy" : points < 50 ? "medium" : "hard";

// Questions from closed League rounds, newest first, as practice problems.
// Read as a visitor, so the database itself withholds anything from an open round.
export async function closedQuestions(
  db: Pick<SupabaseClient, "rpc">,
): Promise<Problem[]> {
  const home = await db.rpc("quant_home");
  // An installation without the League migration has no rounds.
  if (home.error?.code === "PGRST202") return [];
  if (home.error) throw Error("Unable to load League rounds");
  const { now, rounds } = homeSchema.parse(home.data);
  const closed = rounds.filter((r) => phase(r, Date.parse(now)) === "closed");
  const read = await Promise.all(
    closed.map(async ({ slug }) => {
      const { data, error } = await db.rpc("quant_round", { round_slug: slug });
      if (error) throw Error("Unable to load a League round");
      return data ? roundSchema.parse(data) : null;
    }),
  );
  return read.flatMap((r) =>
    (r?.questions ?? []).flatMap((q, i) => {
      // Zero points marks a question the coordinators cancelled.
      if (!r || q.answer === null || !q.solution || !q.points) return [];
      const answer = Array.isArray(q.answer)
        ? q.answer.map(letter).join(", ")
        : q.answer.replace("−", "-");
      return {
        slug: "league-" + r.slug + "-" + (i + 1),
        // Saved and solved marks are kept under this code.
        code: "QL-" + q.id.slice(0, 8),
        title: q.title,
        topic: q.topic
          .trim()
          .toLowerCase()
          .replace(/[\s-]+/g, "_"),
        difficulty: level(q.points),
        role_tags: [],
        statement_md: [
          q.statement,
          ...q.options.map((o, j) => "**" + letter(j) + ".** " + o),
        ].join("\n\n"),
        solution_md: "**Answer: " + answer + "**\n\n" + q.solution,
        quick_answer: q.kind === "number" ? answer : null,
        tolerance: q.tolerance,
        is_weekly_pick: false,
        published: true,
        round: { title: r.title, slug: r.slug },
      } satisfies Problem;
    }),
  );
}
