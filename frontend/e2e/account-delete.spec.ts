import path from "node:path";
import { test, expect } from "@playwright/test";

const PASSWORD = "Secret123!";
const FIXTURE = path.join(process.cwd(), "e2e", "fixtures", "portrait-with-exif.jpg");

test("account deletion removes profile, photos and auth user", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  const email = `delete-${Date.now()}-${Math.random().toString(16).slice(2, 8)}@modano.com`;

  await page.goto("/sign-up");
  await page.getByPlaceholder("Murtaza", { exact: true }).fill("Murtaza");
  await page.getByPlaceholder("murtaza@modano.com", { exact: true }).fill(email);
  await page.locator('input[autocomplete="new-password"]').nth(0).fill(PASSWORD);
  await page.locator('input[autocomplete="new-password"]').nth(1).fill(PASSWORD);
  await page.getByRole("button", { name: /Create account/ }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.goto("/profile");
  await page.getByRole("button", { name: /Couture preferences/ }).click();
  await page.getByRole("checkbox", { name: /Photo processing consent/ }).check();
  await page.getByRole("button", { name: "Save preferences" }).click();
  await expect(page.getByRole("button", { name: "Saved" })).toBeVisible();

  await page.goto("/avatar");
  const uploadResponsePromise = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/v1/photos") &&
      response.request().method() === "POST",
  );
  await page.locator('input[type="file"]').setInputFiles(FIXTURE);
  const uploadResponse = await uploadResponsePromise;
  expect(uploadResponse.status()).toBe(201);
  await expect(page.getByRole("img", { name: "Uploaded profile photo" })).toBeVisible();

  await page.goto("/wardrobe");
  const garmentPromise = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/v1/garment-images") &&
      response.request().method() === "POST",
  );
  await page
    .locator('input[aria-label="Upload garment image"]')
    .setInputFiles(FIXTURE);
  await page.getByRole("button", { name: "Add to my wardrobe" }).click();
  const garmentResponse = await garmentPromise;
  expect(garmentResponse.status()).toBe(201);
  await expect(page.locator('img[alt^="Garment image "]')).toBeVisible();

  await page.goto("/profile");
  const deleteButton = page.getByRole("button", { name: "Delete account" });
  await expect(deleteButton).toBeVisible();
  await deleteButton.click();
  await expect(page.getByRole("button", { name: "Cancel" })).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(deleteButton).toBeVisible();

  await deleteButton.click();
  const deleteResponsePromise = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/v1/account") &&
      response.request().method() === "DELETE",
  );
  await page.getByRole("button", { name: "Delete my account permanently" }).click();
  const deleteResponse = await deleteResponsePromise;
  expect(deleteResponse.status()).toBe(200);
  const deleted = await deleteResponse.json();
  expect(deleted.deleted).toBe(true);
  expect(deleted.profile_deleted).toBe(true);
  expect(deleted.photos_deleted).toBeGreaterThanOrEqual(1);
  expect(deleted.garment_images_deleted).toBeGreaterThanOrEqual(1);
  expect(deleted.blobs_deleted).toBeGreaterThanOrEqual(2);

  await expect(page).toHaveURL(/\/sign-in$/);

  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[autocomplete="current-password"]').fill(PASSWORD);
  await page.getByRole("button", { name: /^Sign in$/ }).click();
  await expect(page.getByText("Incorrect email or password.")).toBeVisible();
  await expect(page).toHaveURL(/\/sign-in$/);

  expect(pageErrors).toEqual([]);
});
