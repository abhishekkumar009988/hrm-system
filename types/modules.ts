export interface DepartmentRecord {
  id: number;
  code: string;
  name: string;
  costCenter: string | null;
  leadName: string | null;
  employeeCount: number;
  createdAt: string;
}

export interface DesignationRecord {
  id: number;
  code: string;
  title: string;
  gradeLevel: string | null;
  employeeCount: number;
  createdAt: string;
}

export type AttendanceStatus = "present" | "late" | "half_day" | "absent";

export interface AttendanceRecord {
  id: number;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  workDate: string;
  checkIn: string | null;
  checkOut: string | null;
  status: AttendanceStatus;
  notes: string | null;
}

export type LeaveType = "annual" | "sick" | "casual" | "unpaid";
export type LeaveStatus = "pending" | "approved" | "rejected";

export interface LeaveRequestRecord {
  id: number;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  reason: string | null;
  status: LeaveStatus;
  createdAt: string;
}

export type PayrollStatus = "draft" | "processed" | "paid";

export interface PayrollRunRecord {
  id: number;
  periodLabel: string;
  payDate: string;
  status: PayrollStatus;
  totalGross: number;
  slipCount: number;
  createdAt: string;
}

export interface PaySlipRecord {
  id: number;
  payrollRunId: number;
  periodLabel: string;
  payDate: string;
  runStatus: PayrollStatus;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  departmentName: string | null;
  grossSalary: number;
  deductions: number;
  netSalary: number;
}

export type DocumentStatus = "valid" | "expiring_soon" | "expired";

export interface EmployeeDocumentRecord {
  id: number;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  docType: string;
  title: string;
  fileRef: string | null;
  expiryDate: string | null;
  status: DocumentStatus;
  notes: string | null;
  createdAt: string;
}

export type ExitType = "resignation" | "termination" | "retirement" | "contract_end";
export type ClearanceStatus = "pending" | "in_progress" | "completed";

export interface EmployeeExitRecord {
  id: number;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  exitType: ExitType;
  resignationDate: string;
  lastWorkingDay: string;
  clearanceStatus: ClearanceStatus;
  settlementAmount: number;
  exitNotes: string | null;
  createdAt: string;
}

export interface PermissionMatrixEntry {
  moduleKey: string;
  canRead: boolean;
  canWrite: boolean;
  canDelete: boolean;
}

export type NotificationSeverity = "info" | "success" | "warning" | "danger";

export interface NotificationRecord {
  id: number;
  title: string;
  message: string;
  severity: NotificationSeverity;
  targetNavId: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface AuditLogRecord {
  id: number;
  actorName: string;
  action: string;
  entityType: string;
  entityId: string | null;
  summary: string;
  createdAt: string;
}

export interface DashboardData {
  kpis: {
    totalEmployees: number;
    activeEmployees: number;
    totalDepartments: number;
    pendingLeaves: number;
    latestPayrollTotal: number;
    unreadNotifications: number;
    presentToday: number;
    attendanceTodayTotal: number;
  };
  departmentBreakdown: Array<{ name: string; count: number }>;
  attendanceBreakdown: Array<{ status: string; count: number }>;
  leaveBreakdown: Array<{ status: string; count: number }>;
  recentLogs: AuditLogRecord[];
}
