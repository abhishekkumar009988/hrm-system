"use client";

import * as React from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "cn";

import { hasActiveDescendant } from "@/config/navigation";
import type { NavItem } from "@/types/navigation";
import { SidebarSubmenu } from "@/components/sidebar/SidebarSubmenu";

interface SidebarMenuItemProps {
  item: NavItem;
  level?: number;
  activeId: string;
  expandedIds: Set<string>;
  collapsed?: boolean;
  openFlyoutId?: string | null;
  onSetFlyoutId?: (id: string | null) => void;
  onToggleExpand: (id: string) => void;
  onSelectItem: (item: NavItem) => void;
}

export function SidebarMenuItem({
  item,
  level = 0,
  activeId,
  expandedIds,
  collapsed = false,
  openFlyoutId,
  onSetFlyoutId,
  onToggleExpand,
  onSelectItem,
}: SidebarMenuItemProps) {
  const hasChildren = Boolean(item.children && item.children.length > 0);
  const isSelected = activeId === item.id;
  const isAncestorActive = hasActiveDescendant(item, activeId);
  const isHighlighted = isSelected || isAncestorActive;
  const isExpanded = expandedIds.has(item.id);
  const Icon = item.icon;
  const isFlyoutOpen = collapsed && level === 0 && openFlyoutId === item.id;

  const handleClick = () => {
    if (collapsed && level === 0) {
      if (hasChildren) {
        onSetFlyoutId?.(isFlyoutOpen ? null : item.id);
      } else {
        onSelectItem(item);
        onSetFlyoutId?.(null);
      }
      return;
    }

    if (hasChildren) {
      const willOpen = !isExpanded;
      onToggleExpand(item.id);
      // Selecting when expanding ensures clicking any menu immediately updates the view
      // while collapsing an already-open parent leaves a currently active child intact.
      if (willOpen || !isAncestorActive) {
        onSelectItem(item);
      }
      return;
    }

    onSelectItem(item);
    onSetFlyoutId?.(null);
  };

  if (collapsed && level === 0) {
    return (
      <li
        className="relative"
        onMouseEnter={() => hasChildren && onSetFlyoutId?.(item.id)}
        onMouseLeave={() => hasChildren && onSetFlyoutId?.(null)}
      >
        <button
          type="button"
          onClick={handleClick}
          title={item.label}
          aria-expanded={hasChildren ? isFlyoutOpen : undefined}
          className={cn(
            "group relative flex w-full items-center justify-center rounded-xl p-2.5 text-sm font-medium transition-all duration-150 cursor-pointer",
            isHighlighted
              ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-xs"
              : "text-sidebar-foreground/80 hover:bg-muted/70 hover:text-foreground"
          )}
        >
          {isHighlighted && (
            <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-primary" />
          )}
          {Icon && (
            <Icon
              className={cn(
                "size-[19px] shrink-0 transition-transform duration-150 group-hover:scale-105",
                isHighlighted
                  ? "text-primary"
                  : "text-muted-foreground group-hover:text-foreground"
              )}
            />
          )}
        </button>

        {hasChildren && isFlyoutOpen && (
          <div className="absolute top-0 left-full z-50 pl-2">
            <div className="w-60 rounded-xl border border-border bg-popover p-2 shadow-xl ring-1 ring-black/5 dark:ring-white/5 animate-in fade-in-0 zoom-in-95 duration-150">
              <button
                type="button"
                onClick={() => {
                  onSelectItem(item);
                  onSetFlyoutId?.(null);
                }}
                className={cn(
                  "mb-1.5 flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-semibold tracking-wide uppercase transition-colors cursor-pointer",
                  isSelected
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <span>{item.label}</span>
                <ChevronRight className="size-3.5 opacity-60" />
              </button>
              <ul className="flex flex-col gap-0.5">
                {item.children!.map((child) => (
                  <SidebarMenuItem
                    key={child.id}
                    item={child}
                    level={level + 1}
                    activeId={activeId}
                    expandedIds={expandedIds}
                    collapsed={false}
                    onSetFlyoutId={onSetFlyoutId}
                    onToggleExpand={onToggleExpand}
                    onSelectItem={(selected) => {
                      onSelectItem(selected);
                      if (!selected.children?.length) {
                        onSetFlyoutId?.(null);
                      }
                    }}
                  />
                ))}
              </ul>
            </div>
          </div>
        )}
      </li>
    );
  }

  return (
    <li>
      <button
        type="button"
        onClick={handleClick}
        aria-expanded={hasChildren ? isExpanded : undefined}
        aria-current={isSelected ? "page" : undefined}
        className={cn(
          "group relative flex w-full items-center gap-2.5 rounded-xl text-left transition-all duration-150 cursor-pointer select-none",
          level === 0 && "px-3 py-2.5 text-[13.5px] font-medium",
          level === 1 && "px-2.5 py-2 text-[13px] font-medium",
          level >= 2 && "px-2.5 py-1.5 text-[12.5px] font-medium",
          isSelected
            ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--primary)_22%,transparent)]"
            : isAncestorActive
              ? "bg-sidebar-accent/45 text-foreground font-medium"
              : "text-sidebar-foreground hover:bg-muted/75 hover:text-foreground"
        )}
      >
        {isSelected && level === 0 && (
          <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-primary" />
        )}

        {Icon ? (
          <Icon
            className={cn(
              "shrink-0 transition-colors duration-150",
              level === 0 ? "size-[18px]" : "size-[15px]",
              isSelected
                ? "text-primary"
                : isAncestorActive
                  ? "text-primary/85"
                  : "text-muted-foreground group-hover:text-foreground"
            )}
          />
        ) : (
          <span
            className={cn(
              "size-1.5 shrink-0 rounded-full transition-colors",
              isSelected
                ? "bg-primary"
                : "bg-muted-foreground/50 group-hover:bg-foreground"
            )}
          />
        )}

        <span className="flex-1 truncate">{item.label}</span>

        {item.badge && (
          <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
            {item.badge}
          </span>
        )}

        {hasChildren && (
          <ChevronDown
            className={cn(
              "size-3.5 shrink-0 text-muted-foreground transition-transform duration-200",
              isExpanded ? "rotate-0 text-foreground" : "-rotate-90",
              isHighlighted && "text-primary"
            )}
          />
        )}
      </button>

      {hasChildren && (
        <SidebarSubmenu isOpen={isExpanded} level={level}>
          {item.children!.map((child) => (
            <SidebarMenuItem
              key={child.id}
              item={child}
              level={level + 1}
              activeId={activeId}
              expandedIds={expandedIds}
              collapsed={false}
              onSetFlyoutId={onSetFlyoutId}
              onToggleExpand={onToggleExpand}
              onSelectItem={onSelectItem}
            />
          ))}
        </SidebarSubmenu>
      )}
    </li>
  );
}
