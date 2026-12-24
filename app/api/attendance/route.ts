import type { NextRequest } from "next/server";
import { connection } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";

import { recordAuditLog } from "@/lib/audit";
import { getPool, queryRows, type SqlParam } from "@/lib/db";
import { mapMysqlError } from "@/lib/db-errors";
import {
  attendanceStatusValues,
  upsertAttendanceSchema,
} from "@/lib/hrm-modules-validation";
import type { AttendanceRecord } from "@/types/modules";

interface AttendanceRow extends RowDataPacket, AttendanceRecord {}
interface EmpOptionRow extends RowDataPacket {
  id: number;
  employeeCode: string;
  fullName: string;
}

export async function GET(request: NextRequest) {
  await connection();
  try {
    const workDate = request.nextUrl.searchParams.get("date")?.trim() ?? "";
    const status = request.nextUrl.searchParams.get("status")?.trim() ?? "";

    const where: string[] = [];
    const params: SqlParam[] = [];
    if (workDate && /^\d{4}-\d{2}-\d{2}$/.test(workDate)) {
      where.push("a.work_date = ?");
      params.push(workDate);
    }
    if (
      status &&
      (attendanceStatusValues as readonly string[]).includes(status)
    ) {
      where.push("a.status = ?");
      params.push(status);
    }
    const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

    const [logs, employees] = await Promise.all([
      queryRows<AttendanceRow[]>(
        `SELECT
          a.id,
          a.employee_id AS employeeId,
          e.employee_code AS employeeCode,
          e.full_name AS employeeName,
          DATE_FORMAT(a.work_date, '%Y-%m-%d') AS workDate,
          TIME_FORMAT(a.check_in, '%H:%i') AS checkIn,
          TIME_FORMAT(a.check_out, '%H:%i') AS checkOut,
          a.status,
          a.notes
        FROM attendance_logs a
        INNER JOIN employees e ON e.id = a.employee_id
        ${whereSql}
        ORDER BY a.work_date DESC, e.full_name ASC
        LIMIT 200`,
        params
      ),
      queryRows<EmpOptionRow[]>(
        "SELECT id, employee_code AS employeeCode, full_name AS fullName FROM employees ORDER BY full_name ASC"
      ),
    ]);

    return Response.json(
      { logs, employees },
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

  const parsed = upsertAttendanceSchema.safeParse(body);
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
      `INSERT INTO attendance_logs (employee_id, work_date, check_in, check_out, status, notes)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         check_in = VALUES(check_in),
         check_out = VALUES(check_out),
         status = VALUES(status),
         notes = VALUES(notes)`,
      [
        input.employeeId,
        input.workDate,
        input.checkIn || null,
        input.checkOut || null,
        input.status,
        input.notes || null,
      ]
    );
    await recordAuditLog({
      action: "upsert",
      entityType: "attendance",
      entityId: result.insertId || `${input.employeeId}:${input.workDate}`,
      summary: `Marked attendance (${input.status}) for employee #${input.employeeId} on ${input.workDate}.`,
    });
    return Response.json({ ok: true, id: result.insertId }, { status: 201 });
  } catch (err) {
    return mapMysqlError(err);
  }
}
