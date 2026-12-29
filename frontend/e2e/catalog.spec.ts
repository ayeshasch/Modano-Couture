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
  expect(initial.catalog_total).toBe(68);
  expect(initial.total).toBe(68);
  expect(initial.is_sample_catalog).toBe(true);
  expect(initial.items).toHaveLength(68);
  expect(
    initial.items.every(
      (item: { is_sample: boolean; sample_notice: string }) =>
        item.is_sample &&
        /not live brand inventory|nothing is shipped/i.test(item.sample_notice),
    ),
  ).toBe(true);

  await expect(
    page.getByText(/68 clearly labelled demo products/i),
  ).toBeVisible();
  await expect(
    page.getByText(/not live brand inventory or availability/i),
  ).toBeVisible();
  await expect(page.getByText("SAMPLE PRODUCT").first()).toBeVisible();
  await expect(page.getByText("PKR 8,900")).toBeVisible();
  await expect(page.getByText("Sage Linen Wrap Dress")).toBeVisible();
  await expect(page.getByText("68 items found")).toBeVisible();

  // Search updates the URL and results; reload proves persistence.
  const searchPromise = page.waitForResponse((response) => {
    if (!isCatalogResponse(response)) return false;
    return new URL(response.url()).searchParams.get("q") === "sage linen";
  });
  await page.getByLabel("Search catalog").fill("sage linen");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  const searchResponse = await searchPromise;
  expect(searchResponse.status()).toBe(200);
  const searched = await searchResponse.json();
  expect(searched.total).toBe(2);
  expect(searched.items.map((item: { name: string }) => item.name)).toEqual(
    expect.arrayContaining(["Sage Linen Wrap Dress", "Sage Linen Wide-Leg Pants"]),
  );
  await expect(page).toHaveURL(/q=sage(\+|%20)linen/);
  await expect(page.getByLabel("Search catalog")).toHaveValue("sage linen");
  await expect(page.getByText("Sage Linen Wrap Dress")).toBeVisible();
  await expect(page.getByText("Sage Linen Wide-Leg Pants")).toBeVisible();
  await expect(page.getByText("Terracotta Crepe Midi Dress")).toHaveCount(0);
  await expect(page.getByText("2 of 68 items found")).toBeVisible();

  const reloadSearchPromise = page.waitForResponse((response) => {
    if (!isCatalogResponse(response)) return false;
    return new URL(response.url()).searchParams.get("q") === "sage linen";
  });
  await page.reload();
  const reloadSearchResponse = await reloadSearchPromise;
  expect(reloadSearchResponse.status()).toBe(200);
  expect((await reloadSearchResponse.json()).total).toBe(2);
  await expect(page.getByLabel("Search catalog")).toHaveValue("sage linen");
  await expect(page.getByText("Sage Linen Wrap Dress")).toBeVisible();

  // Reset filters returns to the full sample catalogue.
  const resetPromise = page.waitForResponse((response) => {
    if (!isCatalogResponse(response)) return false;
    return new URL(response.url()).search === "";
  });
  await page.getByRole("button", { name: "Reset filters" }).click();
  const resetResponse = await resetPromise;
  expect(resetResponse.status()).toBe(200);
  expect((await resetResponse.json()).total).toBe(68);
  await expect(page).toHaveURL(/\/brands$/);
  await expect(page.getByText("68 items found")).toBeVisible();

  // Category filter persists across reload.
  const categoryPromise = page.waitForResponse((response) => {
    if (!isCatalogResponse(response)) return false;
    return new URL(response.url()).searchParams.get("category") === "Knitwear";
  });
  await page.getByLabel("Category").selectOption("Knitwear");
  const categoryResponse = await categoryPromise;
  expect(categoryResponse.status()).toBe(200);
  const knitwear = await categoryResponse.json();
  expect(knitwear.total).toBe(10);
  await expect(page).toHaveURL(/category=Knitwear/);
  await expect(page.getByLabel("Category")).toHaveValue("Knitwear");
  await expect(page.getByText("10 of 68 items found")).toBeVisible();
  await expect(page.getByText("Sage Ribbed Cardigan")).toBeVisible();
  await expect(page.getByText("Sage Linen Wrap Dress")).toHaveCount(0);

  const reloadCategoryPromise = page.waitForResponse((response) => {
    if (!isCatalogResponse(response)) return false;
    return new URL(response.url()).searchParams.get("category") === "Knitwear";
  });
  await page.reload();
  const reloadCategoryResponse = await reloadCategoryPromise;
  expect(reloadCategoryResponse.status()).toBe(200);
  expect((await reloadCategoryResponse.json()).total).toBe(10);
  await expect(page.getByLabel("Category")).toHaveValue("Knitwear");
  await expect(page.getByText("Sage Ribbed Cardigan")).toBeVisible();
  await expect(page.getByText("10 of 68 items found")).toBeVisible();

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
  expect((await styleResponse.json()).total).toBe(5);
  const coutureButton = page.getByRole("button", {
    name: "Couture",
    exact: true,
  });
  await expect(coutureButton).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("5 of 68 items found")).toBeVisible();
  await expect(page.getByText("Plum Mohair Jumper")).toBeVisible();
  await expect(page.getByText("Terracotta Wool Turtleneck")).toHaveCount(0);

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
  expect((await reloadStyleResponse.json()).total).toBe(5);
  await expect(coutureButton).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Category")).toHaveValue("Knitwear");
  await expect(page.getByText("5 of 68 items found")).toBeVisible();

  expect(pageErrors).toEqual([]);
  expect(consoleErrors).toEqual([]);
});
