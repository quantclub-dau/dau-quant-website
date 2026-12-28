"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { authClient } from "@/lib/admin";
import { configured } from "@/lib/catalog";

const reply = z.object({
  error: z.string().optional(),
  correct: z.boolean().optional(),
  left: z.number().optional(),
  earned: z.number().optional(),
});
export type Reply = z.infer<typeof reply>;
const slug = z.string().regex(/^[a-z0-9-]{1,80}$/);

// Eligibility, deadlines, attempts and marking are all decided inside the database.
async function ask(name: string, args: object): Promise<Reply> {
  if (!configured) return { error: "The League is not connected here." };
  try {
    const { data, error } = await (await authClient()).rpc(name, args);
    if (error)
      return {
        error:
          error.code === "42501"
            ? "Sign in again to continue."
            : "Couldn’t reach the League. Your answer was not counted. Retry.",
      };
    return reply.parse(data);
  } catch {
    return {
      error: "Couldn’t reach the League. Your answer was not counted. Retry.",
    };
  }
}
export async function joinLeague(form: FormData): Promise<Reply> {
  return ask("quant_join", {
    public_name: String(form.get("name") ?? "").slice(0, 200),
  });
}
export async function startRound(form: FormData): Promise<Reply> {
  const id = slug.safeParse(form.get("slug"));
  if (!id.success) return { error: "Unknown round." };
  return ask("quant_enter", {
    round_slug: id.data,
    room_code: String(form.get("code") ?? "").slice(0, 40) || null,
  });
}
export async function submitAnswer(
  question: string,
  given: unknown,
  sure: number | null,
): Promise<Reply> {
  const input = z
    .object({
      question: z.uuid(),
      given: z.union([
        z.string().trim().min(1).max(60),
        z.int().min(0).max(20).array().min(1).max(8),
      ]),
      sure: z.int().min(1).max(99).nullable(),
    })
    .safeParse({ question, given, sure });
  if (!input.success) return { error: "Enter an answer first." };
  return ask("quant_submit", input.data);
}
export async function leaveSession() {
  if (configured) await (await authClient()).auth.signOut({ scope: "local" });
  redirect("/league");
}
