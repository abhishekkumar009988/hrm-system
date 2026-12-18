"use client";

import { ArrowRight, CheckCircle2, FolderTree, Layers } from "lucide-react";
import { cn } from "cn";

import { CATEGORY_LABELS, getAccentStyles } from "@/lib/accent";
import type { NavItem, NavTrailItem } from "@/types/navigation";
import { StatusBadge } from "@/components/common/StatusBadge";

interface PagePlaceholderProps {
  item: NavItem;
  trail: NavTrailItem[];
  siblings?: NavItem[];
  onNavigate: (id: string) => void;
}

export function PagePlaceholder({
  item,
  trail,
  siblings = [],
  onNavigate,
}: PagePlaceholderProps) {
  const Icon = item.icon ?? Layers;
  const accent = getAccentStyles(item.accent);
  const categoryLabel = CATEGORY_LABELS[item.category];
  const hasChildren = Boolean(item.children && item.children.length > 0);
  const pathString = trail.map((t) => t.label).join(" / ");

  return (
    <div className="space-y-6 animate-in fade-in-0 slide-in-from-bottom-2 duration-200">
      {/* Main Selected Menu Card */}
      <section className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 size-64 rounded-full bg-primary/6 blur-3xl"
        />

        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4 sm:gap-5">
            <div
              className={cn(
                "flex size-14 shrink-0 items-center justify-center rounded-2xl border shadow-xs transition-transform duration-200",
                accent.tile
              )}
            >
              <Icon className="size-7" />
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge label={categoryLabel} tone={item.accent} />
                <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                  <FolderTree className="size-3" />
                  {pathString}
                </span>
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {item.label}
              </h1>

              <p className="text-base font-medium text-foreground/90">
                You have selected{" "}
                <span className="font-semibold text-primary">{item.label}</span>
                .
              </p>

              {item.description && (
                <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 self-start rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="size-3.5" />
            Active Selection
          </div>
        </div>

        {/* Metadata Strip */}
        <div className="relative mt-6 grid grid-cols-1 gap-3 border-t border-border/80 pt-5 sm:grid-cols-3">
          <div className="rounded-xl border border-border/70 bg-muted/35 px-4 py-3">
            <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              Selected Menu
            </span>
            <p className="mt-1 text-sm font-semibold text-foreground">
              {item.label}
            </p>
          </div>
          <div className="rounded-xl border border-border/70 bg-muted/35 px-4 py-3">
            <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              Module Group
            </span>
            <p className="mt-1 text-sm font-semibold text-foreground">
              {categoryLabel}
            </p>
          </div>
          <div className="rounded-xl border border-border/70 bg-muted/35 px-4 py-3">
            <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              Navigation Depth
            </span>
            <p className="mt-1 text-sm font-semibold text-foreground">
              Level {trail.length} {hasChildren ? "• Parent Menu" : "• Page View"}
            </p>
          </div>
        </div>
      </section>

      {/* Child Submenus Grid (when a parent menu is selected) */}
      {hasChildren && item.children && (
        <section className="rounded-2xl border border-border bg-card p-6 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Submenus in {item.label}
              </h2>
              <p className="text-xs text-muted-foreground">
                Select any submenu below or from the left navigation panel.
              </p>
            </div>
            <span className="rounded-lg bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
              {item.children.length} items
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {item.children.map((child) => {
              const ChildIcon = child.icon ?? Layers;
              const childAccent = getAccentStyles(child.accent ?? item.accent);
              return (
                <button
                  key={child.id}
                  type="button"
                  onClick={() => onNavigate(child.id)}
                  className="group flex items-start justify-between gap-3 rounded-xl border border-border/80 bg-background/60 p-4 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-card hover:shadow-sm cursor-pointer"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-xl border",
                        childAccent.tile
                      )}
                    >
                      <ChildIcon className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold text-foreground group-hover:text-primary">
                          {child.label}
                        </span>
                        {child.children && child.children.length > 0 && (
                          <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                            {child.children.length}
                          </span>
                        )}
                      </div>
                      {child.description && (
                        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                          {child.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <ArrowRight className="mt-1 size-4 shrink-0 text-muted-foreground/60 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-primary" />
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Sibling Quick Switcher (when a leaf submenu is selected) */}
      {!hasChildren && siblings.length > 1 && (
        <section className="rounded-2xl border border-border bg-card p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Related Views
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {siblings.map((sibling) => {
              const isCurrent = sibling.id === item.id;
              const SiblingIcon = sibling.icon;
              return (
                <button
                  key={sibling.id}
                  type="button"
                  onClick={() => onNavigate(sibling.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-all cursor-pointer",
                    isCurrent
                      ? "border-primary/40 bg-primary/10 text-primary shadow-2xs"
                      : "border-border bg-background/60 text-muted-foreground hover:border-primary/30 hover:bg-muted hover:text-foreground"
                  )}
                >
                  {SiblingIcon && <SiblingIcon className="size-3.5" />}
                  {sibling.label}
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
