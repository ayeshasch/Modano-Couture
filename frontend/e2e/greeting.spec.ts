import { test, expect } from "@playwright/test";

test("the greeting plays alone after sign-in, then the scenes, and not again on return", async ({ page }) => {
  await page.goto("/sign-up");
  await page.getByPlaceholder("Murtaza", { exact: true }).fill("Ayesha");
  await page.getByPlaceholder("murtaza@modano.com", { exact: true }).fill(`greet-${Date.now()}@modano.com`);
  await page.locator('input[autocomplete="new-password"]').nth(0).fill("Secret123!");
  await page.locator('input[autocomplete="new-password"]').nth(1).fill("Secret123!");
  await page.getByRole("button", { name: /Create account/ }).click();

  const greeting = page.getByTestId("greeting");
  const action = page.getByRole("link", { name: "Try clothes on" });
  await expect(greeting).toBeVisible();
  const shown = Date.now();
  await expect(action).toHaveCount(0);
  await expect(greeting).toHaveCount(0);
  expect(Date.now() - shown).toBeGreaterThan(2000);
  expect(Date.now() - shown).toBeLessThan(6500);
  await expect(action).toBeVisible();

  await page.locator("aside").getByRole("button", { name: "Wallet" }).click();
  await expect(page).toHaveURL(/\/wallet$/);
  await page.locator("aside").getByRole("button", { name: "Overview" }).click();
  await expect(action).toBeVisible();
  await expect(greeting).toHaveCount(0);
});
