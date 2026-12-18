import type { AccentTone, ModuleCategory } from "@/types/navigation";

export interface AccentStyle {
  tile: string;
  badge: string;
  dot: string;
  ring: string;
}

const ACCENT_MAP: Record<AccentTone, AccentStyle> = {
  indigo: {
    tile: "bg-indigo-500/12 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300 border-indigo-500/20",
    badge:
      "bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-400/25",
    dot: "bg-indigo-500",
    ring: "ring-indigo-500/20",
  },
  violet: {
    tile: "bg-violet-500/12 text-violet-600 dark:bg-violet-500/20 dark:text-violet-300 border-violet-500/20",
    badge:
      "bg-violet-50 text-violet-700 border-violet-200/80 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-400/25",
    dot: "bg-violet-500",
    ring: "ring-violet-500/20",
  },
  sky: {
    tile: "bg-sky-500/12 text-sky-600 dark:bg-sky-500/20 dark:text-sky-300 border-sky-500/20",
    badge:
      "bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-400/25",
    dot: "bg-sky-500",
    ring: "ring-sky-500/20",
  },
  emerald: {
    tile: "bg-emerald-500/12 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300 border-emerald-500/20",
    badge:
      "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/25",
    dot: "bg-emerald-500",
    ring: "ring-emerald-500/20",
  },
  amber: {
    tile: "bg-amber-500/12 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300 border-amber-500/20",
    badge:
      "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/25",
    dot: "bg-amber-500",
    ring: "ring-amber-500/20",
  },
  rose: {
    tile: "bg-rose-500/12 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300 border-rose-500/20",
    badge:
      "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-400/25",
    dot: "bg-rose-500",
    ring: "ring-rose-500/20",
  },
};

export const CATEGORY_LABELS: Record<ModuleCategory, string> = {
  dashboards: "Dashboard",
  administration: "Administration",
  hrm: "Human Resources",
};

export function getAccentStyles(tone: AccentTone = "indigo"): AccentStyle {
  return ACCENT_MAP[tone] ?? ACCENT_MAP.indigo;
}
