import { randomUUID } from "node:crypto";
import { expect, test, type Locator } from "@playwright/test";

const origin = process.env.RECONCILIO_SMOKE_ORIGIN ?? "http://localhost:3100";

async function bounds(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("Expected a visible element");
  return { top: box.y, bottom: box.y + box.height, center: box.x + box.width / 2 };
}

test("centers the signature on short pages and leaves the final catalog action reachable on long pages", async ({ page }) => {
  const password = process.env.RECONCILIO_SMOKE_PASSWORD;
  if (!password) throw new Error("Run the smoke task or set RECONCILIO_SMOKE_PASSWORD.");
  await page.goto(`${origin}/login`);
  await page.getByLabel("Username").fill("admin");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Import CSV" })).toBeVisible();

  const footer = page.getByRole("contentinfo");
  const signature = footer.getByText("Reconcilio · Transaction reconciliation", { exact: true });
  const main = page.getByRole("main");
  const navigation = page.getByRole("navigation");
  await page.goto(`${origin}/workspace/users/new`);
  for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(signature).toBeInViewport({ ratio: 1 });
    expect(Math.abs((await bounds(signature)).center - (await bounds(main)).center)).toBeLessThan(1);
    expect(900 - (await bounds(signature)).bottom).toBeLessThanOrEqual(32);
    await expect(footer).toHaveText("Reconcilio · Transaction reconciliation");
  }

  const batch = randomUUID().slice(0, 8);
  for (let row = 1; row <= 6; row++) {
    const response = await page.request.post(`${origin}/api/catalog/sources`, {
      headers: { Origin: origin },
      data: { name: `Footer fixture ${batch}-${row}`, side: "external" },
    });
    expect(response.ok()).toBe(true);
  }
  await page.goto(`${origin}/workspace/catalog`);
  const lastRow = main.getByRole("region", { name: "Sources", exact: true }).getByRole("listitem").last();
  const lastAction = lastRow.getByRole("button", { name: /^Edit / });
  for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: 420 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(lastAction).not.toBeInViewport();
    await expect(signature).not.toBeInViewport();
    await lastAction.scrollIntoViewIfNeeded();
    await expect(lastAction).toBeInViewport({ ratio: 1 });
    if (width === 1280) {
      await expect(navigation.getByRole("button", { name: "Administrator admin" })).toBeInViewport({ ratio: 1 });
      const language = navigation.getByRole("button", { name: "Language" });
      await expect(language).toBeInViewport({ ratio: 1 });
      await language.press("Enter");
      await expect(page.getByRole("menuitemradio", { name: "Automatic" })).toBeInViewport({ ratio: 1 });
      await page.keyboard.press("Escape");
      await expect(language).toBeFocused();
    }
    await signature.scrollIntoViewIfNeeded();
    await expect(lastAction).toBeInViewport({ ratio: 1 });
    const signatureBox = await bounds(signature);
    const gap = signatureBox.top - (await bounds(lastRow)).bottom;
    expect(gap).toBeGreaterThanOrEqual(28);
    expect(gap).toBeLessThanOrEqual(40);
    expect(Math.abs(signatureBox.center - (await bounds(main)).center)).toBeLessThan(1);
  }
});
