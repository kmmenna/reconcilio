import { expect, test } from "@playwright/test";

const origin = process.env.RECONCILIO_SMOKE_ORIGIN ?? "http://localhost:3100";

test.describe("Browser language preference", () => {
  test.use({ locale: "pt-BR", colorScheme: "dark" });

  test("detects Portuguese, keeps a manual choice through sign-in and sign-out, and restores automatic detection", async ({ page, context }) => {
    const password = process.env.RECONCILIO_SMOKE_PASSWORD;
    if (!password) throw new Error("Run the smoke task or set RECONCILIO_SMOKE_PASSWORD.");

    const initialResponse = await page.goto(`${origin}/login`);
    expect(await initialResponse?.text()).toContain('lang="pt-BR"');
    await expect(page.getByRole("heading", { name: "Entrar", exact: true })).toBeVisible();
    const language = /^(Language|Idioma)$/;
    const signInLanguage = page.getByRole("button", { name: language });
    const languageMenu = page.getByRole("menu", { name: language });
    await expect(signInLanguage.locator("svg.lucide-globe")).toBeVisible();

    await page.keyboard.press("Tab");
    await expect(signInLanguage).toBeFocused();
    await expect(signInLanguage).toHaveCSS("outline-style", "solid");
    await page.keyboard.press("Enter");
    await expect(languageMenu.getByRole("menuitemradio", { name: "Automático", checked: true })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(signInLanguage).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Nome de usuário")).toBeFocused();
    await expect(page.getByLabel("Nome de usuário")).toHaveCSS("outline-style", "solid");
    await expect(page.getByLabel("Nome de usuário")).toHaveCSS("background-color", "rgb(255, 255, 255)");

    await page.getByLabel("Nome de usuário").fill("admin");
    await page.getByLabel("Senha", { exact: true }).fill("incorrect password");
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await expect(page.getByRole("region", { name: "Entrar" }).getByRole("alert"))
      .toHaveText("O nome de usuário ou a senha está incorreto.");

    await signInLanguage.click();
    await languageMenu.getByRole("menuitemradio", { name: "English", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Sign in", exact: true })).toBeVisible();
    await expect(page.getByRole("region", { name: "Sign in" }).getByRole("alert"))
      .toHaveText("The username or password is incorrect.");
    await expect(page.getByLabel("Username")).toHaveValue("admin");
    await expect(page).toHaveURL(`${origin}/login`);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");

    await page.reload();
    await signInLanguage.click();
    await expect(languageMenu.getByRole("menuitemradio", { name: "English", checked: true })).toBeVisible();
    await page.keyboard.press("Escape");
    await page.getByLabel("Username").fill("");
    await page.getByLabel("Password", { exact: true }).fill("");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByRole("region", { name: "Sign in" }).getByRole("alert"))
      .toHaveText("Enter a valid username and password.");

    await page.getByLabel("Username").fill("admin");
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Import CSV" })).toBeVisible();

    const footer = page.getByRole("contentinfo");
    const navigation = page.getByRole("navigation");
    const workspaceLanguage = navigation.getByRole("button", { name: language });
    const mobileMenu = navigation.getByRole("button", { name: "Menu", exact: true });
    const label = workspaceLanguage.getByText("Language", { exact: true });
    await test.step("identify the desktop globe and open its options above the account row", async () => {
      const account = navigation.getByRole("button", { name: "Administrator admin" });
      await expect(workspaceLanguage).toBeInViewport({ ratio: 1 });
      expect((await workspaceLanguage.boundingBox())!.x).toBeGreaterThan((await account.boundingBox())!.x);
      await expect(label).toBeHidden();
      await workspaceLanguage.hover();
      await expect(label).toBeVisible();
      await page.mouse.move(0, 0);
      await account.focus();
      await page.keyboard.press("Tab");
      await expect(workspaceLanguage).toBeFocused();
      await expect(label).toBeVisible();
      await page.keyboard.press("Enter");
      await expect(languageMenu).toBeInViewport({ ratio: 1 });
      const popup = (await languageMenu.boundingBox())!;
      expect(popup.y + popup.height).toBeLessThan((await workspaceLanguage.boundingBox())!.y);
      await page.keyboard.press("Escape");
      await expect(workspaceLanguage).toBeFocused();
    });
    await test.step("use the full language label inside the mobile menu", async () => {
      await page.setViewportSize({ width: 320, height: 480 });
      await expect(workspaceLanguage).toBeHidden();
      await mobileMenu.click();
      await expect(label).toBeVisible();
      await navigation.getByRole("button", { name: "Administrator admin" }).focus();
      await page.keyboard.press("Tab");
      await expect(workspaceLanguage).toBeFocused();
      await expect(workspaceLanguage).toHaveCSS("outline-style", "solid");
      await expect(workspaceLanguage).toHaveAttribute("aria-expanded", "false");
      await page.keyboard.press("Enter");
      await expect(workspaceLanguage).toHaveAttribute("aria-expanded", "true");
      await expect(languageMenu).toBeInViewport({ ratio: 1 });
      await expect(languageMenu.getByRole("menuitemradio", { name: "Automatic" })).toBeFocused();
      await page.keyboard.press("End");
      await expect(languageMenu.getByRole("menuitemradio", { name: "English", checked: true })).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(workspaceLanguage).toBeFocused();
      await expect(workspaceLanguage).toHaveAttribute("aria-expanded", "false");
      await page.setViewportSize({ width: 1280, height: 720 });
    });

    await page.goto(`${origin}/workspace/transactions`);
    await expect(footer).toHaveText("Reconcilio · Transaction reconciliation");

    await test.step("restore browser language from the workspace navigation", async () => {
      await workspaceLanguage.press("Enter");
      await expect(languageMenu.getByRole("menuitemradio")).toHaveText(["Automatic", "Português (Brasil)", "English"]);
      await expect(languageMenu.getByRole("menuitemradio", { name: "English", checked: true })).toBeVisible();
      await expect(languageMenu.getByRole("menuitemradio", { name: "Automatic" })).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page.getByRole("heading", { name: "Transações em aberto" })).toBeVisible();
      await expect(page).toHaveURL(`${origin}/workspace/transactions`);
      await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
      await expect(navigation.getByRole("button", { name: "Idioma", exact: true })).toBeFocused();

      await page.reload();
      await expect(page).toHaveURL(`${origin}/workspace/transactions`);
      await expect(page.getByRole("heading", { name: "Transações em aberto" })).toBeVisible();
      await workspaceLanguage.click();
      await expect(languageMenu.getByRole("menuitemradio", { name: "Automático", checked: true })).toBeVisible();
    });

    await test.step("report a failed language change and keep the saved preference", async () => {
      await page.keyboard.press("Escape");
      await expect(workspaceLanguage).toBeFocused();
      await page.setViewportSize({ width: 320, height: 240 });
      await mobileMenu.click();
      await workspaceLanguage.click();
      await context.setOffline(true);
      await languageMenu.getByRole("menuitemradio", { name: "English", exact: true }).click();
      const alert = navigation.getByRole("alert");
      await expect(alert).toHaveText("Não foi possível alterar o idioma. Tente novamente.");
      await expect(alert).toBeInViewport({ ratio: 1 });
      await expect(workspaceLanguage).toBeFocused();
      await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
      await context.setOffline(false);
      await page.setViewportSize({ width: 1280, height: 720 });
      await workspaceLanguage.click();
      await expect(languageMenu.getByRole("menuitemradio", { name: "Automático", checked: true })).toBeVisible();
    });

    await languageMenu.getByRole("menuitemradio", { name: "Português (Brasil)", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Transações em aberto" })).toBeVisible();
    await expect(footer.getByText("Reconcilio · Conciliação de transações")).toBeVisible();
    await expect(navigation.getByRole("alert")).toHaveCount(0);
    await expect(page).toHaveURL(`${origin}/workspace/transactions`);
    await expect(workspaceLanguage).toHaveAttribute("aria-expanded", "false");
    await workspaceLanguage.click();
    await expect(languageMenu.getByRole("menuitemradio", { name: "Português (Brasil)", checked: true })).toBeEnabled();
    await page.reload();
    await workspaceLanguage.click();
    await expect(languageMenu.getByRole("menuitemradio", { name: "Português (Brasil)", checked: true })).toBeVisible();
    await page.keyboard.press("Escape");

    await page.getByRole("navigation").getByRole("button", { name: "Administrator admin", exact: true }).click();
    await expect(page.getByRole("menuitem", { name: "Meu perfil", exact: true })).toBeVisible();
    const signOut = page.getByRole("menuitem", { name: "Sair", exact: true });
    await context.setOffline(true);
    await signOut.click();
    await expect(page.getByRole("menu").getByRole("alert")).toHaveText("Não foi possível sair. Tente novamente.");
    await context.setOffline(false);
    await signOut.click();
    await expect(page.getByRole("heading", { name: "Entrar", exact: true })).toBeVisible();
    await signInLanguage.click();
    await expect(languageMenu.getByRole("menuitemradio", { name: "Português (Brasil)", checked: true })).toBeVisible();
    await languageMenu.getByRole("menuitemradio", { name: "English", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Sign in", exact: true })).toBeVisible();
    await signInLanguage.click();
    await languageMenu.getByRole("menuitemradio", { name: "Automatic", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Entrar", exact: true })).toBeVisible();
    await page.reload();
    await signInLanguage.click();
    await expect(languageMenu.getByRole("menuitemradio", { name: "Automático", checked: true })).toBeVisible();
  });

  test("keeps the language error, destinations and controls reachable on a short desktop", async ({ page, context }) => {
    const password = process.env.RECONCILIO_SMOKE_PASSWORD;
    if (!password) throw new Error("Run the smoke task or set RECONCILIO_SMOKE_PASSWORD.");
    await page.goto(`${origin}/login`);
    await page.getByLabel("Nome de usuário").fill("admin");
    await page.getByLabel("Senha", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Importar CSV" })).toBeVisible();
    await page.setViewportSize({ width: 1280, height: 180 });
    const navigation = page.getByRole("navigation");
    const language = navigation.getByRole("button", { name: "Idioma", exact: true });
    await language.focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("End");
    await expect(page.getByRole("menuitemradio", { name: "English" })).toBeFocused();
    await context.setOffline(true);
    await page.keyboard.press("Enter");
    const alert = navigation.getByRole("alert");
    await expect(alert).toHaveText("Não foi possível alterar o idioma. Tente novamente.");
    await expect(alert).toBeInViewport({ ratio: 1 });
    await expect(language).toBeFocused();

    await navigation.getByRole("link", { name: "Reconcilio", exact: true }).focus();
    const links = navigation.getByRole("list").getByRole("link");
    await expect(links).toHaveCount(5);
    for (const control of [...await links.all(), navigation.getByRole("button", { name: "Administrator admin" }), language]) {
      await page.keyboard.press("Tab");
      await expect(control).toBeFocused();
      await expect(control).toBeInViewport({ ratio: 1 });
    }
  });
});

test("falls back to English and rejects invalid preference requests", async ({ request }) => {
  const response = await request.get(`${origin}/login`, { headers: { "Accept-Language": "fr-FR,de;q=0.8" } });
  expect(await response.text()).toContain('lang="en"');
  const regional = await request.get(`${origin}/login`, { headers: { "Accept-Language": "en-GB;q=0.5,pt-PT;q=0.9" } });
  expect(await regional.text()).toContain('lang="pt-BR"');

  const endpoint = `${origin}/api/preferences/language`;
  const crossOrigin = await request.post(endpoint, {
    headers: { Origin: "https://example.invalid" },
    data: { locale: "pt-BR" },
  });
  expect(crossOrigin.status()).toBe(403);

  const invalid = await request.post(endpoint, {
    headers: { Origin: origin },
    data: { locale: "fr-FR" },
  });
  expect(invalid.status()).toBe(400);
});
