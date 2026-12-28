// The whole League in a browser: the built site, the real SQL and fictional students.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { leagueSite } from "./fixture-site.mjs";
import catalog from "../src/data/catalog.json" with { type: "json" };
import { hours, weekly } from "./club-db.mjs";

test(
  "Students and coordinators run a League from import to final",
  { timeout: 300000 },
  async (t) => {
    const cleanup = [];
    t.after(async () => {
      for (const f of cleanup.reverse()) await f();
    });
    const site = await leagueSite((f) => cleanup.push(f));
    const coordinator = await site.person(
      "setter@dau.ac.in",
      "super_admin",
      "Fixture Setter",
    );
    const asha = await site.person(
      "000000001@dau.ac.in",
      undefined,
      "000000001 Asha Test",
    );
    const bina = await site.person(
      "000000002@dau.ac.in",
      undefined,
      "Bina Test",
    );
    const outsider = await site.person(
      "someone@example.test",
      undefined,
      "Outside Person",
    );
    const browser = await chromium.launch({
      channel: process.env.PLAYWRIGHT_CHANNEL || "chrome",
    });
    cleanup.push(() => browser.close());
    const errors = [];
    async function open(who, options = {}) {
      const context = await browser.newContext({
        baseURL: site.base,
        viewport: { width: 1280, height: 900 },
        reducedMotion: "reduce",
        ...options,
      });
      if (who) await context.addCookies([who.cookie]);
      const page = await context.newPage();
      page.setDefaultTimeout(12000);
      page.on("pageerror", (e) => errors.push(e.message));
      page.on(
        "console",
        (m) =>
          m.type() === "error" &&
          !/status of 404/.test(m.text()) &&
          errors.push(m.text()),
      );
      return page;
    }
    async function accessible(page, name) {
      for (const theme of ["dark", "light"]) {
        await page.evaluate(
          (v) => (document.documentElement.dataset.theme = v),
          theme,
        );
        const { violations } = await new AxeBuilder({ page }).analyze();
        assert.deepEqual(
          violations.map((v) => v.id + ": " + v.nodes[0].target),
          [],
          name + " " + theme,
        );
      }
      const size = page.viewportSize();
      for (const width of [320, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        assert.equal(
          await page.evaluate(
            () =>
              document.documentElement.scrollWidth -
              document.documentElement.clientWidth,
          ),
          0,
          name + " overflows at " + width,
        );
      }
      await page.setViewportSize(size);
    }
    // Each step builds on the last, so stop at the first one that breaks.
    let broken = false;
    const step = (name, run) =>
      t.test(name, { skip: broken }, async () => {
        try {
          await run();
        } catch (e) {
          broken = true;
          throw e;
        }
      });
    const visitor = await open();
    const admin = await open(coordinator);
    const student = await open(asha);

    await step("an empty League invites visitors to sign in", async () => {
      await visitor.goto("/league");
      await visitor
        .getByRole("heading", {
          name: "The first round hasn’t been announced yet",
        })
        .waitFor();
      await visitor
        .getByRole("button", { name: "Sign in with DAU Google" })
        .waitFor();
      await accessible(visitor, "Empty League");
      await visitor.goto("/league?view=overall");
      // The coding board is hidden by default, so older links open the League.
      await visitor.waitForURL("**/league");
      assert.equal(
        await visitor.getByRole("link", { name: /coding board/ }).count(),
        0,
      );
      assert.equal((await visitor.goto("/league/no-such-round")).status(), 404);
    });
    await step(
      "sign-in accepts students and turns other accounts away",
      async () => {
        const enter = async (who) => {
          const page = await open();
          await page.context().addCookies([
            {
              name: "sb-127-auth-token-code-verifier",
              value:
                "base64-" +
                Buffer.from(JSON.stringify("fixture-verifier")).toString(
                  "base64url",
                ),
              url: site.base,
            },
          ]);
          await page.goto("/league/callback?code=" + who.id);
          return page;
        };
        const page = await enter(bina);
        await page.getByLabel("Name on the leaderboard").waitFor();
        assert.equal(new URL(page.url()).search, "");
        const other = await enter(outsider);
        await other
          .getByText("Sign in with your @dau.ac.in account.")
          .waitFor();
        assert.ok(
          !(await other.context().cookies()).some(
            (c) => /auth-token/.test(c.name) && c.value,
          ),
        );
        await other.goto("/league/callback?code=wrong");
        await other.getByText("Sign-in didn’t finish. Try again.").waitFor();
        await page.context().close();
        await other.context().close();
      },
    );
    await step("a student chooses a public name", async () => {
      await student.goto("/league");
      const name = student.getByLabel("Name on the leaderboard");
      assert.equal(await name.inputValue(), "Asha Test");
      await student.getByRole("button", { name: "Save name" }).click();
      await student.getByText("Playing as").waitFor();
      await site.call(bina, "quant_join", { public_name: "Bina Test" });
    });
    await step(
      "a coordinator imports drafts, edits one and publishes it",
      async () => {
        await admin.goto("/admin/league");
        await admin.getByText("Import questions from a file").click();
        const rounds = [1, 2].map((n) => ({
          title: "Imported " + n,
          questions: weekly().questions,
        }));
        rounds[0].questions = structuredClone(rounds[0].questions);
        Object.assign(rounds[0].questions[0], {
          statement_md: "A die is rolled {{n}} times. Find $P(\\text{a six})$.",
          variants: [
            { values: { n: "1" }, answer: "1/6" },
            { values: { n: "2" }, answer: "11/36" },
          ],
        });
        const file = (body) => ({
          name: "q.json",
          mimeType: "application/json",
          buffer: Buffer.from(body),
        });
        await admin.getByLabel("Question file").setInputFiles(file("{"));
        await admin.locator("[name=season]").fill("Fixture season");
        await admin.getByRole("button", { name: "Import as drafts" }).click();
        await admin.getByText("This file is not valid JSON.").waitFor();
        await admin
          .getByLabel("Question file")
          .setInputFiles(file(JSON.stringify({ rounds })));
        await admin.locator("[name=season]").fill("Fixture season");
        await admin.getByRole("button", { name: "Import as drafts" }).click();
        await admin.getByText(/2 drafts added/).waitFor();
        assert.deepEqual((await site.call(null, "quant_home")).rounds, []);
        const item = admin
          .locator(".lq-item")
          .filter({ hasText: "Imported 1" });
        await item.getByRole("button", { name: /^Edit/ }).click();
        await admin.getByLabel("Round title").fill("Opening round");
        await admin.locator("#question-1 > summary").click();
        await admin
          .getByRole("button", { name: "Preview question" })
          .first()
          .click();
        await admin.locator(".live-preview .katex").first().waitFor();
        assert.match(
          await admin.locator(".live-preview").innerText(),
          /rolled 1 times/,
        );
        const ist = (h) =>
          new Date(Date.now() + h * 3600000 + 19800000)
            .toISOString()
            .slice(0, 16);
        await admin.getByLabel("Opens (IST)").fill(ist(-1));
        await admin.getByLabel("Closes (IST)").fill(ist(-2));
        const publish = admin.getByRole("button", { name: "Publish round" });
        await publish.click();
        await admin
          .getByText(
            "The round must close after it opens, then you can publish.",
          )
          .waitFor();
        await admin.getByLabel("Closes (IST)").fill(ist(5));
        await accessible(admin, "Round editor");
        await publish.click();
        await admin.getByText("“Opening round” is published.").waitFor();
        await admin
          .locator(".lq-item")
          .filter({ hasText: "Opening round" })
          .getByText("Open", { exact: true })
          .waitFor();
      },
    );
    const path = "/league/fixture-season-imported-1";
    await step("visitors see the round but no question", async () => {
      await visitor.goto(path);
      await visitor
        .getByRole("heading", { name: "Sign in to see the questions" })
        .waitFor();
      assert.doesNotMatch(
        await visitor.content(),
        /Two dice|is rolled|Six of 36/,
      );
      const page = await open(outsider);
      await page.goto(path);
      await page
        .getByRole("heading", { name: "Sign in to see the questions" })
        .waitFor();
      await page.context().close();
    });
    await step("a student plays the round with the keyboard", async () => {
      await student.goto("/league");
      await student.getByRole("button", { name: "Open the questions" }).click();
      const answer = student.getByLabel("Your answer");
      await answer.waitFor();
      assert.doesNotMatch(await student.content(), /Six of 36|"answer":"1\/6"/);
      await accessible(student, "Open question");
      await answer.focus();
      await student.keyboard.type("0.9");
      await student.keyboard.press("Tab");
      await student.keyboard.press("Space");
      await student.keyboard.press("Enter");
      await student.getByText("Not quite. 2 attempts left.").waitFor();
      const rolls = (await student.locator(".statement").innerText()).match(
        /rolled (\d)/,
      )[1];
      await answer.fill(rolls === "1" ? "1/6" : "11/36");
      await answer.press("Enter");
      await student.getByText("Solved on attempt 2").waitFor();
      await student.getByRole("button", { name: /Next question/ }).click();
      assert.equal(
        await student.evaluate(() => document.activeElement.textContent),
        "Pick every one",
      );
      await student.getByRole("checkbox", { name: "2" }).press("Space");
      await student.getByRole("checkbox", { name: "4" }).press("Space");
      await student
        .getByRole("button", { name: "Submit answer" })
        .press("Enter");
      await student.getByText("Solved on attempt 1").waitFor();
      await student.getByRole("button", { name: /Next question/ }).click();
      await student.getByRole("button", { name: "Submit answer" }).click();
      await student.getByText("Enter an answer first.").waitFor();
      await student
        .getByRole("radio", { name: "3", exact: true })
        .press("Space");
      await student.getByRole("button", { name: "Submit answer" }).click();
      await student.getByText("This is your last attempt.").waitFor();
      await student.getByRole("button", { name: "Keep thinking" }).click();
      await student.getByRole("button", { name: "Submit answer" }).click();
      await student.getByRole("button", { name: "Yes, submit A" }).click();
      await student.getByRole("heading", { name: "46 of 100" }).waitFor();
      await accessible(student, "Finished round");
      await student
        .context()
        .grantPermissions(["clipboard-read", "clipboard-write"]);
      await student
        .getByRole("button", { name: "Copy result to share" })
        .click();
      await student.getByText("Copied. It leaves out your answers.").waitFor();
      const copied = await student.evaluate(() =>
        navigator.clipboard.readText(),
      );
      assert.match(
        copied.replaceAll("\r", ""),
        /^Opening round, 46 of 100\nQ1: solved on try 2\nQ2: solved on try 1\nQ3: not solved\nhttp/,
      );
    });
    await step("a phone can answer by touch", async () => {
      const phone = await open(bina, {
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
      });
      await phone.goto(path);
      await phone.getByRole("button", { name: "Open the questions" }).tap();
      await phone.getByRole("button", { name: /One choice/ }).tap();
      await phone.locator(".lg-options label").nth(1).tap();
      await phone.getByRole("button", { name: "Submit answer" }).tap();
      await phone.getByRole("button", { name: "Yes, submit B" }).tap();
      await phone.locator(".lg-settled").getByText("50 points").waitFor();
      await phone.context().close();
    });
    await step(
      "results reach the coordinator with a safe download",
      async () => {
        await admin.goto("/admin/league");
        await admin.getByText("Results · 2 entered").click();
        await admin
          .locator(".lq-result")
          .filter({ hasText: "Asha Test" })
          .getByText("46")
          .waitFor();
        const [file] = await Promise.all([
          admin.waitForEvent("download"),
          admin.getByRole("button", { name: "Download CSV" }).click(),
        ]);
        const csv = await readFile(await file.path(), "utf8");
        assert.match(csv, /"Asha Test","000000001@dau.ac.in","yes","46"/);
        await admin.getByText(/^Players ·/).click();
        await accessible(admin, "League admin");
        const player = admin
          .locator(".lq-player")
          .filter({ hasText: "000000002" });
        await player.locator("[name=name]").fill("Bina Renamed");
        await player.getByRole("button", { name: "Save player" }).click();
        await admin.getByText("Player saved.").waitFor();
      },
    );
    await step("a question can be added while students play", async () => {
      await visitor.goto("/problems");
      assert.doesNotMatch(await visitor.content(), /Two dice|Pick every one/);
      await student.goto("/league");
      await student
        .getByText("You’ve answered every question so far")
        .waitFor();
      await admin.goto("/admin/league");
      const edit = admin
        .locator(".lq-item")
        .filter({ hasText: "Opening round" })
        .getByRole("button", { name: /^Edit/ });
      await edit.click();
      assert.equal(
        await admin.getByRole("button", { name: "Remove last" }).count(),
        0,
      );
      await admin.getByRole("button", { name: "Add question" }).click();
      await admin.getByRole("button", { name: "Remove last" }).waitFor();
      const added = admin.locator(".lq-question").nth(3);
      await added.getByLabel("Title").fill("Added later");
      await added.getByLabel("Points").fill("10");
      await added.getByLabel("Question text").fill("What is $2+2$?");
      await added.getByLabel("Answer", { exact: true }).fill("4");
      await added.getByLabel("Solution").fill("Count on two.");
      admin.once("dialog", (d) => d.accept());
      await admin.getByRole("button", { name: "Save changes" }).click();
      await admin.getByText("“Opening round” is updated.").waitFor();
      await student.reload();
      await student.getByText("1 question left to answer").waitFor();
      await accessible(student, "Round with an added question");
      await student.getByRole("link", { name: "Continue the round" }).click();
      await student.getByRole("heading", { name: "Added later" }).waitFor();
      await student.getByText("of 110").waitFor();
    });
    await step(
      "closing the round opens standings and solutions to everyone",
      async () => {
        await site.db.query(
          "update quant_rounds set opens_at=now()-interval '2 days',closes_at=now()-interval '1 minute' where title='Opening round'",
        );
        await visitor.goto("/league");
        const rows = visitor.locator(".lg-table tbody tr");
        await rows.first().waitFor();
        assert.match(await rows.first().innerText(), /Bina Renamed[\s\S]*50/);
        assert.match(await rows.nth(1).innerText(), /Asha Test[\s\S]*46/);
        // Only the club's own contact address may appear.
        assert.deepEqual(
          [
            ...new Set(
              (await visitor.content()).match(
                /[\w.+-]+@(dau\.ac\.in|example\.test)|0000000\d+/g,
              ),
            ),
          ],
          [catalog.settings.social_links.email],
        );
        await accessible(visitor, "Season");
        await visitor.getByRole("link", { name: /Opening round/ }).click();
        await visitor.getByText("Answer and solution").click();
        await visitor.getByText("Six of 36 outcomes.").waitFor();
        await visitor
          .getByRole("heading", { name: "How the round went" })
          .waitFor();
        await accessible(visitor, "Closed round");
        await student.goto("/league");
        await student.getByRole("heading", { name: "Your season" }).waitFor();
        await student.getByText("Brier score").waitFor();
        await accessible(student, "Own season");
      },
    );
    await step("closed questions join the problem bank", async () => {
      await admin.goto("/admin/league");
      await admin
        .locator(".lq-item")
        .filter({ hasText: "Opening round" })
        .getByRole("button", { name: /^Edit/ })
        .click();
      await admin.getByText("It has closed, so put new questions").waitFor();
      assert.equal(
        await admin.getByRole("button", { name: "Add question" }).count(),
        0,
      );
      admin.once("dialog", (d) => d.accept());
      await admin.getByRole("button", { name: "Save changes" }).click();
      await admin.getByText("“Opening round” is updated.").waitFor();
      await visitor.goto("/problems");
      await visitor.getByText("4 of 4 results").waitFor();
      await accessible(visitor, "Problem bank with League questions");
      await visitor
        .getByRole("link", { name: /Two dice/ })
        .last()
        .click();
      await visitor.getByRole("heading", { name: "Two dice" }).waitFor();
      await visitor.getByLabel("Your answer").fill("0.1667");
      await visitor.getByRole("button", { name: "Check" }).click();
      await visitor.getByText("Correct!").waitFor();
      await accessible(visitor, "League question in the bank");
      await visitor.getByRole("link", { name: "Opening round" }).click();
      await visitor
        .getByRole("heading", { name: "How the round went" })
        .waitFor();
    });
    await step(
      "the final needs the room code and names a champion",
      async () => {
        const doc = weekly({
          slug: "final",
          kind: "final",
          title: "Season final",
          code: "OTTER7",
        });
        assert.ok((await site.call(coordinator, "quant_save", { doc })).id);
        await student.goto("/league");
        await student.getByText("Season final is open").waitFor();
        await student.getByLabel("Room code").fill("guess");
        await student.getByRole("button", { name: "Enter the final" }).click();
        await student.locator('.lg-live [role="alert"]').waitFor();
        await student.getByLabel("Room code").fill("otter7");
        await student.getByRole("button", { name: "Enter the final" }).click();
        await student.getByLabel("Your answer").fill("1/6");
        await student.getByRole("button", { name: "Submit answer" }).click();
        await student.getByText("Solved on attempt 1").waitFor();
        await site.db.query(
          "update quant_rounds set opens_at=$1,closes_at=$2 where slug='final'",
          [hours(-3), hours(-1)],
        );
        await visitor.goto("/league");
        await visitor
          .locator(".lg-champion h2")
          .getByText("Asha Test")
          .waitFor();
      },
    );
    await step(
      "the drill counts right answers and remembers a best",
      async () => {
        const page = await open();
        await page.clock.install();
        await page.goto("/league/drill");
        await accessible(page, "Drill");
        await page.getByRole("button", { name: "Start today’s set" }).click();
        const work = (text) => {
          const [, x, op, y] = text
            .trim()
            .match(/^(\d+)(²|% of| [+−×÷]) ?(\d*)$/);
          return {
            "²": x * x,
            "% of": (x * y) / 100,
            " +": +x + +y,
            " −": x - y,
            " ×": x * y,
            " ÷": x / y,
          }[op];
        };
        const sum = page.locator(".lg-sum");
        for (let i = 1; i <= 7; i++) {
          await page.clock.runFor(3000);
          await page.keyboard.type(String(work(await sum.innerText())));
          await page
            .locator(".lg-drill-top b")
            .first()
            .getByText(String(i), { exact: true })
            .waitFor();
        }
        await page.getByRole("button", { name: "Skip" }).click();
        await accessible(page, "Running drill");
        await page.clock.runFor(121000);
        await page.getByRole("heading", { name: "7 right" }).waitFor();
        for (const seconds of await page
          .locator(".lg-speeds b")
          .allInnerTexts())
          assert.ok(Number(seconds) >= 1.5 && Number(seconds) < 5, seconds);
        await accessible(page, "Drill result");
        await page.reload();
        await page.getByText("Your last drill. Best 7.").waitFor();
      },
    );
    assert.deepEqual(errors, []);
  },
);
