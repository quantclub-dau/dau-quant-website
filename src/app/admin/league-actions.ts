"use server";
import { clubAdmin } from "@/lib/admin";
import { cfHandle, contestUrl, storedRound } from "@/lib/league";
import { download, refreshRound, safeMessage } from "@/lib/league-sync";
import { LeagueError } from "@/lib/codeforces";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const season = z.string().trim().min(1).max(60);
const person = z.object({
  name: z
    .string()
    .trim()
    .max(80)
    .transform((v) => v || null),
});
const edit = z.object({
  title: z.string().trim().min(1).max(150),
  season,
  editorial: z.string().trim().max(16000),
});
type DbResult = { error: { code?: string } | null };
function check(result: DbResult) {
  if (result.error)
    throw new LeagueError(
      result.error.code === "23505"
        ? "This contest or IST week is already in use."
        : "Update failed. Check the entry and reload.",
    );
}
export async function manageLeague(action: string, form: FormData) {
  const db = await clubAdmin();
  if (!db || !(form instanceof FormData))
    return { error: "Publisher access required." };
  try {
    const fields = Object.fromEntries(form);
    const id = () => z.uuid().parse(fields.id);
    let message = "Saved.";
    switch (action) {
      case "player":
        check(
          await db
            .from("league_players")
            .update({ ...person.parse(fields), active: form.has("active") })
            .eq("id", id())
            .select("id")
            .single(),
        );
        break;
      case "merge": {
        const result = await db.rpc("merge_league_players", {
          previous_id: id(),
          current_handle: cfHandle.parse(fields.target),
        });
        if (result.error)
          throw new LeagueError(
            "Choose another existing handle. Check migration 0004 if the problem persists.",
          );
        message = "Player histories combined.";
        break;
      }
      case "delete":
        check(
          await db
            .from("league_rounds")
            .delete()
            .eq("id", id())
            .select("id")
            .single(),
        );
        message = "Removed.";
        break;
      case "import": {
        const url = contestUrl.parse(
          String(fields.url).trim().replace(/\/$/, ""),
        );
        const label = season.parse(fields.season);
        const cf_id = Number(url.split("/").at(-1));
        const { name, ...data } = await download(db, cf_id);
        const now = new Date().toISOString();
        check(
          await db.from("league_rounds").insert({
            cf_id,
            url,
            title: name,
            season: label,
            ...data,
            synced_at: now,
            attempted_at: now,
          }),
        );
        message = "Imported as a draft. Review the results before publishing.";
        break;
      }
      case "round": {
        const data = edit.parse(fields);
        if (form.has("release_editorial") && !data.editorial)
          throw new LeagueError(
            "Write a solution before enabling its release.",
          );
        check(
          await db
            .from("league_rounds")
            .update({
              ...data,
              auto_sync: form.has("auto_sync"),
              published: form.has("published"),
              release_editorial: form.has("release_editorial"),
            })
            .eq("id", id())
            .select("id")
            .single(),
        );
        message = form.has("published") ? "Published." : "Saved as a draft.";
        break;
      }
      case "sync": {
        const { data } = await db
          .from("league_rounds")
          .select("*")
          .eq("id", id())
          .single();
        const count = await refreshRound(db, storedRound.parse(data));
        message = "Synced " + count + " official entries.";
        break;
      }
      default:
        return { error: "Unknown action." };
    }
    revalidatePath("/admin/coding");
    revalidatePath("/league/coding");
    return { message };
  } catch (e) {
    if (action === "sync") revalidatePath("/admin/coding");
    return {
      error:
        e instanceof z.ZodError
          ? "Check the fields. Use a full Codeforces Gym or group contest URL and a valid season or handle."
          : safeMessage(e),
    };
  }
}
