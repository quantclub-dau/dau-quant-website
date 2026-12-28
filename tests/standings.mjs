import test from "node:test";
import assert from "node:assert/strict";
import {
  award,
  counted,
  phase,
  roundTable,
  seasonTable,
} from "../src/lib/quant.ts";
import {
  readVersions,
  reportSchema,
  slugify,
  week,
  writeVersions,
} from "../src/lib/quant-admin.ts";
import { sums, today, kinds } from "../src/lib/drill.ts";

const now = Date.parse("2027-02-01T00:00:00Z");
const at = (days) => new Date(now + days * 86400000).toISOString();
const round = (n, scores, extra = {}) => ({
  slug: "r" + n,
  kind: "weekly",
  title: "Round " + n,
  season: "S",
  opens_at: at(-70 + n * 7),
  closes_at: at(-65 + n * 7),
  questions: [],
  scores: Object.entries(scores).map(([id, points]) => ({
    id,
    points,
    marks: null,
  })),
  ...extra,
});
const home = (rounds) => ({
  now: at(0),
  rounds: rounds.reverse(),
  players: { a: "Asha", b: "Bina", c: "Chet" },
});
const find = (t, id) => t.rows.find((r) => r.id === id);

test("Attempts pay 100, 80 and 60 percent, and three quarters of rounds count", () => {
  assert.deepEqual(
    [1, 2, 3].map((n) => award(50, n)),
    [50, 40, 30],
  );
  assert.deepEqual([1, 2, 3, 4, 5, 8, 12].map(counted), [1, 2, 3, 3, 4, 6, 9]);
  const r = { opens_at: at(0), closes_at: at(1) };
  assert.equal(phase(r, now - 1), "upcoming");
  assert.equal(phase(r, now), "open");
  assert.equal(phase(r, Date.parse(at(1))), "closed");
});
test("A season keeps each player's best rounds and marks the one left out", () => {
  const t = seasonTable(
    home([
      round(1, { a: 100, b: 60 }),
      round(2, { a: 20, b: 60 }),
      round(3, { a: 90, b: 60 }),
      round(4, { a: 80, c: 100 }),
    ]),
    "S",
  );
  assert.equal(t.keep, 3);
  assert.equal(find(t, "a").total, 270);
  assert.deepEqual([...find(t, "a").dropped], [1]);
  assert.equal(find(t, "b").total, 180);
  assert.deepEqual([...find(t, "b").dropped], [3]);
  assert.deepEqual(find(t, "a").path, [100, 120, 210, 270]);
  assert.deepEqual(
    [find(t, "a").streak, find(t, "b").streak, find(t, "c").streak],
    [4, 0, 1],
  );
  assert.deepEqual(
    t.rows.map((r) => r.id),
    ["a", "b", "c"],
  );
});
test("Equal points share a place and movement compares with the previous round", () => {
  const t = seasonTable(
    home([round(1, { a: 10, b: 50, c: 0 }), round(2, { a: 90, b: 50, c: 0 })]),
    "S",
  );
  assert.deepEqual(
    t.rows.map((r) => [r.id, r.place, r.moved]),
    [
      ["a", 1, 1],
      ["b", 1, 0],
      ["c", 3, 0],
    ],
  );
});
test("Open rounds, finals and other seasons stay out of a season table", () => {
  const t = seasonTable(
    home([
      round(1, { a: 10 }),
      round(2, { b: 90 }, { closes_at: at(1) }),
      round(3, { b: 90 }, { kind: "final" }),
      round(4, { b: 90 }, { season: "T" }),
    ]),
    "S",
  );
  assert.deepEqual(
    t.rows.map((r) => r.id),
    ["a"],
  );
});
test("Only a final breaks ties, using season points", () => {
  const h = home([
    round(1, { a: 40, b: 90, c: 40 }),
    round(2, { a: 70, b: 70, c: 70 }, { kind: "final" }),
  ]);
  assert.deepEqual(
    roundTable(h, "r2").map((r) => [r.id, r.place]),
    [
      ["b", 1],
      ["a", 2],
      ["c", 2],
    ],
  );
  assert.deepEqual(
    roundTable(h, "r1").map((r) => r.place),
    [1, 2, 2],
  );
  assert.deepEqual(roundTable(h, "missing"), []);
});
test("Coordinator results leave out how sure a student was", () => {
  const attempt = {
    question: 1,
    n: 1,
    answer: "7/8",
    correct: true,
    at: at(0),
    version: 1,
    echo: false,
  };
  const row = {
    name: "Test Player",
    email: "player@example.test",
    ranked: true,
    entered_at: at(0),
    points: 20,
  };
  const [read] = reportSchema.parse([
    { ...row, attempts: [{ ...attempt, sure: 75 }] },
  ]);
  assert.deepEqual(
    Object.keys(read.attempts[0]).sort(),
    Object.keys(attempt).sort(),
  );
});
test("Editor helpers read versions back and schedule a week in India", () => {
  const v = [{ values: { n: "3", p: "1/2" }, answer: "7/8" }];
  assert.deepEqual(readVersions(writeVersions(v)), v);
  assert.deepEqual(readVersions("\n"), []);
  for (const bad of [
    "n = 3",
    "3 -> 7",
    "n -> 7",
    "n = 3 -> 7 -> 8",
    "N = 3 -> 7",
  ])
    assert.equal(readVersions(bad), null, bad);
  assert.equal(
    slugify("Spring 2027: What’s it worth?"),
    "spring-2027-what-s-it-worth",
  );
  // 28 December 2026 is a Monday, so the next round starts a week later.
  assert.deepEqual(week(Date.parse("2026-12-28T06:00:00Z")), {
    opens_at: "2027-01-04T03:30:00.000Z",
    closes_at: "2027-01-10T15:30:00.000Z",
  });
  assert.equal(
    week(Date.parse("2026-12-27T19:00:00Z")).opens_at,
    "2027-01-04T03:30:00.000Z",
  );
});
test("The drill repeats for a seed, covers every kind and has correct whole answers", () => {
  assert.equal(today(Date.parse("2027-01-03T19:00:00Z")), 20270104);
  const a = sums(20270104),
    b = sums(20270104),
    c = sums(20270105);
  const set = Array.from({ length: 600 }, () => a());
  assert.deepEqual(
    set,
    Array.from({ length: 600 }, () => b()),
  );
  assert.notDeepEqual(
    set.slice(0, 6),
    Array.from({ length: 6 }, () => c()),
  );
  for (let i = 0; i < 600; i += 6)
    assert.equal(
      new Set(set.slice(i, i + 6).map((s) => s.kind)).size,
      Object.keys(kinds).length,
    );
  for (const { text, answer } of set) {
    const [, x, op, y] = text.match(/^(\d+)(²|% of| [+−×÷]) ?(\d*)$/);
    const value = {
      "²": x * x,
      "% of": (x * y) / 100,
      " +": +x + +y,
      " −": x - y,
      " ×": x * y,
      " ÷": x / y,
    }[op];
    assert.equal(value, answer, text);
    assert.ok(Number.isInteger(answer) && answer > 0, text);
  }
});
