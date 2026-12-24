import type { NextRequest } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";

import { getPool, queryRows, type SqlParam } from "@/lib/db";
import { updateEmployeeSchema } from "@/lib/hrm-validation";
import type { EmployeeRecord, EmploymentStatus } from "@/types/hrm";

interface EmployeeRow extends RowDataPacket {
  id: number;
  employeeCode: string;
  fullName: string;
  email: string;
  phone: string | null;
  departmentId: number | null;
  departmentName: string | null;
  designationId: number | null;
  designationTitle: string | null;
  employmentStatus: EmploymentStatus;
  hireDate: string;
  baseSalary: string | number;
}

function parseId(raw: string): number | null {
  const num = Number.parseInt(raw, 10);
  if (!Number.isFinite(num) || num <= 0 || String(num) !== raw) {
    return null;
  }
  return num;
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await context.params;
  const id = parseId(rawId);
  if (!id) {
    return Response.json({ error: "Invalid employee id." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = updateEmployeeSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Validation failed." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const updates: string[] = [];
  const params: SqlParam[] = [];

  if (data.fullName !== undefined) {
    updates.push("full_name = ?");
    params.push(data.fullName);
  }
  if (data.phone !== undefined) {
    updates.push("phone = ?");
    params.push(data.phone || null);
  }
  if (data.departmentId !== undefined) {
    updates.push("department_id = ?");
    params.push(data.departmentId);
  }
  if (data.designationId !== undefined) {
    updates.push("designation_id = ?");
    params.push(data.designationId);
  }
  if (data.employmentStatus !== undefined) {
    updates.push("employment_status = ?");
    params.push(data.employmentStatus);
  }
  if (data.baseSalary !== undefined) {
    updates.push("base_salary = ?");
    params.push(data.baseSalary);
  }

  params.push(id);

  try {
    const pool = getPool();
    const [result] = await pool.execute<ResultSetHeader>(
      `UPDATE employees SET ${updates.join(", ")} WHERE id = ?`,
      params
    );

    if (result.affectedRows === 0) {
      return Response.json({ error: "Employee not found." }, { status: 404 });
    }

    const rows = await queryRows<EmployeeRow[]>(
      `SELECT
        e.id,
        e.employee_code AS employeeCode,
        e.full_name AS fullName,
        e.email,
        e.phone,
        e.department_id AS departmentId,
        d.name AS departmentName,
        e.designation_id AS designationId,
        des.title AS designationTitle,
        e.employment_status AS employmentStatus,
        DATE_FORMAT(e.hire_date, '%Y-%m-%d') AS hireDate,
        CAST(e.base_salary AS DOUBLE) AS baseSalary
      FROM employees e
      LEFT JOIN departments d ON d.id = e.department_id
      LEFT JOIN designations des ON des.id = e.designation_id
      WHERE e.id = ? LIMIT 1`,
      [id]
    );

    const employee: EmployeeRecord | null = rows[0]
      ? { ...rows[0], baseSalary: Number(rows[0].baseSalary ?? 0) }
      : null;

    return Response.json({ employee });
  } catch (err) {
    const mysqlErr = err as { message?: string };
    return Response.json(
      { error: mysqlErr.message ?? "Failed to update employee." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await context.params;
  const id = parseId(rawId);
  if (!id) {
    return Response.json({ error: "Invalid employee id." }, { status: 400 });
  }

  try {
    const pool = getPool();
    const [result] = await pool.execute<ResultSetHeader>(
      "DELETE FROM employees WHERE id = ?",
      [id]
    );

    if (result.affectedRows === 0) {
      return Response.json({ error: "Employee not found." }, { status: 404 });
    }

    return Response.json({ deletedId: id });
  } catch (err) {
    const mysqlErr = err as { message?: string };
    return Response.json(
      { error: mysqlErr.message ?? "Failed to delete employee." },
      { status: 500 }
    );
  }
}
