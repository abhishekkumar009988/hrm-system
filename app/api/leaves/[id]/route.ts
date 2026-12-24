import type { NextRequest } from "next/server";
import type { ResultSetHeader } from "mysql2/promise";

import { createNotification, recordAuditLog } from "@/lib/audit";
import { getPool } from "@/lib/db";
import { mapMysqlError, parsePositiveInt } from "@/lib/db-errors";
import { updateLeaveSchema } from "@/lib/hrm-modules-validation";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await context.params;
  const id = parsePositiveInt(rawId);
  if (!id) {
    return Response.json({ error: "Invalid leave request id." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = updateLeaveSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Validation failed." },
      { status: 400 }
    );
  }

  try {
    const pool = getPool();
    const [result] = await pool.execute<ResultSetHeader>(
      "UPDATE leave_requests SET status = ? WHERE id = ?",
      [parsed.data.status, id]
    );
    if (result.affectedRows === 0) {
      return Response.json({ error: "Leave request not found." }, { status: 404 });
    }
    await Promise.all([
      recordAuditLog({
        action: "update",
        entityType: "leave_request",
        entityId: id,
        summary: `Changed leave request #${id} status to ${parsed.data.status}.`,
      }),
      createNotification({
        title: `Leave request ${parsed.data.status}`,
        message: `Leave request #${id} has been marked as ${parsed.data.status}.`,
        severity: parsed.data.status === "approved" ? "success" : "info",
        targetNavId: "hrm-leave-management",
      }),
    ]);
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
    return Response.json({ error: "Invalid leave request id." }, { status: 400 });
  }

  try {
    const pool = getPool();
    const [result] = await pool.execute<ResultSetHeader>(
      "DELETE FROM leave_requests WHERE id = ?",
      [id]
    );
    if (result.affectedRows === 0) {
      return Response.json({ error: "Leave request not found." }, { status: 404 });
    }
    await recordAuditLog({
      action: "delete",
      entityType: "leave_request",
      entityId: id,
      summary: `Deleted leave request #${id}.`,
    });
    return Response.json({ deletedId: id });
  } catch (err) {
    return mapMysqlError(err);
  }
}
