import mysql, { type Pool, type PoolOptions, type RowDataPacket } from "mysql2/promise";

export interface DbConfigSummary {
  host: string;
  port: number;
  user: string;
  database: string;
  passwordConfigured: boolean;
}

export interface DbHealthResult {
  connected: boolean;
  config: DbConfigSummary;
  serverVersion?: string;
  activeDatabase?: string;
  tables?: Array<{ name: string; rows: number }>;
  latencyMs: number;
  error?: string;
  code?: string;
}

const TRANSIENT_MYSQL_CODES = new Set([
  "ECONNRESET",
  "PROTOCOL_CONNECTION_LOST",
  "ETIMEDOUT",
  "EPIPE",
]);

function isTransientError(err: unknown): boolean {
  const code = (err as { code?: string })?.code;
  return Boolean(code && TRANSIENT_MYSQL_CODES.has(code));
}

const globalForMysql = globalThis as typeof globalThis & {
  __nexahrMysqlPool?: Pool;
  __nexahrMysqlPoolKey?: string;
  __nexahrHealthCache?: { at: number; result: DbHealthResult };
};

function readMysqlConfig(): PoolOptions & { database: string; host: string; port: number; user: string } {
  const host = process.env.MYSQL_HOST?.trim() || "127.0.0.1";
  const parsedPort = Number.parseInt(process.env.MYSQL_PORT ?? "3306", 10);
  const port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 3306;
  const user = process.env.MYSQL_USER?.trim() || "root";
  const password = process.env.MYSQL_PASSWORD ?? "";
  const database = process.env.MYSQL_DATABASE?.trim() || "hrm_system";

  return {
    host,
    port,
    user,
    password,
    database,
    waitForConnections: true,
    connectionLimit: 2,
    maxIdle: 2,
    idleTimeout: 30_000,
    connectTimeout: 20_000,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10_000,
  };
}

/**
 * Returns non-sensitive connection metadata safe to expose in UI diagnostics.
 */
export function getDbConfigSummary(): DbConfigSummary {
  const cfg = readMysqlConfig();
  return {
    host: cfg.host,
    port: cfg.port,
    user: cfg.user,
    database: cfg.database,
    passwordConfigured: Boolean(cfg.password),
  };
}

/**
 * Returns a shared mysql2 connection pool, reusing the same instance across HMR reloads in dev.
 */
export function getPool(): Pool {
  const cfg = readMysqlConfig();
  const key = `${cfg.host}:${cfg.port}/${cfg.database}@${cfg.user}`;

  if (globalForMysql.__nexahrMysqlPool && globalForMysql.__nexahrMysqlPoolKey === key) {
    return globalForMysql.__nexahrMysqlPool;
  }

  if (globalForMysql.__nexahrMysqlPool) {
    void globalForMysql.__nexahrMysqlPool.end().catch(() => undefined);
  }

  const pool = mysql.createPool(cfg);
  if (process.env.NODE_ENV !== "production") {
    globalForMysql.__nexahrMysqlPool = pool;
    globalForMysql.__nexahrMysqlPoolKey = key;
  }
  return pool;
}

export type SqlParam = string | number | bigint | boolean | Date | Buffer | null;

/**
 * Executes a callback using a single pooled connection to avoid opening burst TCP sockets.
 */
export async function withSingleConnection<T>(
  fn: (conn: mysql.PoolConnection) => Promise<T>
): Promise<T> {
  const pool = getPool();
  const runOnce = async () => {
    const conn = await pool.getConnection();
    try {
      return await fn(conn);
    } finally {
      conn.release();
    }
  };

  try {
    return await runOnce();
  } catch (err) {
    if (isTransientError(err)) {
      return await runOnce();
    }
    throw err;
  }
}

/**
 * Executes a parameterized SQL statement against the configured MySQL pool
 * with one automatic retry for transient dropped sockets.
 */
export async function queryRows<T extends RowDataPacket[]>(
  sql: string,
  params: SqlParam[] = []
): Promise<T> {
  const pool = getPool();
  try {
    const [rows] = await pool.execute<T>(sql, params);
    return rows;
  } catch (err) {
    if (isTransientError(err)) {
      const [rows] = await pool.execute<T>(sql, params);
      return rows;
    }
    throw err;
  }
}

interface HealthRow extends RowDataPacket {
  activeDatabase: string | null;
  serverVersion: string;
}

interface TableCountRow extends RowDataPacket {
  tableName: string;
  approxRows: number | null;
}

/**
 * Verifies live MySQL connectivity, server version, and table list for health diagnostics.
 */
export async function checkDbConnection(): Promise<DbHealthResult> {
  const cached = globalForMysql.__nexahrHealthCache;
  if (cached && Date.now() - cached.at < 15_000 && cached.result.connected) {
    return cached.result;
  }

  const startedAt = Date.now();
  const config = getDbConfigSummary();

  try {
    const { info, tableRows } = await withSingleConnection(async (conn) => {
      const [infoRows] = await conn.execute<HealthRow[]>(
        "SELECT DATABASE() AS activeDatabase, VERSION() AS serverVersion"
      );
      const [tables] = await conn.execute<TableCountRow[]>(
        `SELECT TABLE_NAME AS tableName, TABLE_ROWS AS approxRows
         FROM information_schema.TABLES
         WHERE TABLE_SCHEMA = ?
         ORDER BY TABLE_NAME ASC`,
        [config.database]
      );
      return { info: infoRows[0], tableRows: tables };
    });

    const result: DbHealthResult = {
      connected: true,
      config,
      activeDatabase: info?.activeDatabase ?? config.database,
      serverVersion: info?.serverVersion,
      tables: tableRows.map((row) => ({
        name: row.tableName,
        rows: Number(row.approxRows ?? 0),
      })),
      latencyMs: Date.now() - startedAt,
    };
    globalForMysql.__nexahrHealthCache = { at: Date.now(), result };
    return result;
  } catch (err) {
    const mysqlErr = err as { message?: string; code?: string };
    return {
      connected: false,
      config,
      latencyMs: Date.now() - startedAt,
      code: mysqlErr.code ?? "DB_CONNECTION_ERROR",
      error: mysqlErr.message ?? "Unable to connect to MySQL server.",
    };
  }
}
