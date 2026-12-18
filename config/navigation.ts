import {
  Award,
  Bell,
  Briefcase,
  Building2,
  CalendarCheck,
  CalendarClock,
  FileCheck2,
  FileSpreadsheet,
  History,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Receipt,
  Settings,
  ShieldCheck,
  UserCog,
  Users,
  Wallet,
} from "lucide-react";

import type { NavItem, NavSection, NavTrailItem } from "@/types/navigation";

export const DEFAULT_ACTIVE_NAV_ID = "dashboard";

export const NAVIGATION_SECTIONS: NavSection[] = [
  {
    id: "main",
    title: "Main",
    items: [
      {
        id: "dashboard",
        label: "Dashboard",
        icon: LayoutDashboard,
        category: "dashboards",
        accent: "indigo",
        description:
          "Executive overview, workforce analytics, and operational metrics.",
      },
    ],
  },
  {
    id: "administration-section",
    title: "Administration",
    items: [
      {
        id: "administration",
        label: "Administration",
        icon: ShieldCheck,
        category: "administration",
        accent: "violet",
        description: "Access control, security policies, and system configuration.",
        children: [
          {
            id: "admin-users",
            label: "Users",
            icon: Users,
            category: "administration",
            accent: "violet",
            description: "Manage system accounts, invitations, and account status.",
          },
          {
            id: "admin-roles",
            label: "Roles",
            icon: UserCog,
            category: "administration",
            accent: "indigo",
            description: "Define organizational roles and access tiers.",
          },
          {
            id: "admin-permissions",
            label: "Permissions",
            icon: KeyRound,
            category: "administration",
            accent: "sky",
            description: "Configure granular module-level read/write permissions.",
          },
          {
            id: "admin-notifications",
            label: "Notifications",
            icon: Bell,
            category: "administration",
            accent: "amber",
            description: "Configure alerts, email templates, and delivery channels.",
          },
          {
            id: "admin-audit-logs",
            label: "Audit Logs",
            icon: History,
            category: "administration",
            accent: "rose",
            description: "Inspect chronological security events and user activity.",
          },
          {
            id: "admin-system-settings",
            label: "System Settings",
            icon: Settings,
            category: "administration",
            accent: "emerald",
            description: "Global workspace preferences, localization, and integrations.",
          },
        ],
      },
    ],
  },
  {
    id: "hrm-section",
    title: "Human Resources",
    items: [
      {
        id: "hrm",
        label: "HRM",
        icon: Briefcase,
        category: "hrm",
        accent: "sky",
        defaultOpen: true,
        description: "Complete employee lifecycle, attendance, and payroll operations.",
        children: [
          {
            id: "hrm-employee-management",
            label: "Employee Management",
            icon: Users,
            category: "hrm",
            accent: "sky",
            description: "Directory, profiles, onboarding, and employment records.",
          },
          {
            id: "hrm-department-management",
            label: "Department Management",
            icon: Building2,
            category: "hrm",
            accent: "indigo",
            description: "Structure company departments, cost centers, and leads.",
          },
          {
            id: "hrm-designation-management",
            label: "Designation Management",
            icon: Award,
            category: "hrm",
            accent: "violet",
            description: "Maintain job titles, career bands, and reporting grades.",
          },
          {
            id: "hrm-attendance",
            label: "Attendance",
            icon: CalendarCheck,
            category: "hrm",
            accent: "emerald",
            description: "Daily check-ins, shift schedules, and overtime logs.",
          },
          {
            id: "hrm-leave-management",
            label: "Leave Management",
            icon: CalendarClock,
            category: "hrm",
            accent: "amber",
            description: "Leave requests, approval workflows, and holiday balances.",
          },
          {
            id: "hrm-payroll",
            label: "Payroll",
            icon: Wallet,
            category: "hrm",
            accent: "emerald",
            description: "Salary cycles, pay runs, deductions, and employee pay slips.",
            children: [
              {
                id: "hrm-payroll-pay-list",
                label: "Pay List",
                icon: FileSpreadsheet,
                category: "hrm",
                accent: "emerald",
                description: "Review monthly payroll runs, gross pay, and disbursements.",
              },
              {
                id: "hrm-payroll-pay-slip",
                label: "Pay Slip",
                icon: Receipt,
                category: "hrm",
                accent: "sky",
                description: "Generate, preview, and distribute itemized employee pay slips.",
              },
            ],
          },
          {
            id: "hrm-employee-documents",
            label: "Employee Documents",
            icon: FileCheck2,
            category: "hrm",
            accent: "indigo",
            description: "Contracts, compliance files, IDs, and policy acknowledgements.",
          },
          {
            id: "hrm-employee-exit",
            label: "Employee Exit",
            icon: LogOut,
            category: "hrm",
            accent: "rose",
            description: "Offboarding checklists, exit interviews, and final settlements.",
          },
        ],
      },
    ],
  },
];

export function findNavItemById(
  id: string,
  sections: NavSection[] = NAVIGATION_SECTIONS
): NavItem | null {
  const search = (items: NavItem[]): NavItem | null => {
    for (const item of items) {
      if (item.id === id) return item;
      if (item.children) {
        const found = search(item.children);
        if (found) return found;
      }
    }
    return null;
  };

  for (const section of sections) {
    const found = search(section.items);
    if (found) return found;
  }
  return null;
}

export function getNavTrail(
  id: string,
  sections: NavSection[] = NAVIGATION_SECTIONS
): NavTrailItem[] {
  const search = (
    items: NavItem[],
    trail: NavTrailItem[]
  ): NavTrailItem[] | null => {
    for (const item of items) {
      const nextTrail = [
        ...trail,
        { id: item.id, label: item.label, category: item.category },
      ];
      if (item.id === id) return nextTrail;
      if (item.children) {
        const found = search(item.children, nextTrail);
        if (found) return found;
      }
    }
    return null;
  };

  for (const section of sections) {
    const found = search(section.items, []);
    if (found) return found;
  }
  return [];
}

export function getAncestorIds(
  id: string,
  sections: NavSection[] = NAVIGATION_SECTIONS
): string[] {
  const trail = getNavTrail(id, sections);
  return trail.slice(0, -1).map((item) => item.id);
}

export function hasActiveDescendant(item: NavItem, activeId: string): boolean {
  if (!item.children) return false;
  return item.children.some(
    (child) => child.id === activeId || hasActiveDescendant(child, activeId)
  );
}

export interface FlatNavEntry {
  item: NavItem;
  trail: NavTrailItem[];
  sectionTitle: string;
}

export function flattenNavItems(
  sections: NavSection[] = NAVIGATION_SECTIONS
): FlatNavEntry[] {
  const entries: FlatNavEntry[] = [];

  const walk = (
    items: NavItem[],
    trail: NavTrailItem[],
    sectionTitle: string
  ) => {
    for (const item of items) {
      const nextTrail = [
        ...trail,
        { id: item.id, label: item.label, category: item.category },
      ];
      entries.push({ item, trail: nextTrail, sectionTitle });
      if (item.children) {
        walk(item.children, nextTrail, sectionTitle);
      }
    }
  };

  for (const section of sections) {
    walk(section.items, [], section.title);
  }

  return entries;
}

export function getDefaultOpenIds(
  sections: NavSection[] = NAVIGATION_SECTIONS
): string[] {
  return flattenNavItems(sections)
    .filter(({ item }) => Boolean(item.defaultOpen))
    .map(({ item }) => item.id);
}
