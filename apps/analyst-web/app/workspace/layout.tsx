import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { LanguageControl } from "@/components/language/language-control";
import { getWorkspaceProfile } from "@/lib/workspace";
import { WorkspaceNavigation } from "./workspace-navigation";

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  const [profile, t] = await Promise.all([getWorkspaceProfile(), getTranslations("Workspace")]);

  return (
    <div className="flex min-h-svh flex-col lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <WorkspaceNavigation profile={profile} />
      <div className="flex min-w-0 flex-1 flex-col">
        {children}
        <footer className="mt-auto flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-border bg-card px-[max(1.3rem,5vw)] py-3">
          <p className="text-sm text-muted-foreground">Reconcilio · {t("footerDescription")}</p>
          <LanguageControl side="top" />
        </footer>
      </div>
    </div>
  );
}
