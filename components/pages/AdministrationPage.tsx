"use client";

import type { NavItem, NavTrailItem } from "@/types/navigation";
import { AuditLogsView } from "@/components/pages/AuditLogsView";
import { DatabaseSettingsView } from "@/components/pages/DatabaseSettingsView";
import { NotificationsView } from "@/components/pages/NotificationsView";
import { PagePlaceholder } from "@/components/pages/PagePlaceholder";
import { PermissionsView } from "@/components/pages/PermissionsView";
import { RolesManagementView } from "@/components/pages/RolesManagementView";
import { UsersManagementView } from "@/components/pages/UsersManagementView";

interface DomainPageProps {
  item: NavItem;
  trail: NavTrailItem[];
  siblings: NavItem[];
  onNavigate: (id: string) => void;
}

export function AdministrationPage(props: DomainPageProps) {
  switch (props.item.id) {
    case "admin-users":
      return (
        <UsersManagementView
          item={props.item}
          trail={props.trail}
          onNavigate={props.onNavigate}
        />
      );
    case "admin-roles":
      return (
        <RolesManagementView
          item={props.item}
          trail={props.trail}
          onNavigate={props.onNavigate}
        />
      );
    case "admin-permissions":
      return <PermissionsView item={props.item} trail={props.trail} />;
    case "admin-notifications":
      return (
        <NotificationsView
          item={props.item}
          trail={props.trail}
          onNavigate={props.onNavigate}
        />
      );
    case "admin-audit-logs":
      return <AuditLogsView item={props.item} trail={props.trail} />;
    case "admin-system-settings":
      return (
        <DatabaseSettingsView
          item={props.item}
          trail={props.trail}
          onNavigate={props.onNavigate}
        />
      );
    default:
      return <PagePlaceholder {...props} />;
  }
}
