import type { NextRequest } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";

import { getPool, queryRows, type SqlParam } from "@/lib/db";
import { updateUserSchema } from "@/lib/admin-validation";
import type { SystemUserRecord } from "@/types/admin";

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

interface RoleLookupRow extends RowDataPacket {
  id: number;
  code: string;
}

interface CountRow extends RowDataPacket {
  total: number;
}

function parseId(raw: string): number | null {
  const num = Number.parseInt(raw, 10);
  if (!Number.isFinite(num) || num <= 0 || String(num) !== raw) {
    return null;
  }
  return num;
}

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

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await context.params;
  const id = parseId(rawId);
  if (!id) {
    return Response.json({ error: "Invalid user id." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = updateUserSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Validation failed." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const pool = getPool();

  try {
    const updates: string[] = [];
    const params: SqlParam[] = [];

    if (data.username !== undefined) {
      updates.push("username = ?");
      params.push(data.username);
    }
    if (data.email !== undefined) {
      updates.push("email = ?");
      params.push(data.email);
    }
    if (data.roleId !== undefined) {
      const [roleRows] = await pool.execute<RoleLookupRow[]>(
        "SELECT id, code FROM roles WHERE id = ? LIMIT 1",
        [data.roleId]
      );
      const role = roleRows[0];
      if (!role) {
        return Response.json(
          { error: "Selected role does not exist." },
          { status: 400 }
        );
      }
      updates.push("role_id = ?");
      params.push(role.id);
      updates.push("role_name = ?");
      params.push(role.code);
    }
    if (data.employeeId !== undefined) {
      if (data.employeeId !== null) {
        const [empCheck] = await pool.execute<CountRow[]>(
          "SELECT COUNT(*) AS total FROM employees WHERE id = ?",
          [data.employeeId]
        );
        if (!empCheck[0]?.total) {
          return Response.json(
            { error: "Selected employee does not exist." },
            { status: 400 }
          );
        }
      }
      updates.push("employee_id = ?");
      params.push(data.employeeId);
    }
    if (data.isActive !== undefined) {
      updates.push("is_active = ?");
      params.push(data.isActive ? 1 : 0);
    }

    params.push(id);

    const [result] = await pool.execute<ResultSetHeader>(
      `UPDATE system_users SET ${updates.join(", ")} WHERE id = ?`,
      params
    );

    if (result.affectedRows === 0) {
      return Response.json({ error: "User not found." }, { status: 404 });
    }

    const rows = await queryRows<UserRow[]>(
      `SELECT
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
      WHERE u.id = ?
      LIMIT 1`,
      [id]
    );

    return Response.json({ user: rows[0] ? mapUserRow(rows[0]) : null });
  } catch (err) {
    const mysqlErr = err as { code?: string; message?: string };
    if (mysqlErr.code === "ER_DUP_ENTRY") {
      return Response.json(
        { error: "A user with this username or email already exists." },
        { status: 409 }
      );
    }
    return Response.json(
      { error: mysqlErr.message ?? "Failed to update user." },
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
    return Response.json({ error: "Invalid user id." }, { status: 400 });
  }

  try {
    const pool = getPool();
    const [result] = await pool.execute<ResultSetHeader>(
      "DELETE FROM system_users WHERE id = ?",
      [id]
    );

    if (result.affectedRows === 0) {
      return Response.json({ error: "User not found." }, { status: 404 });
    }

    return Response.json({ deletedId: id });
  } catch (err) {
    const mysqlErr = err as { message?: string };
    return Response.json(
      { error: mysqlErr.message ?? "Failed to delete user." },
      { status: 500 }
    );
  }
}
