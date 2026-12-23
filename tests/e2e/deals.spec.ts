import { test, expect } from "@playwright/test";

// WS-003 — "Deals of the day" must go, products included, when its promotion ends.
// Runs in demo mode (no Supabase), where the sample deal ends at the end of the day.
test("the whole deals section disappears when the timer runs out", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  const section = page.locator("section").filter({ has: page.getByRole("heading", { name: "Deals of the day" }) });
  await expect(section.locator("a[href^='/products/']").first()).toBeVisible();

  await page.clock.fastForward("24:00:00");
  await expect(section).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "New arrivals", exact: true })).toBeVisible();
});
