"use client";

import * as React from "react";
import { cn } from "cn";

interface SidebarSubmenuProps {
  isOpen: boolean;
  level: number;
  children: React.ReactNode;
}

export function SidebarSubmenu({
  isOpen,
  level,
  children,
}: SidebarSubmenuProps) {
  return (
    <div
      className={cn(
        "grid transition-[grid-template-rows,opacity] duration-200 ease-out",
        isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
      )}
      aria-hidden={!isOpen}
    >
      <div className="overflow-hidden">
        <ul
          className={cn(
            "relative mt-1 flex flex-col gap-0.5 py-0.5",
            level === 0
              ? "ml-4 border-l border-sidebar-border pl-3"
              : "ml-3.5 border-l border-sidebar-border/80 pl-3"
          )}
        >
          {children}
        </ul>
      </div>
    </div>
  );
}
