import type { NextRequest } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";

import { recordAuditLog } from "@/lib/audit";
import { getPool, type SqlParam } from "@/lib/db";
import { mapMysqlError, parsePositiveInt } from "@/lib/db-errors";
import { updateDesignationSchema } from "@/lib/hrm-modules-validation";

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
    return Response.json({ error: "Invalid designation id." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = updateDesignationSchema.safeParse(body);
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
  if (data.title !== undefined) {
    updates.push("title = ?");
    params.push(data.title);
  }
  if (data.gradeLevel !== undefined) {
    updates.push("grade_level = ?");
    params.push(data.gradeLevel || null);
  }
  params.push(id);

  try {
    const pool = getPool();
    const [result] = await pool.execute<ResultSetHeader>(
      `UPDATE designations SET ${updates.join(", ")} WHERE id = ?`,
      params
    );
    if (result.affectedRows === 0) {
      return Response.json({ error: "Designation not found." }, { status: 404 });
    }
    await recordAuditLog({
      action: "update",
      entityType: "designation",
      entityId: id,
      summary: `Updated designation #${id}.`,
    });
    return Response.json({ updatedId: id });
  } catch (err) {
    return mapMysqlError(
      err,
      "A designation with this code or title already exists."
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
    return Response.json({ error: "Invalid designation id." }, { status: 400 });
  }

  try {
    const pool = getPool();
    const [usage] = await pool.execute<CountRow[]>(
      "SELECT COUNT(*) AS total FROM employees WHERE designation_id = ?",
      [id]
    );
    const total = Number(usage[0]?.total ?? 0);
    if (total > 0) {
      return Response.json(
        {
          error: `Cannot delete designation assigned to ${total} employee(s).`,
        },
        { status: 409 }
      );
    }

    const [result] = await pool.execute<ResultSetHeader>(
      "DELETE FROM designations WHERE id = ?",
      [id]
    );
    if (result.affectedRows === 0) {
      return Response.json({ error: "Designation not found." }, { status: 404 });
    }
    await recordAuditLog({
      action: "delete",
      entityType: "designation",
      entityId: id,
      summary: `Deleted designation #${id}.`,
    });
    return Response.json({ deletedId: id });
  } catch (err) {
    return mapMysqlError(err);
  }
}
