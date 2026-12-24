import type { NextRequest } from "next/server";
import type { ResultSetHeader } from "mysql2/promise";

import { recordAuditLog } from "@/lib/audit";
import { getPool, type SqlParam } from "@/lib/db";
import { mapMysqlError, parsePositiveInt } from "@/lib/db-errors";
import { updateExitSchema } from "@/lib/hrm-modules-validation";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await context.params;
  const id = parsePositiveInt(rawId);
  if (!id) {
    return Response.json({ error: "Invalid exit id." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = updateExitSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Validation failed." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const updates: string[] = [];
  const params: SqlParam[] = [];
  if (data.exitType !== undefined) {
    updates.push("exit_type = ?");
    params.push(data.exitType);
  }
  if (data.resignationDate !== undefined) {
    updates.push("resignation_date = ?");
    params.push(data.resignationDate);
  }
  if (data.lastWorkingDay !== undefined) {
    updates.push("last_working_day = ?");
    params.push(data.lastWorkingDay);
  }
  if (data.clearanceStatus !== undefined) {
    updates.push("clearance_status = ?");
    params.push(data.clearanceStatus);
  }
  if (data.settlementAmount !== undefined) {
    updates.push("settlement_amount = ?");
    params.push(data.settlementAmount);
  }
  if (data.exitNotes !== undefined) {
    updates.push("exit_notes = ?");
    params.push(data.exitNotes || null);
  }
  params.push(id);

  try {
    const pool = getPool();
    const [result] = await pool.execute<ResultSetHeader>(
      `UPDATE employee_exits SET ${updates.join(", ")} WHERE id = ?`,
      params
    );
    if (result.affectedRows === 0) {
      return Response.json({ error: "Exit record not found." }, { status: 404 });
    }
    await recordAuditLog({
      action: "update",
      entityType: "employee_exit",
      entityId: id,
      summary: `Updated employee exit #${id}.`,
    });
    return Response.json({ updatedId: id });
  } catch (err) {
    return mapMysqlError(err);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await context.params;
  const id = parsePositiveInt(rawId);
  if (!id) {
    return Response.json({ error: "Invalid exit id." }, { status: 400 });
  }

  try {
    const pool = getPool();
    const [result] = await pool.execute<ResultSetHeader>(
      "DELETE FROM employee_exits WHERE id = ?",
      [id]
    );
    if (result.affectedRows === 0) {
      return Response.json({ error: "Exit record not found." }, { status: 404 });
    }
    await recordAuditLog({
      action: "delete",
      entityType: "employee_exit",
      entityId: id,
      summary: `Deleted employee exit record #${id}.`,
    });
    return Response.json({ deletedId: id });
  } catch (err) {
    return mapMysqlError(err);
  }
}
