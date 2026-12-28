import type { SupabaseClient } from "@supabase/supabase-js";
import { LeagueError, requestStandings, snapshot } from "./codeforces";
import { player, storedRound, type StoredRound } from "./league";

export async function roster(db: SupabaseClient) {
  const list = [];
  for (;;) {
    const { data, error } = await db
      .from("league_players")
      .select("*")
      .order("handle")
      .range(list.length, list.length + 499);
    if (error || !data) throw new LeagueError("Unable to read the roster.");
    list.push(...player.array().parse(data));
    if (data.length < 500) return list;
  }
}
export async function rounds(db: SupabaseClient) {
  const { data, error } = await db
    .from("league_rounds")
    .select("*")
    .order("starts_at", { ascending: false });
  if (error) throw new LeagueError("Unable to load contests.");
  return storedRound.array().parse(data);
}
export async function download(db: SupabaseClient, cfId: number) {
  const { data, error } = await db.rpc("reserve_league_call");
  if (error || !data)
    throw new LeagueError(
      "Another sync just ran. Wait three seconds and retry.",
    );
  const input = await requestStandings(cfId);
  return snapshot(cfId, input);
}
export function safeMessage(e: unknown) {
  return e instanceof LeagueError
    ? e.message
    : "League update failed. Check the connection and retry.";
}
export async function refreshRound(db: SupabaseClient, r: StoredRound) {
  const attempted_at = new Date().toISOString();
  // Claim this version so that a slower request can never replace a newer import.
  const change = db
    .from("league_rounds")
    .update({ attempted_at })
    .eq("id", r.id);
  const claim = await (
    r.attempted_at
      ? change.eq("attempted_at", r.attempted_at)
      : change.is("attempted_at", null)
  )
    .select("id")
    .single();
  if (claim.error)
    throw new LeagueError("This round changed. Reload the page.");
  const write = (values: Record<string, unknown>) =>
    db
      .from("league_rounds")
      .update(values)
      .eq("id", r.id)
      .eq("attempted_at", attempted_at)
      .select("id")
      .single();
  try {
    const { cf_entries, starts_at, ends_at, finished } = await download(
      db,
      r.cf_id,
    );
    if (
      Date.parse(starts_at) !== Date.parse(r.starts_at) ||
      Date.parse(ends_at) !== Date.parse(r.ends_at)
    )
      throw new LeagueError(
        "Contest timing changed. Withdraw this round and re-import it.",
      );
    const saved = await write({
      cf_entries,
      finished,
      synced_at: new Date().toISOString(),
      last_error: null,
    });
    if (saved.error)
      throw new LeagueError("The sync was superseded or could not be saved.");
    return cf_entries.length;
  } catch (e) {
    await write({ last_error: safeMessage(e) });
    throw e;
  }
}
