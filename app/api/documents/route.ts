import type { NextRequest } from "next/server";
import { connection } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";

import { recordAuditLog } from "@/lib/audit";
import { getPool, queryRows } from "@/lib/db";
import { mapMysqlError } from "@/lib/db-errors";
import { createDocumentSchema } from "@/lib/hrm-modules-validation";
import type { EmployeeDocumentRecord } from "@/types/modules";

interface DocumentRow extends RowDataPacket, EmployeeDocumentRecord {}
interface EmpOptionRow extends RowDataPacket {
  id: number;
  employeeCode: string;
  fullName: string;
}

export async function GET() {
  await connection();
  try {
    const [documents, employees] = await Promise.all([
      queryRows<DocumentRow[]>(`
        SELECT
          d.id,
          d.employee_id AS employeeId,
          e.employee_code AS employeeCode,
          e.full_name AS employeeName,
          d.doc_type AS docType,
          d.title,
          d.file_ref AS fileRef,
          DATE_FORMAT(d.expiry_date, '%Y-%m-%d') AS expiryDate,
          d.status,
          d.notes,
          DATE_FORMAT(d.created_at, '%Y-%m-%d') AS createdAt
        FROM employee_documents d
        INNER JOIN employees e ON e.id = d.employee_id
        ORDER BY d.id DESC
      `),
      queryRows<EmpOptionRow[]>(
        "SELECT id, employee_code AS employeeCode, full_name AS fullName FROM employees ORDER BY full_name ASC"
      ),
    ]);

    return Response.json(
      { documents, employees },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    return mapMysqlError(err);
  }
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = createDocumentSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Validation failed." },
      { status: 400 }
    );
  }

  const input = parsed.data;
  try {
    const pool = getPool();
    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO employee_documents (employee_id, doc_type, title, file_ref, expiry_date, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        input.employeeId,
        input.docType,
        input.title,
        input.fileRef || null,
        input.expiryDate || null,
        input.status,
        input.notes || null,
      ]
    );
    await recordAuditLog({
      action: "create",
      entityType: "employee_document",
      entityId: result.insertId,
      summary: `Added document "${input.title}" for employee #${input.employeeId}.`,
    });
    return Response.json({ id: result.insertId }, { status: 201 });
  } catch (err) {
    return mapMysqlError(err);
  }
}
