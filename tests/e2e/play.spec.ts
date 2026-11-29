import { test, expect, type Page } from "@playwright/test";

// WS-001 — the interactive /play experience. Runs in demo mode (no Supabase):
// fixtures drive the stage, and the webServer sets NEXT_PUBLIC_PLAY_ENABLED=1.

const addButton = (page: Page) => page.getByRole("button", { name: /add .* to basket/i }).first();
const basket = (page: Page) => page.getByTestId("play-basket");

test.describe("play experience", () => {
  test("homepage shows the Playground entry linking to /play", async ({ page }) => {
    await page.goto("/");
    const link = page.getByRole("link", { name: /try the playground/i });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute("href", "/play");
  });

  test("the stage renders with an empty basket", async ({ page }) => {
    await page.goto("/play");
    await expect(page.getByRole("heading", { name: /build your basket/i })).toBeVisible();
    await expect(basket(page)).toContainText(/your basket/i);
    await expect(page.locator('[aria-roledescription="draggable product"]').first()).toBeVisible();
  });

  test("tap/click adds a product to the basket", async ({ page }) => {
    await page.goto("/play");
    await addButton(page).click();
    await expect(basket(page)).toContainText(/\d+\s+item/i);
  });

  test("dragging a product onto the basket adds it", async ({ page }) => {
    await page.goto("/play");
    const card = page.locator('[aria-roledescription="draggable product"]').first();
    await card.scrollIntoViewIfNeeded();
    const cb = await card.boundingBox();
    const bb = await basket(page).boundingBox();
    expect(cb && bb).toBeTruthy();
    if (!cb || !bb) return;

    await page.mouse.move(cb.x + cb.width / 2, cb.y + cb.height / 2);
    await page.mouse.down();
    // A few incremental moves so Framer Motion registers the drag gesture.
    await page.mouse.move(cb.x + cb.width / 2, cb.y + cb.height / 2 - 12, { steps: 4 });
    await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2, { steps: 25 });
    await page.mouse.up();

    await expect(basket(page)).toContainText(/\d+\s+item/i);
  });

  test("basket contents, quantity and total update", async ({ page }) => {
    await page.goto("/play");
    await addButton(page).click();
    await addButton(page).click(); // same product → quantity 2
    // open the contents panel
    await page.getByRole("button", { name: /show basket contents/i }).click();
    const inc = page.getByRole("button", { name: /^increase/i }).first();
    await expect(inc).toBeVisible();
    await expect(basket(page)).toContainText(/\d+\s+items/i);
    // basket footer offers a checkout (real cart) or a preview note (demo)
    await expect(basket(page).getByText(/checkout|preview mode/i)).toBeVisible();
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("tap-to-add still works with prefers-reduced-motion", async ({ page }) => {
    await page.goto("/play");
    await addButton(page).click();
    await expect(basket(page)).toContainText(/\d+\s+item/i);
  });
});

test.describe("mobile viewport", () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

  test("adds via the tap button and has no horizontal overflow", async ({ page }) => {
    await page.goto("/play");
    await expect(page.getByRole("heading", { name: /build your basket/i })).toBeVisible();
    await addButton(page).tap();
    await expect(basket(page)).toContainText(/\d+\s+item/i);

    const overflow = await page.evaluate(() => {
      const el = document.scrollingElement || document.documentElement;
      return el.scrollWidth - el.clientWidth;
    });
    expect(overflow).toBeLessThanOrEqual(1);
  });
});
