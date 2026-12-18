"use client";

import type { NavItem, NavTrailItem } from "@/types/navigation";
import { PagePlaceholder } from "@/components/pages/PagePlaceholder";

interface DomainPageProps {
  item: NavItem;
  trail: NavTrailItem[];
  siblings: NavItem[];
  onNavigate: (id: string) => void;
}

export function AdministrationPage(props: DomainPageProps) {
  return <PagePlaceholder {...props} />;
}
