import { z } from "zod";

const roleCodeSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    /^[a-z0-9_]+$/,
    "Role code may only contain lowercase letters, numbers, and underscores."
  )
  .min(2, "Role code must be at least 2 characters.")
  .max(40, "Role code is too long.");

const nullablePositiveInt = z.preprocess((val) => {
  if (val === "" || val === null || val === undefined) return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : val;
}, z.number().int().positive().nullable());

export const createRoleSchema = z.object({
  code: roleCodeSchema,
  name: z
    .string()
    .trim()
    .min(2, "Role name must be at least 2 characters.")
    .max(80, "Role name is too long."),
  description: z
    .string()
    .trim()
    .max(255, "Description is too long.")
    .optional()
    .nullable(),
  isActive: z.boolean().default(true),
});

export const updateRoleSchema = z
  .object({
    code: roleCodeSchema.optional(),
    name: z.string().trim().min(2).max(80).optional(),
    description: z.string().trim().max(255).nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required to update.",
  });

export const createUserSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9._-]+$/,
      "Username may only contain letters, numbers, dots, underscores, or hyphens."
    )
    .min(3, "Username must be at least 3 characters.")
    .max(60, "Username is too long."),
  email: z.string().trim().email("Valid email address is required.").max(160),
  roleId: z.coerce.number().int().positive("Please select a valid role."),
  employeeId: nullablePositiveInt.optional(),
  isActive: z.boolean().default(true),
});

export const updateUserSchema = z
  .object({
    username: z
      .string()
      .trim()
      .toLowerCase()
      .regex(
        /^[a-z0-9._-]+$/,
        "Username may only contain letters, numbers, dots, underscores, or hyphens."
      )
      .min(3)
      .max(60)
      .optional(),
    email: z.string().trim().email("Valid email address is required.").max(160).optional(),
    roleId: z.coerce.number().int().positive().optional(),
    employeeId: nullablePositiveInt.optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required to update.",
  });
