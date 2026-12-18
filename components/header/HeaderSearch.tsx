"use client";

import * as React from "react";
import { CornerDownLeft, Search, X } from "lucide-react";
import { cn } from "cn";

import { flattenNavItems } from "@/config/navigation";

interface HeaderSearchProps {
  onNavigate: (id: string) => void;
}

export function HeaderSearch({ onNavigate }: HeaderSearchProps) {
  const [query, setQuery] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const [highlightedIndex, setHighlightedIndex] = React.useState(0);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const allEntries = React.useMemo(() => flattenNavItems(), []);

  const results = React.useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return allEntries.slice(0, 7);
    return allEntries
      .filter((entry) => {
        const pathText = entry.trail
          .map((t) => t.label.toLowerCase())
          .join(" ");
        return (
          entry.item.label.toLowerCase().includes(trimmed) ||
          pathText.includes(trimmed) ||
          entry.sectionTitle.toLowerCase().includes(trimmed)
        );
      })
      .slice(0, 8);
  }, [allEntries, query]);

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      } else if (event.key === "Escape") {
        setOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (id: string) => {
    onNavigate(id);
    setQuery("");
    setOpen(false);
    inputRef.current?.blur();
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlightedIndex((prev) =>
        results.length > 0 ? (prev + 1) % results.length : 0
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlightedIndex((prev) =>
        results.length > 0 ? (prev - 1 + results.length) % results.length : 0
      );
    } else if (event.key === "Enter" && results[highlightedIndex]) {
      event.preventDefault();
      handleSelect(results[highlightedIndex].item.id);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full max-w-xs sm:max-w-sm">
      <div className="group relative flex items-center">
        <Search className="pointer-events-none absolute left-3 size-4 text-muted-foreground transition-colors group-focus-within:text-primary" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setHighlightedIndex(0);
            setOpen(true);
          }}
          onKeyDown={handleInputKeyDown}
          placeholder="Search menus or pages..."
          aria-label="Search navigation menus"
          className="h-9 w-full rounded-xl border border-border bg-muted/50 pr-16 pl-9 text-sm text-foreground placeholder:text-muted-foreground transition-all outline-none focus:border-primary/50 focus:bg-card focus:ring-3 focus:ring-primary/15"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setHighlightedIndex(0);
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="absolute right-2.5 flex size-5 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
          >
            <X className="size-3.5" />
          </button>
        ) : (
          <kbd className="pointer-events-none absolute right-2.5 hidden items-center gap-0.5 rounded-md border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground sm:inline-flex">
            ⌘K
          </kbd>
        )}
      </div>

      {open && (
        <div className="absolute top-full left-0 z-50 mt-2 w-full min-w-[290px] overflow-hidden rounded-xl border border-border bg-popover shadow-xl ring-1 ring-black/5 dark:ring-white/10 animate-in fade-in-0 zoom-in-95 duration-150">
          <div className="border-b border-border/70 px-3 py-2 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
            {query ? `Matches (${results.length})` : "Quick Navigation"}
          </div>

          {results.length === 0 ? (
            <div className="px-4 py-6 text-center text-sm text-muted-foreground">
              No menu found for &ldquo;{query}&rdquo;
            </div>
          ) : (
            <ul className="custom-scrollbar max-h-72 overflow-y-auto p-1.5">
              {results.map((entry, idx) => {
                const Icon = entry.item.icon;
                const isHighlighted = idx === highlightedIndex;
                const breadcrumbText = entry.trail
                  .slice(0, -1)
                  .map((t) => t.label)
                  .join(" / ");

                return (
                  <li key={entry.item.id}>
                    <button
                      type="button"
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      onClick={() => handleSelect(entry.item.id)}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer",
                        isHighlighted
                          ? "bg-primary/10 text-primary"
                          : "text-foreground hover:bg-muted/70"
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div
                          className={cn(
                            "flex size-7 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-background",
                            isHighlighted && "border-primary/30 text-primary"
                          )}
                        >
                          {Icon && <Icon className="size-3.5" />}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium">
                            {entry.item.label}
                          </div>
                          <div className="truncate text-[11px] text-muted-foreground">
                            {breadcrumbText || entry.sectionTitle}
                          </div>
                        </div>
                      </div>
                      {isHighlighted && (
                        <CornerDownLeft className="size-3.5 shrink-0 text-primary/70" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
