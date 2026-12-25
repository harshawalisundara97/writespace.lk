import { test, expect, type Locator, type Page } from "@playwright/test";

// WS-001 — the interactive /play experience. Runs in demo mode (no Supabase):
// fixtures drive the stage, and the webServer sets NEXT_PUBLIC_PLAY_ENABLED=1.

const addButton = (page: Page, i = 0) => page.getByRole("button", { name: /^add .* to bag$/i }).nth(i);
const product = (page: Page, i = 0) => page.locator('[aria-roledescription="draggable product"]').nth(i);
const bag = (page: Page) => page.getByTestId("play-bag");
const tote = (page: Page) => page.getByTestId("play-tote");
const packed = (page: Page) => page.getByTestId("packed-item");
const total = (page: Page) => page.getByTestId("bag-total");
/** The outline of the bag's front, which changes as it opens and fills. */
const outline = (page: Page) => tote(page).locator("svg").last().locator("path[fill^='url']").first().getAttribute("d");

async function middle(l: Locator, dy = 0.4) {
  const b = (await l.boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height * dy };
}

async function open(page: Page) {
  await page.goto("/play");
  await expect(page.getByRole("heading", { name: /pack your bag/i })).toBeVisible();
  await page.waitForLoadState("networkidle");
}

async function pickUp(page: Page, i = 0) {
  const from = await middle(product(page, i));
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
}

async function carryToBag(page: Page, i = 0) {
  await pickUp(page, i);
  const to = await middle(tote(page));
  await page.mouse.move(to.x, to.y, { steps: 20 });
  await expect(tote(page)).toHaveAttribute("data-near", "true");
}

test.describe("play experience", () => {
  test("homepage shows the entry linking to /play", async ({ page }) => {
    await page.goto("/");
    const link = page.getByRole("link", { name: /start packing/i });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute("href", "/play");
  });

  test("starts with an empty bag", async ({ page }) => {
    await open(page);
    await expect(bag(page)).toContainText(/your bag is empty/i);
    await expect(tote(page)).toHaveAttribute("data-fill", "empty");
    await expect(product(page)).toBeVisible();
  });

  test("the bag opens as a product comes near and closes when it leaves", async ({ page }) => {
    await open(page);
    const shut = await outline(page);
    await carryToBag(page);
    await expect.poll(() => outline(page)).not.toBe(shut);

    await page.mouse.move(5, 400, { steps: 10 });
    await expect(tote(page)).toHaveAttribute("data-near", "false");
    await page.mouse.up();
    await expect(page.getByTestId("carried-item")).toHaveCount(0);
    await expect(bag(page)).toContainText(/your bag is empty/i);
    await expect.poll(() => outline(page)).toBe(shut);
  });

  test("dropping a product packs it and leaves the bag fuller", async ({ page }) => {
    await open(page);
    const empty = await outline(page);
    await carryToBag(page);
    await page.mouse.up();
    await expect(bag(page)).toContainText(/1 item\b/i);
    await expect(packed(page)).toHaveCount(1);
    await expect(tote(page)).toHaveAttribute("data-fill", "light");
    await page.waitForTimeout(1500); // let it close again
    expect(await outline(page)).not.toBe(empty);
  });

  test("Escape puts a carried product back", async ({ page }) => {
    await open(page);
    await carryToBag(page);
    await page.keyboard.press("Escape");
    await page.mouse.up();
    await expect(page.getByTestId("carried-item")).toHaveCount(0);
    await expect(bag(page)).toContainText(/your bag is empty/i);
  });

  test("clicking a product without moving it adds nothing", async ({ page }) => {
    await open(page);
    await pickUp(page);
    await page.mouse.up();
    await expect(bag(page)).toContainText(/your bag is empty/i);
  });

  test("quantities, totals and fullness follow every change", async ({ page }) => {
    await open(page);
    for (let i = 0; i < 6; i++) await addButton(page, i % 2).click();
    await expect(bag(page)).toContainText(/6 items/i);
    await expect(tote(page)).toHaveAttribute("data-fill", "full");
    // Rainbow Gel Pens LKR 850 × 3 + Classic Fountain Pen LKR 3,450 × 3
    await expect(total(page)).toHaveText(/12,900\.00/);

    await page.getByRole("button", { name: /show bag contents/i }).click();
    await page.getByRole("button", { name: /^increase rainbow/i }).click();
    await expect(total(page)).toHaveText(/13,750\.00/);
    await page.getByRole("button", { name: /^decrease classic/i }).click();
    await expect(total(page)).toHaveText(/10,300\.00/);
    await page.getByRole("button", { name: /^remove classic/i }).click();
    await expect(total(page)).toHaveText(/3,400\.00/);
    await expect(packed(page)).toHaveCount(4);
    await expect(tote(page)).toHaveAttribute("data-fill", "half");
    // demo mode has no real cart, and says so
    await expect(bag(page)).toContainText(/preview only/i);
  });

  test("a product can be taken straight out of the bag", async ({ page }) => {
    await open(page);
    await addButton(page).click();
    await expect(packed(page)).toHaveCount(1);
    await page.waitForTimeout(1200); // landed
    await packed(page).getByRole("button").click();
    await expect(packed(page)).toHaveCount(0);
    await expect(tote(page)).toHaveAttribute("data-fill", "empty");
    await expect(bag(page)).toContainText(/your bag is empty/i);
  });

  test("works from the keyboard alone", async ({ page }) => {
    await open(page);
    await addButton(page).focus();
    await page.keyboard.press("Enter");
    await expect(bag(page)).toContainText(/1 item\b/i);
    await page.waitForTimeout(1200);
    await packed(page).getByRole("button").focus();
    await page.keyboard.press("Enter");
    await expect(bag(page)).toContainText(/your bag is empty/i);
    await expect(page.getByRole("list", { name: "In your bag" })).toBeFocused();
  });
});

