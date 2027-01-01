import { test, expect } from "@playwright/test";

const PASSWORD = "Secret123!";

function isCatalogResponse(response: import("@playwright/test").Response) {
  return (
    response.request().method() === "GET" &&
    new URL(response.url()).pathname.endsWith("/api/v1/products")
  );
}

test("catalog browse, search and filters persist across reload with labelled sample data", async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => pageErrors.push(error.message));

  const email = `catalog-${Date.now()}-${Math.random().toString(16).slice(2, 8)}@modano.com`;
  await page.goto("/sign-up");
  await page.getByPlaceholder("Murtaza", { exact: true }).fill("Murtaza");
  await page.getByPlaceholder("murtaza@modano.com", { exact: true }).fill(email);
  await page.locator('input[autocomplete="new-password"]').nth(0).fill(PASSWORD);
  await page.locator('input[autocomplete="new-password"]').nth(1).fill(PASSWORD);
  await page.getByRole("button", { name: /Create account/ }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  const initialPromise = page.waitForResponse(isCatalogResponse);
  await page.goto("/brands");
  const initialResponse = await initialPromise;
  expect(initialResponse.status()).toBe(200);
  const initial = await initialResponse.json();
  expect(initial.catalog_total).toBe(52);
  expect(initial.total).toBe(52);
  expect(initial.is_sample_catalog).toBe(true);
  expect(initial.items).toHaveLength(52);
  expect(
    initial.items.every(
      (item: { is_sample: boolean; sample_notice: string }) =>
        item.is_sample &&
        /not live brand inventory|nothing is shipped/i.test(item.sample_notice),
    ),
  ).toBe(true);

  await expect(
    page.getByText(/52 clearly labelled demo products/i),
  ).toBeVisible();
  await expect(
    page.getByText(/not live brand inventory or availability/i),
  ).toBeVisible();
  await expect(page.getByText("SAMPLE PRODUCT").first()).toBeVisible();
  await expect(page.getByText("PKR 7,400")).toBeVisible();
  await expect(page.getByText("Olive Linen Shirt")).toBeVisible();
  await expect(page.getByText("52 items found")).toBeVisible();

  // Search updates the URL and results; reload proves persistence.
  const searchPromise = page.waitForResponse((response) => {
    if (!isCatalogResponse(response)) return false;
    return new URL(response.url()).searchParams.get("q") === "olive";
  });
  await page.getByLabel("Search catalog").fill("olive");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  const searchResponse = await searchPromise;
  expect(searchResponse.status()).toBe(200);
  const searched = await searchResponse.json();
  expect(searched.total).toBe(2);
  expect(searched.items.map((item: { name: string }) => item.name)).toEqual(
    expect.arrayContaining(["Olive Linen Shirt", "Olive Pleated Trousers"]),
  );
  await expect(page).toHaveURL(/q=olive/);
  await expect(page.getByLabel("Search catalog")).toHaveValue("olive");
  await expect(page.getByText("Olive Linen Shirt")).toBeVisible();
  await expect(page.getByText("Olive Pleated Trousers")).toBeVisible();
  await expect(page.getByText("Navy Embroidered Gown")).toHaveCount(0);
  await expect(page.getByText("2 of 52 items found")).toBeVisible();

  const reloadSearchPromise = page.waitForResponse((response) => {
    if (!isCatalogResponse(response)) return false;
    return new URL(response.url()).searchParams.get("q") === "olive";
  });
  await page.reload();
  const reloadSearchResponse = await reloadSearchPromise;
  expect(reloadSearchResponse.status()).toBe(200);
  expect((await reloadSearchResponse.json()).total).toBe(2);
  await expect(page.getByLabel("Search catalog")).toHaveValue("olive");
  await expect(page.getByText("Olive Linen Shirt")).toBeVisible();

  // Reset filters returns to the full sample catalogue.
  const resetPromise = page.waitForResponse((response) => {
    if (!isCatalogResponse(response)) return false;
    return new URL(response.url()).search === "";
  });
  await page.getByRole("button", { name: "Reset filters" }).click();
  const resetResponse = await resetPromise;
  expect(resetResponse.status()).toBe(200);
  expect((await resetResponse.json()).total).toBe(52);
  await expect(page).toHaveURL(/\/brands$/);
  await expect(page.getByText("52 items found")).toBeVisible();

  // Category filter persists across reload.
  const categoryPromise = page.waitForResponse((response) => {
    if (!isCatalogResponse(response)) return false;
    return new URL(response.url()).searchParams.get("category") === "Knitwear";
  });
  await page.getByLabel("Category").selectOption("Knitwear");
  const categoryResponse = await categoryPromise;
  expect(categoryResponse.status()).toBe(200);
  const knitwear = await categoryResponse.json();
  expect(knitwear.total).toBe(14);
  await expect(page).toHaveURL(/category=Knitwear/);
  await expect(page.getByLabel("Category")).toHaveValue("Knitwear");
  await expect(page.getByText("14 of 52 items found")).toBeVisible();
  await expect(page.getByText("Rust Open Cardigan")).toBeVisible();
  await expect(page.getByText("Olive Linen Shirt")).toHaveCount(0);

  const reloadCategoryPromise = page.waitForResponse((response) => {
    if (!isCatalogResponse(response)) return false;
    return new URL(response.url()).searchParams.get("category") === "Knitwear";
  });
  await page.reload();
  const reloadCategoryResponse = await reloadCategoryPromise;
  expect(reloadCategoryResponse.status()).toBe(200);
  expect((await reloadCategoryResponse.json()).total).toBe(14);
  await expect(page.getByLabel("Category")).toHaveValue("Knitwear");
  await expect(page.getByText("Rust Open Cardigan")).toBeVisible();
  await expect(page.getByText("14 of 52 items found")).toBeVisible();

  // Combined style + category filter persists across reload.
  const stylePromise = page.waitForResponse((response) => {
    if (!isCatalogResponse(response)) return false;
    const url = new URL(response.url());
    return (
      url.searchParams.get("category") === "Knitwear" &&
      url.searchParams.get("style") === "Couture"
    );
  });
  await page.getByRole("button", { name: "Couture", exact: true }).click();
  const styleResponse = await stylePromise;
  expect(styleResponse.status()).toBe(200);
  expect((await styleResponse.json()).total).toBe(3);
  const coutureButton = page.getByRole("button", {
    name: "Couture",
    exact: true,
  });
  await expect(coutureButton).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("3 of 52 items found")).toBeVisible();
  await expect(page.getByText("Plum Ribbed Cardigan")).toBeVisible();
  await expect(page.getByText("Terracotta Ribbed Cardigan")).toHaveCount(0);

  const reloadStylePromise = page.waitForResponse((response) => {
    if (!isCatalogResponse(response)) return false;
    const url = new URL(response.url());
    return (
      url.searchParams.get("category") === "Knitwear" &&
      url.searchParams.get("style") === "Couture"
    );
  });
  await page.reload();
  const reloadStyleResponse = await reloadStylePromise;
  expect(reloadStyleResponse.status()).toBe(200);
  expect((await reloadStyleResponse.json()).total).toBe(3);
  await expect(coutureButton).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Category")).toHaveValue("Knitwear");
  await expect(page.getByText("3 of 52 items found")).toBeVisible();

  expect(pageErrors).toEqual([]);
  expect(consoleErrors).toEqual([]);
});
