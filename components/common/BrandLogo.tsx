"use client";

import { cn } from "cn";

interface BrandLogoProps {
  collapsed?: boolean;
  className?: string;
}

export function BrandLogo({ collapsed = false, className }: BrandLogoProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 select-none transition-all duration-200",
        collapsed && "justify-center",
        className
      )}
    >
      <div className="relative flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-primary to-violet-600 shadow-sm shadow-primary/25 ring-1 ring-white/20">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="size-5 text-white"
        >
          <path
            d="M12 3L4.5 7.5V16.5L12 21L19.5 16.5V7.5L12 3Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M12 8L8 10.4V15.2L12 17.6L16 15.2V10.4L12 8Z"
            fill="currentColor"
            fillOpacity="0.9"
          />
        </svg>
      </div>

      {!collapsed && (
        <div className="flex flex-col leading-none">
          <div className="flex items-center gap-1.5">
            <span className="text-[17px] font-bold tracking-tight text-foreground">
              Nexa<span className="text-primary">HR</span>
            </span>
            <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-primary uppercase">
              Pro
            </span>
          </div>
          <span className="mt-0.5 text-[11px] font-medium text-muted-foreground">
            Enterprise Suite
          </span>
        </div>
      )}
    </div>
  );
}
