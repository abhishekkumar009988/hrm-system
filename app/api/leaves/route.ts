import type { NextRequest } from "next/server";
import { connection } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";

import { createNotification, recordAuditLog } from "@/lib/audit";
import { getPool, queryRows, type SqlParam } from "@/lib/db";
import { mapMysqlError } from "@/lib/db-errors";
import {
  createLeaveSchema,
  leaveStatusValues,
} from "@/lib/hrm-modules-validation";
import type { LeaveRequestRecord } from "@/types/modules";

interface LeaveRow extends RowDataPacket, LeaveRequestRecord {}
interface EmpOptionRow extends RowDataPacket {
  id: number;
  employeeCode: string;
  fullName: string;
}

export async function GET(request: NextRequest) {
  await connection();
  try {
    const status = request.nextUrl.searchParams.get("status")?.trim() ?? "";
    const where: string[] = [];
    const params: SqlParam[] = [];
    if (status && (leaveStatusValues as readonly string[]).includes(status)) {
      where.push("l.status = ?");
      params.push(status);
    }
    const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

    const [leaves, employees] = await Promise.all([
      queryRows<LeaveRow[]>(
        `SELECT
          l.id,
          l.employee_id AS employeeId,
          e.employee_code AS employeeCode,
          e.full_name AS employeeName,
          l.leave_type AS leaveType,
          DATE_FORMAT(l.start_date, '%Y-%m-%d') AS startDate,
          DATE_FORMAT(l.end_date, '%Y-%m-%d') AS endDate,
          l.reason,
          l.status,
          DATE_FORMAT(l.created_at, '%Y-%m-%d') AS createdAt
        FROM leave_requests l
        INNER JOIN employees e ON e.id = l.employee_id
        ${whereSql}
        ORDER BY l.id DESC
        LIMIT 200`,
        params
      ),
      queryRows<EmpOptionRow[]>(
        "SELECT id, employee_code AS employeeCode, full_name AS fullName FROM employees ORDER BY full_name ASC"
      ),
    ]);

    return Response.json(
      { leaves, employees },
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

  const parsed = createLeaveSchema.safeParse(body);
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
      `INSERT INTO leave_requests (employee_id, leave_type, start_date, end_date, reason, status)
       VALUES (?, ?, ?, ?, ?, 'pending')`,
      [
        input.employeeId,
        input.leaveType,
        input.startDate,
        input.endDate,
        input.reason || null,
      ]
    );
    await Promise.all([
      recordAuditLog({
        action: "create",
        entityType: "leave_request",
        entityId: result.insertId,
        summary: `Submitted ${input.leaveType} leave request for employee #${input.employeeId} (${input.startDate} to ${input.endDate}).`,
      }),
      createNotification({
        title: "New leave request submitted",
        message: `Employee #${input.employeeId} requested ${input.leaveType} leave (${input.startDate} to ${input.endDate}).`,
        severity: "warning",
        targetNavId: "hrm-leave-management",
      }),
    ]);
    return Response.json({ id: result.insertId }, { status: 201 });
  } catch (err) {
    return mapMysqlError(err);
  }
}
