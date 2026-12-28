// Local-only integration harness. Both HTTP servers bind exclusively to ephemeral loopback ports.
import { createServer } from "node:http";
import { once } from "node:events";
import { spawn } from "node:child_process";
import {
  readFileSync,
  cpSync,
  mkdtempSync,
  realpathSync,
  rmSync,
} from "node:fs";
import { join, basename, dirname } from "node:path";
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import test from "node:test";

async function listen(server) {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return "http://127.0.0.1:" + server.address().port;
}
test(
  "Editor forms, previews, review and protected import against a local Supabase fixture",
  { timeout: 360000 },
  async (t) => {
    const { settings, team_members } = JSON.parse(
      readFileSync("src/data/catalog.json", "utf8"),
    );
    const user = {
      id: crypto.randomUUID(),
      email: "editor@example.test",
      email_confirmed_at: new Date().toISOString(),
    };
    const token = crypto.randomUUID();
    let role = "super_admin";
    const changes = [];
    const accesses = [];
    const db = {
      league_rounds: [],
      league_players: [],
      blog_posts: [],
      problems: [],
      resources: [],
      session_photos: [],
      site_settings: Object.entries(settings).map(([key, value_json]) => ({
        key,
        value_json,
      })),
      team_members,
      radar_items: [],
      sessions: [],
    };
    const upstream = createServer(async (req, res) => {
      const url = new URL(req.url, "http://localhost");
      const path = url.pathname;
      res.setHeader("Content-Type", "application/json");
      const send = (obj) => res.end(JSON.stringify(obj));
      if (path === "/auth/v1/user") return send(user);
      if (path === "/rest/v1/rpc/club_role") return send(role);
      if (path === "/rest/v1/rpc/club_activity") return send(changes);
      if (path === "/rest/v1/rpc/list_club_access") return send(accesses);
      if (path === "/rest/v1/rpc/is_club_admin") return send(true);
      if (path === "/rest/v1/rpc/reserve_league_call") return send(true);
      if (path === "/rest/v1/rpc/league_snapshot")
        return send(
          db.league_rounds
            .filter((r) => r.published)
            .map((r) => ({
              ...r,
              delayed: false,
              editorial: r.release_editorial ? r.editorial : null,
              entries: db.league_players
                .filter((p) => p.active && Object.hasOwn(r.results, p.id))
                .map((p) => ({ ...p, seconds: r.results[p.id] })),
            })),
        );
      const table = path.split("/").at(-1);
      const rows = db[table] ?? [];
      if (req.method === "HEAD") {
        res.setHeader(
          "Content-Range",
          "*/" +
            rows.filter((r) => r.status === "pending_review" || r.submitted)
              .length,
        );
        return res.end();
      }
      if (
        req.method === "GET" &&
        table === "league_rounds" &&
        url.searchParams.has("id")
      )
        return send(
          rows.find((r) => "eq." + r.id === url.searchParams.get("id")),
        );
      if (req.method === "GET")
        return send(
          rows
            .filter(
              (r) =>
                !url.searchParams.has("draft_owner") ||
                "eq." + r.draft_owner === url.searchParams.get("draft_owner"),
            )
            .filter(
              (r) => !url.searchParams.has("deadline_at") || r.deadline_at,
            ),
        );
      let raw = "";
      for await (const chunk of req) raw += chunk;
      const data = JSON.parse(raw || "{}");
      if (path === "/rest/v1/rpc/set_club_access") {
        accesses.push({
          email: data.target_email,
          full_name: data.target_name,
          role: data.target_role,
        });
        return send(null);
      }
      if (table === "league_rounds" && data.cf_entries) {
        data.results = {};
        for (const { handle, seconds } of data.cf_entries) {
          let p = db.league_players.find(
            (x) => x.handle.toLowerCase() === handle.toLowerCase(),
          );
          if (!p) {
            p = { handle, name: null, active: true, id: crypto.randomUUID() };
            db.league_players.push(p);
          }
          data.results[p.id] = seconds;
        }
        delete data.cf_entries;
      }
      if (req.method === "POST" && table === "league_rounds") {
        rows.unshift({
          ...data,
          id: crypto.randomUUID(),
          auto_sync: true,
          published: false,
          editorial: "",
          release_editorial: false,
          last_error: null,
        });
        return send(null);
      }
      if (req.method === "POST") {
        if (Array.isArray(data)) {
          const added = [];
          for (const candidate of data) {
            if (rows.some((r) => r.source_hash === candidate.source_hash))
              continue;
            const row = { ...candidate, id: crypto.randomUUID() };
            rows.push(row);
            added.push({ id: row.id });
          }
          return send(added);
        }
        rows.push(data);
        return send(data);
      }
      if (req.method === "PATCH") {
        const row = rows.find((r) =>
          ["id", "key"].some((k) => url.searchParams.get(k) === "eq." + r[k]),
        );
        if (row) return send(Object.assign(row, data));
      }
      res.writeHead(400);
      send({});
    });
    const endpoint = await listen(upstream);
    t.after(() => upstream.close());
    const probe = createServer();
    const base = await listen(probe);
    await new Promise((resolve) => probe.close(resolve));
    // Next can regenerate a prefetched public page after an editor save.
    // Give that process its own ISR files so fixtures never reach the real build.
    const root = realpathSync(process.cwd());
    const stage = mkdtempSync(join(root, ".next-editor-"));
    let server;
    t.after(async () => {
      if (server?.exitCode === null && !server.signalCode) {
        const exited = once(server, "exit");
        server.kill();
        await exited;
      }
      const target = realpathSync(stage);
      assert.equal(dirname(target), root);
      assert.match(basename(target), /^\.next-editor-[a-zA-Z0-9]+$/);
      rmSync(target, { recursive: true, maxRetries: 4, retryDelay: 250 });
    });
    cpSync(".next", join(stage, ".next"), {
      recursive: true,
      filter: (src) =>
        !["cache", "diagnostics", "types", "trace"].includes(basename(src)),
    });
    cpSync("public", join(stage, "public"), { recursive: true });
    server = spawn(
      process.execPath,
      [
        "--require",
        "./tests/league-fixture.cjs",
        "node_modules/next/dist/bin/next",
        "start",
        stage,
        "--hostname",
        "127.0.0.1",
        "--port",
        new URL(base).port,
      ],
      {
        stdio: "inherit",
        env: {
          ...process.env,
          NEXT_PUBLIC_SUPABASE_URL: endpoint,
          NEXT_PUBLIC_SUPABASE_ANON_KEY: "fixture",
          CF_API_KEY: "fixture",
          CF_API_SECRET: "fixture",
          SUPABASE_SERVICE_ROLE_KEY: "fixture",
          CRON_SECRET: token,
          CLOUDINARY_API_SECRET: "",
          MARKET_QUOTES_URL: "",
        },
      },
    );
    let ready = false;
    for (let i = 0; i < 360 && !ready; i++) {
      await new Promise((r) => setTimeout(r, 250));
      try {
        ready = (await fetch(base + "/api/health")).ok;
      } catch {}
    }
    assert.ok(ready, "Fixture server failed to start");
    const admin = await chromium.launch({
      channel: process.env.PLAYWRIGHT_CHANNEL || "chrome",
    });
    t.after(() => admin.close());
    const page = await admin.newPage({
      baseURL: base,
      viewport: { width: 1280, height: 900 },
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(60000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const session = {
      access_token: "fixture",
      refresh_token: "fixture",
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      token_type: "bearer",
      user,
    };
    await page.context().addCookies([
      {
        name: "sb-127-auth-token",
        value:
          "base64-" +
          Buffer.from(JSON.stringify(session)).toString("base64url"),
        url: base,
      },
    ]);
    const submit = (items) =>
      fetch(base + "/api/cron/ingest-radar", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
        body: JSON.stringify({ items }),
      });
    assert.equal((await submit([{}])).status, 400);
    const item = {
      title: "Local review",
      official_url: "https://example.test/opening",
      category: "internship",
      source_name: "fixture",
      organizer: "Test",
      eligibility: "Students",
      status: "active",
    };
    assert.deepEqual(await (await submit([item])).json(), {
      inserted: 1,
      skipped_duplicates: 0,
    });
    assert.equal(db.radar_items[0].status, "pending_review");
    assert.deepEqual(
      await (
        await submit([
          { ...item, official_url: item.official_url + "?utm_source=test" },
        ])
      ).json(),
      { inserted: 0, skipped_duplicates: 1 },
    );
    await page.goto("/admin");
    await page.getByRole("heading", { name: /Needs review/ }).waitFor();
    await page.getByRole("link", { name: /Radar · 1/ }).waitFor();
    if (process.env.EDITOR_SCREENSHOTS) {
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.screenshot({
        path: "docs/screenshots/admin-overview.jpg",
        fullPage: true,
      });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.screenshot({
        path: "docs/screenshots/admin-phone.jpg",
        fullPage: true,
      });
      await page.setViewportSize({ width: 1280, height: 900 });
    }
    await page.getByRole("link", { name: "Quant League", exact: true }).click();
    assert.equal(await page.getByText(/Register players/).count(), 0);
    for (const [id, title] of [
      [123456, "A random walk"],
      [123457, "Expected waiting time"],
    ]) {
      await page.goto("/admin/league");
      const section = page
        .locator("details")
        .filter({ has: page.locator("input[name=url]") })
        .first();
      if (!(await section.locator("input[name=url]").isVisible()))
        await section.locator("summary").click();
      await section
        .getByLabel("Codeforces contest URL")
        .fill("https://codeforces.com/group/testgroup/contest/" + id);
      await section.getByLabel("Season").fill("Test season");
      await section.getByRole("button", { name: "Import draft" }).click();
      const round = page.locator("details").filter({ hasText: title }).first();
      await round.locator("summary").first().click();
      assert.equal(db.league_rounds[0].published, false);
      await round.getByLabel("Publish round").check();
      await round
        .locator("textarea[name=editorial]")
        .fill("Fixture solution for $x^2$.");
      await round.getByLabel("Release editorial").check();
      await round.getByRole("button", { name: "Save round" }).click();
      await round.getByText("Published.", { exact: true }).waitFor();
      await round.getByRole("button", { name: "Sync now" }).click();
      await round.getByText("Synced 5 official entries.").waitFor();
      assert.equal(db.league_players.length, 5);
    }
    await page.getByText(/Players · 5 active/).click();
    const alpha = page
      .locator("details")
      .filter({ hasText: "TestAlpha · Active" })
      .last();
    await alpha.locator("summary").first().click();
    await alpha.getByLabel("Display name").fill("Test Player A");
    await alpha.getByRole("button", { name: "Save player" }).click();
    await alpha.getByText("Saved.", { exact: true }).waitFor();
    const other = page
      .locator("details")
      .filter({ hasText: "Other · Active" })
      .last();
    await other.locator("summary").first().click();
    await other.getByLabel("Eligible for public standings").uncheck();
    await other.getByRole("button", { name: "Save player" }).click();
    await page.getByText(/Other · Hidden/).waitFor();
    db.league_rounds[0].synced_at = null;
    db.league_rounds[0].attempted_at = null;
    const cron = await fetch(base + "/api/cron/sync-league", {
      method: "POST",
      headers: { Authorization: "Bearer " + token },
    });
    assert.equal(cron.status, 200);
    assert.equal((await cron.json()).updated, 1);
    assert.equal(db.league_players.length, 6);
    assert.equal(
      db.league_players.find((p) => p.handle === "Other").active,
      false,
    );
    if (process.env.EDITOR_SCREENSHOTS || process.env.LEAGUE_SCREENSHOTS)
      await page.screenshot({
        path: "docs/screenshots/league-admin-test.jpg",
        fullPage: true,
      });
    await page.goto("/league?week=123456");
    await page.locator(".ql-lead").getByText("Test Player A").waitFor();
    assert.equal(await page.locator(".ql-player").count(), 4);
    assert.equal(
      await page
        .getByRole("link", { name: "Join CF group" })
        .getAttribute("href"),
      "https://codeforces.com/group/testgroup",
    );
    await page
      .getByRole("button", { name: "Show history for TestAlpha" })
      .focus();
    await page.keyboard.press("Enter");
    await page.locator(".ql-player[open].ql-lead").waitFor();
    await page.keyboard.press("Enter");
    if (process.env.EDITOR_SCREENSHOTS || process.env.LEAGUE_SCREENSHOTS) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.evaluate(() => document.activeElement?.blur());
      await page.waitForTimeout(1200);
      await page.screenshot({
        path: "docs/screenshots/league-weekly-test.jpg",
        fullPage: true,
      });
    }
    await page.getByText("Editorial · A random walk").click();
    await page.locator(".ql-solution .katex").first().waitFor();
    await page.getByLabel("Round", { exact: true }).selectOption("123457");
    await page
      .getByRole("heading", { name: "Expected waiting time" })
      .waitFor();
    assert.equal(new URL(page.url()).searchParams.get("week"), "123457");
    await page
      .locator(".ql-player")
      .getByText("NewArrival", { exact: true })
      .waitFor();
    assert.equal(await page.locator(".ql-player").count(), 5);
    await page.getByRole("link", { name: "Monthly", exact: true }).click();
    await page.getByText(/Joint winners/).waitFor();
    assert.equal(new URL(page.url()).searchParams.get("view"), "monthly");
    assert.equal(await page.locator(".ql-lead").count(), 2);
    await page.getByRole("link", { name: "Overall", exact: true }).click();
    await page
      .locator('.ql-tabs a[aria-current="page"]')
      .filter({ hasText: "Overall" })
      .waitFor();
    assert.equal(new URL(page.url()).searchParams.get("view"), "overall");
    await page.getByLabel("Find a player").fill("testalpha");
    await page.locator(".ql-player summary").click();
    await page
      .locator(".ql-log")
      .getByText(/Best streak 2/)
      .waitFor();
    assert.equal(await page.locator(".ql-player").count(), 1);
    if (process.env.EDITOR_SCREENSHOTS || process.env.LEAGUE_SCREENSHOTS) {
      await page.getByLabel("Find a player").fill("");
      for (const width of [1440, 1280, 768, 390, 320]) {
        await page.setViewportSize({ width, height: 920 });
        await page.evaluate(() => document.fonts.ready);
        assert.equal(
          await page.evaluate(
            () =>
              document.documentElement.scrollWidth -
              document.documentElement.clientWidth,
          ),
          0,
        );
        if (width === 390) await page.getByLabel("Switch color theme").click();
        await page.evaluate(() => {
          document.activeElement?.blur();
          window.scrollTo({ top: 0, behavior: "instant" });
        });
        await page.waitForTimeout(280);
        await page.screenshot({
          path: "docs/screenshots/league-test-" + width + ".jpg",
          fullPage: true,
        });
      }
      await page.setViewportSize({ width: 1280, height: 900 });
    }
    const touch = await admin.newPage({
      baseURL: base,
      hasTouch: true,
      isMobile: true,
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
    await touch.goto("/league?week=123456");
    await touch
      .getByRole("button", { name: "Show history for TestAlpha" })
      .tap();
    await touch.locator(".ql-lead[open]").waitFor();
    await touch.getByRole("link", { name: "Monthly", exact: true }).tap();
    await touch.getByText(/Joint winners/).waitFor();
    await touch.close();
    await page.goto("/admin/access");
    await page.locator('[name="name"]').fill("Test writer");
    await page.getByLabel("Account email").fill("writer@example.test");
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Add or update access" }).click();
    await page.getByText("Access updated.").waitFor();
    assert.equal(accesses[0].role, "contributor");
    await page.goto("/admin/settings");
    await page.getByText("Contact and social links", { exact: true }).click();
    await page.getByLabel("Public email").fill("check@example.test");
    await page.getByRole("button", { name: "Save changes" }).click();
    await page
      .locator("details[open]")
      .getByText("Saved.", { exact: true })
      .waitFor();
    assert.equal(
      db.site_settings.find((r) => r.key === "social_links").value_json.email,
      "check@example.test",
    );
    await page.goto("/admin/radar");
    await page.getByRole("button", { name: "Approve" }).click();
    await page.getByText("Saved.", { exact: true }).waitFor();
    assert.equal(db.radar_items[0].status, "active");
    await page.goto("/admin/sessions");
    await page.getByRole("button", { name: "New entry" }).click();
    const field = (name) => page.locator('[name="' + name + '"]');
    for (const [k, v] of Object.entries({
      slug: "test-event",
      title: "Test event",
      semester: "Test",
      summary_md: "Check $x^2$.",
      held_at: "2027-01-10T18:30",
    }))
      await field(k).fill(v);
    await page.getByRole("button", { name: "Preview" }).click();
    await page.locator(".katex").first().waitFor();
    await page.getByRole("button", { name: "Save entry" }).click();
    await page.getByText("Saved.", { exact: true }).waitFor();
    assert.equal(db.sessions[0].held_at, "2027-01-10T13:00:00.000Z");
    assert.equal(db.sessions[0].published, false);
    // A new entry suggests its address, and unsaved work survives a stray click.
    const sections = page.getByRole("navigation", {
      name: "Coordinator sections",
    });
    await page.getByRole("button", { name: "New entry" }).click();
    await field("title").fill("Bayes' rule & priors");
    assert.equal(await field("slug").inputValue(), "bayes-rule-priors");
    await field("slug").fill("bayes");
    await field("title").fill("Bayes again");
    assert.equal(await field("slug").inputValue(), "bayes");
    await page.getByText("Unsaved changes").waitFor();
    page.once("dialog", (d) => d.dismiss());
    await sections.getByRole("link", { name: "Radar", exact: true }).click();
    assert.equal(await field("title").inputValue(), "Bayes again");
    page.once("dialog", (d) => d.accept());
    await sections.getByRole("link", { name: "Radar", exact: true }).click();
    await page.getByRole("heading", { name: "Radar", level: 1 }).waitFor();
    assert.equal(
      await sections.locator('[aria-current="page"]').innerText(),
      "Radar",
    );
    assert.equal(db.sessions.length, 1);
    await page.goto("/admin/photos");
    await page.getByText("Upload a gallery").click();
    await page.route("**/api/admin/cloudinary-sign", (r) =>
      r.fulfill({
        json: {
          apiKey: "fixture",
          signature: "fixture",
          timestamp: 1,
          cloudName: "demo",
          folder: "dau-quant/sessions",
        },
      }),
    );
    let uploads = 0;
    await page.route("https://api.cloudinary.com/**", (r) => {
      uploads++;
      return r.fulfill({
        json: {
          public_id: "dau-quant/sessions/test" + uploads,
          secure_url:
            "https://res.cloudinary.com/demo/image/upload/test" +
            uploads +
            ".jpg",
        },
      });
    });
    await field("parent").selectOption(db.sessions[0].id);
    await page.locator("input[multiple]").setInputFiles(
      ["one.jpg", "two.jpg"].map((name) => ({
        name,
        mimeType: "image/jpeg",
        buffer: readFileSync("public/quant-club.jpg"),
      })),
    );
    await page.locator("form:has(input[multiple]) button").click();
    await page.getByText("2 saved.", { exact: true }).waitFor();
    assert.deepEqual(
      db.session_photos.map((p) => p.display_order),
      [1, 2],
    );
    assert.ok(
      db.session_photos.every((p) => p.session_id === db.sessions[0].id),
    );
    role = "contributor";
    await page.goto("/admin");
    await page.getByRole("heading", { name: "My drafts" }).waitFor();
    assert.equal(await page.getByRole("link", { name: "Access" }).count(), 0);
    assert.equal(
      await page.getByRole("link", { name: "Quant League" }).count(),
      0,
    );
    await page.goto("/admin/research?new=1");
    for (const [k, v] of Object.entries({
      slug: "draft",
      title: "New draft",
      authors: "Test writer",
      excerpt: "Example",
      content_md: "A new draft for review.",
    }))
      await field(k).fill(v);
    assert.equal(await field("published").count(), 0);
    await field("submit_review").check();
    await page.getByRole("button", { name: "Save draft" }).click();
    await page.getByText("Saved.", { exact: true }).waitFor();
    assert.equal(db.blog_posts[0].published, false);
    assert.equal(db.blog_posts[0].submitted, true);
    assert.equal(db.blog_posts[0].draft_owner, user.id);
    assert.equal(await page.getByRole("button", { name: "Delete" }).count(), 0);
    role = "editor";
    await page.goto("/admin/research?view=review");
    await page.getByRole("button", { name: "Review", exact: true }).click();
    await field("published").check();
    await page.getByRole("button", { name: "Save entry" }).click();
    await page.getByText("Saved.", { exact: true }).waitFor();
    assert.equal(db.blog_posts[0].published, true);
    assert.deepEqual(errors, []);
  },
);
