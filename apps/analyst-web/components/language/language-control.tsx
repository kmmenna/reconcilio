import { readLanguagePreference } from "@/i18n/preference";

import { LanguageSelector } from "./language-selector";

export async function LanguageControl({ workspace = false }: { workspace?: boolean }) {
  return <LanguageSelector preference={await readLanguagePreference()} workspace={workspace} />;
}
