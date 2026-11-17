import { expect, test, type Page } from "@playwright/test";

const KEY = "shipflow-demo-v3";
async function saved(page: Page) {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) || "null"), KEY);
}
async function ready(page: Page) {
  await expect.poll(() => saved(page)).not.toBeNull();
}

test("all demo pages load without browser errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const [route, heading] of [
    ["/dashboard", "Dashboard"], ["/requests", "Requests"], ["/board", "Board"],
    ["/simulator", "Review simulator"], ["/analytics", "Review analytics"],
    ["/memory", "Project memory"], ["/billing", "Plans & credits"], ["/settings", "Settings"],
  ]) {
    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: heading, exact: true })).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test("a purchased pack adds all 20 credits and persists after reload", async ({ page }) => {
  await page.goto("/billing");
  await ready(page);
  await page.getByRole("button", { name: "Buy 20-review pack" }).click();
  await page.getByRole("button", { name: "Pay (test)", exact: true }).click();
  await expect(page.getByText("24 left", { exact: false })).toBeVisible();
  await page.reload();
  await expect(page.getByText("24 left", { exact: false })).toBeVisible();
  const state = await saved(page);
  expect(state.used).toBe(1);
  expect(state.ledger[0].delta).toBe(20);
});

test("a request survives direct reload and completes the approval and review flow", async ({ page }) => {
  await page.goto("/requests");
  await ready(page);
  await page.getByRole("button", { name: "+ New request" }).click();
  await page.getByPlaceholder("Feature title").fill("Tomorrow's implementation demo");
  await page.getByPlaceholder("Describe what you want in plain language").fill("Show the delivery workflow");
  await page.getByRole("button", { name: "Generate PRD" }).click();
  await expect(page.getByRole("heading", { name: "Tomorrow's implementation demo" })).toBeVisible();
  await ready(page);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Tomorrow's implementation demo" })).toBeVisible();
  await page.getByRole("button", { name: "Approve PRD", exact: true }).click();
  await page.getByRole("button", { name: "Approve plan", exact: true }).click();
  await page.getByRole("button", { name: "Open pull request (1 credit)" }).click();
  await page.getByRole("button", { name: "AI review", exact: true }).click();
  await page.getByRole("button", { name: "Auto-run until clean or cap" }).click();
  await expect.poll(async () => (await saved(page)).reqs[0].step).toBe(6);
  if (await page.getByRole("button", { name: "Override and approve" }).isVisible()) {
    await expect(page.getByRole("button", { name: "Approve & ship" })).toHaveCount(0);
    await page.getByRole("button", { name: "Override and approve" }).click();
  }
  await page.getByRole("button", { name: "Approve & ship" }).click();
  await expect.poll(async () => (await saved(page)).reqs[0].step).toBe(7);
  const state = await saved(page);
  expect(state.reqs[0].tasks.every((task: { status: string }) => task.status === "done")).toBe(true);
  expect(state.reqs[0].rounds.length).toBeLessThanOrEqual(3);
  expect(state.rules.length).toBeGreaterThan(3);
});

test("circuit breaker requires an override before shipping", async ({ page }) => {
  await page.goto("/dashboard");
  await ready(page);
  await page.evaluate((key) => {
    const state = JSON.parse(localStorage.getItem(key)!);
    state.reqs[0].step = 6;
    state.reqs[0].escalated = true;
    localStorage.setItem(key, JSON.stringify(state));
  }, KEY);
  await page.goto("/requests/SF-101");
  await expect(page.getByRole("button", { name: "Override and approve" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Approve & ship" })).toHaveCount(0);
  await page.getByRole("button", { name: "Override and approve" }).click();
  await page.getByRole("button", { name: "Approve & ship" }).click();
  await expect.poll(async () => (await saved(page)).reqs[0].step).toBe(7);
});

test("zero credits disables review and offers a top-up", async ({ page }) => {
  await page.goto("/dashboard");
  await ready(page);
  await page.evaluate((key) => {
    const state = JSON.parse(localStorage.getItem(key)!);
    state.used = 5;
    localStorage.setItem(key, JSON.stringify(state));
  }, KEY);
  await page.goto("/requests/SF-101");
  await page.getByRole("button", { name: "AI review", exact: true }).click();
  await expect(page.getByRole("button", { name: "Run AI fix and re-review (1 credit)" })).toBeDisabled();
  await expect(page.getByRole("link", { name: "Top up credits" })).toBeVisible();
  expect((await saved(page)).used).toBe(5);
});

test("invalid saved data recovers instead of crashing", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/dashboard");
  for (const raw of ["{broken", '{"plan":"Free","reqs":null}', '{"plan":"Invalid","reqs":[]}']) {
    await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), { key: KEY, raw });
    await page.reload();
    await expect.poll(async () => (await saved(page))?.reqs?.length).toBe(4);
  }
  expect(errors).toEqual([]);
});

test("simulator bars render and sliders retain keyboard focus", async ({ page }) => {
  await page.goto("/simulator");
  const bars = page.locator("[data-chart-bar]");
  expect(await bars.evaluateAll((elements) => elements.some((el) => el.getBoundingClientRect().height > 20))).toBe(true);
  const slider = page.getByRole("slider", { name: "Round cap K" });
  await slider.focus();
  await page.keyboard.press("ArrowRight");
  await expect(slider).toBeFocused();
  await expect(slider).toHaveValue("4");
  await page.keyboard.press("ArrowRight");
  await expect(slider).toHaveValue("5");
});

test("mobile pages fit and tables remain horizontally scrollable", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const route of ["/dashboard", "/requests", "/board", "/simulator", "/memory", "/settings", "/requests/SF-101"]) {
    await page.goto(route);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), route).toBe(true);
  }
  await page.goto("/requests");
  const scroller = page.locator("table").locator("..");
  expect(await scroller.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  await page.screenshot({ path: "test-results/mobile-requests.png", fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/dashboard");
  await page.screenshot({ path: "test-results/desktop-dashboard.png", fullPage: true });
});
