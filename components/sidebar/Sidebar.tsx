"use client";

import * as React from "react";
import { ChevronsUpDown, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { cn } from "cn";

import { NAVIGATION_SECTIONS } from "@/config/navigation";
import type { NavItem } from "@/types/navigation";
import { BrandLogo } from "@/components/common/BrandLogo";
import { SidebarSection } from "@/components/sidebar/SidebarSection";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

interface SidebarProps {
  activeId: string;
  expandedIds: Set<string>;
  collapsed: boolean;
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
  onToggleCollapse: () => void;
  onToggleExpand: (id: string) => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
  onSelectItem: (item: NavItem) => void;
}

export function Sidebar({
  activeId,
  expandedIds,
  collapsed,
  mobileOpen,
  onMobileOpenChange,
  onToggleCollapse,
  onToggleExpand,
  onExpandAll,
  onCollapseAll,
  onSelectItem,
}: SidebarProps) {
  const [openFlyoutId, setOpenFlyoutId] = React.useState<string | null>(null);
  const allExpanded = expandedIds.size >= 3;

  const renderNavSections = (isCollapsed: boolean) => (
    <nav
      aria-label="Primary Sidebar Navigation"
      className={cn(
        "custom-scrollbar flex-1 space-y-3 overflow-y-auto px-3 py-3",
        isCollapsed && "overflow-visible px-2.5"
      )}
    >
      {NAVIGATION_SECTIONS.map((section) => (
        <SidebarSection
          key={section.id}
          section={section}
          activeId={activeId}
          expandedIds={expandedIds}
          collapsed={isCollapsed}
          openFlyoutId={openFlyoutId}
          onSetFlyoutId={setOpenFlyoutId}
          onToggleExpand={onToggleExpand}
          onSelectItem={onSelectItem}
        />
      ))}
    </nav>
  );

  return (
    <>
      {/* Desktop & Tablet Collapsible Sidebar */}
      <aside
        className={cn(
          "relative z-30 hidden shrink-0 flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200 ease-out lg:flex",
          collapsed ? "w-[76px]" : "w-[272px]"
        )}
      >
        <div
          className={cn(
            "flex h-16 shrink-0 items-center border-b border-sidebar-border px-4",
            collapsed ? "justify-center px-2" : "justify-between"
          )}
        >
          <button
            type="button"
            onClick={() => {
              const first = NAVIGATION_SECTIONS[0]?.items[0];
              if (first) onSelectItem(first);
            }}
            className="text-left focus:outline-none cursor-pointer"
            title="NexaHR Home"
          >
            <BrandLogo collapsed={collapsed} />
          </button>

          {!collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              title="Collapse sidebar"
              className="flex size-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
            >
              <PanelLeftClose className="size-4" />
            </button>
          )}
        </div>

        {renderNavSections(collapsed)}

        {/* Sidebar Footer Controls */}
        <div className="shrink-0 border-t border-sidebar-border p-3">
          {collapsed ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              title="Expand sidebar"
              className="flex w-full items-center justify-center rounded-xl p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
            >
              <PanelLeftOpen className="size-4" />
            </button>
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-muted/50 px-3 py-2">
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-foreground">
                  Navigation Tree
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {expandedIds.size} menus expanded
                </span>
              </div>
              <button
                type="button"
                onClick={allExpanded ? onCollapseAll : onExpandAll}
                title={allExpanded ? "Collapse all menus" : "Expand all menus"}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2 py-1 text-[11px] font-medium text-foreground shadow-2xs transition-colors hover:bg-accent cursor-pointer"
              >
                <ChevronsUpDown className="size-3" />
                {allExpanded ? "Collapse" : "Expand"}
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile & Small Tablet Slide-Over Drawer */}
      <Sheet open={mobileOpen} onOpenChange={onMobileOpenChange}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-[288px] gap-0 border-r border-sidebar-border bg-sidebar p-0 sm:max-w-[288px]"
        >
          <SheetHeader className="flex h-16 flex-row items-center justify-between border-b border-sidebar-border px-4 py-0">
            <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
            <BrandLogo />
            <button
              type="button"
              onClick={() => onMobileOpenChange(false)}
              className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
              aria-label="Close navigation menu"
            >
              <PanelLeftClose className="size-4" />
            </button>
          </SheetHeader>

          {renderNavSections(false)}

          <div className="border-t border-sidebar-border p-3">
            <div className="flex items-center justify-between rounded-xl bg-muted/50 px-3 py-2">
              <span className="text-xs font-medium text-muted-foreground">
                Quick Tree Toggle
              </span>
              <button
                type="button"
                onClick={allExpanded ? onCollapseAll : onExpandAll}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-foreground shadow-2xs transition-colors hover:bg-accent cursor-pointer"
              >
                <ChevronsUpDown className="size-3" />
                {allExpanded ? "Collapse All" : "Expand All"}
              </button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
