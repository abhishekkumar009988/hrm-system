import type { NextRequest } from "next/server";
import { connection } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";

import { getPool, queryRows, type SqlParam } from "@/lib/db";
import { createRoleSchema } from "@/lib/admin-validation";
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

const ROLE_SELECT_SQL = `
  SELECT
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
`;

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

function mapDbError(err: unknown): Response {
  const mysqlErr = err as { code?: string; message?: string };
  if (mysqlErr.code === "ER_DUP_ENTRY") {
    return Response.json(
      { error: "A role with this code or name already exists." },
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
    const status = request.nextUrl.searchParams.get("status")?.trim() ?? "";

    const whereClauses: string[] = [];
    const params: SqlParam[] = [];

    if (search) {
      whereClauses.push("(r.name LIKE ? OR r.code LIKE ? OR r.description LIKE ?)");
      const pattern = `%${search}%`;
      params.push(pattern, pattern, pattern);
    }

    if (status === "active") {
      whereClauses.push("r.is_active = 1");
    } else if (status === "inactive") {
      whereClauses.push("r.is_active = 0");
    }

    const whereSql =
      whereClauses.length > 0 ? `WHERE ${whereClauses.join(" AND ")}` : "";

    const rows = await queryRows<RoleRow[]>(
      `${ROLE_SELECT_SQL} ${whereSql} GROUP BY r.id ORDER BY r.id ASC`,
      params
    );

    return Response.json(
      { roles: rows.map(mapRoleRow) },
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

  const parsed = createRoleSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Validation failed." },
      { status: 400 }
    );
  }

  const input = parsed.data;

  try {
    const pool = getPool();
    const [result] = await pool.execute<ResultSetHeader>(
      "INSERT INTO roles (code, name, description, is_active) VALUES (?, ?, ?, ?)",
      [input.code, input.name, input.description || null, input.isActive ? 1 : 0]
    );

    const rows = await queryRows<RoleRow[]>(
      `${ROLE_SELECT_SQL} WHERE r.id = ? GROUP BY r.id LIMIT 1`,
      [result.insertId]
    );

    return Response.json(
      { role: rows[0] ? mapRoleRow(rows[0]) : null },
      { status: 201 }
    );
  } catch (err) {
    return mapDbError(err);
  }
}