test.describe("reduced motion", () => {
  test("adds without flying products, by button and by dragging", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page);
    await addButton(page).click();
    await expect(bag(page)).toContainText(/1 item\b/i);
    await expect(page.locator(".fixed.will-change-transform")).toHaveCount(0);
    await carryToBag(page, 1);
    await page.mouse.up();
    await expect(bag(page)).toContainText(/2 items/i);
  });
});

test.describe("mobile viewport", () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

  const overflow = (page: Page) => page.evaluate(() => {
    const el = document.scrollingElement || document.documentElement;
    return el.scrollWidth - el.clientWidth;
  });

  async function finger(page: Page) {
    const cdp = await page.context().newCDPSession(page);
    return (type: "touchStart" | "touchMove" | "touchEnd", x = 0, y = 0) =>
      cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  }

  test("adds via the tap button and has no horizontal overflow", async ({ page }) => {
    await open(page);
    await addButton(page).tap();
    await expect(bag(page)).toContainText(/1 item\b/i);
    expect(await overflow(page)).toBeLessThanOrEqual(1);
  });

  test("press and hold picks a product up; the page stays still", async ({ page }) => {
    await open(page);
    const touch = await finger(page);
    const from = await middle(product(page));
    const to = await middle(tote(page), 0.6);
    await touch("touchStart", from.x, from.y);
    await expect(page.getByTestId("carried-item")).toBeVisible();
    for (let i = 1; i <= 15; i++) await touch("touchMove", from.x + ((to.x - from.x) * i) / 15, from.y + ((to.y - from.y) * i) / 15);
    await expect(tote(page)).toHaveAttribute("data-near", "true");
    expect(await overflow(page)).toBeLessThanOrEqual(1);
    await touch("touchEnd");
    await expect(bag(page)).toContainText(/1 item\b/i);
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });

  test("a quick swipe scrolls the page and picks nothing up", async ({ page }) => {
    await open(page);
    const touch = await finger(page);
    const from = await middle(product(page));
    await touch("touchStart", from.x, from.y);
    for (let i = 1; i <= 10; i++) await touch("touchMove", from.x, from.y - i * 20);
    await touch("touchEnd");
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(50);
    await expect(bag(page)).toContainText(/your bag is empty/i);
  });
});
