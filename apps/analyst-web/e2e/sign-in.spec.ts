import { expect, test } from "@playwright/test";

const origin = process.env.RECONCILIO_SMOKE_ORIGIN ?? "http://localhost:3100";

test("the local administrator signs in, reloads the workspace, and signs out", async ({ page, context, request }) => {
  const password = process.env.RECONCILIO_SMOKE_PASSWORD;
  if (!password) throw new Error("Run the smoke task or set RECONCILIO_SMOKE_PASSWORD.");

  await page.goto(origin);
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  const fields = () => ({
    username: page.getByLabel("Username"),
    password: page.getByLabel("Password"),
    submit: page.getByRole("button", { name: "Sign in" }),
  });

  for (const value of [undefined, "https://example.invalid"]) {
    const response = await request.post(`${origin}/api/auth/login`, {
      data: { username: "admin", password },
      headers: value ? { Origin: value } : {},
    });
    expect(response.status()).toBe(403);
  }

  await fields().username.fill("admin");
  await fields().password.fill("incorrect password");
  await fields().submit.click();
  await expect(page.getByRole("region", { name: "Sign in" }).getByRole("alert"))
    .toHaveText("The username or password is incorrect.");

  await fields().password.fill(password);
  await fields().submit.click();
  await expect(page).toHaveURL(`${origin}/workspace/imports`);
  await expect(page.getByRole("heading", { name: "Import CSV" })).toBeVisible();
  const navigation = page.getByRole("navigation", { name: "Workspace navigation" });
  const brand = navigation.getByRole("link", { name: "Reconcilio", exact: true });
  await expect(brand).toBeInViewport();
  const links = navigation.getByRole("list").getByRole("link");
  const account = navigation.getByRole("button", { name: "Administrator admin", exact: true });
  await expect(account.getByText("Administrator", { exact: true })).toBeVisible();
  await expect(account.getByText("admin", { exact: true })).toBeVisible();
  await expect(account).toHaveCSS("border-top-width", "0px");
  await expect(account).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await page.emulateMedia({ colorScheme: "dark" });
  await account.hover();
  await expect(account).toHaveCSS("background-color", "rgb(28, 70, 58)");
  await page.mouse.move(0, 0);
  const main = page.getByRole("main");
  await expect(main.getByText("Administrator", { exact: true })).toHaveCount(0);
  await expect(main.getByText("admin", { exact: true })).toHaveCount(0);
  await expect(main.getByRole("link", { name: "My profile" })).toHaveCount(0);
  const session = (await context.cookies()).find((cookie) => cookie.name === "reconcilio_session");
  expect(session).toMatchObject({ httpOnly: true, sameSite: "Lax" });

  await test.step("redirect a signed-in user who opens the sign-in page", async () => {
    const response = await context.request.get(`${origin}/login`, { maxRedirects: 0 });
    expect(response.status()).toBe(307);
    expect(new URL(response.headers().location, origin).pathname).toBe("/workspace");

    await page.goto(`${origin}/login`);
    await expect(page).toHaveURL(`${origin}/workspace/imports`);
    await expect(page.getByRole("heading", { name: "Import CSV" })).toBeVisible();
  });

  await page.goto(`${origin}/workspace`);
  await expect(page).toHaveURL(`${origin}/workspace/imports`);
  await expect(page.getByRole("heading", { name: "Import CSV" })).toBeVisible();

  const destinations = [
    ["Import CSV", "imports"],
    ["Reconciliations", "reconciliations"],
    ["Review queue", "review"],
    ["Open Transactions", "transactions"],
    ["Catalog", "catalog"],
  ];
  await test.step("switch work areas from the desktop sidebar", async () => {
    await expect(links).toHaveText(destinations.map(([name]) => name));
    await expect(navigation).toHaveCSS("background-color", "rgb(21, 61, 50)");
    const [sidebarBounds, contentBounds] = await Promise.all([navigation.boundingBox(), main.boundingBox()]);
    expect(sidebarBounds!.width).toBe(240);
    expect(contentBounds!.y).toBe(sidebarBounds!.y);
    expect(sidebarBounds!.x + sidebarBounds!.width).toBeLessThanOrEqual(contentBounds!.x);

    await brand.focus();
    await page.keyboard.press("Tab");
    const importLink = navigation.getByRole("link", { name: "Import CSV" });
    await expect(importLink).toBeFocused();
    await expect(importLink).toHaveCSS("outline-style", "solid");

    for (const [name, path] of destinations) {
      const link = navigation.getByRole("link", { name, exact: true });
      await link.click();
      await expect(page).toHaveURL(`${origin}/workspace/${path}`);
      await expect(main.getByRole("heading", { name, exact: true })).toBeVisible();
      await expect(links).toHaveCount(destinations.length);
      await expect(navigation.locator('[aria-current="location"]')).toHaveText(name);
    }

    await page.reload();
    await expect(navigation.locator('[aria-current="location"]')).toHaveText("Catalog");
  });

  await test.step("choose a work area with the narrow-screen menu by keyboard", async () => {
    await page.setViewportSize({ width: 320, height: 720 });
    const menu = navigation.getByRole("button", { name: "Menu", exact: true });
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await expect(links).toHaveCount(0);
    await expect(account).toBeHidden();
    const [brandBounds, menuBounds] = await Promise.all([brand.boundingBox(), menu.boundingBox()]);
    expect(brandBounds!.y + brandBounds!.height / 2).toBeCloseTo(menuBounds!.y + menuBounds!.height / 2, 0);

    await brand.focus();
    await page.keyboard.press("Tab");
    await expect(menu).toBeFocused();
    await expect(menu).toHaveCSS("outline-style", "solid");
    await page.keyboard.press("Enter");
    await expect(menu).toHaveAttribute("aria-expanded", "true");
    await expect(links).toHaveText(destinations.map(([name]) => name));
    await expect(navigation.locator('[aria-current="location"]')).toHaveText("Catalog");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

    await links.first().focus();
    await page.keyboard.press("Escape");
    await expect(menu).toBeFocused();
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await menu.press("Enter");
    for (const [name] of destinations.slice(0, 3)) {
      await page.keyboard.press("Tab");
      const link = navigation.getByRole("link", { name, exact: true });
      await expect(link).toBeFocused();
      await expect(link).toHaveCSS("outline-style", "solid");
    }
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(`${origin}/workspace/review`);
    await expect(main.getByRole("heading", { name: "Review queue" })).toBeVisible();
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await expect(links).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

    await menu.click();
    await page.goBack();
    await expect(page).toHaveURL(`${origin}/workspace/catalog`);
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await page.goForward();
    await expect(page).toHaveURL(`${origin}/workspace/review`);
    await expect(menu).toHaveAttribute("aria-expanded", "false");

    await page.setViewportSize({ width: 1280, height: 720 });
  });

  const profileAction = page.getByRole("menuitem", { name: "My profile" });
  await expect(account).toHaveAttribute("aria-expanded", "false");
  await links.last().focus();
  await page.keyboard.press("Tab");
  await expect(account).toBeFocused();
  await expect(account).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Enter");
  await expect(account).toHaveAttribute("aria-expanded", "true");
  await expect(profileAction).toBeFocused();
  const [accountBounds, popupBounds] = await Promise.all([account.boundingBox(), page.getByRole("menu").boundingBox()]);
  expect(popupBounds!.y + popupBounds!.height).toBeLessThanOrEqual(accountBounds!.y);
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: "Create user" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: "Sign out" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(account).toBeFocused();
  await expect(account).toHaveCSS("outline-style", "solid");
  await expect(account).toHaveAttribute("aria-expanded", "false");

  await account.press("Enter");
  await expect(profileAction).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(`${origin}/workspace/profile`);
  await expect(links).toHaveCount(destinations.length);
  await expect(navigation.locator('[aria-current="location"]')).toHaveCount(0);
  await expect(account).toBeVisible();
  await brand.click();
  await expect(page).toHaveURL(`${origin}/workspace/imports`);

  const denied = await context.request.post(`${origin}/api/auth/logout`);
  expect(denied.status()).toBe(403);
  const crossOrigin = await context.request.post(`${origin}/api/auth/logout`, {
    headers: { Origin: "https://example.invalid" },
  });
  expect(crossOrigin.status()).toBe(403);

  const logout = Promise.withResolvers<void>();
  await page.route(`${origin}/api/auth/logout`, async (route) => {
    await logout.promise;
    await route.continue();
  }, { times: 1 });
  const signOutAction = page.getByRole("menuitem", { name: "Sign out", exact: true });
  await account.press("Enter");
  await expect(profileAction).toBeFocused();
  await page.keyboard.press("End");
  try {
    await signOutAction.press("Enter");
    await expect(page.getByRole("menuitem", { name: "Signing out…" })).toBeDisabled();
  } finally {
    logout.resolve();
  }
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  expect((await context.cookies()).some((cookie) => cookie.name === "reconcilio_session")).toBe(false);
  await page.goto(`${origin}/workspace`);
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();

  await page.goto(`${origin}/workspace/reconciliations`);
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();

  await context.addCookies([{ name: "reconcilio_session", value: "invalid-token", url: origin }]);
  await page.goto(`${origin}/workspace`);
  await expect(page).toHaveURL(`${origin}/login`);
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  const rejectedSession = await page.goto(`${origin}/login`);
  expect(rejectedSession?.status()).toBe(200);
  await expect(page).toHaveURL(`${origin}/login`);
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
});
