import type { LucideIcon } from "lucide-react";

export type ModuleCategory =
  | "dashboards"
  | "administration"
  | "hrm";

export type AccentTone =
  | "indigo"
  | "violet"
  | "sky"
  | "emerald"
  | "amber"
  | "rose";

export interface NavItem {
  id: string;
  label: string;
  icon?: LucideIcon;
  category: ModuleCategory;
  accent?: AccentTone;
  description?: string;
  badge?: string;
  defaultOpen?: boolean;
  children?: NavItem[];
}

export interface NavSection {
  id: string;
  title: string;
  items: NavItem[];
}

export interface NavTrailItem {
  id: string;
  label: string;
  category: ModuleCategory;
}
