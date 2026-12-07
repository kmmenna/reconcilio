import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { LanguageControl } from "@/components/language/language-control";
import { getWorkspaceProfile } from "@/lib/workspace";
import { WorkspaceNavigation } from "./workspace-navigation";

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  const [profile, t] = await Promise.all([getWorkspaceProfile(), getTranslations("Workspace")]);

  return (
    <div className="flex min-h-svh flex-col lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <WorkspaceNavigation profile={profile} language={<LanguageControl workspace />} />
      <div className="flex min-w-0 flex-1 flex-col">
        {children}
        <footer className="mt-auto flex justify-center px-[1.3rem] pb-6 text-center">
          <p className="text-sm text-muted-foreground">Reconcilio · {t("footerDescription")}</p>
        </footer>
      </div>
    </div>
  );
}
