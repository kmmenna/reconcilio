"use client";

import { ArrowLeftRightIcon, BookOpenIcon, ClipboardListIcon, FileUpIcon, ListChecksIcon, MenuIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname, useSelectedLayoutSegment } from "next/navigation";
import { useId, useRef, useState, type ReactNode } from "react";

import type { Profile } from "@/lib/auth";
import { AccountMenu } from "./account-menu";

const destinations = [
  { segment: "imports", message: "Imports.title", Icon: FileUpIcon },
  { segment: "reconciliations", message: "Reconciliation.title", Icon: ListChecksIcon },
  { segment: "review", message: "Review.title", Icon: ClipboardListIcon },
  { segment: "transactions", message: "Transactions.title", Icon: ArrowLeftRightIcon },
  { segment: "catalog", message: "Catalog.title", Icon: BookOpenIcon },
] as const;

export function WorkspaceNavigation({ profile, language }: { profile?: Profile; language: ReactNode }) {
  const t = useTranslations();
  const segment = useSelectedLayoutSegment();
  const activeSection = segment === "match-proposals" ? "review" : segment;
  const pathname = usePathname();
  const [openMenuPath, setOpenMenuPath] = useState<string | null>(null);
  const menuOpen = openMenuPath === pathname;
  const menuButton = useRef<HTMLButtonElement>(null);
  const linksID = useId();

  if (openMenuPath !== null && !menuOpen) setOpenMenuPath(null);

  function closeMenu() {
    if (!menuOpen) return;
    setOpenMenuPath(null);
    menuButton.current?.focus();
  }

  return (
    <nav
      aria-label={t("Workspace.navigation")}
      className="bg-panel text-panel-foreground lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:self-start lg:overflow-y-auto"
      onKeyDown={(event) => {
        if (event.key === "Escape" && event.currentTarget.contains(event.target as Node)) closeMenu();
      }}
    >
      <div className="flex min-h-14 shrink-0 items-center justify-between gap-3 px-[1.3rem] lg:min-h-20 lg:px-7">
        <Link href="/workspace" onNavigate={closeMenu} className="wordmark rounded-sm focus-visible:outline-panel-muted">
          Reconcilio
        </Link>
        <button
          ref={menuButton}
          type="button"
          aria-expanded={menuOpen}
          aria-controls={linksID}
          onClick={() => setOpenMenuPath(menuOpen ? null : pathname)}
          className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-2 text-sm font-semibold hover:bg-panel-hover focus-visible:outline-panel-muted aria-expanded:bg-panel-hover lg:hidden"
        >
          <MenuIcon aria-hidden="true" className="size-[1.125rem]" />
          {t("Workspace.menu")}
        </button>
      </div>
      <div id={linksID} className={`${menuOpen ? "flex" : "hidden"} grow flex-col lg:flex`}>
        {profile && (
          <ul className="grid gap-1 px-[1.3rem] pb-3 lg:px-4">
            {destinations.map(({ segment, message, Icon }) => {
              const current = segment === activeSection;
              return (
                <li key={segment}>
                  <Link
                    href={`/workspace/${segment}`}
                    aria-current={current ? "location" : undefined}
                    onNavigate={closeMenu}
                    className="flex min-h-11 items-center gap-3 rounded-md px-3 py-2 text-sm font-medium
                      hover:bg-panel-hover focus-visible:-outline-offset-2 focus-visible:outline-panel-muted
                      aria-[current=location]:bg-sidebar-active aria-[current=location]:font-semibold
                      aria-[current=location]:text-sidebar-active-foreground
                      aria-[current=location]:focus-visible:outline-sidebar-active-foreground"
                  >
                    <Icon aria-hidden="true" className="size-[1.125rem] shrink-0" />
                    {t(message)}
                    {current && <span aria-hidden="true" className="ms-auto size-[5px] shrink-0 rounded-full bg-current" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        <div className="mx-[1.3rem] grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center justify-items-start gap-x-2 border-t border-panel-divider py-3 lg:mx-4 lg:mt-auto">
          {profile && <AccountMenu profile={profile} onNavigate={closeMenu} />}
          {language}
        </div>
      </div>
    </nav>
  );
}
