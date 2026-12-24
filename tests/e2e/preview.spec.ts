import { test, expect } from "@playwright/test";

// WS-003 — the public preview site (demo mode, no Supabase) is labelled as a preview and
// shows nothing invented: no stand-in photos, statistics, reviews or contact details.

const PAGES = [
  "/", "/products", "/products/rainbow-gel-pens-12", "/products/a5-dotted-notebook", "/bundles",
  "/bundles/grade-1-3-starter-pack", "/promotions", "/returns", "/faq", "/shipping", "/about",
  "/terms", "/privacy", "/contact", "/play",
];
const INVENTED = /happy customers|average rating|loved by|nimali|rajiv|fathima|10% off your first|234 5678|123 4567|galle road|verified buyer/i;

for (const [name, viewport] of [["desktop", { width: 1280, height: 900 }], ["phone", { width: 375, height: 812 }]] as const) {
  test.describe(`preview site on ${name}`, () => {
    test.use({ viewport });
    for (const path of PAGES) {
      test(path, async ({ page, baseURL }) => {
        const outside: string[] = [];
        page.on("request", (r) => {
          const url = new URL(r.url());
          if (url.protocol.startsWith("http") && url.host !== new URL(baseURL!).host) outside.push(r.url());
        });
        await page.goto(path);
        await expect(page.getByText("Preview — sample products and prices")).toBeVisible();
        // Scroll through so anything lazy or animated in has loaded.
        await page.evaluate(async () => {
          for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); }
        });
        expect(await page.locator("body").innerText()).not.toMatch(INVENTED);
        expect(outside).toEqual([]);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow).toBeLessThanOrEqual(1);
      });
    }
  });
}

test("the admin screens keep their sample data and carry no preview label", async ({ page }) => {
  await page.goto("/admin/reviews");
  await expect(page.getByText(/Ayesha K\./).first()).toBeVisible(); // sample review waiting for approval
  await expect(page.getByText("Preview — sample products and prices")).toHaveCount(0);
  await page.goto("/admin/settings");
  await expect(page.locator('input[value="+94 11 234 5678"]')).toBeVisible();
});
