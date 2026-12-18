"use client";

import * as React from "react";

import {
  DEFAULT_ACTIVE_NAV_ID,
  NAVIGATION_SECTIONS,
  findNavItemById,
  getAncestorIds,
  getDefaultOpenIds,
  getNavTrail,
} from "@/config/navigation";
import type { NavItem } from "@/types/navigation";
import { Header } from "@/components/header/Header";
import { MainContent } from "@/components/layout/MainContent";
import { Sidebar } from "@/components/sidebar/Sidebar";

const ALL_PARENT_IDS = [
  "administration",
  "hrm",
  "hrm-payroll",
];

export function AdminLayout() {
  const [activeId, setActiveId] = React.useState<string>(DEFAULT_ACTIVE_NAV_ID);
  const [expandedIds, setExpandedIds] = React.useState<Set<string>>(
    () =>
      new Set([
        ...getAncestorIds(DEFAULT_ACTIVE_NAV_ID),
        ...getDefaultOpenIds(),
      ])
  );
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const activeItem = React.useMemo(() => {
    return (
      findNavItemById(activeId) ??
      NAVIGATION_SECTIONS[0].items[0]
    );
  }, [activeId]);

  const trail = React.useMemo(
    () => getNavTrail(activeItem.id),
    [activeItem.id]
  );

  const handleNavigateById = React.useCallback((id: string) => {
    const target = findNavItemById(id);
    if (!target) return;

    setActiveId(target.id);

    const ancestors = getAncestorIds(target.id);
    if (ancestors.length > 0) {
      setExpandedIds((prev) => {
        const next = new Set(prev);
        for (const ancestorId of ancestors) {
          next.add(ancestorId);
        }
        return next;
      });
    }

    if (!target.children || target.children.length === 0) {
      setMobileOpen(false);
    }
  }, []);

  const handleSelectSidebarItem = React.useCallback((item: NavItem) => {
    setActiveId(item.id);
    if (!item.children || item.children.length === 0) {
      setMobileOpen(false);
    }
  }, []);

  const handleToggleExpand = React.useCallback((id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const handleExpandAll = React.useCallback(() => {
    setExpandedIds(new Set(ALL_PARENT_IDS));
  }, []);

  const handleCollapseAll = React.useCallback(() => {
    setExpandedIds(new Set());
  }, []);

  return (
    <div className="flex min-h-screen w-full bg-background text-foreground">
      <Sidebar
        activeId={activeItem.id}
        expandedIds={expandedIds}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileOpen}
        onMobileOpenChange={setMobileOpen}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        onToggleExpand={handleToggleExpand}
        onExpandAll={handleExpandAll}
        onCollapseAll={handleCollapseAll}
        onSelectItem={handleSelectSidebarItem}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          sidebarCollapsed={sidebarCollapsed}
          onToggleDesktopSidebar={() => setSidebarCollapsed((prev) => !prev)}
          onOpenMobileSidebar={() => setMobileOpen(true)}
          onNavigate={handleNavigateById}
        />

        <MainContent
          activeItem={activeItem}
          trail={trail}
          onNavigate={handleNavigateById}
        />
      </div>
    </div>
  );
}
