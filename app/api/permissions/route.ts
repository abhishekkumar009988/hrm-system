import type { NextRequest } from "next/server";
import { connection } from "next/server";
import type { RowDataPacket } from "mysql2/promise";

import { recordAuditLog } from "@/lib/audit";
import { getPool, queryRows } from "@/lib/db";
import { mapMysqlError } from "@/lib/db-errors";
import {
  PERMISSION_MODULES,
  savePermissionsSchema,
} from "@/lib/hrm-modules-validation";
import type { PermissionMatrixEntry } from "@/types/modules";

interface RoleRow extends RowDataPacket {
  id: number;
  code: string;
  name: string;
}

interface PermRow extends RowDataPacket {
  moduleKey: string;
  canRead: number;
  canWrite: number;
  canDelete: number;
}

export async function GET(request: NextRequest) {
  await connection();
  try {
    const roles = await queryRows<RoleRow[]>(
      "SELECT id, code, name FROM roles ORDER BY id ASC"
    );
    const roleIdParam = request.nextUrl.searchParams.get("roleId");
    const selectedRoleId = roleIdParam
      ? Number.parseInt(roleIdParam, 10)
      : roles[0]?.id ?? 0;

    let matrix: PermissionMatrixEntry[] = [];
    if (selectedRoleId > 0) {
      const saved = await queryRows<PermRow[]>(
        `SELECT module_key AS moduleKey, can_read AS canRead, can_write AS canWrite, can_delete AS canDelete
         FROM role_permissions
         WHERE role_id = ?`,
        [selectedRoleId]
      );
      const map = new Map(saved.map((row) => [row.moduleKey, row]));
      matrix = PERMISSION_MODULES.map((mod) => {
        const found = map.get(mod.key);
        return {
          moduleKey: mod.key,
          canRead: Boolean(found?.canRead),
          canWrite: Boolean(found?.canWrite),
          canDelete: Boolean(found?.canDelete),
        };
      });
    }

    return Response.json(
      { roles, selectedRoleId, modules: PERMISSION_MODULES, permissions: matrix },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    return mapMysqlError(err);
  }
}

export async function PUT(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = savePermissionsSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Validation failed." },
      { status: 400 }
    );
  }

  const { roleId, permissions } = parsed.data;
  const pool = getPool();
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();
    for (const perm of permissions) {
      await conn.execute(
        `INSERT INTO role_permissions (role_id, module_key, can_read, can_write, can_delete)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           can_read = VALUES(can_read),
           can_write = VALUES(can_write),
           can_delete = VALUES(can_delete)`,
        [
          roleId,
          perm.moduleKey,
          perm.canRead ? 1 : 0,
          perm.canWrite ? 1 : 0,
          perm.canDelete ? 1 : 0,
        ]
      );
    }
    await conn.commit();

    await recordAuditLog({
      action: "update",
      entityType: "role_permissions",
      entityId: roleId,
      summary: `Updated module permission matrix for role #${roleId}.`,
    });

    return Response.json({ ok: true, roleId });
  } catch (err) {
    await conn.rollback();
    return mapMysqlError(err);
  } finally {
    conn.release();
  }
}
