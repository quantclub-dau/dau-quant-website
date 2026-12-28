import test from "node:test";
import assert from "node:assert/strict";
import { clubDatabase, hours, weekly } from "./club-db.mjs";
import { closedQuestions } from "../src/lib/closed-questions.ts";

test("Weekly League rules hold in the database", async (t) => {
  const { db, as, call, person } = await clubDatabase();
  t.after(() => db.close());
  const admin = await person("lead@example.test", "super_admin");
  const writer = await person("writer@dau.ac.in", "contributor");
  const [asha, bala, chitra] = await Promise.all(
    ["asha", "bala", "chitra"].map((n) => person(n + "@dau.ac.in")),
  );
  const shift = (slug, from, to) =>
    db.query("update quant_rounds set opens_at=$2,closes_at=$3 where slug=$1", [
      slug,
      hours(from),
      hours(to),
    ]);

  await t.test("numbers are read as written", async () => {
    const read = async (v) =>
      (await db.query("select quant_number($1) v", [v])).rows[0].v;
    for (const [v, n] of [
      ["7/8", 0.875],
      [" 1 / 4", 0.25],
      [".5", 0.5],
      ["−3", -3],
      ["-1/2", -0.5],
      ["12.50", 12.5],
    ])
      assert.equal(Number(await read(v)), n, v);
    for (const v of [
      "",
      "1/0",
      "1,5",
      "25%",
      "1e9",
      "2/3/4",
      "abc",
      "1".repeat(50),
      ".",
    ])
      assert.equal(await read(v), null, v);
  });

  await t.test(
    "tables stay closed and private helpers cannot be called",
    async () => {
      for (const user of [null, asha, admin])
        for (const table of [
          "quant_members",
          "quant_rounds",
          "quant_questions",
          "quant_entries",
          "quant_attempts",
          "quant_code_tries",
          "quant_marks",
        ])
          await assert.rejects(
            as(user, "select * from " + table),
            /permission denied/,
            table,
          );
      for (const fn of [
        "quant_fill('a','[]',0)",
        "quant_staff(auth.uid())",
        "quant_log('x','UPDATE')",
        "quant_number('1')",
      ])
        await assert.rejects(as(asha, "select " + fn), /permission denied/, fn);
      await assert.rejects(call(null, "quant_me"), /permission denied/);
      for (const user of [asha, writer]) {
        await assert.rejects(call(user, "quant_admin"), /Access denied/);
        await assert.rejects(
          call(user, "quant_save", { doc: weekly() }),
          /Access denied/,
        );
        await assert.rejects(
          call(user, "quant_remove", { target: asha.id }),
          /Access denied/,
        );
        await assert.rejects(
          call(user, "quant_report", { target: asha.id }),
          /Access denied/,
        );
        await assert.rejects(
          call(user, "quant_moderate", {
            target: asha.id,
            public_name: "Xy",
            conceal: true,
          }),
          /Access denied/,
        );
      }
      await db.exec("set role quant_backup");
      await db.query("select * from quant_members");
      await db.exec("reset role");
    },
  );

  await t.test("only verified university accounts can join", async () => {
    const join = (user, public_name = "Test Person") =>
      call(user, "quant_join", { public_name });
    for (const email of [
      "x@gmail.com",
      "x@evil-dau.ac.in",
      "x@dau.ac.in.example.com",
      "x@mail.dau.ac.in",
      "x@dau.ac.in@example.com",
    ])
      assert.match(
        (await join(await person(email))).error,
        /dau\.ac\.in/,
        email,
      );
    assert.match(
      (await join(await person("late@dau.ac.in", null, false))).error,
      /verified/,
    );
    assert.match(
      (await join({ ...asha, email: "other@dau.ac.in" })).error,
      /verified/,
    );
    for (const name of [
      "A",
      "202501234",
      "Asha 12",
      "<b>Asha</b>",
      "x".repeat(41),
      "a@b",
      "",
    ])
      assert.ok((await join(asha, name)).error, name);
    assert.deepEqual(await join(asha, "  Asha   Fixture "), { ok: true });
    await join(bala, "Bala Fixture");
    await join(chitra, "Chitra Fixture");
    assert.equal((await call(asha, "quant_me")).name, "Asha Fixture");
    assert.equal(
      (await db.query("select count(*)::int n from quant_members")).rows[0].n,
      3,
    );
  });

  await t.test("incomplete rounds cannot be published", async () => {
    const save = (doc) => call(admin, "quant_save", { doc });
    const q = weekly().questions;
    for (const [doc, why] of [
      [weekly({ questions: [] }), /Add a question/],
      [
        weekly({ questions: Array.from({ length: 13 }, () => q[0]) }),
        /up to 12/,
      ],
      [weekly({ closes_at: hours(-2) }), /close after/],
      [weekly({ kind: "final", code: " " }), /room code/],
      [
        weekly({ questions: [{ ...q[0], answer: "about 3" }, q[1], q[2]] }),
        /Question 1 needs a number/,
      ],
      [
        weekly({ questions: [q[0], { ...q[1], answer: [5] }, q[2]] }),
        /Question 2 needs its correct/,
      ],
      [
        weekly({ questions: [q[0], q[1], { ...q[2], answer: [0, 1] }] }),
        /Question 3 needs its correct/,
      ],
      [
        weekly({ questions: [q[0], q[1], { ...q[2], solution_md: " " }] }),
        /Question 3 needs a written/,
      ],
      [weekly({ questions: [{ ...q[0], points: 21 }, q[1], q[2]] }), /fives/],
      [
        weekly({
          questions: [
            {
              ...q[0],
              statement_md: "{{n}} and {{k}}",
              variants: [{ values: { n: "1" }, answer: "1" }],
            },
            q[1],
            q[2],
          ],
        }),
        /does not set/,
      ],
      [weekly({ slug: "coding" }), /Check the title/],
    ])
      assert.match((await save(doc)).error, why);
    assert.deepEqual((await call(null, "quant_home")).rounds, []);
  });

  const { id } = await call(admin, "quant_save", { doc: weekly() });
  const round = async (user, slug = "test-week-1") =>
    call(user, "quant_round", { round_slug: slug });
  const enter = (user, slug = "test-week-1", room_code = null) =>
    call(user, "quant_enter", { round_slug: slug, room_code });
  const submit = (user, question, given, sure = null) =>
    call(user, "quant_submit", { question, given, sure });
  const stored = async () =>
    (await call(admin, "quant_admin")).rounds.find((r) => r.id === id);
  let ids;

  await t.test("nothing leaks before or during a round", async () => {
    await shift("test-week-1", 1, 2);
    const home = await call(null, "quant_home");
    assert.equal(home.rounds[0].questions[0].title, null);
    assert.match((await enter(asha)).error, /not opened/);
    assert.equal((await round(asha)).questions, null);
    await shift("test-week-1", -1, 1);
    assert.equal((await round(null)).questions, null);
    assert.equal((await round(asha)).questions, null);
    assert.match(
      (await submit(asha, (await stored()).questions[0].id, "1/6")).error,
      /Open the round/,
    );
    assert.deepEqual(await enter(asha), { ok: true });
    const open = await round(asha);
    ids = open.questions.map((q) => q.id);
    assert.ok(
      open.questions.every((q) => q.answer === null && q.solution === null),
    );
    for (const text of [
      JSON.stringify(open),
      JSON.stringify(await call(null, "quant_home")),
    ])
      for (const secret of ["1/6", "36 outcomes", "asha@", asha.id])
        assert.ok(!text.includes(secret), secret);
  });

  await t.test(
    "attempts are limited, and only a readable new answer uses one",
    async () => {
      assert.match(
        (await submit(asha, ids[0], "one sixth")).error,
        /number or fraction/,
      );
      assert.deepEqual(await submit(asha, ids[0], "0.2", 60), {
        correct: false,
        left: 2,
        earned: 0,
      });
      assert.match(
        (await submit(asha, ids[0], "1/5")).error,
        /No attempt used/,
      );
      assert.deepEqual(await submit(asha, ids[0], "0.1667"), {
        correct: true,
        left: 1,
        earned: 16,
      });
      assert.match((await submit(asha, ids[0], "1/6")).error, /already solved/);
      for (const bad of [[], [0, 1], [7], "1", { a: 1 }, null, [1.5]])
        assert.ok((await submit(asha, ids[2], bad)).error, JSON.stringify(bad));
      assert.deepEqual(await submit(asha, ids[2], [0]), {
        correct: false,
        left: 0,
        earned: 0,
      });
      assert.match((await submit(asha, ids[2], [1])).error, /No attempts left/);
      assert.deepEqual(await submit(asha, ids[1], [2, 1]), {
        correct: true,
        left: 1,
        earned: 30,
      });
      await enter(bala);
      // A burst of simultaneous guesses cannot exceed the limit.
      const burst = await Promise.all(
        ["1", "2", "3", "4", "5"].map((v) => submit(bala, ids[0], v)),
      );
      assert.equal(burst.filter((r) => r.correct === false).length, 3);
      assert.equal((await round(bala)).questions[1].mine.length, 0);
    },
  );

  await t.test("answer keepers play unranked", async () => {
    await call(admin, "quant_join", { public_name: "Setter Fixture" });
    await enter(admin);
    assert.equal((await submit(admin, ids[0], "1/6")).earned, 20);
    // Nobody can follow another player's score while the round is open.
    const live = await call(null, "quant_home");
    assert.deepEqual(live.players, {});
    assert.ok(live.rounds.every((r) => !r.scores.length));
    const names = async () => {
      await db.query(
        "update quant_rounds set closes_at=now()-interval '1 second' where id=$1",
        [id],
      );
      const { players } = await call(null, "quant_home");
      await db.query(
        "update quant_rounds set closes_at=now()+interval '1 hour' where id=$1",
        [id],
      );
      return Object.values(players).sort();
    };
    assert.deepEqual(await names(), ["Asha Fixture", "Bala Fixture"]);
    assert.equal((await call(admin, "quant_me")).rounds[0].points, 20);
    // Losing the role later does not turn that round into a ranked one.
    await db.query("delete from admin_users where email=$1", [admin.email]);
    assert.deepEqual(await names(), ["Asha Fixture", "Bala Fixture"]);
    await db.query(
      "insert into admin_users(email,full_name,role) values($1,'Lead','super_admin')",
      [admin.email],
    );
  });

  await t.test(
    "an opened round is protected and a corrected answer regrades it",
    async () => {
      const doc = await stored();
      assert.match(
        (await call(admin, "quant_remove", { target: id })).error,
        /Unpublish/,
      );
      assert.match(
        (
          await call(admin, "quant_save", {
            doc: {
              ...doc,
              questions: doc.questions.slice(0, 2),
              published: false,
            },
          })
        ).error,
        /not remove/,
      );
      const edit = (n, change) => ({
        ...doc,
        questions: doc.questions.map((q, i) =>
          i === n ? { ...q, ...change } : q,
        ),
      });
      assert.match(
        (
          await call(admin, "quant_save", {
            doc: edit(2, { options: ["1", "2", "3"] }),
          })
        ).error,
        /not its type/,
      );
      const result = await call(admin, "quant_save", {
        doc: edit(2, { answer: [0] }),
      });
      assert.equal(result.regraded, 1);
      assert.equal((await call(asha, "quant_me")).rounds[0].points, 96);
      await call(admin, "quant_save", { doc });
      assert.equal((await call(asha, "quant_me")).rounds[0].points, 46);
      assert.ok(
        (await call(admin, "quant_save", { doc: edit(0, { points: 0 }) })).id,
      );
      assert.equal((await call(asha, "quant_me")).rounds[0].points, 30);
      await call(admin, "quant_save", { doc });
    },
  );

  await t.test(
    "closing releases answers, solutions and statistics",
    async () => {
      assert.deepEqual((await call(asha, "quant_me")).calibration, []);
      await shift("test-week-1", -3, -1);
      assert.match((await submit(bala, ids[1], [1, 2])).error, /closed/);
      assert.match((await enter(chitra)).error, /closed/);
      const after = await round(null);
      assert.equal(after.questions[0].answer, "1/6");
      assert.match(after.questions[0].solution, /36/);
      assert.deepEqual(after.questions[0].mine, []);
      const [r] = (await call(null, "quant_home")).rounds;
      assert.deepEqual([r.questions[0].tried, r.questions[0].solved], [2, 1]);
      assert.deepEqual(r.scores.map((s) => s.points).sort(), [0, 46]);
      assert.deepEqual((await call(asha, "quant_me")).calibration, [
        { said: 60, right: 0, total: 1 },
      ]);
      await db.query(
        "update quant_rounds set published=false where slug='test-week-1'",
      );
      assert.equal(await round(asha), null);
      await db.query(
        "update quant_rounds set published=true where slug='test-week-1'",
      );
    },
  );

  await t.test(
    "personal versions grade fairly and flag a borrowed answer",
    async () => {
      const doc = weekly({ slug: "test-week-2" });
      doc.questions[0] = {
        ...doc.questions[0],
        statement_md:
          "Toss {{n}} fair coins. $P(\\text{all heads})$ for $2^{{{n}}}$?",
        solution_md: "$1/2^{{{n}}}$",
        variants: [2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({
          values: { n: String(n) },
          answer: "1/" + 2 ** n,
        })),
        tolerance: 0,
      };
      const saved = await call(admin, "quant_save", { doc });
      assert.ok(saved.id, saved.error);
      const seen = {};
      for (const user of [asha, bala, chitra]) {
        await enter(user, "test-week-2");
        const [q] = (await round(user, "test-week-2")).questions;
        assert.ok(q.personal && !q.statement.includes("{{n}}"));
        seen[user.email] = {
          id: q.id,
          n: Number(q.statement.match(/Toss (\d)/)[1]),
        };
        assert.ok(q.statement.includes("2^{" + seen[user.email].n + "}"));
        assert.equal(
          (await round(user, "test-week-2")).questions[0].statement,
          q.statement,
        );
      }
      const mine = seen[asha.email],
        other = mine.n === 2 ? 3 : 2;
      assert.equal(
        (await submit(asha, mine.id, "1/" + 2 ** other)).correct,
        false,
      );
      assert.equal((await submit(asha, mine.id, "0.99")).correct, false);
      assert.equal(
        (await submit(asha, mine.id, "1/" + 2 ** mine.n)).earned,
        12,
      );
      const report = await call(admin, "quant_report", { target: saved.id });
      assert.deepEqual(
        report[0].attempts.map((a) => a.echo),
        [true, false, false],
      );
      assert.equal(report[0].email, asha.email);
    },
  );

  await t.test(
    "a final needs the room code and one exists per season",
    async () => {
      const doc = weekly({ slug: "test-final", kind: "final", code: "Sigma7" });
      assert.ok((await call(admin, "quant_save", { doc })).id);
      assert.match(
        (
          await call(admin, "quant_save", {
            doc: { ...doc, slug: "test-final-2", season: "FIXTURE season" },
          })
        ).error,
        /already has a final/,
      );
      assert.match((await enter(asha, "test-final")).error, /room code/);
      assert.deepEqual(await enter(asha, "test-final", " sigma7 "), {
        ok: true,
      });
      for (let i = 0; i < 8; i++)
        assert.match(
          (await enter(bala, "test-final", "wrong")).error,
          /not right/,
        );
      assert.match(
        (await enter(bala, "test-final", "Sigma7")).error,
        /Too many/,
      );
      for (const text of [
        await round(asha, "test-final"),
        await call(null, "quant_home"),
      ])
        assert.ok(!JSON.stringify(text).includes("Sigma7"));
    },
  );

  await t.test(
    "moderation hides a player everywhere and is recorded",
    async () => {
      const { players } = await call(admin, "quant_admin");
      const target = players.find((p) => p.email === asha.email).id;
      await call(admin, "quant_moderate", {
        target,
        public_name: "Asha Fixture",
        conceal: true,
      });
      assert.ok(
        !JSON.stringify(await call(null, "quant_home")).includes("Asha"),
      );
      assert.ok(
        (
          await call(admin, "quant_moderate", {
            target,
            public_name: "4",
            conceal: false,
          })
        ).error,
      );
      const log = await as(
        admin,
        "select label from club_activity() where entity='quant_league'",
      );
      assert.ok(
        log.some((l) => /Asha Fixture hidden/.test(l.label)) &&
          log.some((l) => /Regraded/.test(l.label)),
      );
    },
  );

  await t.test("questions can be added until a round closes", async () => {
    const slug = "test-growing";
    const save = (doc) => call(admin, "quant_save", { doc });
    const base = weekly().questions;
    const made = await save(
      weekly({ slug, season: "Growing season", questions: [base[0]] }),
    );
    assert.ok(made.id, made.error);
    const saved = async () =>
      (await call(admin, "quant_admin")).rounds.find((r) => r.id === made.id);
    const read = async () => (await round(asha, slug)).questions;
    await enter(asha, slug);
    const [first] = await read();
    await submit(asha, first.id, "1/6");
    // A new question joins without touching the answer already given.
    const doc = await saved();
    const more = await save({ ...doc, questions: [...doc.questions, base[2]] });
    assert.ok(more.id, more.error);
    let now = await read();
    assert.deepEqual(
      now.map((q) => [q.title, q.mine.length]),
      [
        ["Two dice", 1],
        ["One choice", 0],
      ],
    );
    assert.equal(now[0].id, first.id);
    assert.equal((await submit(asha, now[1].id, [1])).earned, 50);
    // Swapping a seen question for a new one is still a removal.
    const grown = await saved();
    assert.match(
      (await save({ ...grown, questions: [grown.questions[0], base[1]] }))
        .error,
      /not remove/,
    );
    assert.match(
      (
        await save({
          ...grown,
          questions: [...grown.questions, { ...base[1], solution_md: "" }],
        })
      ).error,
      /Question 3 needs a written/,
    );
    assert.equal((await read()).length, 2);
    // Moving the closing time in the same save does not get around the rule.
    await shift(slug, -3, -1);
    const closed = await saved();
    assert.match(
      (
        await save({
          ...closed,
          closes_at: hours(5),
          questions: [...closed.questions, base[1]],
        })
      ).error,
      /has closed/,
    );
    assert.ok((await save({ ...closed, title: "Renamed" })).id);
    assert.equal(
      (await call(asha, "quant_save", { doc: grown }).catch((e) => e)).code,
      "42501",
    );
  });

  await t.test("closed questions join the problem bank", async () => {
    const visitor = {
      rpc: async (name, args) => ({ data: await call(null, name, args) }),
    };
    const slug = "test-bank";
    const [first, second, third] = weekly().questions;
    const save = (extra) =>
      call(admin, "quant_save", {
        doc: weekly({
          slug,
          title: "Bank round",
          season: "Bank season",
          questions: [
            {
              ...first,
              topic: "Expected value",
              statement_md: "Roll {{n}} dice.",
              variants: [
                { values: { n: "2" }, answer: "1/6" },
                { values: { n: "3" }, answer: "1/9" },
              ],
            },
            second,
            { ...third, points: 0 },
          ],
          ...extra,
        }),
      });
    const { id } = await save();
    const mine = async () =>
      (await closedQuestions(visitor)).filter((q) => q.round.slug === slug);
    assert.deepEqual(await mine(), [], "an open round stays out");
    await shift(slug, -3, -1);
    const bank = await mine();
    assert.deepEqual(
      bank.map((q) => [q.slug, q.topic, q.difficulty, q.quick_answer]),
      [
        ["league-test-bank-1", "expected_value", "easy", "1/6"],
        ["league-test-bank-2", "probability", "medium", null],
      ],
    );
    assert.equal(bank[0].statement_md, "Roll 2 dice.");
    assert.match(bank[1].statement_md, /\*\*A\.\*\* 1[\s\S]*\*\*C\.\*\* 4/);
    assert.match(bank[1].solution_md, /^\*\*Answer: B, C\*\*/);
    await db.query("update quant_rounds set published=false where id=$1", [id]);
    assert.deepEqual(await mine(), [], "an unpublished round leaves");
    const missing = { rpc: async () => ({ error: { code: "PGRST202" } }) };
    assert.deepEqual(await closedQuestions(missing), []);
  });
});
