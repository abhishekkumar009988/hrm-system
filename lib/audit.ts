import type { Pool, ResultSetHeader } from "mysql2/promise";

import { getPool, type SqlParam } from "@/lib/db";
import type { NotificationSeverity } from "@/types/modules";

interface AuditEntry {
  actorName?: string;
  action: string;
  entityType: string;
  entityId?: string | number | null;
  summary: string;
}

async function insertAuditLog(db: Pick<Pool, "execute">, entry: AuditEntry) {
  await db.execute(
    `INSERT INTO audit_logs (actor_name, action, entity_type, entity_id, summary)
     VALUES (?, ?, ?, ?, ?)`,
    [
      entry.actorName ?? "Admin",
      entry.action,
      entry.entityType,
      entry.entityId == null ? null : String(entry.entityId),
      entry.summary.slice(0, 255),
    ]
  );
}

export async function recordAuditLog(params: AuditEntry): Promise<void> {
  try {
    await insertAuditLog(getPool(), params);
  } catch {
    // Existing callers outside attendance use best-effort logging.
  }
}

/** Save a mutation and its required audit entry together, without retrying writes. */
export async function executeWithAudit(
  sql: string,
  params: SqlParam[],
  describe: (result: ResultSetHeader) => AuditEntry | null
): Promise<ResultSetHeader> {
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const [result] = await conn.execute<ResultSetHeader>(sql, params);
    const entry = describe(result);
    if (entry) await insertAuditLog(conn, entry);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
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
