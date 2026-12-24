import { z } from "zod";

const dateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format.");

const timeOptionalSchema = z
  .string()
  .trim()
  .regex(/^\d{2}:\d{2}(:\d{2})?$/, "Time must use HH:MM format.")
  .optional()
  .nullable()
  .or(z.literal(""));

export const createDepartmentSchema = z.object({
  code: z.string().trim().toUpperCase().min(2).max(20),
  name: z.string().trim().min(2).max(100),
  costCenter: z.string().trim().max(40).optional().nullable(),
  leadName: z.string().trim().max(100).optional().nullable(),
});

export const updateDepartmentSchema = createDepartmentSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required to update.",
  });

export const createDesignationSchema = z.object({
  code: z.string().trim().toUpperCase().min(2).max(20),
  title: z.string().trim().min(2).max(100),
  gradeLevel: z.string().trim().max(30).optional().nullable(),
});

export const updateDesignationSchema = createDesignationSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required to update.",
  });

export const attendanceStatusValues = [
  "present",
  "late",
  "half_day",
  "absent",
] as const;

export const upsertAttendanceSchema = z.object({
  employeeId: z.coerce.number().int().positive(),
  workDate: dateSchema,
  checkIn: timeOptionalSchema,
  checkOut: timeOptionalSchema,
  status: z.enum(attendanceStatusValues).default("present"),
  notes: z.string().trim().max(255).optional().nullable(),
});

export const updateAttendanceSchema = upsertAttendanceSchema
  .omit({ employeeId: true, workDate: true })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required to update.",
  });

export const leaveTypeValues = ["annual", "sick", "casual", "unpaid"] as const;
export const leaveStatusValues = ["pending", "approved", "rejected"] as const;

export const createLeaveSchema = z
  .object({
    employeeId: z.coerce.number().int().positive(),
    leaveType: z.enum(leaveTypeValues),
    startDate: dateSchema,
    endDate: dateSchema,
    reason: z.string().trim().max(255).optional().nullable(),
  })
  .refine((data) => data.endDate >= data.startDate, {
    message: "End date cannot be before start date.",
  });

export const updateLeaveSchema = z.object({
  status: z.enum(leaveStatusValues),
});

export const payrollStatusValues = ["draft", "processed", "paid"] as const;

export const createPayrollRunSchema = z.object({
  periodLabel: z.string().trim().min(3).max(40),
  payDate: dateSchema,
  deductionRatePercent: z.coerce.number().min(0).max(50).default(5),
});

export const updatePayrollRunSchema = z.object({
  status: z.enum(payrollStatusValues),
});

export const documentStatusValues = ["valid", "expiring_soon", "expired"] as const;

export const createDocumentSchema = z.object({
  employeeId: z.coerce.number().int().positive(),
  docType: z.string().trim().min(2).max(40),
  title: z.string().trim().min(2).max(140),
  fileRef: z.string().trim().max(255).optional().nullable(),
  expiryDate: dateSchema.optional().nullable().or(z.literal("")),
  status: z.enum(documentStatusValues).default("valid"),
  notes: z.string().trim().max(255).optional().nullable(),
});

export const updateDocumentSchema = createDocumentSchema
  .omit({ employeeId: true })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required to update.",
  });

export const exitTypeValues = [
  "resignation",
  "termination",
  "retirement",
  "contract_end",
] as const;

export const clearanceStatusValues = [
  "pending",
  "in_progress",
  "completed",
] as const;

export const createExitSchema = z.object({
  employeeId: z.coerce.number().int().positive(),
  exitType: z.enum(exitTypeValues).default("resignation"),
  resignationDate: dateSchema,
  lastWorkingDay: dateSchema,
  clearanceStatus: z.enum(clearanceStatusValues).default("pending"),
  settlementAmount: z.coerce.number().min(0).max(999_999_999.99).default(0),
  exitNotes: z.string().trim().max(255).optional().nullable(),
  markEmployeeExited: z.boolean().default(true),
});

export const updateExitSchema = createExitSchema
  .omit({ employeeId: true, markEmployeeExited: true })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required to update.",
  });

export const PERMISSION_MODULES = [
  { key: "dashboard", label: "Dashboard" },
  { key: "employees", label: "Employee Management" },
  { key: "departments", label: "Department Management" },
  { key: "designations", label: "Designation Management" },
  { key: "attendance", label: "Attendance" },
  { key: "leaves", label: "Leave Management" },
  { key: "payroll", label: "Payroll & Pay Slips" },
  { key: "documents", label: "Employee Documents" },
  { key: "exits", label: "Employee Exit" },
  { key: "users", label: "Users" },
  { key: "roles", label: "Roles" },
  { key: "permissions", label: "Permissions" },
  { key: "notifications", label: "Notifications" },
  { key: "audit_logs", label: "Audit Logs" },
] as const;

export const savePermissionsSchema = z.object({
  roleId: z.coerce.number().int().positive(),
  permissions: z.array(
    z.object({
      moduleKey: z.string().trim().min(2).max(40),
      canRead: z.boolean(),
      canWrite: z.boolean(),
      canDelete: z.boolean(),
    })
  ),
});

export const notificationSeverityValues = [
  "info",
  "success",
  "warning",
  "danger",
] as const;

export const createNotificationSchema = z.object({
  title: z.string().trim().min(2).max(120),
  message: z.string().trim().min(2).max(255),
  severity: z.enum(notificationSeverityValues).default("info"),
  targetNavId: z.string().trim().max(60).optional().nullable(),
});
