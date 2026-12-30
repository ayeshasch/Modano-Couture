import { test, expect, type Page } from "@playwright/test";

const PASSWORD = "Secret123!";
const rail = (page: Page, name: string) => page.locator("[data-rail]").getByRole("link", { name, exact: true });

async function signUp(page: Page, name: string) {
  const email = `greet-${Date.now()}-${Math.floor(Math.random() * 1e6)}@modano.com`;
  await page.goto("/sign-up");
  await page.getByPlaceholder("Murtaza", { exact: true }).fill(name);
  await page.getByPlaceholder("murtaza@modano.com", { exact: true }).fill(email);
  await page.locator('input[autocomplete="new-password"]').nth(0).fill(PASSWORD);
  await page.locator('input[autocomplete="new-password"]').nth(1).fill(PASSWORD);
  await page.getByRole("button", { name: /Create account/ }).click();
  return email;
}

test("the greeting uses each person's own first name and becomes the welcome", async ({ page }) => {
  const greeting = page.getByTestId("greeting");
  const email = await signUp(page, "Zainab Fatima Khan");
  await expect(greeting).toContainText("Bonjour, Zainab.");
  const shown = Date.now();
  await expect(greeting).toHaveCount(0);
  expect(Date.now() - shown).toBeLessThan(6500);
  await expect(page.getByRole("heading", { name: "Welcome, Zainab." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Try clothes on" })).toBeVisible();

  // Moving about and reloading must not bring it back.
  await rail(page, "Wallet").click();
  await expect(page).toHaveURL(/\/wallet$/);
  await rail(page, "Overview").click();
  await expect(page.getByRole("heading", { name: "Welcome, Zainab." })).toBeVisible();
  await expect(greeting).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Welcome, Zainab." })).toBeVisible();
  await expect(greeting).toHaveCount(0);

  // Signing in again does.
  await page.getByRole("button", { name: /^Account:/ }).click();
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/sign-in/);
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(PASSWORD);
  await page.getByRole("button", { name: /^Sign in/ }).click();
  await expect(greeting).toContainText("Bonjour, Zainab.");
});

test("a long name stays on one line inside a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await signUp(page, "Muhammadabdullah Khan");
  const words = page.getByTestId("greeting").locator("p");
  await expect(words).toBeVisible();
  const box = await words.evaluate((el) => {
    const parts = [...el.children].map((child) => child.getBoundingClientRect());
    return { left: parts[0].left, right: parts[1].right, sameLine: Math.abs(parts[0].bottom - parts[1].bottom) < 2 };
  });
  expect(box.left).toBeGreaterThanOrEqual(0);
  expect(box.right).toBeLessThanOrEqual(360);
  expect(box.sameLine).toBe(true);
});

test("only the item under the pointer extends, and the page does not move", async ({ page }) => {
  await signUp(page, "Hina");
  await expect(page.getByTestId("greeting")).toHaveCount(0, { timeout: 15000 });
  const extension = page.getByTestId("rail-extension");
  const place = () => page.locator("main").evaluate((el) => JSON.stringify(el.getBoundingClientRect()));
  const railWidth = () => page.locator("[data-rail]").evaluate((el) => el.getBoundingClientRect().width);
  await page.mouse.move(900, 500);
  // Measure once a new account's data has arrived, which adds lines lower down.
  await expect(async () => {
    const first = await place();
    await page.waitForTimeout(1500);
    expect(await place()).toBe(first);
  }).toPass();
  const before = await place();
  const width = await railWidth();

  await rail(page, "Wardrobe").hover();
  await expect(extension).toHaveCount(1);
  await expect(extension).toContainText("Wardrobe");
  expect(await place()).toBe(before);
  expect(await railWidth()).toBe(width);

  await rail(page, "Thrift Archive").hover();
  await expect(extension).toHaveCount(1);
  await expect(extension).toContainText("Thrift Archive");
  // The pointer can travel onto the extension, which is part of the item.
  await extension.hover();
  await page.waitForTimeout(300);
  await expect(extension).toHaveCount(1);
  await extension.getByText("Thrift Archive").click();
  await expect(page).toHaveURL(/\/thrift$/);
  await page.mouse.move(900, 500);
  await expect(extension).toHaveCount(0);

  // The keyboard gets the same, and Escape puts it away.
  await rail(page, "Overview").focus();
  await page.keyboard.press("Tab");
  await expect(extension).toContainText("Avatar Studio");
  await page.keyboard.press("Escape");
  await expect(extension).toHaveCount(0);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/avatar$/);
});

test("the dark theme is chosen in the account menu and remembered", async ({ page }) => {
  await signUp(page, "Hina");
  await expect(page.getByTestId("greeting")).toHaveCount(0, { timeout: 15000 });
  await page.getByRole("button", { name: /^Account:/ }).click();
  await page.getByRole("switch", { name: "Dark mode" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.goto("/wallet");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: /^Account:/ }).click();
  await page.getByRole("switch", { name: "Dark mode" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("with reduced motion the greeting simply gives way", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await signUp(page, "Hina");
  await expect(page.getByTestId("greeting")).toContainText("Bonjour, Hina.");
  await expect(page.getByTestId("greeting")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Welcome, Hina." })).toBeVisible();
});
