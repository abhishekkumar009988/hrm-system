"use client";

import type { NavItem, NavTrailItem } from "@/types/navigation";
import { AttendanceView } from "@/components/pages/AttendanceView";
import { DepartmentsView } from "@/components/pages/DepartmentsView";
import { DesignationsView } from "@/components/pages/DesignationsView";
import { DocumentsView } from "@/components/pages/DocumentsView";
import { EmployeeExitView } from "@/components/pages/EmployeeExitView";
import { EmployeeManagementView } from "@/components/pages/EmployeeManagementView";
import { LeaveManagementView } from "@/components/pages/LeaveManagementView";
import { PagePlaceholder } from "@/components/pages/PagePlaceholder";
import { PayrollView } from "@/components/pages/PayrollView";

interface DomainPageProps {
  item: NavItem;
  trail: NavTrailItem[];
  siblings: NavItem[];
  onNavigate: (id: string) => void;
}

export function HrmPage(props: DomainPageProps) {
  switch (props.item.id) {
    case "hrm-employee-management":
      return (
        <EmployeeManagementView
          item={props.item}
          trail={props.trail}
          onNavigate={props.onNavigate}
        />
      );
    case "hrm-department-management":
      return <DepartmentsView item={props.item} trail={props.trail} />;
    case "hrm-designation-management":
      return <DesignationsView item={props.item} trail={props.trail} />;
    case "hrm-attendance":
      return <AttendanceView item={props.item} trail={props.trail} />;
    case "hrm-leave-management":
      return <LeaveManagementView item={props.item} trail={props.trail} />;
    case "hrm-payroll":
    case "hrm-payroll-pay-list":
      return (
        <PayrollView
          item={props.item}
          trail={props.trail}
          defaultTab="runs"
        />
      );
    case "hrm-payroll-pay-slip":
      return (
        <PayrollView
          item={props.item}
          trail={props.trail}
          defaultTab="slips"
        />
      );
    case "hrm-employee-documents":
      return <DocumentsView item={props.item} trail={props.trail} />;
    case "hrm-employee-exit":
      return <EmployeeExitView item={props.item} trail={props.trail} />;
    default:
      return <PagePlaceholder {...props} />;
  }
}
