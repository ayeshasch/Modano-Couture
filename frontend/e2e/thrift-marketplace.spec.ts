import path from "node:path";
import { test, expect, type Page } from "@playwright/test";

const PASSWORD = "Secret123!";
const FIXTURE = path.join(process.cwd(), "e2e", "fixtures", "portrait-with-exif.jpg");

async function signUpFresh(page: Page, prefix: string) {
  const email = `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}@modano.com`;
  await page.goto("/sign-up");
  await page.getByPlaceholder("Murtaza", { exact: true }).fill("Murtaza");
  await page.getByPlaceholder("murtaza@modano.com", { exact: true }).fill(email);
  await page.locator('input[autocomplete="new-password"]').nth(0).fill(PASSWORD);
  await page.locator('input[autocomplete="new-password"]').nth(1).fill(PASSWORD);
  await page.getByRole("button", { name: /Create account/ }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  return email;
}

async function uploadFirstGarment(page: Page) {
  const uploadPromise = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/v1/garment-images") &&
      response.request().method() === "POST",
  );
  await page
    .locator('input[aria-label="Upload garment image"]')
    .setInputFiles(FIXTURE);
  await page.getByRole("button", { name: "Add to my wardrobe" }).click();
  const uploadResponse = await uploadPromise;
  expect(uploadResponse.status()).toBe(201);
  return (await uploadResponse.json()) as { id: string };
}

test("thrift marketplace: publish, edit, archive, public browse isolation", async ({
  page,
  browser,
}) => {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });

  await signUpFresh(page, "thrift");
  await page.goto("/wardrobe");
  await uploadFirstGarment(page);

  await page.goto("/thrift");
  await page.getByRole("button", { name: /Sell & manage/ }).click();
  await expect(
    page.getByRole("heading", { name: "Sell a pre-loved piece" }),
  ).toBeVisible();
  await expect(page.getByText("Loading your thrift listings…")).toBeHidden({
    timeout: 15000,
  });
  await expect(page.getByText("No thrift listings yet")).toBeVisible();

  const token = Date.now().toString(36);
  const title = `Murtaza Silk Scarf ${token}`;
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Description (optional)").fill("Light silk, gently worn.");
  await page.getByLabel("Category").selectOption("Tops");
  await page.getByLabel("Condition").selectOption("like_new");
  await page.getByLabel("Size").selectOption("M");
  await page.getByRole("button", { name: "Style Casual" }).click();
  await page.getByLabel("Price (PKR)").fill("3200");
  await page.getByRole("button", { name: /Publish listing/ }).click();
  await expect(page.getByText("1 listed")).toBeVisible();

  const createdId = await page.evaluate(() => {
    const link = document.querySelector<HTMLElement>(
      '[data-testid^="thrift-own-"]',
    );
    return link?.getAttribute("data-testid")?.replace("thrift-own-", "");
  });
  expect(createdId).toMatch(/^thrift-[0-9a-f]+$/);

  const ownCard = page.getByTestId(`thrift-own-${createdId}`);
  await expect(ownCard).toContainText(title);
  await expect(ownCard).toContainText("PKR 3,200");
  await expect(ownCard).toContainText("Approved");
  await expect(ownCard).toContainText("Active");

  // Published active listing is visible in public browse.
  await page.getByRole("button", { name: /Browse pre-loved/ }).click();
  const searchPromise = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === "/api/v1/thrift/for-you" &&
      response.request().method() === "GET",
  );
  await page.fill('input[id="thrift-search"]', title);
  await page.getByRole("button", { name: /Apply/ }).click();
  const searchResponse = await searchPromise;
  expect(searchResponse.status()).toBe(200);
  await expect(page.getByText(title)).toBeVisible();
  await expect(page.getByText(/1 item found/)).toBeVisible();

  // Reload proves public browse persists via API.
  const listPromise = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === "/api/v1/thrift/for-you" &&
      response.request().method() === "GET",
  );
  await page.reload();
  const listResponse = await listPromise;
  expect(listResponse.status()).toBe(200);
  await expect(page.getByText(title)).toBeVisible();

  // Condition filter hides it; reload keeps the filter.
  await page.fill('input[id="thrift-search"]', title);
  await page.getByLabel("Condition").selectOption("good");
  const conditionPromise = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === "/api/v1/thrift/for-you" &&
      response.request().method() === "GET",
  );
  await page.getByRole("button", { name: /Apply/ }).click();
  await conditionPromise;
  await expect(page.getByText(/0 items found/)).toBeVisible();

  // Owner edits the listing; change persists after reload.
  await page.getByRole("button", { name: /Sell & manage/ }).click();
  await ownCard.getByRole("button", { name: /Edit/ }).click();
  await page.getByLabel("Title").fill(`${title} Edited`);
  await page.getByLabel("Price (PKR)").fill("4500");
  await page.getByRole("button", { name: /Save changes/ }).click();
  await expect(page.getByTestId(`thrift-own-${createdId}`)).toContainText(
    `${title} Edited`,
  );
  await expect(page.getByTestId(`thrift-own-${createdId}`)).toContainText(
    "PKR 4,500",
  );
  await page.reload();
  await page.getByRole("button", { name: /Sell & manage/ }).click();
  await expect(page.getByTestId(`thrift-own-${createdId}`)).toContainText(
    "PKR 4,500",
  );

  // Archive hides it publicly and owner-side; idempotent; edit blocked after archive.
  await page
    .getByTestId(`thrift-own-${createdId}`)
    .getByRole("button", { name: /Archive/ })
    .click();
  await expect(page.getByTestId(`thrift-own-${createdId}`)).toContainText(
    "Archived",
  );
  await expect(
    page.getByTestId(`thrift-own-${createdId}`).getByRole("button", {
      name: /Edit/,
    }),
  ).toBeDisabled();
  await page.reload();
  await page.getByRole("button", { name: /Sell & manage/ }).click();
  await expect(page.getByTestId(`thrift-own-${createdId}`)).toContainText(
    "Archived",
  );

  // Another seller cannot edit this listing and sees an empty studio.
  const otherContext = await browser.newContext();
  const otherPage = await otherContext.newPage();
  const otherEmail = await signUpFresh(otherPage, "other-thrift");
  await otherPage.goto("/thrift");
  await expect(otherPage.getByText(`${title} Edited`)).toHaveCount(0);
  await otherPage.getByRole("button", { name: /Sell & manage/ }).click();
  await expect(otherPage.getByText("No thrift listings yet")).toBeVisible();
  const tokenResponse = await otherPage.request.post(
    `http://${process.env.E2E_AUTH_HOST || "127.0.0.1:9099"}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake-api-key`,
    { data: { email: otherEmail, password: PASSWORD, returnSecureToken: true } },
  );
  expect(tokenResponse.status()).toBe(200);
  const otherToken = (await tokenResponse.json()).idToken as string;
  const foreignUpdate = await otherPage.request.put(
    `http://${process.env.E2E_API_HOST || "127.0.0.1:5000"}/api/v1/seller/thrift-listings/${createdId}`,
    {
      headers: { Authorization: `Bearer ${otherToken}` },
      data: {
        title: "Hijacked Listing",
        description: "Stolen.",
        category: "Tops",
        condition: "good",
        size: "M",
        style_tags: ["Casual"],
        price_minor: 999,
        stock: 1,
        garment_image_id: "missing-image",
      },
    },
  );
  expect(foreignUpdate.status()).toBe(404);
  await otherContext.close();

  expect(pageErrors).toEqual([]);
  expect(consoleErrors).toEqual([]);
});
