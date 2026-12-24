import type { NextRequest } from "next/server";
import { connection } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";

import { getPool, queryRows, type SqlParam } from "@/lib/db";
import {
  EMPLOYMENT_STATUS_VALUES,
  createEmployeeSchema,
} from "@/lib/hrm-validation";
import type {
  DepartmentOption,
  DesignationOption,
  EmployeeRecord,
  EmploymentStatus,
} from "@/types/hrm";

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

interface DepartmentRow extends RowDataPacket, DepartmentOption {}
interface DesignationRow extends RowDataPacket, DesignationOption {}
interface CountRow extends RowDataPacket {
  total: number;
}

const EMPLOYEE_SELECT_SQL = `
  SELECT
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
`;

function mapDbError(err: unknown): Response {
  const mysqlErr = err as { code?: string; message?: string };
  if (mysqlErr.code === "ER_DUP_ENTRY") {
    return Response.json(
      { error: "An employee with this employee code or email already exists." },
      { status: 409 }
    );
  }
  if (
    mysqlErr.code === "ECONNREFUSED" ||
    mysqlErr.code === "ER_ACCESS_DENIED_ERROR" ||
    mysqlErr.code === "ER_BAD_DB_ERROR" ||
    mysqlErr.code === "ER_NO_SUCH_TABLE"
  ) {
    return Response.json(
      {
        error: mysqlErr.message ?? "Database is not connected or schema is missing.",
        code: mysqlErr.code,
      },
      { status: 503 }
    );
  }
  return Response.json(
    { error: mysqlErr.message ?? "Unexpected database error." },
    { status: 500 }
  );
}

export async function GET(request: NextRequest) {
  await connection();

  try {
    const search = request.nextUrl.searchParams.get("search")?.trim() ?? "";
    const statusParam = request.nextUrl.searchParams.get("status")?.trim() ?? "";

    const whereClauses: string[] = [];
    const params: SqlParam[] = [];

    if (search) {
      whereClauses.push(
        "(e.full_name LIKE ? OR e.email LIKE ? OR e.employee_code LIKE ?)"
      );
      const pattern = `%${search}%`;
      params.push(pattern, pattern, pattern);
    }

    if (
      statusParam &&
      (EMPLOYMENT_STATUS_VALUES as readonly string[]).includes(statusParam)
    ) {
      whereClauses.push("e.employment_status = ?");
      params.push(statusParam);
    }

    const whereSql =
      whereClauses.length > 0 ? `WHERE ${whereClauses.join(" AND ")}` : "";

    const [employees, departments, designations] = await Promise.all([
      queryRows<EmployeeRow[]>(
        `${EMPLOYEE_SELECT_SQL} ${whereSql} ORDER BY e.id DESC LIMIT 200`,
        params
      ),
      queryRows<DepartmentRow[]>(
        "SELECT id, code, name FROM departments ORDER BY name ASC"
      ),
      queryRows<DesignationRow[]>(
        "SELECT id, code, title, grade_level AS gradeLevel FROM designations ORDER BY title ASC"
      ),
    ]);

    const normalizedEmployees: EmployeeRecord[] = employees.map((row) => ({
      ...row,
      baseSalary: Number(row.baseSalary ?? 0),
    }));

    return Response.json(
      {
        employees: normalizedEmployees,
        departments,
        designations,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    return mapDbError(err);
  }
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = createEmployeeSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error: parsed.error.issues[0]?.message ?? "Validation failed.",
        issues: parsed.error.issues,
      },
      { status: 400 }
    );
  }

  const input = parsed.data;

  try {
    const pool = getPool();

    if (input.departmentId) {
      const [deptCheck] = await pool.execute<CountRow[]>(
        "SELECT COUNT(*) AS total FROM departments WHERE id = ?",
        [input.departmentId]
      );
      if (!deptCheck[0]?.total) {
        return Response.json(
          { error: "Selected department does not exist." },
          { status: 400 }
        );
      }
    }

    if (input.designationId) {
      const [desCheck] = await pool.execute<CountRow[]>(
        "SELECT COUNT(*) AS total FROM designations WHERE id = ?",
        [input.designationId]
      );
      if (!desCheck[0]?.total) {
        return Response.json(
          { error: "Selected designation does not exist." },
          { status: 400 }
        );
      }
    }

    const generatedCode =
      input.employeeCode && input.employeeCode.length > 0
        ? input.employeeCode
        : `EMP-${Date.now().toString().slice(-6)}`;

    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO employees
        (employee_code, full_name, email, phone, department_id, designation_id, employment_status, hire_date, base_salary)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        generatedCode,
        input.fullName,
        input.email,
        input.phone || null,
        input.departmentId ?? null,
        input.designationId ?? null,
        input.employmentStatus,
        input.hireDate,
        input.baseSalary,
      ]
    );

    const rows = await queryRows<EmployeeRow[]>(
      `${EMPLOYEE_SELECT_SQL} WHERE e.id = ? LIMIT 1`,
      [result.insertId]
    );

    const created = rows[0];
    return Response.json(
      {
        employee: created
          ? { ...created, baseSalary: Number(created.baseSalary ?? 0) }
          : null,
      },
      { status: 201 }
    );
  } catch (err) {
    return mapDbError(err);
  }
}
