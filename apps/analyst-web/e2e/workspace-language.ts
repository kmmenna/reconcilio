import type { Page } from "@playwright/test";

export async function changeWorkspaceLanguage(page: Page, locale: "en" | "pt-BR") {
  const control = /^(Language|Idioma)$/;
  const option = locale === "en" ? "English" : "Português (Brasil)";
  const navigation = page.getByRole("navigation");
  const trigger = navigation.getByRole("button", { name: control });
  const mobileMenu = navigation.getByRole("button", { name: "Menu", exact: true });
  if (await mobileMenu.isVisible() && await mobileMenu.getAttribute("aria-expanded") === "false") {
    await mobileMenu.click();
  }
  await trigger.click();
  await page.getByRole("menu", { name: control }).getByRole("menuitemradio", { name: option, exact: true }).click();
}
