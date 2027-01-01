import path from "node:path";
import { expect, test, type Browser } from "@playwright/test";

/** One member sells, somebody who signs up later finds it, tries it on and buys it. */

const IMG = path.join(__dirname, "../public/img");
const SHOTS = process.env.E2E_SHOTS;

async function newMember(browser: Browser, name: string, problems: string[]) {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  page.setDefaultTimeout(15_000);
  page.on("pageerror", (error) => problems.push(`${name}: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(`${name}: ${message.text()}`);
  });
  await page.goto("/sign-up");
  await page.getByPlaceholder("Murtaza", { exact: true }).fill(name);
  await page.getByPlaceholder("murtaza@modano.com", { exact: true }).fill(`${name}-${Date.now()}@modano.com`.toLowerCase());
  await page.locator('input[autocomplete="new-password"]').nth(0).fill("Secret123!");
  await page.locator('input[autocomplete="new-password"]').nth(1).fill("Secret123!");
  await page.getByRole("button", { name: /Create account/ }).click();
  await page.waitForURL("**/dashboard");
  return page;
}

test("a piece one member sells reaches a new member, who buys it, and the seller sees the sale", async ({ browser }) => {
  test.setTimeout(150_000);
  const problems: string[] = [];
  const stamp = Date.now().toString(36);
  const blazer = `Street Blazer ${stamp}`;
  const scarf = `Loved Blazer ${stamp}`;

  const seller = await newMember(browser, "Sana", problems);
  await seller.goto("/wardrobe");
  await seller.locator('input[aria-label="Upload garment image"]').setInputFiles(path.join(IMG, "look-blazer.jpg"));
  await seller.getByRole("button", { name: "Add to my wardrobe" }).click();
  await expect(seller.getByRole("link", { name: /^Sell\b/ }).first()).toBeVisible();

  await seller.goto("/seller");
  await seller.getByLabel("Product name").fill(blazer);
  await seller.getByLabel("Category").selectOption("Outerwear");
  await seller.getByLabel("Price (PKR)").fill("6500");
  await seller.getByLabel("Main colour").fill("Black");
  await expect(seller.locator("#seller-colour-hex")).toHaveValue("#1f1f1d");
  await seller.getByRole("button", { name: "Style Casual" }).click();
  await seller.getByRole("button", { name: "Style Streetwear" }).click();
  await seller.getByRole("button", { name: "Publish product" }).click();
  await expect(seller.getByText("1 listed")).toBeVisible();

  await seller.goto("/thrift");
  await seller.getByRole("button", { name: /Sell & manage/ }).click();
  await seller.getByLabel("Title").fill(scarf);
  await seller.getByLabel("Price (PKR)").fill("3000");
  await seller.getByRole("button", { name: /Publish listing/ }).click();
  await expect(seller.getByText("1 listed")).toBeVisible();

  // Only now does the buyer sign up, and says which styles they wear.
  const buyer = await newMember(browser, "Hina", problems);
  await buyer.goto("/brands");
  await buyer.getByRole("link", { name: "Choose the styles you wear" }).click();
  await buyer.waitForURL("**/profile#preferences");
  await buyer.getByRole("button", { name: "Streetwear" }).click();
  await buyer.getByRole("button", { name: "Save preferences" }).click();
  await expect(buyer.getByRole("button", { name: "Saved" })).toBeVisible();

  await buyer.goto("/brands");
  await expect(buyer.getByText("Your styles come first: Streetwear.")).toBeVisible();
  const first = buyer.getByTestId(/^product-card-/).first();
  await expect(first).toContainText(blazer);
  await expect(first).toContainText("Your style: Streetwear");
  if (SHOTS) await buyer.screenshot({ path: path.join(SHOTS, "20-buyer-shop.png") });

  // Their own photo, with the seller's piece.
  await first.getByRole("link", { name: `Try on ${blazer}` }).click();
  await buyer.waitForURL("**/try-on**");
  await buyer.getByRole("button", { name: "Allow photo processing", exact: true }).click();
  await buyer.getByLabel("Upload your photo").setInputFiles(path.join(IMG, "avatar-men.jpg"));
  await buyer.getByRole("checkbox").check();
  await expect(buyer.getByRole("list", { name: "Chosen pieces" })).toContainText(blazer);
  await buyer.getByRole("button", { name: "Try it on" }).click();
  await expect(buyer.getByRole("img", { name: new RegExp(blazer) })).toBeVisible();

  await buyer.goto("/wallet");
  await buyer.getByRole("button", { name: /Add demo credit/ }).click();
  await expect(buyer.getByRole("button", { name: "Demo credit added" })).toBeVisible();

  await buyer.goto("/brands");
  await first.getByRole("button", { name: "Add to cart" }).click();
  await expect(first.getByText("Added to cart")).toBeVisible();
  await buyer.goto("/cart");
  await expect(buyer.getByText(blazer)).toBeVisible();
  await buyer.getByRole("button", { name: "Pay with Modano wallet" }).click();
  await expect(buyer.getByText(/Order placed/)).toBeVisible();

  await buyer.goto("/thrift");
  const loved = buyer.getByTestId(/^thrift-card-/).filter({ hasText: scarf });
  await expect(loved).toBeVisible();
  await loved.getByRole("button", { name: "Buy" }).click();
  await buyer.getByRole("dialog").getByRole("button", { name: "Pay with wallet" }).click();
  await expect(buyer.getByRole("dialog").getByText("It is yours")).toBeVisible();
  await buyer.goto("/thrift");
  await expect(buyer.getByTestId(/^thrift-card-/).first()).toBeVisible();
  await expect(loved).toHaveCount(0);

  // The seller is told everywhere it matters.
  await seller.goto("/seller");
  const sales = seller.getByRole("region", { name: "Your sales" });
  await expect(sales.getByRole("listitem")).toHaveCount(2);
  await expect(sales).toContainText(`${blazer}, size M ×1`);
  await expect(sales).toContainText(scarf);
  await expect(seller.getByText("Stock: 0")).toBeVisible();
  if (SHOTS) await seller.screenshot({ path: path.join(SHOTS, "21-seller-sales.png") });
  await seller.goto("/dashboard");
  await expect(seller.getByText("You sold a piece")).toHaveCount(2);
  await expect(seller.getByText("PKR 9,500").first()).toBeVisible();
  expect(problems).toEqual([]);
});
