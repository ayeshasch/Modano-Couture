import { test, expect } from "@playwright/test";

test("real auth, persisted profile name, protected routes and logout/sign-in", async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => pageErrors.push(error.message));

  const email = `murtaza-${Date.now()}@modano.com`;
  const password = "Secret123!";

  await page.goto("/sign-in");
  await expect(page.getByPlaceholder("murtaza@modano.com")).toBeVisible();

  await page.getByRole("link", { name: "Create one free" }).click();
  await expect(page).toHaveURL(/\/sign-up$/);

  await page.getByPlaceholder("Murtaza", { exact: true }).fill("Murtaza");
  await page.getByPlaceholder("murtaza@modano.com", { exact: true }).fill(email);
  await page.locator('input[autocomplete="new-password"]').nth(0).fill(password);
  await page.locator('input[autocomplete="new-password"]').nth(1).fill(password);
  await page.getByRole("button", { name: /Create account/ }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(
    page.getByRole("heading", { name: "Welcome, Murtaza." }),
  ).toBeVisible();
  await expect(page.getByRole("banner")).toContainText("Murtaza");
  await expect(page.getByRole("banner")).not.toContainText("Anusha");

  await page.goto("/profile");
  const fullNameInput = page.locator('input[autocomplete="name"]');
  const profileMain = page.locator("main main");
  await expect(fullNameInput).toHaveValue("Murtaza");
  await expect(profileMain).toContainText("Murtaza");
  await expect(profileMain).not.toContainText("Anusha");
  await expect(page.getByRole("banner")).toContainText("Murtaza");

  await fullNameInput.fill("Murtaza Khan");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("button", { name: "Saved" })).toBeVisible();
  await expect(page.getByRole("banner")).toContainText("Murtaza Khan");

  await page.reload();
  await expect(page.locator('input[autocomplete="name"]')).toHaveValue("Murtaza Khan");
  await expect(page.getByRole("banner")).toContainText("Murtaza Khan");
  await expect(page.locator("main main")).toContainText("Murtaza Khan");

  await page.getByRole("button", { name: /^Account:/ }).click();
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(page.getByPlaceholder("murtaza@modano.com")).toBeVisible();

  await page.goto("/profile");
  await expect(page).toHaveURL(/\/sign-in$/);

  await page.goto("/forgot-password");
  await expect(page.getByPlaceholder("murtaza@modano.com")).toBeVisible();
  await page.locator('input[type="email"]').fill(email);
  await page.getByRole("button", { name: /Send reset link/ }).click();
  await expect(page.getByRole("heading", { name: "Check your inbox" })).toBeVisible();

  await page.goto("/sign-in");
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[autocomplete="current-password"]').fill(password);
  await page.getByRole("button", { name: /^Sign in$/ }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(
    page.getByRole("heading", { name: "Welcome, Murtaza." }),
  ).toBeVisible();
  await expect(page.getByRole("banner")).toContainText("Murtaza Khan");

  expect(pageErrors).toEqual([]);
  expect(consoleErrors).toEqual([]);
});
