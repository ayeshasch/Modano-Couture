import path from "node:path";
import { test, expect } from "@playwright/test";

const PASSWORD = "Secret123!";
const FIXTURE = path.join(process.cwd(), "e2e", "fixtures", "portrait-with-exif.jpg");

async function signUpFresh(page: import("@playwright/test").Page) {
  const email = `garment-${Date.now()}-${Math.random().toString(16).slice(2, 8)}@modano.com`;
  await page.goto("/sign-up");
  await page.getByPlaceholder("Murtaza", { exact: true }).fill("Murtaza");
  await page.getByPlaceholder("murtaza@modano.com", { exact: true }).fill(email);
  await page.locator('input[autocomplete="new-password"]').nth(0).fill(PASSWORD);
  await page.locator('input[autocomplete="new-password"]').nth(1).fill(PASSWORD);
  await page.getByRole("button", { name: /Create account/ }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  return email;
}

test("garment image upload persists across reload with private preview and can be deleted", async ({
  page,
}) => {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });

  await signUpFresh(page);
  await page.goto("/wardrobe");
  await expect(page.getByText("No garment images yet")).toBeVisible();

  const uploadPromise = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/v1/garment-images") &&
      response.request().method() === "POST",
  );
  await page
    .locator('input[aria-label="Upload garment image"]')
    .setInputFiles(FIXTURE);
  const uploadResponse = await uploadPromise;
  expect(uploadResponse.status()).toBe(201);
  const uploaded = await uploadResponse.json();
  expect(uploaded.purpose).toBe("garment");
  expect(uploaded.visibility).toBe("private");
  expect(uploaded.storage_path).toBeUndefined();

  const preview = page.locator(`img[alt="Garment image ${uploaded.id}"]`);
  await expect(preview).toBeVisible();
  // The picture arrives a moment after its frame.
  await expect
    .poll(() => preview.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0))
    .toBe(true);

  // Reload: the image must come back from GET /garment-images, not component state.
  const listPromise = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/v1/garment-images") &&
      response.request().method() === "GET",
  );
  await page.reload();
  const listResponse = await listPromise;
  expect(listResponse.status()).toBe(200);
  const listed = await listResponse.json();
  expect(listed.items.map((item: { id: string }) => item.id)).toContain(uploaded.id);
  await expect(preview).toBeVisible();
  await expect(page.getByText("1 saved")).toBeVisible();

  const deletePromise = page.waitForResponse(
    (response) =>
      response.url().endsWith(`/api/v1/garment-images/${uploaded.id}`) &&
      response.request().method() === "DELETE",
  );
  await page
    .getByRole("button", { name: `Delete garment image ${uploaded.id}` })
    .click();
  const deleteResponse = await deletePromise;
  expect(deleteResponse.status()).toBe(200);
  expect(await deleteResponse.json()).toEqual({
    deleted: true,
    id: uploaded.id,
  });
  await expect(preview).toHaveCount(0);
  await expect(page.getByText("No garment images yet")).toBeVisible();

  await page.reload();
  await expect(page.getByText("No garment images yet")).toBeVisible();
  await expect(page.getByText("0 saved").first()).toBeVisible();

  expect(pageErrors).toEqual([]);
  expect(consoleErrors).toEqual([]);
});

test("garment upload rejects oversized files client-side and malformed files server-side", async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await signUpFresh(page);
  await page.goto("/wardrobe");
  await expect(page.getByText("No garment images yet")).toBeVisible();

  await page
    .locator('input[aria-label="Upload garment image"]')
    .setInputFiles({
      name: "huge.png",
      mimeType: "image/png",
      buffer: Buffer.alloc(5 * 1024 * 1024 + 1),
    });
  await expect(page.getByText("Garment image must be 5 MB or smaller.")).toBeVisible();
  await expect(page.locator('img[alt^="Garment image "]')).toHaveCount(0);

  const uploadPromise = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/v1/garment-images") &&
      response.request().method() === "POST",
  );
  await page
    .locator('input[aria-label="Upload garment image"]')
    .setInputFiles({
      name: "disguised.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "\x89PNG\r\n\x1a\n<svg xmlns='http://www.w3.org/2000/svg'></svg>",
        "latin1",
      ),
    });
  const uploadResponse = await uploadPromise;
  expect(uploadResponse.status()).toBe(400);
  expect((await uploadResponse.json()).error.code).toBe("invalid_image");
  await expect(
    page.locator('p[role="alert"]').filter({ hasText: "Upload a valid JPEG or PNG image." }),
  ).toBeVisible();
  await expect(page.locator('img[alt^="Garment image "]')).toHaveCount(0);

  expect(pageErrors).toEqual([]);
});
