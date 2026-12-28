import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const paths = [
  "/",
  "/problems",
  "/problems/first-six",
  "/roadmaps",
  "/league",
  "/league/drill",
  "/resources",
  "/sessions",
  "/research",
  "/research/first-step",
  "/about",
  "/radar",
  "/privacy",
  "/terms",
  "/admin/login",
];
for (const width of [320, 390, 768, 1280, 1440]) {
  test("Public routes • " + width, async ({ page }) => {
    test.setTimeout(240000);
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.status() + " " + r.url());
    });
    await page.setViewportSize({ width, height: 900 });
    for (const path of paths) {
      const res = await page.goto(path);
      expect(res?.ok(), path).toBe(true);
      await expect(page.locator("h1")).toHaveCount(1);
      await page.evaluate(() => document.fonts.ready);
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        ),
        path,
      ).toBeLessThanOrEqual(1);
    }
    expect(errors).toEqual([]);
  });
}
test("Workbench and keyboard navigation", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Next figure").click();
  await expect(page.locator("figcaption")).toContainText("Sinc");
  await page.getByLabel("Previous figure").click();
  const stats = page.getByText(/Variance /);
  const before = await stats.textContent();
  await page.getByText("Sample paths").click();
  await expect(stats).not.toHaveText(before!);
  await page.getByText("Geometric model").click();
  await expect(page.getByText("Geometric Brownian motion")).toBeVisible();
  await page.getByText("Order book", { exact: true }).click();
  await page.getByLabel("Price levels").selectOption("3");
  await expect(page.locator("tbody tr")).toHaveCount(3);
  await page.getByText("Weekly puzzle").click();
  await page.getByLabel("Your answer").fill("3");
  await page.getByText("Check", { exact: true }).click();
  await expect(page.getByText(/Try again/)).toBeVisible();
  await page.getByLabel("Your answer").fill("6");
  await page.getByText("Check", { exact: true }).click();
  await expect(page.getByText("Correct!")).toBeVisible();
  await page.keyboard.press("Control+k");
  await page.getByLabel("Search site").fill("two heads");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/two-heads/);
  const solution = page.locator("details").last();
  await expect(solution.locator(".prose")).toBeHidden();
  await page.getByText("Hint", { exact: true }).click();
  await page.getByText("Step-by-step solution").click();
  await expect(solution.locator(".katex").first()).toBeVisible();
});
test("Filters, tracks, theme persistence and mobile menu", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByLabel("Switch color theme").click();
  await page.getByLabel("Open navigation").click();
  await page.locator("nav").getByText("Roadmaps").click();
  for (const track of [
    "Quant Developer",
    "Quant Researcher",
    "Quant Trader",
    "Foundations",
  ]) {
    await page.getByRole("link", { name: track, exact: true }).click();
    await expect(
      page.getByRole("heading", { name: track, exact: true }),
    ).toBeVisible();
  }
  await page.locator("summary").last().click();
  await expect(
    page.locator("details").last().locator(".entry").first(),
  ).toBeVisible();
  await page.getByText("All resources").click();
  await page.getByLabel("Format").selectOption("Book");
  await expect(page.locator(".listing")).toHaveCount(2);
  await page.reload();
  await expect(page.locator(".listing")).toHaveCount(2);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByText("Clear filters").click();
  await page.goto("/problems");
  await page.getByLabel("Difficulty").selectOption("Hard");
  await expect(page.locator(".listing")).toHaveCount(5);
  await page.getByLabel("Search this list").fill("zzz");
  await expect(page.getByText("No matches")).toBeVisible();
  await page.goto("/radar");
  await page.getByText("Archived", { exact: true }).click();
  await expect(page.getByText("No archived listings")).toBeVisible();
});
test("Internal links, API responses and admin boundary", async ({
  request,
}) => {
  for (const p of [
    "/admin",
    "/admin/settings",
    "/admin/research",
    "/admin/league",
    "/admin/coding",
  ]) {
    const response = await request.get(p, { maxRedirects: 0 });
    expect(response.headers().location).toBe("/admin/login");
  }
  expect((await request.post("/api/admin/cloudinary-sign")).status()).toBe(401);
  expect((await request.post("/api/cron/sync-league")).status()).toBe(401);
  expect((await request.get("/api/health")).status()).toBe(503);
  expect(await (await request.get("/api/calendar.ics")).text()).toContain(
    "END:VCALENDAR",
  );
  expect((await request.get("/api/calendar.ics?id=wrong")).status()).toBe(400);
  expect((await request.get("/research/unknown")).status()).toBe(404);
  expect((await request.get("/sessions/unknown")).status()).toBe(404);
  const { results } = await (await request.get("/api/search?q=prob-")).json();
  expect(results.length).toBe(25);
  for (const r of results)
    expect((await request.get(r.href)).ok(), r.href).toBe(true);
});
test("WCAG A and AA checks", async ({ page }) => {
  test.setTimeout(300000);
  for (const path of paths) {
    await page.goto(path);
    if (path === "/problems/first-six")
      await page.locator("summary").last().click();
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect
      .soft(
        result.violations.map((v) => [
          v.id,
          v.nodes.slice(0, 2).map((n) => n.target),
        ]),
        path,
      )
      .toEqual([]);
  }
});

test("The weekly link and simulation work with motion on or off", async ({
  page,
}) => {
  await page.goto("/");
  const pick = page
    .getByRole("region", { name: "This week" })
    .getByRole("link", { name: /Solve it/ });
  await expect(pick).toHaveAttribute("href", "/problems/first-six");
  const sample = page.getByRole("button", { name: "Sample paths" });
  await sample.click();
  await expect(page.locator(".sampled .time-window")).toHaveCSS(
    "animation-name",
    "none",
  );
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await sample.click();
  await expect(page.locator(".time-window")).toHaveCSS(
    "animation-name",
    "time-sweep",
  );
  await page.getByText("Order book", { exact: true }).click();
  await expect(page.locator(".depth i").first()).toHaveCSS(
    "animation-name",
    "time-sweep",
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".depth i").first()).toHaveCSS(
    "animation-name",
    "none",
  );
  await pick.click();
  await expect(page).toHaveURL(/\/problems\/first-six$/);
});
