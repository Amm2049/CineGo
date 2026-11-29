import { test, expect, type Page } from "@playwright/test";

// Phone (smallest common), large phone, tablet (the old breakpoint where the navbar overflowed)
const WIDTHS = [320, 375, 768];

async function expectNoHorizontalScroll(page: Page, what: string) {
  const { scroll, vw, culprit } = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    // Deepest element past the right edge, so a failure says what to fix
    const past = [...document.body.querySelectorAll("*")].filter((el) => el.getBoundingClientRect().right > vw + 0.5);
    const el = past[past.length - 1];
    return {
      scroll: document.documentElement.scrollWidth,
      vw,
      culprit: el ? `<${el.tagName.toLowerCase()} class="${String(el.getAttribute("class")).slice(0, 80)}">${(el.textContent ?? "").trim().slice(0, 30)}` : "none",
    };
  });
  expect.soft(scroll, `${what} is ${scroll}px wide in a ${vw}px window; widest: ${culprit}`).toBeLessThanOrEqual(vw);
}

test("public pages fit phone and tablet widths", async ({ page }) => {
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ["/", "/movies", "/experiences", "/login", "/register"]) {
      await page.goto(path);
      await expectNoHorizontalScroll(page, path);
    }
  }
});

test("logged-in navbar fits, and the phone menu navigates", async ({ page }) => {
  const email = `e2e-responsive-${Date.now()}@test.cinego.local`;
  expect((await page.request.post("/api/auth/register", { data: { email, password: "password123" } })).ok()).toBeTruthy();
  await page.goto("/login");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill("password123");
  await page.locator("button[type='submit']").click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));

  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/profile");
    await expectNoHorizontalScroll(page, "/profile");
  }

  // Phone: the links live in the menu
  await page.setViewportSize({ width: 375, height: 800 });
  await page.getByRole("button", { name: "Open menu" }).click();
  const menu = page.locator("#mobile-menu");
  await expect(menu.getByRole("button", { name: "Sign Out" })).toBeVisible();
  await menu.getByRole("link", { name: "My Tickets" }).click();
  await expect(page).toHaveURL(/\/tickets$/);
  await expect(menu).toHaveCount(0); // closes after navigating

  // Desktop: pill links, no menu button
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.getByRole("button", { name: "Open menu" })).toBeHidden();
  await expect(page.getByRole("link", { name: "My Tickets" })).toBeVisible();
});
