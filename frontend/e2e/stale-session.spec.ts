import { test, expect, type Page } from "@playwright/test";

// Firebase Auth emulator only: "owner" is its built-in admin token.
const ACCOUNTS = `http://${process.env.E2E_AUTH_HOST || "127.0.0.1:9099"}/identitytoolkit.googleapis.com/v1/projects/demo-modano/accounts`;
const PASSWORD = "Secret123!";

async function admin(path: string, body: object) {
  const response = await fetch(`${ACCOUNTS}${path}`, {
    method: "POST",
    headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  expect(response.ok).toBe(true);
  return response.json();
}

async function signIn(page: Page, email: string) {
  await page.goto("/sign-in");
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(PASSWORD);
  await page.getByRole("button", { name: /^Sign in$/ }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: /^(Bonjour|Bonsoir)/ })).toBeVisible();
}

function countVisits(page: Page) {
  const visits: string[] = [];
  page.on("framenavigated", (frame) => {
    if (frame === page.mainFrame()) visits.push(new URL(frame.url()).pathname);
  });
  return visits;
}

for (const kind of ["revoked", "replaced", "deleted"] as const) {
  test(`an old sign-in that was ${kind} ends once and a new one works`, async ({ page }) => {
    const email = `stale-${kind}-${Date.now()}@modano.com`;
    const account = { email, password: PASSWORD, displayName: "Stale" };
    const { localId } = await admin("", account);
    await signIn(page, email);
    await page.waitForTimeout(1500);

    if (kind === "revoked") {
      await admin(":update", { localId, validSince: String(Math.floor(Date.now() / 1000)) });
    } else {
      await admin(":delete", { localId });
      if (kind === "replaced") await admin("", { ...account, localId });
    }

    const visits = countVisits(page);
    await page.goto("/sign-in");
    await page.waitForTimeout(6000);
    await expect(page).toHaveURL(/\/sign-in(#enter)?$/);
    await expect(page.locator('input[type="email"]')).toBeVisible();
    expect(visits.filter((path) => path === "/dashboard").length).toBeLessThanOrEqual(1);

    if (kind === "deleted") await admin("", { ...account, localId });
    await signIn(page, email);
    await page.waitForTimeout(3000);
    await expect(page).toHaveURL(/\/dashboard$/);
  });
}

test("a server that is away or not ready does not sign the person out", async ({ page }) => {
  const email = `away-${Date.now()}@modano.com`;
  await admin("", { email, password: PASSWORD, displayName: "Away" });
  await signIn(page, email);

  for (const answer of ["down", "not ready"]) {
    await page.unroute("**/api/v1/**");
    await page.route("**/api/v1/**", (route) =>
      answer === "down"
        ? route.abort("connectionrefused")
        : route.fulfill({ status: 503, json: { error: { code: "auth_unavailable" } } }),
    );
    const visits = countVisits(page);
    await page.goto("/dashboard");
    await page.waitForTimeout(4000);
    await expect(page).toHaveURL(/\/dashboard$/);
    expect(visits).not.toContain("/sign-in");
  }
});
