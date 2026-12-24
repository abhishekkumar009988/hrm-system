import { getPool } from "@/lib/db";
import type { NotificationSeverity } from "@/types/modules";

export async function recordAuditLog(params: {
  actorName?: string;
  action: string;
  entityType: string;
  entityId?: string | number | null;
  summary: string;
}): Promise<void> {
  try {
    const pool = getPool();
    await pool.execute(
      `INSERT INTO audit_logs (actor_name, action, entity_type, entity_id, summary)
       VALUES (?, ?, ?, ?, ?)`,
      [
        params.actorName ?? "Admin",
        params.action,
        params.entityType,
        params.entityId !== undefined && params.entityId !== null
          ? String(params.entityId)
          : null,
        params.summary.slice(0, 255),
      ]
    );
  } catch {
    // Non-blocking audit logging should not fail primary business actions.
  }
}

export async function createNotification(params: {
  title: string;
  message: string;
  severity?: NotificationSeverity;
  targetNavId?: string | null;
}): Promise<void> {
  try {
    const pool = getPool();
    await pool.execute(
      `INSERT INTO notifications (title, message, severity, target_nav_id, is_read)
       VALUES (?, ?, ?, ?, 0)`,
      [
        params.title.slice(0, 120),
        params.message.slice(0, 255),
        params.severity ?? "info",
        params.targetNavId ?? null,
      ]
    );
  } catch {
    // Non-blocking notification insert.
  }
}
