import { test, expect, type Page } from "@playwright/test";

// WS-003 — everything a shopper sees must be true.

const LABEL = "Preview — sample products and prices";
const PAGES = ["/", "/products", "/products/a5-dotted-notebook", "/bundles", "/bundles/grade-1-3-starter-pack",
  "/play", "/returns", "/faq", "/shipping", "/about", "/terms", "/contact"];

// Page text once the streamed content has arrived.
async function text(page: Page) {
  await page.waitForLoadState("networkidle");
  await expect(page.locator("main h1").first()).toBeVisible();
  return page.locator("body").innerText();
}

test("no page loads a random photo or repeats a removed claim", async ({ page }) => {
  test.setTimeout(120_000);
  const random: string[] = [];
  page.on("request", (r) => { if (/picsum|unsplash|loremflickr/.test(r.url())) random.push(r.url()); });
  for (const path of PAGES) {
    await page.goto(path);
    const body = await text(page);
    expect(body, path).not.toMatch(/happy customers|average rating|loved by writers|10% off your first order|7-day returns|credit and debit|bundle saving/i);
    expect(await page.content(), path).not.toContain("picsum");
  }
  expect(random).toEqual([]);
});

test("return period and delivery times agree", async ({ page }) => {
  await page.goto("/products/a5-dotted-notebook");
  let body = await text(page);
  expect(body).toContain("14-day returns");
  for (const t of ["1–2 working days", "2–4 working days", "3–6 working days"]) expect(body).toContain(t);
  await page.goto("/returns");
  body = await text(page);
  expect(body).toContain("14 days");
  expect(body).toMatch(/refunded by bank transfer/i);
  expect(body).toContain("5–7 working days");
  await page.goto("/faq");
  body = await text(page);
  expect(body).toContain("within 14 days");
  expect(body).toMatch(/cash on delivery/i);
  for (const path of ["/faq", "/about"]) {
    await page.goto(path);
    expect(await text(page)).toMatch(/1–2 working days in Colombo and suburbs, 2–4 in other major towns, 3–6 in remote areas/);
  }
});

test("a pack shows the total of its items and no saving", async ({ page }) => {
  await page.goto("/bundles/grade-1-3-starter-pack");
  const body = await text(page);
  expect(body).toMatch(/items total\s+(LKR|Rs\.?)\s*5,090/i);
  expect(body).not.toMatch(/4,590/);
});

test("the preview site is labelled and shows no sample reviews or contact details", async ({ page }) => {
  await page.goto("/");
  test.skip((await page.getByText(LABEL).count()) === 0, "running against a real database");
  for (const path of ["/", "/contact", "/products/rainbow-gel-pens-12"]) {
    await page.goto(path);
    await expect(page.getByText(LABEL)).toBeVisible();
    expect(await text(page), path).not.toMatch(/Nimali P|Rajiv S|234 5678|123 4567|128 Galle Road/);
    await expect(page.locator('a[href^="tel:"], a[href*="wa.me"]')).toHaveCount(0);
  }
  await expect(page.getByText(/no reviews yet/i).first()).toBeVisible();
});

test.describe("mobile viewport", () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });
  test("pages fit 375 px", async ({ page }) => {
    test.setTimeout(120_000);
    for (const path of PAGES) {
      await page.goto(path);
      await text(page);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(over, path).toBeLessThanOrEqual(1);
    }
  });
});
