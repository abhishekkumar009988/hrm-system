"use client";

import { ChevronRight, Home } from "lucide-react";
import { cn } from "cn";

import { DEFAULT_ACTIVE_NAV_ID } from "@/config/navigation";
import type { NavTrailItem } from "@/types/navigation";

interface BreadcrumbsProps {
  trail: NavTrailItem[];
  onSelect: (id: string) => void;
  className?: string;
}

export function Breadcrumbs({ trail, onSelect, className }: BreadcrumbsProps) {
  return (
    <nav
      aria-label="Breadcrumb"
      className={cn(
        "flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted-foreground",
        className
      )}
    >
      <button
        type="button"
        onClick={() => onSelect(DEFAULT_ACTIVE_NAV_ID)}
        className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
        title="Go to Dashboard"
      >
        <Home className="size-3.5" />
        <span className="hidden sm:inline">Workspace</span>
      </button>

      {trail.map((crumb, index) => {
        const isLast = index === trail.length - 1;
        return (
          <div key={crumb.id} className="flex items-center gap-1.5">
            <ChevronRight className="size-3.5 text-muted-foreground/60" />
            {isLast ? (
              <span className="rounded-md border border-primary/15 bg-secondary px-2 py-0.5 font-semibold text-secondary-foreground">
                {crumb.label}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onSelect(crumb.id)}
                className="rounded-md px-1.5 py-0.5 transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
              >
                {crumb.label}
              </button>
            )}
          </div>
        );
      })}
    </nav>
  );
}
