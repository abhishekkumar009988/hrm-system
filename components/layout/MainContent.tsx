"use client";

import type { NavItem, NavTrailItem } from "@/types/navigation";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { PageRenderer } from "@/components/pages/PageRenderer";

interface MainContentProps {
  activeItem: NavItem;
  trail: NavTrailItem[];
  onNavigate: (id: string) => void;
}

export function MainContent({
  activeItem,
  trail,
  onNavigate,
}: MainContentProps) {
  return (
    <main className="flex flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-5 px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
        {/* Context & Breadcrumb Strip */}
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <Breadcrumbs trail={trail} onSelect={onNavigate} />
          <span className="text-xs text-muted-foreground">
            NexaHR Workspace &bull; UI Navigation Preview
          </span>
        </div>

        {/* Active Page View */}
        <div key={activeItem.id} className="flex-1">
          <PageRenderer
            item={activeItem}
            trail={trail}
            onNavigate={onNavigate}
          />
        </div>
      </div>

      {/* Subtle Footer */}
      <footer className="border-t border-border/70 bg-card/50 px-4 py-3.5 text-xs text-muted-foreground sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-2 sm:flex-row">
          <span>&copy; 2026 NexaHR Enterprise Suite. All rights reserved.</span>
          <span>Modern Admin Panel &bull; Responsive Navigation Shell</span>
        </div>
      </footer>
    </main>
  );
}
