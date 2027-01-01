import path from "node:path";
import { expect, test, type Page } from "@playwright/test";

/** The single-account walk-through shown at the open house, start to finish. */

const SAREE = path.join(process.cwd(), "..", "backend", "app", "assets", "clothes", "burgundy_saree.jpg");
const PHOTO = path.join(__dirname, "../public/img/avatar-men.jpg");
const SHOTS = process.env.E2E_SHOTS;

async function shot(page: Page, name: string) {
  if (!SHOTS) return;
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true });
}

async function signUp(page: Page, name: string) {
  const email = `${name}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}@modano.com`;
  await page.goto("/sign-up");
  await page.getByPlaceholder("Murtaza", { exact: true }).fill("Demo Visitor");
  await page.getByPlaceholder("murtaza@modano.com", { exact: true }).fill(email);
  await page.locator('input[autocomplete="new-password"]').nth(0).fill("Secret123!");
  await page.locator('input[autocomplete="new-password"]').nth(1).fill("Secret123!");
  await page.getByRole("button", { name: /Create account/ }).click();
  await page.waitForURL("**/dashboard");
}

let problems: string[] = [];
test.beforeEach(({ page }) => {
  problems = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
});
test.afterEach(() => {
  expect(problems).toEqual([]);
});

test("photo, avatar, try-on, colours and stylist work for one account", async ({ page }) => {
  await signUp(page, "studio");
  await shot(page, "01-overview");

  // Tests must never spend money, so they stop here when real Gemini is switched on.
  const statusPromise = page.waitForResponse((response) => response.url().endsWith("/ai/status"));
  await page.goto("/avatar");
  const status = await (await statusPromise).json();
  test.skip(status.avatar_live || status.tryon_live, "Live AI is on; run with GEMINI_MOCK=true.");
  await page.getByRole("button", { name: "Allow photo processing" }).click();
  await expect(page.getByText("Photo processing consent is off.")).toHaveCount(0);
  await page.locator('input[type="file"]').setInputFiles(PHOTO);
  await expect(page.getByRole("img", { name: "Uploaded profile photo" })).toBeVisible();
  await page.getByRole("button", { name: "Men's", exact: true }).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create my avatar" }).click();
  await expect(page.getByRole("img", { name: "Generated AI avatar" })).toBeVisible();
  // Nothing was measured yet, so the first avatar follows the photo and is saved by itself.
  await expect(page.getByTestId("avatar-details")).toContainText("body and height in your photo");
  const SAVED = "Saved. Shop, thrift, wardrobe and tailor pieces are tried on this avatar.";
  await expect(page.getByText(SAVED)).toBeVisible();
  await expect(page.getByRole("button", { name: "Save measurements" })).toBeVisible();

  // Every control changes what goes into the next picture, and the screen says so.
  const photoTone = await page.getByTestId("skin-used").getAttribute("data-hex");
  await page.getByLabel("Height", { exact: true }).fill("180");
  await page.getByLabel("Chest or bust").fill("104");
  await page.getByLabel("Skin tone, darker or lighter").press("ArrowLeft");
  await page.getByLabel("Skin tone, darker or lighter").press("ArrowLeft");
  await page.getByLabel("Skin tone, darker or lighter").press("ArrowLeft");
  await expect(page.getByTestId("skin-used")).not.toHaveAttribute("data-hex", photoTone ?? "");
  const usedTone = await page.getByTestId("skin-used").getAttribute("data-hex");
  const sent = page.waitForRequest((r) => r.url().endsWith("/avatar") && r.method() === "POST");
  await page.getByRole("button", { name: "Update my avatar" }).click();
  expect((await sent).postDataJSON()).toMatchObject({ height_cm: 180, chest_cm: 104, skin_hex: usedTone });
  await expect(page.getByTestId("avatar-details")).toContainText("180 cm tall, bust or chest 104");
  await expect(page.getByTestId("avatar-details")).toContainText("corrected skin tone");
  await expect(page.getByText("Measurements saved")).toBeVisible();
  await expect(page.getByText(/^Not saved yet/)).toBeVisible();
  await shot(page, "02-avatar");

  // The adjusted avatar is used once it is saved, and it stays saved after leaving the page.
  await page.getByRole("button", { name: "Save this avatar" }).click();
  await expect(page.getByText(SAVED)).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Show this avatar" }).nth(0)).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText(SAVED)).toBeVisible();

  // The Try on button in the shop opens the fitting room with that piece chosen.
  await page.goto("/brands");
  await shot(page, "03-shop");
  await page.getByRole("link", { name: "Try on Truck Art Bloom Top" }).click();
  await page.waitForURL("**/try-on**");
  await expect(page.getByRole("img", { name: "Chosen person" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Use avatar 1" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Tick the box above to continue" })).toBeDisabled();
  await page.getByRole("checkbox").check();
  await shot(page, "04-tryon-ready");
  await page.getByRole("button", { name: "Try it on" }).click();
  const result = page.getByRole("img", { name: /Sample preview for|You wearing/ });
  await expect(result).toBeVisible();
  await expect
    .poll(() => result.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 100))
    .toBe(true);
  await shot(page, "05-tryon-result");
  await page.reload();
  await expect(page.getByRole("button", { name: /^Show / })).toHaveCount(1);

  await page.goto("/color-palette");
  await page.getByRole("button", { name: "Find my colours from this photo" }).click();
  await expect(page.getByText(/Saved from your photo/)).toBeVisible();
  await expect(page.getByTestId("palette-skin")).toBeVisible();
  await page.getByRole("button", { name: "Lilac" }).click();
  await expect(page.getByRole("region", { name: "Outfits in your colours" }).getByRole("listitem").first()).toBeVisible();
  await page.getByLabel(/Skin lightness/).press("ArrowRight");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Saved. The shop and stylist will use these colours.")).toBeVisible();
  await shot(page, "06-palette");

  // The shop follows the saved colours by itself, and still offers the rest.
  await page.goto("/brands");
  const bar = page.getByRole("region", { name: "Picked for you" });
  await expect(bar.getByRole("button", { name: "My colours" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("A colour you like").first()).toBeVisible();
  await expect(page.getByRole("region", { name: "More colours to explore" })).toBeVisible();
  await shot(page, "06b-shop-my-colours");
  await bar.getByRole("button", { name: "My size" }).click();
  await expect(page.getByText(/^Your size: /).first()).toBeVisible();
  await bar.getByRole("button", { name: "My colours" }).click();
  await expect(page.getByRole("region", { name: "More colours to explore" })).toHaveCount(0);

  await page.goto("/ai-personal-stylist");
  await page.getByLabel("Message to the stylist").fill("Formal dress under PKR 20000");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByRole("button", { name: "Add to cart" }).first()).toBeVisible();
  await shot(page, "07-stylist");
  await page.getByLabel("Message to the stylist").fill("Which colours suit my face?");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByRole("list", { name: "Colours that suit you" })).toBeVisible();
  await expect(page.getByText(/undertone/)).toBeVisible();
  await page.waitForTimeout(600);
  await shot(page, "07b-stylist-colours");

  // Any idea is shown on the member's own avatar. After agreeing once it happens by itself.
  await page.getByRole("checkbox").click();
  await expect(page.getByRole("img", { name: / on you$/ })).toBeVisible();
  await page.getByLabel("Message to the stylist").fill("put a red saree on me");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByRole("img", { name: "Red saree on you" })).toBeVisible();
  await page.waitForTimeout(600);
  await shot(page, "07b2-stylist-on-me");
  await expect(page.getByRole("img", { name: "Red saree", exact: true })).toHaveCount(2);
  await page.getByRole("button", { name: "Save this design" }).last().click();
  await expect(page.getByRole("button", { name: "Saved to your designs" })).toBeDisabled();
  await page.waitForTimeout(600);
  await shot(page, "07c-stylist-saree");

  // The tailor page shows the described piece on the same saved avatar.
  await page.goto("/tailor");
  await page.getByLabel("Describe the piece").fill("Emerald lehenga with a gold border");
  await page.getByRole("button", { name: "Draw this piece" }).click();
  await expect(page.getByRole("img", { name: "Your saved avatar" })).toBeVisible();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "See it on my avatar" }).click();
  await expect(page.getByRole("img", { name: "The piece on your avatar" })).toBeVisible();
  await shot(page, "07d-tailor");

  // Real clothes pictures in the wardrobe; design pictures stay with the designs.
  await page.goto("/wardrobe");
  await page.getByRole("button", { name: "Add sample clothes" }).click();
  await expect(page.getByRole("img", { name: /^Garment image/ })).toHaveCount(4);
  await expect(page.getByLabel("Name of Burgundy embroidered saree")).toHaveValue("Burgundy embroidered saree");
  await shot(page, "07e-wardrobe");
  await page.getByRole("button", { name: "Saved designs", exact: true }).click();
  await expect(page.getByRole("img", { name: "Red saree" })).toBeVisible();

  // "My wardrobe" uses only those clothes.
  await page.goto("/ai-personal-stylist");
  await page.getByRole("button", { name: "My wardrobe" }).click();
  await page.getByRole("button", { name: "Something of mine for the office" }).first().click();
  const own = page.getByRole("list", { name: "From your wardrobe" });
  await expect(own.getByRole("listitem")).toHaveCount(2);
  await page.getByRole("checkbox").click();
  await expect(page.getByRole("img", { name: / on you$/ })).toBeVisible();
  await page.waitForTimeout(600);
  await shot(page, "07f-stylist-wardrobe");

  // A photo of clothes attached to the chat is kept in the wardrobe and put on the member.
  await page.getByLabel("Upload garment image").setInputFiles(SAREE);
  await page.getByLabel("Which piece do you want?").fill("Wine saree");
  await shot(page, "07g-stylist-attach");
  await page.getByRole("button", { name: "Show it on me" }).click();
  await expect(page.getByRole("img", { name: "Wine saree on you" })).toBeVisible();
  await page.waitForTimeout(600);
  await shot(page, "07h-stylist-attached");

  // The fitting room takes one too.
  await page.goto("/try-on");
  await page.getByLabel("Upload garment image").setInputFiles(SAREE);
  await page.getByLabel("Which piece do you want?").fill("Evening saree");
  await shot(page, "07i-tryon-attach");
  await page.getByRole("button", { name: "Use this piece" }).click();
  await expect(page.getByRole("button", { name: "Evening saree", exact: true })).toHaveAttribute("aria-pressed", "true");

  // A wardrobe piece goes on sale from the wardrobe itself, with a rating.
  await page.goto("/wardrobe");
  await page.getByLabel("Name of Black button blouse").fill("Black office blouse");
  await page.getByLabel("Name of Black button blouse").press("Enter");
  const named = page.getByRole("listitem").filter({ has: page.getByLabel("Name of Black office blouse") });
  await named.getByRole("link", { name: "Sell" }).click();
  await expect(page.getByLabel("Title")).toHaveValue("Black office blouse");
  await page.getByRole("radio", { name: "Fabric 5 of 5" }).check({ force: true });
  await page.getByLabel("Price (PKR)").fill("2500");
  await shot(page, "10b-thrift-sell");
  await page.getByRole("button", { name: "Publish listing" }).click();
  await expect(page.getByText("1 listed")).toBeVisible();
  await page.getByRole("button", { name: "Browse pre-loved" }).click();
  const mine = page.getByRole("article").filter({ hasText: "Black office blouse" });
  await expect(mine).toContainText("Seller’s rating: fabric 5, colour 4, stitching 4");
  await shot(page, "10c-thrift-rated");
  await page.getByRole("button", { name: "Sell & manage" }).click();
  await page.getByRole("button", { name: /^Archive/ }).click();

  // The same words can be taken to other second-hand shops.
  await page.getByRole("button", { name: "Other thrift shops" }).click();
  await page.getByLabel("What are you looking for?").fill("denim jacket");
  await expect(page.getByRole("link", { name: /Google/ })).toHaveAttribute("href", /google\.com\/search\?q=second%20hand%20denim%20jacket/);
  await expect(page.getByRole("link", { name: /OLX/ })).toHaveAttribute("rel", "noopener noreferrer");
  await shot(page, "10d-thrift-others");
});

