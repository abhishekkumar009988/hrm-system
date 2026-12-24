import type { NextRequest } from "next/server";
import { connection } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";

import { getPool, queryRows, type SqlParam } from "@/lib/db";
import { createUserSchema } from "@/lib/admin-validation";
import type {
  EmployeeLinkOption,
  RoleOption,
  SystemUserRecord,
} from "@/types/admin";

interface UserRow extends RowDataPacket {
  id: number;
  employeeId: number | null;
  employeeCode: string | null;
  employeeName: string | null;
  username: string;
  email: string;
  roleId: number | null;
  roleCode: string;
  roleLabel: string;
  isActive: number;
  createdAt: string;
}

interface RoleOptionRow extends RowDataPacket {
  id: number;
  code: string;
  name: string;
  isActive: number;
}

interface EmployeeOptionRow extends RowDataPacket, EmployeeLinkOption {}

interface RoleLookupRow extends RowDataPacket {
  id: number;
  code: string;
}

interface CountRow extends RowDataPacket {
  total: number;
}

const USER_SELECT_SQL = `
  SELECT
    u.id,
    u.employee_id AS employeeId,
    e.employee_code AS employeeCode,
    e.full_name AS employeeName,
    u.username,
    u.email,
    u.role_id AS roleId,
    COALESCE(r.code, u.role_name) AS roleCode,
    COALESCE(r.name, u.role_name) AS roleLabel,
    u.is_active AS isActive,
    DATE_FORMAT(u.created_at, '%Y-%m-%d %H:%i') AS createdAt
  FROM system_users u
  LEFT JOIN roles r ON r.id = u.role_id OR (u.role_id IS NULL AND r.code = u.role_name)
  LEFT JOIN employees e ON e.id = u.employee_id
`;

function mapUserRow(row: UserRow): SystemUserRecord {
  return {
    id: row.id,
    employeeId: row.employeeId,
    employeeCode: row.employeeCode,
    employeeName: row.employeeName,
    username: row.username,
    email: row.email,
    roleId: row.roleId,
    roleCode: row.roleCode,
    roleLabel: row.roleLabel,
    isActive: Boolean(row.isActive),
    createdAt: row.createdAt,
  };
}

function mapDbError(err: unknown): Response {
  const mysqlErr = err as { code?: string; message?: string };
  if (mysqlErr.code === "ER_DUP_ENTRY") {
    return Response.json(
      { error: "A user with this username or email already exists." },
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
    const roleIdParam = request.nextUrl.searchParams.get("roleId")?.trim() ?? "";
    const statusParam = request.nextUrl.searchParams.get("status")?.trim() ?? "";

    const whereClauses: string[] = [];
    const params: SqlParam[] = [];

    if (search) {
      whereClauses.push(
        "(u.username LIKE ? OR u.email LIKE ? OR e.full_name LIKE ?)"
      );
      const pattern = `%${search}%`;
      params.push(pattern, pattern, pattern);
    }

    if (roleIdParam) {
      const parsedRoleId = Number.parseInt(roleIdParam, 10);
      if (Number.isFinite(parsedRoleId) && parsedRoleId > 0) {
        whereClauses.push("u.role_id = ?");
        params.push(parsedRoleId);
      }
    }

    if (statusParam === "active") {
      whereClauses.push("u.is_active = 1");
    } else if (statusParam === "inactive") {
      whereClauses.push("u.is_active = 0");
    }

    const whereSql =
      whereClauses.length > 0 ? `WHERE ${whereClauses.join(" AND ")}` : "";

    const [users, roleRows, employees] = await Promise.all([
      queryRows<UserRow[]>(
        `${USER_SELECT_SQL} ${whereSql} ORDER BY u.id DESC LIMIT 200`,
        params
      ),
      queryRows<RoleOptionRow[]>(
        "SELECT id, code, name, is_active AS isActive FROM roles ORDER BY name ASC"
      ),
      queryRows<EmployeeOptionRow[]>(
        "SELECT id, employee_code AS employeeCode, full_name AS fullName, email FROM employees ORDER BY full_name ASC"
      ),
    ]);

    const roles: RoleOption[] = roleRows.map((row) => ({
      id: row.id,
      code: row.code,
      name: row.name,
      isActive: Boolean(row.isActive),
    }));

    return Response.json(
      {
        users: users.map(mapUserRow),
        roles,
        employees,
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

  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Validation failed." },
      { status: 400 }
    );
  }

  const input = parsed.data;

  try {
    const pool = getPool();
    const [roleRows] = await pool.execute<RoleLookupRow[]>(
      "SELECT id, code FROM roles WHERE id = ? LIMIT 1",
      [input.roleId]
    );
    const role = roleRows[0];
    if (!role) {
      return Response.json(
        { error: "Selected role does not exist." },
        { status: 400 }
      );
    }

    if (input.employeeId) {
      const [empCheck] = await pool.execute<CountRow[]>(
        "SELECT COUNT(*) AS total FROM employees WHERE id = ?",
        [input.employeeId]
      );
      if (!empCheck[0]?.total) {
        return Response.json(
          { error: "Selected employee does not exist." },
          { status: 400 }
        );
      }
    }

    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO system_users (employee_id, username, email, role_id, role_name, is_active)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        input.employeeId ?? null,
        input.username,
        input.email,
        role.id,
        role.code,
        input.isActive ? 1 : 0,
      ]
    );

    const rows = await queryRows<UserRow[]>(
      `${USER_SELECT_SQL} WHERE u.id = ? LIMIT 1`,
      [result.insertId]
    );

    return Response.json(
      { user: rows[0] ? mapUserRow(rows[0]) : null },
      { status: 201 }
    );
  } catch (err) {
    return mapDbError(err);
  }
}
