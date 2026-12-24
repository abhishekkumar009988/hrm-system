import type { NextRequest } from "next/server";
import { connection } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";

import { recordAuditLog } from "@/lib/audit";
import { getPool, queryRows } from "@/lib/db";
import { mapMysqlError } from "@/lib/db-errors";
import { createDesignationSchema } from "@/lib/hrm-modules-validation";
import type { DesignationRecord } from "@/types/modules";

interface DesignationRow extends RowDataPacket {
  id: number;
  code: string;
  title: string;
  gradeLevel: string | null;
  employeeCount: number;
  createdAt: string;
}

const SELECT_SQL = `
  SELECT
    des.id,
    des.code,
    des.title,
    des.grade_level AS gradeLevel,
    COUNT(e.id) AS employeeCount,
    DATE_FORMAT(des.created_at, '%Y-%m-%d') AS createdAt
  FROM designations des
  LEFT JOIN employees e ON e.designation_id = des.id
`;

export async function GET() {
  await connection();
  try {
    const rows = await queryRows<DesignationRow[]>(
      `${SELECT_SQL} GROUP BY des.id ORDER BY des.title ASC`
    );
    const designations: DesignationRecord[] = rows.map((r) => ({
      ...r,
      employeeCount: Number(r.employeeCount ?? 0),
    }));
    return Response.json(
      { designations },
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

  const parsed = createDesignationSchema.safeParse(body);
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
      "INSERT INTO designations (code, title, grade_level) VALUES (?, ?, ?)",
      [input.code, input.title, input.gradeLevel || null]
    );
    await recordAuditLog({
      action: "create",
      entityType: "designation",
      entityId: result.insertId,
      summary: `Created designation ${input.title} (${input.code}).`,
    });
    return Response.json({ id: result.insertId }, { status: 201 });
  } catch (err) {
    return mapMysqlError(
      err,
      "A designation with this code or title already exists."
    );
  }
}
