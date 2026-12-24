import type { NextRequest } from "next/server";
import type { ResultSetHeader } from "mysql2/promise";

import { recordAuditLog } from "@/lib/audit";
import { getPool } from "@/lib/db";
import { mapMysqlError, parsePositiveInt } from "@/lib/db-errors";
import { updatePayrollRunSchema } from "@/lib/hrm-modules-validation";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await context.params;
  const id = parsePositiveInt(rawId);
  if (!id) {
    return Response.json({ error: "Invalid payroll run id." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = updatePayrollRunSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Validation failed." },
      { status: 400 }
    );
  }

  try {
    const pool = getPool();
    const [result] = await pool.execute<ResultSetHeader>(
      "UPDATE payroll_runs SET status = ? WHERE id = ?",
      [parsed.data.status, id]
    );
    if (result.affectedRows === 0) {
      return Response.json({ error: "Payroll run not found." }, { status: 404 });
    }
    await recordAuditLog({
      action: "update",
      entityType: "payroll_run",
      entityId: id,
      summary: `Updated payroll run #${id} status to ${parsed.data.status}.`,
    });
    return Response.json({ updatedId: id, status: parsed.data.status });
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
    return Response.json({ error: "Invalid payroll run id." }, { status: 400 });
  }

  try {
    const pool = getPool();
    const [result] = await pool.execute<ResultSetHeader>(
      "DELETE FROM payroll_runs WHERE id = ?",
      [id]
    );
    if (result.affectedRows === 0) {
      return Response.json({ error: "Payroll run not found." }, { status: 404 });
    }
    await recordAuditLog({
      action: "delete",
      entityType: "payroll_run",
      entityId: id,
      summary: `Deleted payroll run #${id} and its pay slips.`,
    });
    return Response.json({ deletedId: id });
  } catch (err) {
    return mapMysqlError(err);
  }
}
