import { connection } from "next/server";
import type { RowDataPacket } from "mysql2/promise";

import { withSingleConnection } from "@/lib/db";
import { mapMysqlError } from "@/lib/db-errors";
import type { AuditLogRecord, DashboardData } from "@/types/modules";

interface KpiRow extends RowDataPacket {
  totalEmployees: number;
  activeEmployees: number;
  totalDepartments: number;
  pendingLeaves: number;
  latestPayrollTotal: string | number;
  unreadNotifications: number;
  presentToday: number;
  attendanceTodayTotal: number;
}

interface DeptBreakdownRow extends RowDataPacket {
  name: string;
  count: number;
}

interface StatusBreakdownRow extends RowDataPacket {
  status: string;
  count: number;
}

interface AuditRow extends RowDataPacket, AuditLogRecord {}

export async function GET() {
  await connection();

  try {
    const { kpiRows, deptRows, attendanceRows, leaveRows, recentLogs } =
      await withSingleConnection(async (conn) => {
        const [kpiRes] = await conn.execute<KpiRow[]>(`
          SELECT
            (SELECT COUNT(*) FROM employees) AS totalEmployees,
            (SELECT COUNT(*) FROM employees WHERE employment_status = 'active') AS activeEmployees,
            (SELECT COUNT(*) FROM departments) AS totalDepartments,
            (SELECT COUNT(*) FROM leave_requests WHERE status = 'pending') AS pendingLeaves,
            COALESCE((SELECT total_gross FROM payroll_runs ORDER BY pay_date DESC, id DESC LIMIT 1), 0) AS latestPayrollTotal,
            (SELECT COUNT(*) FROM notifications WHERE is_read = 0) AS unreadNotifications,
            (SELECT COUNT(*) FROM attendance_logs WHERE work_date = CURDATE() AND status IN ('present', 'late')) AS presentToday,
            (SELECT COUNT(*) FROM attendance_logs WHERE work_date = CURDATE()) AS attendanceTodayTotal
        `);
        const [deptRes] = await conn.execute<DeptBreakdownRow[]>(`
          SELECT d.name, COUNT(e.id) AS count
          FROM departments d
          LEFT JOIN employees e ON e.department_id = d.id
          GROUP BY d.id, d.name
          ORDER BY count DESC, d.name ASC
        `);
        const [attRes] = await conn.execute<StatusBreakdownRow[]>(`
          SELECT status, COUNT(*) AS count
          FROM attendance_logs
          WHERE work_date BETWEEN DATE_SUB(CURDATE(), INTERVAL 29 DAY) AND CURDATE()
          GROUP BY status
        `);
        const [leaveRes] = await conn.execute<StatusBreakdownRow[]>(`
          SELECT status, COUNT(*) AS count
          FROM leave_requests
          GROUP BY status
        `);
        const [auditRes] = await conn.execute<AuditRow[]>(`
          SELECT
            id,
            actor_name AS actorName,
            action,
            entity_type AS entityType,
            entity_id AS entityId,
            summary,
            DATE_FORMAT(created_at, '%Y-%m-%d %H:%i') AS createdAt
          FROM audit_logs
          ORDER BY id DESC
          LIMIT 6
        `);
        return {
          kpiRows: kpiRes,
          deptRows: deptRes,
          attendanceRows: attRes,
          leaveRows: leaveRes,
          recentLogs: auditRes,
        };
      });

    const kpi = kpiRows[0];
    const data: DashboardData = {
      kpis: {
        totalEmployees: Number(kpi?.totalEmployees ?? 0),
        activeEmployees: Number(kpi?.activeEmployees ?? 0),
        totalDepartments: Number(kpi?.totalDepartments ?? 0),
        pendingLeaves: Number(kpi?.pendingLeaves ?? 0),
        latestPayrollTotal: Number(kpi?.latestPayrollTotal ?? 0),
        unreadNotifications: Number(kpi?.unreadNotifications ?? 0),
        presentToday: Number(kpi?.presentToday ?? 0),
        attendanceTodayTotal: Number(kpi?.attendanceTodayTotal ?? 0),
      },
      departmentBreakdown: deptRows.map((r) => ({
        name: r.name,
        count: Number(r.count ?? 0),
      })),
      attendanceBreakdown: attendanceRows.map((r) => ({
        status: r.status,
        count: Number(r.count ?? 0),
      })),
      leaveBreakdown: leaveRows.map((r) => ({
        status: r.status,
        count: Number(r.count ?? 0),
      })),
      recentLogs,
    };

    return Response.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return mapMysqlError(err);
  }
}
