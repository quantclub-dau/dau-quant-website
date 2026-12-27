import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { contestUrl } from "../src/lib/league.ts";
import { score, standings, due, monthKey } from "../src/lib/league-scores.ts";
import { signedRequest, snapshot } from "../src/lib/codeforces.ts";
const people = [1, 2, 3, 4, 5].map((n) => ({
  id: "id" + n,
  handle: "user" + n,
}));
const make = (times) => times.map((seconds, i) => ({ ...people[i], seconds }));
const start = Date.parse("2026-03-31T18:30:00Z");
const event = (week, times) => ({
  starts_at: new Date(start + week * 604800000).toISOString(),
  ends_at: new Date(start + week * 604800000 + 60000).toISOString(),
  entries: make(times),
});
test("Shared places, missing solve time, unsolved and streaks", () => {
  assert.deepEqual(
    score(make([5, 5, 8, null, -1])).map((p) => [p.place, p.points]),
    [
      [1, 110],
      [1, 110],
      [3, 105],
      [4, 100],
      [5, 0],
    ],
  );
  const first = event(0, [5, 4]),
    second = event(1, [4, 5]);
  const rows = standings([second, first], start + 700000000);
  assert.deepEqual(
    rows.map((p) => [p.total, p.rank, p.streak]),
    [
      [217, 1, 2],
      [217, 1, 2],
    ],
  );
  assert.equal(
    standings([first, second, event(2, [])], start + 2e9)[0].streak,
    0,
  );
  assert.equal(monthKey(first.starts_at), "2026-04");
  assert.equal(monthKey(new Date(start - 1).toISOString()), "2026-03");
});
test("Scheduled sync respects launch, cooldown, rejudges and manual opt-out", () => {
  const r = {
    ...event(0, []),
    auto_sync: true,
    synced_at: new Date(start + 61000).toISOString(),
  };
  assert.ok(!due(r, start - 1));
  assert.ok(due(r, start));
  assert.ok(!due({ ...r, attempted_at: r.synced_at }, start + 65000));
  assert.ok(due(r, start + 3 * 3600000));
  assert.ok(!due({ ...r, auto_sync: false }, start + 1e8));
  assert.ok(
    !due(
      { ...r, synced_at: new Date(start + 3 * 3600000).toISOString() },
      start + 32 * 86400000,
    ),
  );
});
test("Fixed Codeforces origin and canonical signature", () => {
  const url = new URL(
    signedRequest(123456, "example", "secret", 1234, "abcdef"),
  );
  const signature = createHash("sha512")
    .update(
      "abcdef/contest.standings?apiKey=example&contestId=123456&time=1234#secret",
    )
    .digest("hex");
  assert.equal(url.searchParams.get("apiSig"), "abcdef" + signature);
  assert.ok(!url.href.includes("secret"));
  assert.ok(
    contestUrl.safeParse("https://codeforces.com/group/test/contest/123456")
      .success,
  );
  assert.ok(
    !contestUrl.safeParse("https://codeforces.com.evil.test/gym/123456")
      .success,
  );
});
test("Only eligible solo entries survive. Reject frozen, partial and mismatched contests", () => {
  const row = (handle, participantType = "CONTESTANT", seconds = 25) => ({
    party: { participantType, members: [{ handle }] },
    problemResults: [
      { type: "FINAL", points: 1, bestSubmissionTimeSeconds: seconds },
    ],
  });
  const team = row("user4");
  team.party.members.push({ handle: "user3" });
  const raw = {
    status: "OK",
    result: {
      contest: {
        id: 123456,
        type: "ICPC",
        name: "Test",
        phase: "FINISHED",
        frozen: false,
        startTimeSeconds: 100,
        durationSeconds: 100,
      },
      problems: [{ index: "A" }],
      rows: [
        row("User1"),
        row("user1", "CONTESTANT", 12),
        row("user2", "VIRTUAL"),
        team,
        row("user5", "PRACTICE"),
        row("new_user"),
        { ...row("ghost"), party: { ...row("ghost").party, ghost: true } },
        { ...row("team"), party: { ...row("team").party, teamId: 1 } },
        row("guest", "OUT_OF_COMPETITION"),
        { ...row("Unsolved"), problemResults: [{ type: "FINAL", points: 0 }] },
        row("user4", "MANAGER"),
      ],
    },
  };
  assert.deepEqual(snapshot(123456, raw).cf_entries, [
    { handle: "User1", seconds: 12 },
    { handle: "new_user", seconds: 25 },
    { handle: "Unsolved", seconds: null },
  ]);
  assert.throws(() => snapshot(654321, raw));
  raw.result.contest.frozen = true;
  assert.throws(() => snapshot(123456, raw));
  raw.result.contest.frozen = false;
  raw.result.rows[0].problemResults[0].points = 0.5;
  assert.throws(() => snapshot(123456, raw));
});
