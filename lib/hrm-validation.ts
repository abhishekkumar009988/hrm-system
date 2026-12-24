import { z } from "zod";

export const EMPLOYMENT_STATUS_VALUES = [
  "active",
  "on_leave",
  "probation",
  "exited",
] as const;

const nullablePositiveInt = z.preprocess((val) => {
  if (val === "" || val === null || val === undefined) return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : val;
}, z.number().int().positive().nullable());

export const createEmployeeSchema = z.object({
  employeeCode: z
    .string()
    .trim()
    .min(2, "Employee code must be at least 2 characters")
    .max(24, "Employee code is too long")
    .optional(),
  fullName: z
    .string()
    .trim()
    .min(2, "Full name is required")
    .max(120, "Full name is too long"),
  email: z.string().trim().email("Valid email address is required").max(160),
  phone: z
    .string()
    .trim()
    .max(32, "Phone number is too long")
    .optional()
    .nullable(),
  departmentId: nullablePositiveInt.optional(),
  designationId: nullablePositiveInt.optional(),
  employmentStatus: z.enum(EMPLOYMENT_STATUS_VALUES).default("active"),
  hireDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Hire date must use YYYY-MM-DD format"),
  baseSalary: z.coerce
    .number()
    .min(0, "Base salary cannot be negative")
    .max(999_999_999.99, "Base salary exceeds supported maximum")
    .default(0),
});

export const updateEmployeeSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120).optional(),
    phone: z.string().trim().max(32).nullable().optional(),
    departmentId: nullablePositiveInt.optional(),
    designationId: nullablePositiveInt.optional(),
    employmentStatus: z.enum(EMPLOYMENT_STATUS_VALUES).optional(),
    baseSalary: z.coerce.number().min(0).max(999_999_999.99).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required to update.",
  });
