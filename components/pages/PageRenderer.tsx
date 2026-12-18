"use client";

import { findNavItemById } from "@/config/navigation";
import type { NavItem, NavTrailItem } from "@/types/navigation";
import { AdministrationPage } from "@/components/pages/AdministrationPage";
import { DashboardPage } from "@/components/pages/DashboardPage";
import { HrmPage } from "@/components/pages/HrmPage";

interface PageRendererProps {
  item: NavItem;
  trail: NavTrailItem[];
  onNavigate: (id: string) => void;
}

export function PageRenderer({ item, trail, onNavigate }: PageRendererProps) {
  const parentTrail = trail.length >= 2 ? trail[trail.length - 2] : null;
  const parentItem = parentTrail ? findNavItemById(parentTrail.id) : null;
  const siblings = parentItem?.children ?? [];

  const pageProps = {
    item,
    trail,
    siblings,
    onNavigate,
  };

  switch (item.category) {
    case "dashboards":
      return <DashboardPage {...pageProps} />;
    case "administration":
      return <AdministrationPage {...pageProps} />;
    case "hrm":
      return <HrmPage {...pageProps} />;
  }
}
