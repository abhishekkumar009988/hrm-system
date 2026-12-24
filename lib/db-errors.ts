export function parsePositiveInt(raw: string): number | null {
  const num = Number.parseInt(raw, 10);
  if (!Number.isFinite(num) || num <= 0 || String(num) !== raw) {
    return null;
  }
  return num;
}

export function mapMysqlError(
  err: unknown,
  duplicateMessage = "A record with this unique value already exists."
): Response {
  const mysqlErr = err as { code?: string; message?: string };
  if (mysqlErr.code === "ER_DUP_ENTRY") {
    return Response.json({ error: duplicateMessage }, { status: 409 });
  }
  if (mysqlErr.code === "ER_ROW_IS_REFERENCED_2") {
    return Response.json(
      { error: "Cannot delete this record because it is referenced elsewhere." },
      { status: 409 }
    );
  }
  if (
    mysqlErr.code === "ECONNREFUSED" ||
    mysqlErr.code === "ER_ACCESS_DENIED_ERROR" ||
    mysqlErr.code === "ER_BAD_DB_ERROR" ||
    mysqlErr.code === "ER_NO_SUCH_TABLE"
  ) {
    return Response.json(
      {
        error: mysqlErr.message ?? "Database is unavailable or schema is missing.",
        code: mysqlErr.code,
      },
      { status: 503 }
    );
  }
  return Response.json(
    { error: mysqlErr.message ?? "Unexpected database error." },
    { status: 500 }
  );
}
