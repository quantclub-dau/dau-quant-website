import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import catalog from "../../src/data/catalog.json";

test("The site and admin use the transparent Quant Club DAU symbol", async ({
  page,
  request,
}) => {
  const icons = { dark: "/quant-q-dark.png", light: "/quant-q.png" };
  expect((await request.get("/icon.svg")).url()).toMatch(/\/quant-q\.png$/);
  for (const logo of Object.values(icons)) {
    expect(await (await request.get(logo)).body()).toEqual(
      readFileSync("public" + logo),
    );
  }
  for (const path of ["/", "/admin/login"]) {
    await page.goto(path);
    const brands = page.locator("a.brand");
    await expect(brands).toHaveCount(path === "/" ? 2 : 1);
    for (const brand of await brands.all()) {
      await expect(brand).toHaveAccessibleName("Quant Club DAU");
    }
    for (const [theme, logo] of Object.entries(icons)) {
      await expect(
        page.locator(`link[rel="icon"][href="${logo}"]`),
      ).toHaveAttribute("media", `(prefers-color-scheme: ${theme})`);
      await page.evaluate((theme) => {
        document.documentElement.dataset.theme = theme;
      }, theme);
      for (const brand of await brands.all()) {
        const mark = brand.locator(".brand-mark");
        await expect(mark).toBeVisible();
        await expect(mark).toHaveCSS(
          "background-image",
          `url("${new URL(logo, page.url())}")`,
        );
      }
    }
  }
});

