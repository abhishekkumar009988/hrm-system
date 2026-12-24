import type { NextRequest } from "next/server";
import { connection } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";

import { createNotification, recordAuditLog } from "@/lib/audit";
import { getPool, queryRows } from "@/lib/db";
import { mapMysqlError } from "@/lib/db-errors";
import { createPayrollRunSchema } from "@/lib/hrm-modules-validation";
import type { PaySlipRecord, PayrollRunRecord } from "@/types/modules";

interface PayrollRunRow extends RowDataPacket {
  id: number;
  periodLabel: string;
  payDate: string;
  status: PayrollRunRecord["status"];
  totalGross: string | number;
  slipCount: number;
  createdAt: string;
}

interface PaySlipRow extends RowDataPacket {
  id: number;
  payrollRunId: number;
  periodLabel: string;
  payDate: string;
  runStatus: PaySlipRecord["runStatus"];
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  departmentName: string | null;
  grossSalary: string | number;
  deductions: string | number;
  netSalary: string | number;
}

interface ActiveEmpRow extends RowDataPacket {
  id: number;
  baseSalary: string | number;
}

export async function GET() {
  await connection();
  try {
    const [runRows, slipRows] = await Promise.all([
      queryRows<PayrollRunRow[]>(`
        SELECT
          pr.id,
          pr.period_label AS periodLabel,
          DATE_FORMAT(pr.pay_date, '%Y-%m-%d') AS payDate,
          pr.status,
          CAST(pr.total_gross AS DOUBLE) AS totalGross,
          COUNT(ps.id) AS slipCount,
          DATE_FORMAT(pr.created_at, '%Y-%m-%d') AS createdAt
        FROM payroll_runs pr
        LEFT JOIN pay_slips ps ON ps.payroll_run_id = pr.id
        GROUP BY pr.id
        ORDER BY pr.pay_date DESC, pr.id DESC
      `),
      queryRows<PaySlipRow[]>(`
        SELECT
          ps.id,
          ps.payroll_run_id AS payrollRunId,
          pr.period_label AS periodLabel,
          DATE_FORMAT(pr.pay_date, '%Y-%m-%d') AS payDate,
          pr.status AS runStatus,
          ps.employee_id AS employeeId,
          e.employee_code AS employeeCode,
          e.full_name AS employeeName,
          d.name AS departmentName,
          CAST(ps.gross_salary AS DOUBLE) AS grossSalary,
          CAST(ps.deductions AS DOUBLE) AS deductions,
          CAST(ps.net_salary AS DOUBLE) AS netSalary
        FROM pay_slips ps
        INNER JOIN payroll_runs pr ON pr.id = ps.payroll_run_id
        INNER JOIN employees e ON e.id = ps.employee_id
        LEFT JOIN departments d ON d.id = e.department_id
        ORDER BY pr.pay_date DESC, e.full_name ASC
        LIMIT 300
      `),
    ]);

    const runs: PayrollRunRecord[] = runRows.map((r) => ({
      ...r,
      totalGross: Number(r.totalGross ?? 0),
      slipCount: Number(r.slipCount ?? 0),
    }));
    const slips: PaySlipRecord[] = slipRows.map((s) => ({
      ...s,
      grossSalary: Number(s.grossSalary ?? 0),
      deductions: Number(s.deductions ?? 0),
      netSalary: Number(s.netSalary ?? 0),
    }));

    return Response.json(
      { runs, slips },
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

  const parsed = createPayrollRunSchema.safeParse(body);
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

    const [emps] = await conn.execute<ActiveEmpRow[]>(
      `SELECT id, CAST(base_salary AS DOUBLE) AS baseSalary
       FROM employees
       WHERE employment_status IN ('active', 'probation', 'on_leave')`
    );

    if (emps.length === 0) {
      await conn.rollback();
      return Response.json(
        { error: "No active employees found to generate payroll." },
        { status: 400 }
      );
    }

    const totalGross = emps.reduce((sum, e) => sum + Number(e.baseSalary ?? 0), 0);

    const [runRes] = await conn.execute<ResultSetHeader>(
      `INSERT INTO payroll_runs (period_label, pay_date, status, total_gross)
       VALUES (?, ?, 'draft', ?)`,
      [input.periodLabel, input.payDate, totalGross]
    );

    const deductionRate = input.deductionRatePercent / 100;
    for (const emp of emps) {
      const gross = Number(emp.baseSalary ?? 0);
      const deductions = Number((gross * deductionRate).toFixed(2));
      const net = Number((gross - deductions).toFixed(2));
      await conn.execute<ResultSetHeader>(
        `INSERT INTO pay_slips (payroll_run_id, employee_id, gross_salary, deductions, net_salary)
         VALUES (?, ?, ?, ?, ?)`,
        [runRes.insertId, emp.id, gross, deductions, net]
      );
    }

    await conn.commit();

    await Promise.all([
      recordAuditLog({
        action: "create",
        entityType: "payroll_run",
        entityId: runRes.insertId,
        summary: `Generated payroll run "${input.periodLabel}" for ${emps.length} employees.`,
      }),
      createNotification({
        title: `Payroll generated: ${input.periodLabel}`,
        message: `Draft payroll run created for ${emps.length} employees (total gross ${totalGross.toFixed(0)}).`,
        severity: "success",
        targetNavId: "hrm-payroll-pay-list",
      }),
    ]);

    return Response.json(
      { id: runRes.insertId, slipCount: emps.length, totalGross },
      { status: 201 }
    );
  } catch (err) {
    await conn.rollback();
    return mapMysqlError(
      err,
      "A payroll run with this period label already exists."
    );
  } finally {
    conn.release();
  }
}
