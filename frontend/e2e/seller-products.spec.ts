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

test("seller publishes, reloads, edits and archives an owned product without exposing it to another seller", async ({
  page,
  browser,
}) => {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });

  await signUpFresh(page, "seller");
  await page.goto("/wardrobe");
  await uploadFirstGarment(page);

  await page.goto("/seller");
  await expect(page.getByRole("heading", { name: "Seller Studio" })).toBeVisible();
  await expect(page.getByText("No products yet")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Publish product" }),
  ).toBeEnabled();

  const productName = `Murtaza Linen Set ${Date.now()}`;
  const editedName = `${productName} Edited`;
  await page.locator("#seller-name").fill(productName);
  await page.locator("#seller-description").fill("Hand-finished linen co-ord.");
  await page.locator("#seller-category").selectOption("Dresses");
  await page.locator("#seller-price").fill("8500");
  await page.locator("#seller-stock").fill("3");
  await page.locator("#seller-outlet").fill("Murtaza Studio");
  await page.locator("#seller-location").fill("Lahore");
  await page.locator("#seller-colour-name").fill("Sage");
  await page.getByRole("button", { name: "Size S" }).click();
  await page.getByRole("button", { name: "Style Formal" }).click();

  const createPromise = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/v1/seller/products") &&
      response.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Publish product" }).click();
  const createResponse = await createPromise;
  expect(createResponse.status()).toBe(201);
  const created = await createResponse.json();
  expect(created.name).toBe(productName);
  expect(created.price_minor).toBe(850000);
  expect(created.stock).toBe(3);
  expect(created.status).toBe("active");
  expect(created.is_sample).toBe(false);
  expect(created.sizes).toEqual(expect.arrayContaining(["S", "M"]));
  expect(created.style_tags).toEqual(expect.arrayContaining(["Formal"]));
  expect(created.colours[0]).toEqual({ name: "Sage", hex: "#9CAF88" });
  expect(created.image_url).toContain(`/api/v1/media/garment-images/${created.garment_image_id}`);

  const card = page.getByTestId(`seller-product-${created.id}`);
  await expect(card).toContainText(productName);
  await expect(card).toContainText("PKR 8,500");
  await expect(card).toContainText("Stock: 3");
  await expect(card).toContainText("Active");
  await expect(page.getByText("1 listed")).toBeVisible();

  // Reload proves persistence comes from the seller API.
  const listPromise = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/v1/seller/products") &&
      response.request().method() === "GET",
  );
  await page.reload();
  const listResponse = await listPromise;
  expect(listResponse.status()).toBe(200);
  const listed = await listResponse.json();
  expect(listed.items.map((item: { id: string }) => item.id)).toContain(created.id);
  await expect(card).toContainText(productName);
  await expect(card).toContainText("PKR 8,500");

  // Published active product is visible in the public catalog.
  await page.goto(`/brands?q=${encodeURIComponent(productName)}`);
  await expect(page.getByTestId(`product-card-${created.id}`)).toBeVisible();
  await expect(page.getByText(productName)).toBeVisible();
  await expect(page.getByText(/1 of \d+ items found/)).toBeVisible();

  // Owner edits the product; the change persists after reload.
  await page.goto("/seller");
  await expect(card).toBeVisible();
  await card.getByRole("button", { name: "Edit" }).click();
  await expect(page.locator("#seller-name")).toHaveValue(productName);
  await page.locator("#seller-name").fill(editedName);
  await page.locator("#seller-price").fill("9200");
  await page.locator("#seller-stock").fill("7");
  const updatePromise = page.waitForResponse(
    (response) =>
      response.url().endsWith(`/api/v1/seller/products/${created.id}`) &&
      response.request().method() === "PUT",
  );
  await page.getByRole("button", { name: "Save changes" }).click();
  const updateResponse = await updatePromise;
  expect(updateResponse.status()).toBe(200);
  const updated = await updateResponse.json();
  expect(updated.name).toBe(editedName);
  expect(updated.price_minor).toBe(920000);
  expect(updated.stock).toBe(7);
  await expect(card).toContainText(editedName);
  await expect(card).toContainText("PKR 9,200");
  await expect(card).toContainText("Stock: 7");

  await page.reload();
  await expect(page.getByTestId(`seller-product-${created.id}`)).toContainText(editedName);
  await expect(page.getByTestId(`seller-product-${created.id}`)).toContainText("PKR 9,200");

  // Another seller has an isolated studio and cannot see or edit the product.
  const otherContext = await browser.newContext();
  const otherPage = await otherContext.newPage();
  const otherEmail = await signUpFresh(otherPage, "other-seller");
  await otherPage.goto("/seller");
  await expect(otherPage.getByText("No products yet")).toBeVisible();
  await expect(otherPage.getByText(editedName)).toHaveCount(0);
  const tokenResponse = await otherPage.request.post(
    `http://${process.env.E2E_AUTH_HOST || "127.0.0.1:9099"}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake-api-key`,
    { data: { email: otherEmail, password: PASSWORD, returnSecureToken: true } },
  );
  expect(tokenResponse.status()).toBe(200);
  const otherToken = (await tokenResponse.json()).idToken as string;
  const foreignUpdate = await otherPage.request.put(
    `http://${process.env.E2E_API_HOST || "127.0.0.1:5000"}/api/v1/seller/products/${created.id}`,
    {
      headers: { Authorization: `Bearer ${otherToken}` },
      data: {
        name: "Hijacked",
        category: "Dresses",
        style_tags: [],
        colours: [],
        sizes: ["M"],
        price_minor: 100,
        stock: 99,
        garment_image_id: "missing",
      },
    },
  );
  expect(foreignUpdate.status()).toBe(404);
  await otherContext.close();

  // Owner archives; product disappears from the public catalog.
  await page.getByTestId(`seller-product-${created.id}`).getByRole("button", { name: "Archive" }).click();
  await expect(page.getByTestId(`seller-product-${created.id}`)).toContainText("Archived");
  await expect(
    page.getByTestId(`seller-product-${created.id}`).getByRole("button", { name: "Edit" }),
  ).toBeDisabled();
  await page.goto(`/brands?q=${encodeURIComponent(editedName)}`);
  await expect(page.getByText("No products match")).toBeVisible();
  await expect(page.getByTestId(`product-card-${created.id}`)).toHaveCount(0);

  expect(pageErrors).toEqual([]);
  expect(consoleErrors).toEqual([]);
});
