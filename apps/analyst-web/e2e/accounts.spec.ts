import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { changeWorkspaceLanguage } from "./workspace-language";

const origin = process.env.RECONCILIO_SMOKE_ORIGIN ?? "http://localhost:3100";

async function signIn(page: Page, username: string, password: string) {
  await page.getByLabel("Username", { exact: true }).fill(username);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

test("creates an analyst and lets them update their own profile and sign-in credentials", async ({ page, context }) => {
  const adminPassword = process.env.RECONCILIO_SMOKE_PASSWORD;
  if (!adminPassword) throw new Error("Run the smoke task or set RECONCILIO_SMOKE_PASSWORD.");
  const username = `${"w".repeat(28)}${randomUUID().slice(-12)}`;
  const displayName = "Cecília de Sá";
  const initialPassword = "initial-password";
  const newPassword = "changed-password";
  const navigation = page.getByRole("navigation");
  const mobileMenu = navigation.getByRole("button", { name: "Menu", exact: true });
  const createUser = page.getByRole("menuitem", { name: "Create user", exact: true });
  const adminMenu = navigation.getByRole("button", { name: "Administrator admin", exact: true });
  const accountMenu = navigation.getByRole("button", { name: `${displayName} ${username}`, exact: true });
  const signOut = page.getByRole("menuitem", { name: "Sign out", exact: true });

  await page.goto(`${origin}/login`);
  await signIn(page, "admin", adminPassword);
  await adminMenu.click();
  await expect(createUser).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: "Create user", exact: true })).toHaveCount(0);
  await page.getByRole("menuitem", { name: "My profile" }).click();
  await expect(page).toHaveURL(`${origin}/workspace/profile`);

  await page.setViewportSize({ width: 320, height: 720 });
  await mobileMenu.click();
  await adminMenu.click();
  await expect(createUser).toBeInViewport({ ratio: 1 });
  await expect(adminMenu).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await createUser.click();
  await expect(page).toHaveURL(`${origin}/workspace/users/new`);
  await expect(mobileMenu).toHaveAttribute("aria-expanded", "false");
  await page.setViewportSize({ width: 1280, height: 720 });

  const account = { username, display_name: displayName, password: initialPassword };
  const missingOrigin = await context.request.post(`${origin}/api/users`, { data: account });
  expect(missingOrigin.status()).toBe(403);

  const confirmPassword = page.getByLabel("Confirm password", { exact: true });
  const submitAccount = page.getByRole("button", { name: "Create user", exact: true });
  const accountError = page.getByRole("main").getByRole("alert");
  const fillAccount = async () => {
    await page.getByLabel("Username", { exact: true }).fill(username);
    await page.getByLabel("Display name", { exact: true }).fill(displayName);
    await page.getByLabel("Password", { exact: true }).fill(initialPassword);
  };
  await fillAccount();
  await submitAccount.click();
  await expect(accountError).toHaveText("The passwords must match.");
  await expect(confirmPassword).toHaveAttribute("aria-invalid", "true");

  await confirmPassword.fill("different-password");
  await submitAccount.click();
  await expect(accountError).toHaveText("The passwords must match.");

  await changeWorkspaceLanguage(page, "pt-BR");
  await expect(accountError).toHaveText("As senhas precisam ser iguais.");
  await expect(page.getByLabel("Confirmar senha", { exact: true })).toHaveValue("different-password");
  await changeWorkspaceLanguage(page, "en");

  await confirmPassword.fill(initialPassword);
  await submitAccount.click();
  await expect(page.getByRole("status")).toHaveText(`Account for ${displayName} (${username}) created.`);
  await expect(confirmPassword).toBeEmpty();
  await fillAccount();
  await confirmPassword.fill(initialPassword);
  await submitAccount.click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("This username is already in use. Choose a different one.");

  await changeWorkspaceLanguage(page, "pt-BR");
  await expect(page.getByRole("heading", { name: "Criar usuário" })).toBeVisible();
  await adminMenu.click();
  await expect(page.getByRole("menuitem", { name: "Criar usuário", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Este nome de usuário já está em uso. Escolha outro.");
  await expect(page.getByLabel("Nome de usuário")).toHaveValue(username);
  await expect(page).toHaveURL(`${origin}/workspace/users/new`);
  await changeWorkspaceLanguage(page, "en");

  await expect(page.getByRole("heading", { name: "Create user" })).toBeVisible();
  await adminMenu.click();
  await signOut.click();
  await expect(page).toHaveURL(`${origin}/login`);
  await page.reload();
  await signIn(page, username, initialPassword);
  await expect(page.getByRole("heading", { name: "Import CSV" })).toBeVisible();
  await accountMenu.click();
  await expect(page.getByRole("menuitem")).toHaveText(["My profile", "Sign out"]);
  await page.keyboard.press("Escape");
  await page.goto(`${origin}/workspace/users/new`);
  await expect(createUser).toHaveCount(0);
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Ask an administrator to create the account.");
  await navigation.getByRole("link", { name: "Reconcilio" }).click();
  await expect(page).toHaveURL(`${origin}/workspace/imports`);

  await page.setViewportSize({ width: 320, height: 720 });
  await mobileMenu.click();
  await accountMenu.click();
  const nameLine = accountMenu.getByText(displayName, { exact: true });
  const usernameLine = accountMenu.getByText(username, { exact: true });
  await expect(nameLine).toBeInViewport({ ratio: 1 });
  await expect(usernameLine).toBeInViewport({ ratio: 1 });
  expect((await usernameLine.boundingBox())!.y).toBeGreaterThan((await nameLine.boundingBox())!.y);
  await expect(page.getByRole("menu")).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.getByRole("menuitem", { name: "My profile" }).click();

  await expect(page.getByLabel("Display name")).toHaveValue(displayName);
  const longDisplayName = "W".repeat(120);
  await page.getByLabel("Display name").fill(longDisplayName);
  await page.getByRole("button", { name: "Save display name" }).click();
  await expect(page.getByText("Display name saved.", { exact: true })).toBeVisible();
  const updatedAccountMenu = navigation.getByRole("button", { name: `${longDisplayName} ${username}`, exact: true });
  await mobileMenu.click();
  await expect(updatedAccountMenu).toBeVisible();

  await test.step("reach both menu actions with a long account name in a short viewport", async () => {
    await changeWorkspaceLanguage(page, "pt-BR");
    await expect(page.getByRole("heading", { name: "Meu perfil", exact: true })).toBeVisible();
    await expect(mobileMenu).toHaveAttribute("aria-expanded", "true");

    const menu = page.getByRole("menu");
    const profileAction = menu.getByRole("menuitem", { name: "Meu perfil", exact: true });
    const signOutAction = menu.getByRole("menuitem", { name: "Sair", exact: true });
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 180 });
      await updatedAccountMenu.scrollIntoViewIfNeeded();
      await updatedAccountMenu.press("Enter");
      await expect(updatedAccountMenu).toBeInViewport({ ratio: 1 });
      await expect(profileAction).toBeFocused();
      await expect(profileAction).toBeInViewport({ ratio: 1 });
      await expect(menu).toBeInViewport({ ratio: 1 });
      await page.keyboard.press("ArrowDown");
      await expect(signOutAction).toBeFocused();
      await expect(signOutAction).toBeInViewport({ ratio: 1 });
      await page.keyboard.press("Escape");
      await expect(updatedAccountMenu).toBeFocused();
      await expect(menu).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }

    await page.setViewportSize({ width: 1280, height: 720 });
    await changeWorkspaceLanguage(page, "en");
    await expect(page.getByRole("heading", { name: "My profile", exact: true })).toBeVisible();
  });

  await page.getByLabel("Current password").fill("incorrect-password");
  await page.getByLabel("New password").fill(newPassword);
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("The current password is incorrect. Check it and try again.");
  await page.getByLabel("Current password").fill(initialPassword);
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText("Password changed.", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Current password")).toBeEmpty();
  await expect(page.getByLabel("New password")).toBeEmpty();

  await updatedAccountMenu.click();
  await signOut.click();
  await expect(page).toHaveURL(`${origin}/login`);
  await page.reload();
  await signIn(page, username, initialPassword);
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("The username or password is incorrect.");
  await signIn(page, username, newPassword);
  await expect(updatedAccountMenu).toBeVisible();
});