test("wallet credit pays for the cart and a cancelled order is refunded", async ({ page }) => {
  await signUp(page, "wallet");
  await page.goto("/wallet");
  await page.getByRole("button", { name: /Add demo credit/ }).click();
  await expect(page.getByRole("button", { name: "Demo credit added" })).toBeDisabled();
  await expect(page.getByText("PKR 15,000").first()).toBeVisible();

  await page.goto("/brands");
  const card = page.getByTestId("product-card-merch-ajrak-dupatta");
  await card.getByRole("button", { name: "Add to cart" }).click();
  await expect(card.getByText("Added to cart")).toBeVisible();
  const sized = page.getByTestId("product-card-merch-couture-club-sweatshirt");
  await sized.getByRole("button", { name: "Add to cart" }).click();
  await expect(sized.getByRole("alert")).toHaveText("Choose a size first.");
  await sized.getByRole("button", { name: "M", exact: true }).click();
  await sized.getByRole("button", { name: "Add to cart" }).click();
  await expect(page.getByRole("link", { name: "Cart, 2 items" })).toBeVisible();

  await page.getByRole("link", { name: "Cart, 2 items" }).click();
  await page.getByRole("button", { name: "One more Ajrak Star Dupatta" }).click();
  await expect(page.getByText("PKR 11,800")).toBeVisible();
  await shot(page, "08-cart");
  await page.getByRole("button", { name: "Pay with Modano wallet" }).click();
  await expect(page.getByText(/Order placed\. PKR 11,800/)).toBeVisible();
  await expect(page.getByRole("banner").getByRole("link", { name: "Cart", exact: true })).toBeVisible();

  await page.goto("/wallet");
  await expect(page.getByText("PKR 3,200").first()).toBeVisible();
  await shot(page, "09-wallet");
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByText(/cancelled/)).toBeVisible();
  await expect(page.getByText("PKR 15,000").first()).toBeVisible();
});

