import type { NextRequest } from "next/server";
import { connection } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";

import { recordAuditLog } from "@/lib/audit";
import { getPool, queryRows } from "@/lib/db";
import { mapMysqlError } from "@/lib/db-errors";
import { createNotificationSchema } from "@/lib/hrm-modules-validation";
import type { NotificationRecord } from "@/types/modules";

interface NotificationRow extends RowDataPacket {
  id: number;
  title: string;
  message: string;
  severity: NotificationRecord["severity"];
  targetNavId: string | null;
  isRead: number;
  createdAt: string;
}

export async function GET() {
  await connection();
  try {
    const rows = await queryRows<NotificationRow[]>(`
      SELECT
        id,
        title,
        message,
        severity,
        target_nav_id AS targetNavId,
        is_read AS isRead,
        DATE_FORMAT(created_at, '%Y-%m-%d %H:%i') AS createdAt
      FROM notifications
      ORDER BY is_read ASC, id DESC
      LIMIT 100
    `);
    const notifications: NotificationRecord[] = rows.map((r) => ({
      ...r,
      isRead: Boolean(r.isRead),
    }));
    return Response.json(
      { notifications },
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

  const parsed = createNotificationSchema.safeParse(body);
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
      `INSERT INTO notifications (title, message, severity, target_nav_id, is_read)
       VALUES (?, ?, ?, ?, 0)`,
      [input.title, input.message, input.severity, input.targetNavId || null]
    );
    await recordAuditLog({
      action: "create",
      entityType: "notification",
      entityId: result.insertId,
      summary: `Created notification "${input.title}".`,
    });
    return Response.json({ id: result.insertId }, { status: 201 });
  } catch (err) {
    return mapMysqlError(err);
  }
}

export async function PATCH(request: NextRequest) {
  let body: { id?: number; markAllRead?: boolean } = {};
  try {
    body = (await request.json()) as { id?: number; markAllRead?: boolean };
  } catch {
    return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  try {
    const pool = getPool();
    if (body.markAllRead) {
      await pool.execute("UPDATE notifications SET is_read = 1 WHERE is_read = 0");
      return Response.json({ ok: true, markedAll: true });
    }
    if (typeof body.id === "number" && body.id > 0) {
      await pool.execute("UPDATE notifications SET is_read = 1 WHERE id = ?", [
        body.id,
      ]);
      return Response.json({ ok: true, id: body.id });
    }
    return Response.json(
      { error: "Provide either id or markAllRead: true." },
      { status: 400 }
    );
  } catch (err) {
    return mapMysqlError(err);
  }
}
