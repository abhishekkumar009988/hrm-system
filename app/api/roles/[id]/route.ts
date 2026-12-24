import type { NextRequest } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";

import { getPool, queryRows, type SqlParam } from "@/lib/db";
import { updateRoleSchema } from "@/lib/admin-validation";
import type { RoleRecord } from "@/types/admin";

interface RoleRow extends RowDataPacket {
  id: number;
  code: string;
  name: string;
  description: string | null;
  isActive: number;
  userCount: number;
  createdAt: string;
  updatedAt: string;
}

interface CountRow extends RowDataPacket {
  total: number;
}

interface ExistingRoleRow extends RowDataPacket {
  id: number;
  code: string;
}

function parseId(raw: string): number | null {
  const num = Number.parseInt(raw, 10);
  if (!Number.isFinite(num) || num <= 0 || String(num) !== raw) {
    return null;
  }
  return num;
}

function mapRoleRow(row: RoleRow): RoleRecord {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    description: row.description,
    isActive: Boolean(row.isActive),
    userCount: Number(row.userCount ?? 0),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await context.params;
  const id = parseId(rawId);
  if (!id) {
    return Response.json({ error: "Invalid role id." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = updateRoleSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Validation failed." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const pool = getPool();
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [existingRows] = await conn.execute<ExistingRoleRow[]>(
      "SELECT id, code FROM roles WHERE id = ? LIMIT 1",
      [id]
    );
    const existing = existingRows[0];
    if (!existing) {
      await conn.rollback();
      return Response.json({ error: "Role not found." }, { status: 404 });
    }

    const updates: string[] = [];
    const params: SqlParam[] = [];

    if (data.code !== undefined) {
      updates.push("code = ?");
      params.push(data.code);
    }
    if (data.name !== undefined) {
      updates.push("name = ?");
      params.push(data.name);
    }
    if (data.description !== undefined) {
      updates.push("description = ?");
      params.push(data.description || null);
    }
    if (data.isActive !== undefined) {
      updates.push("is_active = ?");
      params.push(data.isActive ? 1 : 0);
    }

    params.push(id);
    await conn.execute<ResultSetHeader>(
      `UPDATE roles SET ${updates.join(", ")} WHERE id = ?`,
      params
    );

    if (data.code !== undefined && data.code !== existing.code) {
      await conn.execute<ResultSetHeader>(
        "UPDATE system_users SET role_name = ? WHERE role_id = ? OR role_name = ?",
        [data.code, id, existing.code]
      );
    }

    await conn.commit();

    const rows = await queryRows<RoleRow[]>(
      `SELECT
        r.id,
        r.code,
        r.name,
        r.description,
        r.is_active AS isActive,
        COUNT(u.id) AS userCount,
        DATE_FORMAT(r.created_at, '%Y-%m-%d %H:%i') AS createdAt,
        DATE_FORMAT(r.updated_at, '%Y-%m-%d %H:%i') AS updatedAt
      FROM roles r
      LEFT JOIN system_users u ON u.role_id = r.id OR (u.role_id IS NULL AND u.role_name = r.code)
      WHERE r.id = ?
      GROUP BY r.id
      LIMIT 1`,
      [id]
    );

    return Response.json({ role: rows[0] ? mapRoleRow(rows[0]) : null });
  } catch (err) {
    await conn.rollback();
    const mysqlErr = err as { code?: string; message?: string };
    if (mysqlErr.code === "ER_DUP_ENTRY") {
      return Response.json(
        { error: "A role with this code or name already exists." },
        { status: 409 }
      );
    }
    return Response.json(
      { error: mysqlErr.message ?? "Failed to update role." },
      { status: 500 }
    );
  } finally {
    conn.release();
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await context.params;
  const id = parseId(rawId);
  if (!id) {
    return Response.json({ error: "Invalid role id." }, { status: 400 });
  }

  try {
    const pool = getPool();
    const [existingRows] = await pool.execute<ExistingRoleRow[]>(
      "SELECT id, code FROM roles WHERE id = ? LIMIT 1",
      [id]
    );
    const existing = existingRows[0];
    if (!existing) {
      return Response.json({ error: "Role not found." }, { status: 404 });
    }

    const [usageRows] = await pool.execute<CountRow[]>(
      "SELECT COUNT(*) AS total FROM system_users WHERE role_id = ? OR role_name = ?",
      [id, existing.code]
    );
    const totalAssigned = Number(usageRows[0]?.total ?? 0);
    if (totalAssigned > 0) {
      return Response.json(
        {
          error: `Cannot delete this role because ${totalAssigned} user(s) are assigned to it. Reassign those users first.`,
        },
        { status: 409 }
      );
    }

    await pool.execute<ResultSetHeader>("DELETE FROM roles WHERE id = ?", [id]);
    return Response.json({ deletedId: id });
  } catch (err) {
    const mysqlErr = err as { message?: string };
    return Response.json(
      { error: mysqlErr.message ?? "Failed to delete role." },
      { status: 500 }
    );
  }
}
