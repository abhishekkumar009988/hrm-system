import { readFile } from "node:fs/promises";
import path from "node:path";
import { connection } from "next/server";

export async function GET() {
  await connection();

  const backupPath = path.join(process.cwd(), "database", "hrm_system_backup.sql");

  try {
    const fileBuffer = await readFile(backupPath);
    return new Response(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/sql; charset=utf-8",
        "Content-Disposition": 'attachment; filename="hrm_system_backup.sql"',
        "Content-Length": String(fileBuffer.byteLength),
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return Response.json(
      { error: "Backup file not found at database/hrm_system_backup.sql." },
      { status: 404 }
    );
  }
}
