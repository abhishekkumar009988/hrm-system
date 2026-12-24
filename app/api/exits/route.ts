import type { NextRequest } from "next/server";
import { connection } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";

import { createNotification, recordAuditLog } from "@/lib/audit";
import { getPool, queryRows } from "@/lib/db";
import { mapMysqlError } from "@/lib/db-errors";
import { createExitSchema } from "@/lib/hrm-modules-validation";
import type { EmployeeExitRecord } from "@/types/modules";

interface ExitRow extends RowDataPacket {
  id: number;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  exitType: EmployeeExitRecord["exitType"];
  resignationDate: string;
  lastWorkingDay: string;
  clearanceStatus: EmployeeExitRecord["clearanceStatus"];
  settlementAmount: string | number;
  exitNotes: string | null;
  createdAt: string;
}

interface EmpOptionRow extends RowDataPacket {
  id: number;
  employeeCode: string;
  fullName: string;
}

export async function GET() {
  await connection();
  try {
    const [exitRows, employees] = await Promise.all([
      queryRows<ExitRow[]>(`
        SELECT
          x.id,
          x.employee_id AS employeeId,
          e.employee_code AS employeeCode,
          e.full_name AS employeeName,
          x.exit_type AS exitType,
          DATE_FORMAT(x.resignation_date, '%Y-%m-%d') AS resignationDate,
          DATE_FORMAT(x.last_working_day, '%Y-%m-%d') AS lastWorkingDay,
          x.clearance_status AS clearanceStatus,
          CAST(x.settlement_amount AS DOUBLE) AS settlementAmount,
          x.exit_notes AS exitNotes,
          DATE_FORMAT(x.created_at, '%Y-%m-%d') AS createdAt
        FROM employee_exits x
        INNER JOIN employees e ON e.id = x.employee_id
        ORDER BY x.id DESC
      `),
      queryRows<EmpOptionRow[]>(
        "SELECT id, employee_code AS employeeCode, full_name AS fullName FROM employees ORDER BY full_name ASC"
      ),
    ]);

    const exits: EmployeeExitRecord[] = exitRows.map((x) => ({
      ...x,
      settlementAmount: Number(x.settlementAmount ?? 0),
    }));

    return Response.json(
      { exits, employees },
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

  const parsed = createExitSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Validation failed." },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const pool = getPool();
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [result] = await conn.execute<ResultSetHeader>(
      `INSERT INTO employee_exits
        (employee_id, exit_type, resignation_date, last_working_day, clearance_status, settlement_amount, exit_notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        input.employeeId,
        input.exitType,
        input.resignationDate,
        input.lastWorkingDay,
        input.clearanceStatus,
        input.settlementAmount,
        input.exitNotes || null,
      ]
    );

    if (input.markEmployeeExited) {
      await conn.execute<ResultSetHeader>(
        "UPDATE employees SET employment_status = 'exited' WHERE id = ?",
        [input.employeeId]
      );
    }

    await conn.commit();

    await Promise.all([
      recordAuditLog({
        action: "create",
        entityType: "employee_exit",
        entityId: result.insertId,
        summary: `Recorded ${input.exitType} exit for employee #${input.employeeId}.`,
      }),
      createNotification({
        title: "Employee exit recorded",
        message: `Offboarding started for employee #${input.employeeId} (${input.exitType}).`,
        severity: "info",
        targetNavId: "hrm-employee-exit",
      }),
    ]);

    return Response.json({ id: result.insertId }, { status: 201 });
  } catch (err) {
    await conn.rollback();
    return mapMysqlError(
      err,
      "An exit record already exists for this employee."
    );
  } finally {
    conn.release();
  }
}
