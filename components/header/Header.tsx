"use client";

import { Menu, PanelLeft } from "lucide-react";

import { HeaderActions } from "@/components/header/HeaderActions";
import { HeaderSearch } from "@/components/header/HeaderSearch";
import { UserProfileMenu } from "@/components/header/UserProfileMenu";

interface HeaderProps {
  sidebarCollapsed: boolean;
  onToggleDesktopSidebar: () => void;
  onOpenMobileSidebar: () => void;
  onNavigate: (id: string) => void;
}

export function Header({
  sidebarCollapsed,
  onToggleDesktopSidebar,
  onOpenMobileSidebar,
  onNavigate,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-card/90 px-4 backdrop-blur-md sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {/* Mobile Drawer Trigger */}
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Open navigation menu"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-border/70 bg-muted/40 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground lg:hidden cursor-pointer"
        >
          <Menu className="size-4.5" />
        </button>

        {/* Desktop Sidebar Collapse Toggle */}
        <button
          type="button"
          onClick={onToggleDesktopSidebar}
          aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="hidden size-9 shrink-0 items-center justify-center rounded-xl border border-border/70 bg-muted/40 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground lg:inline-flex cursor-pointer"
        >
          <PanelLeft className="size-4" />
        </button>

        <HeaderSearch onNavigate={onNavigate} />
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <HeaderActions onNavigate={onNavigate} />
        <div className="hidden h-5 w-px bg-border sm:block" />
        <UserProfileMenu onNavigate={onNavigate} />
      </div>
    </header>
  );
}
