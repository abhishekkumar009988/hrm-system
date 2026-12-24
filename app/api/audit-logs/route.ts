import type { NextRequest } from "next/server";
import { connection } from "next/server";
import type { RowDataPacket } from "mysql2/promise";

import { queryRows, type SqlParam } from "@/lib/db";
import { mapMysqlError } from "@/lib/db-errors";
import type { AuditLogRecord } from "@/types/modules";

interface AuditRow extends RowDataPacket, AuditLogRecord {}

export async function GET(request: NextRequest) {
  await connection();
  try {
    const search = request.nextUrl.searchParams.get("search")?.trim() ?? "";
    const entityType =
      request.nextUrl.searchParams.get("entityType")?.trim() ?? "";

    const where: string[] = [];
    const params: SqlParam[] = [];
    if (search) {
      where.push("(summary LIKE ? OR actor_name LIKE ? OR action LIKE ?)");
      const pattern = `%${search}%`;
      params.push(pattern, pattern, pattern);
    }
    if (entityType) {
      where.push("entity_type = ?");
      params.push(entityType);
    }
    const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

    const logs = await queryRows<AuditRow[]>(
      `SELECT
        id,
        actor_name AS actorName,
        action,
        entity_type AS entityType,
        entity_id AS entityId,
        summary,
        DATE_FORMAT(created_at, '%Y-%m-%d %H:%i') AS createdAt
      FROM audit_logs
      ${whereSql}
      ORDER BY id DESC
      LIMIT 150`,
      params
    );

    return Response.json({ logs }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return mapMysqlError(err);
  }
}