test("a thrift piece is paid from the wallet and marked sold", async ({ page }) => {
  await signUp(page, "thrift");
  await page.goto("/wallet");
  await page.getByRole("button", { name: /Add demo credit/ }).click();
  await expect(page.getByRole("button", { name: "Demo credit added" })).toBeDisabled();

  await page.goto("/thrift");
  await shot(page, "10-thrift");
  const card = page.getByRole("article").filter({ hasText: "Black Turtleneck" }).first();
  await card.getByRole("button", { name: "Buy" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("PKR 15,000")).toBeVisible();
  await shot(page, "11-thrift-buy");
  await dialog.getByRole("button", { name: "Pay with wallet" }).click();
  await expect(dialog.getByText("It is yours")).toBeVisible();
  await dialog.getByRole("link", { name: "See my orders" }).click();
  await expect(page.getByText("PKR 13,600").first()).toBeVisible();
  // Refund it, so the piece is back on sale for the next run.
  await page.getByRole("button", { name: "Refund" }).click();
  await expect(page.getByText("PKR 15,000").first()).toBeVisible();
});

test("a design sketch and a tailor request are saved", async ({ page }) => {
  await signUp(page, "design");
  await page.goto("/wardrobe");
  await page.getByRole("button", { name: "Sketch an idea", exact: true }).click();
  await page.getByLabel("Describe your design").fill("Relaxed olive linen kurta");
  await page.getByRole("button", { name: "Sketch it" }).click();
  await page.getByRole("button", { name: "Save this design" }).last().click();
  await expect(page.getByText("Saved to your designs")).toBeVisible();
  await shot(page, "12-wardrobe");

  await page.goto("/profile");
  await page.getByRole("button", { name: /Measurements/ }).click();
  await page.getByLabel("Height (cm)").fill("165");
  await page.getByLabel("Waist (cm)").fill("72");
  await page.getByRole("button", { name: "Save measurements" }).click();
  await expect(page.getByRole("button", { name: "Saved" })).toBeVisible();
  await shot(page, "13-measurements");

  await page.goto("/tailor");
  await page.getByLabel("Describe the piece").fill("Sage gown with a cowl neck");
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page.getByText(/Request saved/)).toBeVisible();
  await expect(page.getByText(/Sage gown with a cowl neck/)).toBeVisible();
  await shot(page, "14-tailor");
});
