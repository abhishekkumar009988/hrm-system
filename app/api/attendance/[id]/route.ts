import type { NextRequest } from "next/server";

import { executeWithAudit } from "@/lib/audit";
import type { SqlParam } from "@/lib/db";
import { mapMysqlError, parsePositiveInt } from "@/lib/db-errors";
import { updateAttendanceSchema } from "@/lib/hrm-modules-validation";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await context.params;
  const id = parsePositiveInt(rawId);
  if (!id) {
    return Response.json({ error: "Invalid attendance id." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = updateAttendanceSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Validation failed." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const updates: string[] = [];
  const params: SqlParam[] = [];
  if (data.checkIn !== undefined) {
    updates.push("check_in = ?");
    params.push(data.checkIn || null);
  }
  if (data.checkOut !== undefined) {
    updates.push("check_out = ?");
    params.push(data.checkOut || null);
  }
  if (data.status !== undefined) {
    updates.push("status = ?");
    params.push(data.status);
  }
  if (data.notes !== undefined) {
    updates.push("notes = ?");
    params.push(data.notes || null);
  }
  params.push(id);

  try {
    const result = await executeWithAudit(
      `UPDATE attendance_logs SET ${updates.join(", ")} WHERE id = ?`,
      params,
      (row) => row.affectedRows === 0 ? null : {
        action: "update",
        entityType: "attendance",
        entityId: id,
        summary: `Updated attendance record #${id} (${Object.keys(data).join(", ")}).`,
      }
    );
    if (result.affectedRows === 0) {
      return Response.json({ error: "Attendance log not found." }, { status: 404 });
    }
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
    return Response.json({ error: "Invalid attendance id." }, { status: 400 });
  }

  try {
    const result = await executeWithAudit(
      "DELETE FROM attendance_logs WHERE id = ?",
      [id],
      (row) => row.affectedRows === 0 ? null : {
        action: "delete",
        entityType: "attendance",
        entityId: id,
        summary: `Deleted attendance record #${id}.`,
      }
    );
    if (result.affectedRows === 0) {
      return Response.json({ error: "Attendance log not found." }, { status: 404 });
    }
    return Response.json({ deletedId: id });
  } catch (err) {
    return mapMysqlError(err);
  }
}
