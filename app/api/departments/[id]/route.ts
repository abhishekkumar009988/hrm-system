import type { NextRequest } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";

import { recordAuditLog } from "@/lib/audit";
import { getPool, type SqlParam } from "@/lib/db";
import { mapMysqlError, parsePositiveInt } from "@/lib/db-errors";
import { updateDepartmentSchema } from "@/lib/hrm-modules-validation";

interface CountRow extends RowDataPacket {
  total: number;
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await context.params;
  const id = parsePositiveInt(rawId);
  if (!id) {
    return Response.json({ error: "Invalid department id." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = updateDepartmentSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Validation failed." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const updates: string[] = [];
  const params: SqlParam[] = [];
  if (data.code !== undefined) {
    updates.push("code = ?");
    params.push(data.code);
  }
  if (data.name !== undefined) {
    updates.push("name = ?");
    params.push(data.name);
  }
  if (data.costCenter !== undefined) {
    updates.push("cost_center = ?");
    params.push(data.costCenter || null);
  }
  if (data.leadName !== undefined) {
    updates.push("lead_name = ?");
    params.push(data.leadName || null);
  }
  params.push(id);

  try {
    const pool = getPool();
    const [result] = await pool.execute<ResultSetHeader>(
      `UPDATE departments SET ${updates.join(", ")} WHERE id = ?`,
      params
    );
    if (result.affectedRows === 0) {
      return Response.json({ error: "Department not found." }, { status: 404 });
    }
    await recordAuditLog({
      action: "update",
      entityType: "department",
      entityId: id,
      summary: `Updated department #${id}${data.name ? ` (${data.name})` : ""}.`,
    });
    return Response.json({ updatedId: id });
  } catch (err) {
    return mapMysqlError(
      err,
      "A department with this code or name already exists."
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await context.params;
  const id = parsePositiveInt(rawId);
  if (!id) {
    return Response.json({ error: "Invalid department id." }, { status: 400 });
  }

  try {
    const pool = getPool();
    const [usage] = await pool.execute<CountRow[]>(
      "SELECT COUNT(*) AS total FROM employees WHERE department_id = ?",
      [id]
    );
    const total = Number(usage[0]?.total ?? 0);
    if (total > 0) {
      return Response.json(
        {
          error: `Cannot delete department with ${total} assigned employee(s). Reassign them first.`,
        },
        { status: 409 }
      );
    }

    const [result] = await pool.execute<ResultSetHeader>(
      "DELETE FROM departments WHERE id = ?",
      [id]
    );
    if (result.affectedRows === 0) {
      return Response.json({ error: "Department not found." }, { status: 404 });
    }
    await recordAuditLog({
      action: "delete",
      entityType: "department",
      entityId: id,
      summary: `Deleted department #${id}.`,
    });
    return Response.json({ deletedId: id });
  } catch (err) {
    return mapMysqlError(err);
  }
}
