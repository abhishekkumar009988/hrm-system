import type { NextRequest } from "next/server";
import type { ResultSetHeader } from "mysql2/promise";

import { recordAuditLog } from "@/lib/audit";
import { getPool, type SqlParam } from "@/lib/db";
import { mapMysqlError, parsePositiveInt } from "@/lib/db-errors";
import { updateDocumentSchema } from "@/lib/hrm-modules-validation";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await context.params;
  const id = parsePositiveInt(rawId);
  if (!id) {
    return Response.json({ error: "Invalid document id." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = updateDocumentSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Validation failed." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const updates: string[] = [];
  const params: SqlParam[] = [];
  if (data.docType !== undefined) {
    updates.push("doc_type = ?");
    params.push(data.docType);
  }
  if (data.title !== undefined) {
    updates.push("title = ?");
    params.push(data.title);
  }
  if (data.fileRef !== undefined) {
    updates.push("file_ref = ?");
    params.push(data.fileRef || null);
  }
  if (data.expiryDate !== undefined) {
    updates.push("expiry_date = ?");
    params.push(data.expiryDate || null);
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
    const pool = getPool();
    const [result] = await pool.execute<ResultSetHeader>(
      `UPDATE employee_documents SET ${updates.join(", ")} WHERE id = ?`,
      params
    );
    if (result.affectedRows === 0) {
      return Response.json({ error: "Document not found." }, { status: 404 });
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
    return Response.json({ error: "Invalid document id." }, { status: 400 });
  }

  try {
    const pool = getPool();
    const [result] = await pool.execute<ResultSetHeader>(
      "DELETE FROM employee_documents WHERE id = ?",
      [id]
    );
    if (result.affectedRows === 0) {
      return Response.json({ error: "Document not found." }, { status: 404 });
    }
    await recordAuditLog({
      action: "delete",
      entityType: "employee_document",
      entityId: id,
      summary: `Deleted employee document #${id}.`,
    });
    return Response.json({ deletedId: id });
  } catch (err) {
    return mapMysqlError(err);
  }
}
