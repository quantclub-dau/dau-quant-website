"use server";

import { configured, publicClient } from "@/lib/catalog";
import { publishedRound } from "@/lib/league";
import { MathText } from "@/components/MathText";

export async function getEditorial(cfId: number) {
  if (!configured || !Number.isSafeInteger(cfId)) return null;
  // Use the same public release policy even when the reader is a coordinator.
  const { data, error } = await publicClient().rpc("league_snapshot");
  if (error) return null;
  const round = publishedRound
    .array()
    .parse(data)
    .find((r) => r.cf_id === cfId);
  return round?.editorial ? <MathText>{round.editorial}</MathText> : null;
}
