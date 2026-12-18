"use client";

import { cn } from "cn";

import type { NavItem, NavSection } from "@/types/navigation";
import { SidebarMenuItem } from "@/components/sidebar/SidebarMenuItem";

interface SidebarSectionProps {
  section: NavSection;
  activeId: string;
  expandedIds: Set<string>;
  collapsed?: boolean;
  openFlyoutId?: string | null;
  onSetFlyoutId?: (id: string | null) => void;
  onToggleExpand: (id: string) => void;
  onSelectItem: (item: NavItem) => void;
}

export function SidebarSection({
  section,
  activeId,
  expandedIds,
  collapsed = false,
  openFlyoutId,
  onSetFlyoutId,
  onToggleExpand,
  onSelectItem,
}: SidebarSectionProps) {
  return (
    <div className="flex flex-col gap-1">
      {collapsed ? (
        <div className="mx-auto my-1 h-px w-6 bg-sidebar-border" />
      ) : (
        <div
          className={cn(
            "px-3 pt-2 pb-1 text-[10.5px] font-semibold tracking-[0.08em] text-muted-foreground/80 uppercase select-none"
          )}
        >
          {section.title}
        </div>
      )}

      <ul className="flex flex-col gap-1">
        {section.items.map((item) => (
          <SidebarMenuItem
            key={item.id}
            item={item}
            level={0}
            activeId={activeId}
            expandedIds={expandedIds}
            collapsed={collapsed}
            openFlyoutId={openFlyoutId}
            onSetFlyoutId={onSetFlyoutId}
            onToggleExpand={onToggleExpand}
            onSelectItem={onSelectItem}
          />
        ))}
      </ul>
    </div>
  );
}
