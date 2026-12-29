import path from "node:path";
import { test, expect, type Page } from "@playwright/test";

const PASSWORD = "Secret123!";
const FIXTURE = path.join(process.cwd(), "e2e", "fixtures", "portrait-with-exif.jpg");

async function signUp(page: Page, prefix: string): Promise<void> {
  const email = `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}@modano.com`;
  await page.goto("/sign-up");
  await page.getByPlaceholder("Murtaza", { exact: true }).fill("Murtaza");
  await page.getByPlaceholder("murtaza@modano.com", { exact: true }).fill(email);
  await page.locator('input[autocomplete="new-password"]').nth(0).fill(PASSWORD);
  await page.locator('input[autocomplete="new-password"]').nth(1).fill(PASSWORD);
  await page.getByRole("button", { name: /Create account/ }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

async function enablePhotoConsent(page: Page): Promise<void> {
  await page.goto("/profile");
  await page.getByRole("button", { name: /Couture preferences/ }).click();
  const photoConsent = page.getByRole("checkbox", { name: /Photo processing consent/ });
  await expect(photoConsent).toBeVisible();
  await photoConsent.check();
  await page.getByRole("button", { name: "Save preferences" }).click();
  await expect(page.getByRole("button", { name: "Saved" })).toBeVisible();
}

test("photo consent gate and real upload with stripped metadata preview", async ({
  page,
  request,
}) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on("console", (message) => {
    // The fixture has no face, so the skin tone reading is refused and the browser logs that.
    if (message.location().url.endsWith("/color-analysis")) return;
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await signUp(page, "photo-happy");

  // Consent starts off, so the upload is blocked before any request is sent.
  await page.goto("/avatar");
  await expect(page.getByText("Photo processing consent is off.")).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles(FIXTURE);
  await expect(page.locator('p[role="alert"]')).toContainText(
    /Enable photo processing consent/,
  );

  // Enable consent on the profile screen and verify it persists after reload.
  await enablePhotoConsent(page);
  await page.reload();
  await page.getByRole("button", { name: /Couture preferences/ }).click();
  await expect(
    page.getByRole("checkbox", { name: /Photo processing consent/ }),
  ).toBeChecked();

  // Upload a synthetic JPEG containing EXIF and GPS tags.
  await page.goto("/avatar");
  await expect(page.getByText("Photo processing consent is off.")).toHaveCount(0);

  const uploadResponsePromise = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/v1/photos") &&
      response.request().method() === "POST",
  );
  await page.locator('input[type="file"]').setInputFiles(FIXTURE);
  const uploadResponse = await uploadResponsePromise;
  expect(uploadResponse.status()).toBe(201);
  const uploaded = await uploadResponse.json();
  expect(uploaded.content_type).toBe("image/jpeg");
  expect(uploaded.width).toBe(96);
  expect(uploaded.height).toBe(128);
  expect(uploaded).not.toHaveProperty("storage_path");
  expect(uploaded.url).toContain(`/api/v1/media/photos/${uploaded.id}?`);

  await expect(page.locator('p[role="alert"]')).toHaveCount(0);
  await expect(page.getByText("96 x 128 photo uploaded")).toBeVisible();
  const preview = page.getByRole("img", { name: "Uploaded profile photo" });
  await expect(preview).toBeVisible();
  await expect
    .poll(() =>
      preview.evaluate(
        (img: HTMLImageElement) => img.complete && img.naturalWidth,
      ),
    )
    .toBe(96);

  const signedUrl = await preview.getAttribute("src");
  expect(signedUrl).toContain(`/api/v1/media/photos/${uploaded.id}?`);
  const media = await request.get(signedUrl!);
  expect(media.status()).toBe(200);
  expect(media.headers()["content-type"]).toBe("image/jpeg");
  const bytes = await media.body();
  expect(bytes.length).toBeGreaterThan(100);
  expect(bytes[0]).toBe(0xff);
  expect(bytes[1]).toBe(0xd8);
  expect(bytes.includes(Buffer.from("Synthetic Fixture"))).toBe(false);
  expect(bytes.includes(Buffer.from("Synthetic e2e image"))).toBe(false);

  // Tampered signature is rejected.
  const tampered = await request.get(
    `${signedUrl!.split("?")[0]}?expires=9999999999&signature=${"0".repeat(64)}`,
  );
  expect(tampered.status()).toBe(403);

  expect(pageErrors).toEqual([]);
  await expect(page.getByText(/No clear face was found/)).toBeVisible();
  expect(consoleErrors).toEqual([]);
});

test("server rejects a file disguised as PNG", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await signUp(page, "photo-invalid");
  await enablePhotoConsent(page);
  await page.goto("/avatar");

  const responsePromise = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/v1/photos") &&
      response.request().method() === "POST",
  );
  await page.locator('input[type="file"]').setInputFiles({
    name: "disguised.png",
    mimeType: "image/png",
    buffer: Buffer.from("this is not a real png image"),
  });
  const response = await responsePromise;
  expect(response.status()).toBe(400);
  const body = await response.json();
  expect(body.error.code).toBe("invalid_image");

  await expect(page.locator('p[role="alert"]')).toContainText(
    "Upload a valid JPEG or PNG image.",
  );
  await expect(page.getByRole("img", { name: "Uploaded profile photo" })).toHaveCount(0);
  expect(pageErrors).toEqual([]);
});
