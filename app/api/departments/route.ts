import type { NextRequest } from "next/server";
import { connection } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";

import { recordAuditLog } from "@/lib/audit";
import { getPool, queryRows } from "@/lib/db";
import { mapMysqlError } from "@/lib/db-errors";
import { createDepartmentSchema } from "@/lib/hrm-modules-validation";
import type { DepartmentRecord } from "@/types/modules";

interface DepartmentRow extends RowDataPacket {
  id: number;
  code: string;
  name: string;
  costCenter: string | null;
  leadName: string | null;
  employeeCount: number;
  createdAt: string;
}

const SELECT_SQL = `
  SELECT
    d.id,
    d.code,
    d.name,
    d.cost_center AS costCenter,
    d.lead_name AS leadName,
    COUNT(e.id) AS employeeCount,
    DATE_FORMAT(d.created_at, '%Y-%m-%d') AS createdAt
  FROM departments d
  LEFT JOIN employees e ON e.department_id = d.id
`;

export async function GET() {
  await connection();
  try {
    const rows = await queryRows<DepartmentRow[]>(
      `${SELECT_SQL} GROUP BY d.id ORDER BY d.name ASC`
    );
    const departments: DepartmentRecord[] = rows.map((r) => ({
      ...r,
      employeeCount: Number(r.employeeCount ?? 0),
    }));
    return Response.json(
      { departments },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    return mapMysqlError(err);
  }
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = createDepartmentSchema.safeParse(body);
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
      "INSERT INTO departments (code, name, cost_center, lead_name) VALUES (?, ?, ?, ?)",
      [input.code, input.name, input.costCenter || null, input.leadName || null]
    );
    await recordAuditLog({
      action: "create",
      entityType: "department",
      entityId: result.insertId,
      summary: `Created department ${input.name} (${input.code}).`,
    });
    const rows = await queryRows<DepartmentRow[]>(
      `${SELECT_SQL} WHERE d.id = ? GROUP BY d.id LIMIT 1`,
      [result.insertId]
    );
    return Response.json(
      {
        department: rows[0]
          ? { ...rows[0], employeeCount: Number(rows[0].employeeCount ?? 0) }
          : null,
      },
      { status: 201 }
    );
  } catch (err) {
    return mapMysqlError(
      err,
      "A department with this code or name already exists."
    );
  }
}
