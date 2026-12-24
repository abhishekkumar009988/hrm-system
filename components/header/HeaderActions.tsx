"use client";

import * as React from "react";
import {
  Bell,
  Check,
  Database,
  Globe,
  Maximize2,
  Minimize2,
  Moon,
  Sun,
} from "lucide-react";
import { cn } from "cn";

import { useTheme } from "@/components/common/ThemeProvider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const LANGUAGES = [
  { code: "EN", label: "English (US)" },
  { code: "UK", label: "English (UK)" },
  { code: "DE", label: "Deutsch" },
  { code: "FR", label: "Français" },
];

const SAMPLE_NOTIFICATIONS = [
  {
    id: "1",
    title: "Payroll cycle prepared",
    detail: "December Pay List is ready for review.",
    time: "4m ago",
    targetId: "hrm-payroll-pay-list",
  },
  {
    id: "2",
    title: "Leave request submitted",
    detail: "3 pending approvals in Leave Management.",
    time: "28m ago",
    targetId: "hrm-leave-management",
  },
  {
    id: "3",
    title: "Employee document uploaded",
    detail: "New signed contract added in Employee Documents.",
    time: "1h ago",
    targetId: "hrm-employee-documents",
  },
];

interface HeaderActionsProps {
  onNavigate: (id: string) => void;
}

export function HeaderActions({ onNavigate }: HeaderActionsProps) {
  const { theme, toggleTheme } = useTheme();
  const [selectedLang, setSelectedLang] = React.useState("EN");
  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const [dbStatus, setDbStatus] = React.useState<"checking" | "connected" | "offline">("checking");

  React.useEffect(() => {
    let active = true;
    const check = async () => {
      try {
        const res = await fetch("/api/health", { cache: "no-store" });
        if (!active) return;
        setDbStatus(res.ok ? "connected" : "offline");
      } catch {
        if (active) setDbStatus("offline");
      }
    };
    void check();
    return () => {
      active = false;
    };
  }, []);

  React.useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be blocked in restricted frames; fail silently.
    }
  };

  return (
    <div className="flex items-center gap-1.5">
      {/* Live MySQL Status Pill */}
      <button
        type="button"
        onClick={() => onNavigate("admin-system-settings")}
        title="View MySQL & Workbench connection settings"
        className={cn(
          "hidden h-8 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors sm:inline-flex cursor-pointer",
          dbStatus === "connected"
            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300"
            : dbStatus === "offline"
              ? "border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/15"
              : "border-border/70 bg-muted/50 text-muted-foreground hover:bg-accent"
        )}
      >
        <Database className="size-3.5" />
        <span>
          {dbStatus === "connected"
            ? "MySQL Connected"
            : dbStatus === "offline"
              ? "MySQL Offline"
              : "Checking DB..."}
        </span>
      </button>

      {/* Language Selector */}
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="Select language"
          title="Change language"
          className="hidden size-9 items-center justify-center rounded-full border border-border/70 bg-muted/50 text-muted-foreground transition-all hover:border-border hover:bg-accent hover:text-foreground sm:inline-flex cursor-pointer"
        >
          <Globe className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Language</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {LANGUAGES.map((lang) => (
              <DropdownMenuItem
                key={lang.code}
                onClick={() => setSelectedLang(lang.code)}
                className="flex items-center justify-between cursor-pointer"
              >
                <span>{lang.label}</span>
                {selectedLang === lang.code && (
                  <Check className="size-3.5 text-primary" />
                )}
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Theme Toggle */}
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={
          theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
        }
        title={
          theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
        }
        className="inline-flex size-9 items-center justify-center rounded-full border border-border/70 bg-muted/50 text-muted-foreground transition-all hover:border-border hover:bg-accent hover:text-foreground cursor-pointer"
      >
        {theme === "dark" ? (
          <Sun className="size-4 text-amber-400" />
        ) : (
          <Moon className="size-4" />
        )}
      </button>

      {/* Fullscreen Toggle */}
      <button
        type="button"
        onClick={handleToggleFullscreen}
        aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
        title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
        className="hidden size-9 items-center justify-center rounded-full border border-border/70 bg-muted/50 text-muted-foreground transition-all hover:border-border hover:bg-accent hover:text-foreground md:inline-flex cursor-pointer"
      >
        {isFullscreen ? (
          <Minimize2 className="size-4" />
        ) : (
          <Maximize2 className="size-4" />
        )}
      </button>

      {/* Notifications Dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="Open notifications"
          title="Notifications"
          className="relative inline-flex size-9 items-center justify-center rounded-full border border-border/70 bg-muted/50 text-muted-foreground transition-all hover:border-border hover:bg-accent hover:text-foreground cursor-pointer"
        >
          <Bell className="size-4" />
          <span className="absolute top-1.5 right-2 size-2 rounded-full bg-primary ring-2 ring-card" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-80">
          <DropdownMenuGroup>
            <DropdownMenuLabel className="flex items-center justify-between">
              <span>Notifications</span>
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                3 new
              </span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {SAMPLE_NOTIFICATIONS.map((item) => (
              <DropdownMenuItem
                key={item.id}
                onClick={() => onNavigate(item.targetId)}
                className="flex flex-col items-start gap-0.5 py-2 cursor-pointer"
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground">
                    {item.title}
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    {item.time}
                  </span>
                </div>
                <span className="text-xs text-muted-foreground">
                  {item.detail}
                </span>
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => onNavigate("admin-notifications")}
              className="justify-center text-xs font-medium text-primary cursor-pointer"
            >
              View all in Notifications
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