test("Official contacts, team order and portrait navigation", async ({
  page,
}) => {
  await page.goto("/about");
  const rows = page.locator(".roster-row button");
  await expect(rows).toHaveCount(7);
  await expect(page.locator(".member-name")).toHaveText([
    "Vedant Shah",
    "Harshraj",
    "Om Patel",
    "Madhav Thesiya",
    "Shane Christian",
    "Atharva Dave",
    "Jalay Patel",
  ]);
  await rows.first().click();
  const modal = page.getByRole("dialog", { name: "Team portraits" });
  await expect(modal).toBeVisible();
  for (const t of catalog.team_members) {
    await expect(modal.getByRole("img")).toHaveAttribute(
      "alt",
      t.name + " · " + t.role_title + " · Quant Club DAU",
    );
    const photo = modal.getByRole("img");
    await photo.evaluate((e: HTMLImageElement) => e.decode());
    await expect(photo).toHaveAttribute("src", t.avatar_url);
    await expect(modal.locator(".member-portrait")).toHaveCSS(
      "overflow",
      "hidden",
    );
    await expect(photo).toHaveCSS("clip-path", /^url\(/);
    await page.keyboard.press("ArrowRight");
  }
  await page.keyboard.press("Escape");
  await expect(modal).toBeHidden();
  for (const url of Object.values(catalog.settings.social_links))
    await expect(
      page.locator('#join a[href*="' + url + '"]').first(),
    ).toBeVisible();
});
test("Practice persists and accepts equivalent fractions", async ({ page }) => {
  await page.goto("/problems/urn");
  await page.getByLabel("Your answer").fill("4/6");
  await page.getByRole("button", { name: "Check", exact: true }).click();
  await expect(page.getByText("Correct!")).toBeVisible();
  await page.getByText("Save for later").click();
  // A correct answer marks the problem and offers the next one.
  await expect(page.locator(".answer-next")).toHaveAttribute(
    "href",
    /^\/problems\//,
  );
  await page.goto("/problems");
  await expect(page.getByText("1 of 30 solved")).toBeVisible();
  await page.getByLabel("Practice progress").selectOption("saved");
  await page.reload();
  await expect(page.locator(".listing")).toHaveCount(1);
  await page.locator(".listing a").click();
  await expect(page.getByText("Solved", { exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});
test("Mobile touch portrait viewer", async ({ browser, baseURL }) => {
  const context = await browser.newContext({
    baseURL,
    hasTouch: true,
    isMobile: true,
    viewport: { width: 320, height: 680 },
  });
  const page = await context.newPage();
  await page.goto("/about");
  await page.getByRole("button", { name: /Shane Christian/ }).tap();
  const viewer = page.getByRole("dialog", { name: "Team portraits" });
  await expect(
    viewer.getByText("Shane Christian", { exact: true }),
  ).toBeVisible();
  await viewer.getByRole("button", { name: "Next member" }).tap();
  await expect(viewer.getByText("Atharva Dave", { exact: true })).toBeVisible();
  await expect(
    viewer.getByRole("img", { name: /Atharva Dave/ }),
  ).toHaveAttribute("src", "/team/atharva.jpg");
  await viewer.getByRole("button", { name: "Close portrait" }).tap();
  await expect(viewer).toBeHidden();
  await page.getByLabel("Open navigation").tap();
  await page
    .getByRole("navigation")
    .getByRole("link", { name: "League" })
    .tap();
  await page.getByRole("link", { name: /Try today’s set/ }).tap();
  await page.getByRole("button", { name: "Start today’s set" }).tap();
  await expect(page.getByLabel("Answer")).toBeFocused();
  await context.close();
});
test("Get involved leads to League sign-in", async ({ page }) => {
  await page.goto("/about#join");
  const join = page.locator("#join");
  await expect(join.getByText("Email to join")).toHaveCount(0);
  await join.getByRole("link", { name: "Join the Quant League" }).click();
  await expect(page).toHaveURL(/\/league$/);
  await expect(page.locator("h1")).toHaveText("Quant League");
});
test("Sitemap, content, access guards and fallback", async ({ request }) => {
  for (const path of ["/api/cron/ingest-radar", "/api/admin/cloudinary-delete"])
    expect((await request.post(path)).status()).toBe(401);
  expect(await (await request.get("/api/market-quotes")).json()).toEqual({
    quotes: [],
    fallback: true,
  });
  const map = await (await request.get("/sitemap.xml")).text();
  expect(map).not.toContain("/admin");
  // Google checks that the home page links to the privacy policy.
  const home = await (await request.get("/")).text();
  for (const p of ["/privacy", "/terms"]) {
    expect(map).toContain(p);
    expect(home).toContain('href="' + p + '"');
  }
  expect((await request.get("/opengraph-image")).ok()).toBe(true);
  for (const p of [...catalog.problems, ...catalog.blog_posts]) {
    const url = ("code" in p ? "/problems/" : "/research/") + p.slug;
    expect(map).toContain(url);
    const res = await request.get(url);
    expect(res.ok(), url).toBe(true);
    expect(await res.text(), url).not.toContain('class="katex-error"');
  }
});

test("Compare tracks and read a highlighted Python example", async ({
  page,
}) => {
  await page.goto("/roadmaps");
  const research = page.locator('.track-map a[href*="track=researcher"]');
  if (process.env.CLUB_SCREENSHOTS) {
    for (const width of [390, 768, 1280, 1440]) {
      await page.setViewportSize({ width, height: width === 390 ? 1200 : 900 });
      await page.evaluate(() => document.fonts.ready);
      await page.locator(".track-map").screenshot({
        path: "docs/screenshots/tracks-" + width + ".jpg",
      });
    }
  }
  await research.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/track=researcher#track$/);
  await expect(page.locator("#track")).toBeInViewport();
  await page.goto("/research/records");
  const snippet = page.locator("pre.shiki");
  await expect(snippet).toContainText("import");
  await expect(snippet.locator(".line").first()).toHaveCSS("display", "inline");
  await expect(snippet.locator("span[style]").first()).toBeVisible();
  if (process.env.CLUB_SCREENSHOTS) {
    await snippet.screenshot({ path: "docs/screenshots/article-code.jpg" });
    await page.getByLabel("Switch color theme").click();
    await page.setViewportSize({ width: 390, height: 844 });
    await snippet.screenshot({
      path: "docs/screenshots/article-code-phone.jpg",
    });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(390);
  }
});

test("League search and older coding links", async ({ page, request }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await page.getByLabel("Search site").fill("leaderboard");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/league$/);
  // The coding board stays hidden until a coordinator turns it on.
  await expect(page.getByText(/Codeforces|coding board/i)).toHaveCount(0);
  await page.goto("/league?view=monthly");
  await expect(page).toHaveURL(/\/league$/);
  await expect(
    page.getByRole("heading", { name: "Quant League", level: 1 }),
  ).toBeVisible();
  expect(await (await request.get("/sitemap.xml")).text()).not.toContain(
    "/league/coding",
  );
});

test("Turn the surface and compare a simulation with the theory", async ({
  page,
}) => {
  await page.goto("/");
  const canvas = page.locator("figure canvas").first();
  const picture = () =>
    canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL());
  const slider = page.getByLabel("Rotate the surface");
  const still = await picture();
  await slider.focus();
  for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowRight");
  await expect.poll(picture).not.toBe(still);
  const theory = page.getByText(/^Theory /);
  const before = await theory.textContent();
  const volatility = page.getByLabel(/Volatility/);
  await volatility.focus();
  await page.keyboard.press("End");
  await expect(theory).not.toHaveText(before!);
  // 400 finishing values: the sample variance has a relative error near 7%.
  const number = async (name: RegExp) =>
    Number((await page.getByText(name).textContent())!.match(/[\d.]+/)![0]);
  const ratio = (await number(/^Variance /)) / (await number(/^Theory /));
  expect(ratio).toBeGreaterThan(0.6);
  expect(ratio).toBeLessThan(1.4);
});

test("Choose a topic from the home page and the problem list", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator('a[href="/problems?Topic=Probability"]').click();
  await expect(page).toHaveURL(/Topic=Probability/);
  const rail = page.getByRole("group", { name: "Topics" });
  const probability = rail.getByRole("button", { name: /^Probability/ });
  await expect(probability).toHaveAttribute("aria-pressed", "true");
  const total = catalog.problems.filter(
    (p) => p.topic === "probability",
  ).length;
  await expect(page.locator(".listing")).toHaveCount(total);
  await probability.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/problems$/);
  await expect(page.locator(".listing")).toHaveCount(catalog.problems.length);
  await page.goto("/");
  for (const topic of new Set(catalog.problems.map((p) => p.topic))) {
    const label = topic
      .replaceAll("_", " ")
      .replace(/^./, (c) => c.toUpperCase());
    await expect(
      page.locator(`a[href="/problems?Topic=${encodeURIComponent(label)}"]`),
    ).toHaveCount(1);
  }
});
test("A phone reaches the answer box before the hint", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/problems/first-six");
  const top = async (name: string) =>
    (await page.getByText(name, { exact: true }).first().boundingBox())!.y;
  expect(await top("Your answer")).toBeLessThan(await top("Hint"));
});
test("A wrong address keeps the menu and offers ways on", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response!.status()).toBe(404);
  await expect(page.locator("header #nav")).toBeAttached();
  await page
    .locator("main")
    .getByRole("link", { name: "Problems", exact: true })
    .click();
  await expect(page).toHaveURL(/\/problems$/);
});
test("The homepage leads to the League", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Join the League/ }).click();
  await expect(page).toHaveURL(/\/league$/);
});
