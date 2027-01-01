import path from "node:path";
import { expect, test } from "@playwright/test";

const SHOTS = process.env.E2E_SHOTS;
const photo = (name: string) => path.join(__dirname, "../public/img", name);

test("several pieces are worn together, layered, and a wrong photo can be deleted", async ({ page }) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  await page.goto("/sign-up");
  await page.getByPlaceholder("Murtaza", { exact: true }).fill("Demo Visitor");
  await page.getByPlaceholder("murtaza@modano.com", { exact: true }).fill(`outfit-${Date.now()}@modano.com`);
  await page.locator('input[autocomplete="new-password"]').nth(0).fill("Secret123!");
  await page.locator('input[autocomplete="new-password"]').nth(1).fill("Secret123!");
  await page.getByRole("button", { name: /Create account/ }).click();
  await page.waitForURL("**/dashboard");

  const statusPromise = page.waitForResponse((response) => response.url().endsWith("/ai/status"));
  await page.goto("/try-on");
  test.skip((await (await statusPromise).json()).tryon_live, "Live AI is on; run with GEMINI_MOCK=true.");
  await page.getByRole("button", { name: "Allow photo processing", exact: true }).click();
  await page.getByLabel("Upload your photo").setInputFiles(photo("avatar-men.jpg"));
  await expect(page.getByRole("button", { name: "Use photo 1" })).toHaveAttribute("aria-pressed", "true");
  await page.getByLabel("Upload your photo").setInputFiles(photo("scene-rail.jpg"));
  await expect(page.getByRole("button", { name: "Use photo 2" })).toBeVisible();

  // The wrong photo is asked about once, then gone for good.
  await page.getByRole("button", { name: "Delete photo 1" }).click();
  await page.getByRole("button", { name: "Keep" }).click();
  await expect(page.getByRole("button", { name: "Use photo 2" })).toBeVisible();
  await page.getByRole("button", { name: "Delete photo 1" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("button", { name: "Use photo 2" })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("button", { name: "Use photo 1" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Use photo 2" })).toHaveCount(0);

  // Trousers, a shirt and a jacket go together. A second pair of trousers replaces the first.
  await page.getByRole("button", { name: "Shop", exact: true }).click();
  await page.getByRole("button", { name: /^See all/ }).click();
  const pick = (name: string) => page.getByRole("button", { name: new RegExp(`^${name}`) }).click();
  const chosen = page.getByRole("list", { name: "Chosen pieces" }).getByRole("listitem");
  await pick("Brown Biker Jacket");
  await pick("Camel Tailored Trousers");
  await pick("Olive Linen Shirt");
  await expect(chosen).toHaveCount(3);
  await expect(chosen.nth(0)).toContainText("Lower half");
  await expect(chosen.nth(1)).toContainText(/Olive Linen Shirt\s*Underneath/);
  await expect(chosen.nth(2)).toContainText(/Brown Biker Jacket\s*On top/);
  await pick("Ivory Wide-Leg Trousers");
  await expect(chosen).toHaveCount(3);
  await expect(page.getByText("Ivory Wide-Leg Trousers takes the place of Camel Tailored Trousers.")).toBeVisible();

  // Two shirts are layered, and either can be the one on top.
  await page.getByRole("button", { name: "Take off Brown Biker Jacket" }).click();
  await pick("Terracotta Linen Shirt");
  await expect(chosen.nth(2)).toContainText(/Terracotta Linen Shirt\s*On top/);
  await page.getByRole("button", { name: "Change which one is on top" }).click();
  await expect(chosen.nth(2)).toContainText(/Olive Linen Shirt\s*On top/);
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "12-outfit.png") });

  await page.getByRole("checkbox").check();
  const sent = page.waitForRequest((r) => r.url().endsWith("/tryon") && r.method() === "POST");
  await page.getByRole("button", { name: "Try it on" }).click();
  expect((await sent).postDataJSON().also).toHaveLength(2);
  await expect(page.getByRole("img", { name: /Sample preview for Ivory Wide-Leg Trousers, Terracotta Linen Shirt, Olive Linen Shirt/ })).toBeVisible();
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "13-outfit-result.png") });

  // A dress replaces the shirts and trousers.
  await page.getByRole("button", { name: "Change the outfit" }).click();
  await pick("Emerald Embroidered Gown");
  await expect(chosen).toHaveCount(1);
  await expect(chosen).toContainText("Whole outfit");
  expect(problems).toEqual([]);
});
