import type { Round, StoredRound } from "./league";
export const bonuses = [10, 7, 5];
export function monthKey(start: string) {
  return new Date(Date.parse(start) + 19800000).toISOString().slice(0, 7);
}
export function ist(start: string) {
  return (
    new Date(start).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZone: "Asia/Kolkata",
    }) + " IST"
  );
}
export function elapsed(s: number | null) {
  if (s === null) return "Unsolved";
  if (s === -1) return "Solved";
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
function sortTime(s: number | null) {
  return s === null ? Infinity : s === -1 ? Number.MAX_SAFE_INTEGER : s;
}
export function score(entries: Round["entries"]) {
  let place = 0;
  return [...entries]
    .sort(
      (a, b) =>
        sortTime(a.seconds) - sortTime(b.seconds) ||
        a.handle.localeCompare(b.handle),
    )
    .map((p, i, all) => {
      if (!i || all[i - 1].seconds !== p.seconds) place = i + 1;
      const bonus =
        p.seconds !== null && p.seconds >= 0 ? (bonuses[place - 1] ?? 0) : 0;
      return {
        ...p,
        place,
        bonus,
        points: p.seconds === null ? 0 : 100 + bonus,
      };
    });
}

export function standings(rounds: Round[], now: number, weekly = false) {
  type Finish = ReturnType<typeof score>[number] & { round: Round };
  const people = new Map<
    string,
    {
      handle: string;
      name: string | null;
      total: number;
      solves: number;
      streak: number;
      best: number;
      rank: number;
      history: Finish[];
      last: number;
    }
  >();
  const events = rounds
    .filter((r) => Date.parse(r.starts_at) <= now)
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  events.forEach((r, idx) => {
    for (const result of score(r.entries)) {
      const key = result.handle.toLowerCase();
      const row = people.get(key) ?? {
        handle: result.handle,
        name: result.name,
        total: 0,
        solves: 0,
        streak: 0,
        best: 0,
        rank: 0,
        history: [] as Finish[],
        last: -1,
      };
      row.total += result.points;
      row.history.unshift({ ...result, round: r });
      if (result.points) {
        row.streak = row.last === idx - 1 ? row.streak + 1 : 1;
        row.last = idx;
        row.solves++;
        row.best = Math.max(row.best, row.streak);
      }
      people.set(key, row);
    }
  });
  const rows = [...people.values()].sort(
    (a, b) =>
      b.total - a.total ||
      (weekly
        ? a.history[0].place - b.history[0].place
        : b.solves - a.solves) ||
      a.handle.localeCompare(b.handle),
  );
  const lastClosed = events.findLastIndex((r) => Date.parse(r.ends_at) <= now);
  for (const [i, p] of rows.entries()) {
    if (p.last < lastClosed) p.streak = 0;
    const prev = rows[i - 1];
    p.rank = weekly
      ? p.history[0].place
      : prev && prev.total === p.total && prev.solves === p.solves
        ? prev.rank
        : i + 1;
  }
  return rows;
}

export function due(r: StoredRound, now: number) {
  const end = Date.parse(r.ends_at),
    last = r.synced_at ? Date.parse(r.synced_at) : 0;
  if (!r.auto_sync || now < Date.parse(r.starts_at)) return false;
  if (r.attempted_at && now - Date.parse(r.attempted_at) < 12 * 60000)
    return false;
  if (now < end + 30 * 60000) return true;
  if (last < end) return true;
  if (now >= end + 7200000 && last < end + 7200000) return true;
  return now <= end + 30 * 86400000 && now - last >= 86400000;
}
