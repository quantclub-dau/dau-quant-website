"use server";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import type { ReactNode } from "react";
import { clubAdmin } from "@/lib/admin";
import { MathText } from "@/components/MathText";
import {
  fill,
  importSchema,
  question,
  reportSchema,
  roundDoc,
  slugify,
  week,
  type Report,
} from "@/lib/quant-admin";

type Result = { error?: string; id?: string; regraded?: number; made?: number };
const denied = { error: "Publisher access required." };
const answer = z.object({
  error: z.string().optional(),
  id: z.string().optional(),
  regraded: z.number().optional(),
});
async function ask(name: string, args: object): Promise<Result> {
  const db = await clubAdmin();
  if (!db) return denied;
  const { data, error } = await db.rpc(name, args);
  if (error)
    return { error: "Couldn’t save. Check your connection and try again." };
  revalidatePath("/admin/league");
  revalidatePath("/league", "layout");
  // The homepage names the open round.
  revalidatePath("/");
  // Closed rounds also appear in the problem bank.
  revalidateTag("league-problems");
  revalidatePath("/problems", "layout");
  return answer.parse(data);
}
function explain(error: z.ZodError) {
  const { path, message } = error.issues[0];
  const at = path.indexOf("questions");
  const where =
    (typeof path[at + 1] === "number" && at >= 0
      ? "Question " + (Number(path[at + 1]) + 1) + ", "
      : "") + String(path.at(-1)).replace(/_md$|_at$/, "");
  return where + ": " + message;
}
export async function saveRound(raw: unknown): Promise<Result> {
  const doc = roundDoc.safeParse(raw);
  if (!doc.success) return { error: explain(doc.error) };
  return ask("quant_save", { doc: doc.data });
}
export async function removeRound(id: string) {
  return z.uuid().safeParse(id).success
    ? ask("quant_remove", { target: id })
    : { error: "Unknown round." };
}
export async function moderate(id: string, name: string, hidden: boolean) {
  return z.uuid().safeParse(id).success
    ? ask("quant_moderate", {
        target: id,
        public_name: String(name).slice(0, 100),
        conceal: hidden === true,
      })
    : { error: "Unknown player." };
}
export async function importRounds(
  raw: string,
  season: string,
): Promise<Result> {
  if (!(await clubAdmin())) return denied;
  let file: unknown;
  try {
    file = JSON.parse(String(raw).slice(0, 500000));
  } catch {
    return { error: "This file is not valid JSON." };
  }
  const doc = importSchema.safeParse(file);
  if (!doc.success) return { error: explain(doc.error) };
  const label = season.trim();
  if (!label) return { error: "Name the season first." };
  let made = 0;
  for (const round of doc.data.rounds) {
    const result = await ask("quant_save", {
      doc: {
        ...round,
        ...week(Date.now(), made),
        slug: slugify(label + " " + round.title),
        season: label,
        published: false,
        code: null,
      },
    });
    if (result.error) return { error: round.title + ": " + result.error, made };
    made++;
  }
  return { made };
}
export async function report(
  id: string,
): Promise<{ error?: string; rows?: Report }> {
  const db = await clubAdmin();
  if (!db || !z.uuid().safeParse(id).success) return denied;
  const { data, error } = await db.rpc("quant_report", { target: id });
  const rows = reportSchema.safeParse(data);
  return error || !rows.success
    ? { error: "Couldn’t load the results. Retry." }
    : { rows: rows.data };
}
export async function previewQuestion(raw: unknown): Promise<ReactNode> {
  if (!(await clubAdmin())) return null;
  const q = question.partial().safeParse(raw);
  if (!q.success) return <p>{explain(q.error)}</p>;
  const {
    statement_md = "",
    solution_md = "",
    options = [],
    variants,
  } = q.data;
  const values = variants?.[0]?.values;
  return (
    <>
      <MathText>{fill(statement_md, values)}</MathText>
      {options.map((o, i) => (
        <div className="lq-option" key={i}>
          <b>{String.fromCharCode(65 + i)}</b>
          <MathText>{o}</MathText>
        </div>
      ))}
      {solution_md && (
        <>
          <strong>Solution</strong>
          <MathText>{fill(solution_md, values)}</MathText>
        </>
      )}
    </>
  );
}
