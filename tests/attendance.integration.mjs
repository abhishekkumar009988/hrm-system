// Run from the repository root after npm run build. Use a disposable local MySQL server.
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";
import mysql from "mysql2/promise";

const host = "127.0.0.1";
const port = Number(process.env.HRM_TEST_MYSQL_PORT);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("Set HRM_TEST_MYSQL_PORT to a disposable local MySQL instance.");
}
const user = process.env.HRM_TEST_MYSQL_USER || "root";
const password = process.env.HRM_TEST_MYSQL_PASSWORD || "";
const database = "hrm_test_" + randomUUID().replaceAll("-", "");
const db = await mysql.createConnection({ host, port, user, password, multipleStatements: true });
let app, created = false;
let passed = 0;
function verify(description, actual, expected) {
  assert.deepEqual(actual, expected, description);
  console.log("PASS", description);
  passed++;
}
try {
  const schema = await readFile("database/schema.sql", "utf8");
  const start = schema.indexOf("CREATE TABLE IF NOT EXISTS `departments`");
  assert.ok(start > 0 && !/\bUSE\s/i.test(schema.slice(start)));
  await db.query("CREATE DATABASE " + database);
  created = true;
  await db.query("USE " + database);
  await db.query(schema.slice(start));
  const [[info]] = await db.query("SELECT VERSION() AS version, DATE_FORMAT(CURDATE(), '%Y-%m-%d') AS today");
  console.log("MySQL", info.version);
  const listener = createServer().listen(0, host);
  await once(listener, "listening");
  const httpPort = String(listener.address().port);
  await new Promise(resolve => listener.close(resolve));
  app = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", host, "-p", httpPort], {
    stdio: ["ignore", "ignore", "inherit"],
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", MYSQL_HOST: host, MYSQL_PORT: String(port),
      MYSQL_USER: user, MYSQL_PASSWORD: password, MYSQL_DATABASE: database }
  });
  const call = async (path, method = "GET", data) => {
    const response = await fetch("http://" + host + ":" + httpPort + "/api/" + path, {
      method, headers: { "Content-Type": "application/json" },
      body: data === undefined ? undefined : JSON.stringify(data), signal: AbortSignal.timeout(10000)
    });
    return { status: response.status, body: await response.json() };
  };
  let health;
  for (let i = 0; i < 80; i++) {
    try { health = await call("health"); break; }
    catch (err) { if (app.exitCode !== null || i === 79) throw err; await delay(150); }
  }
  verify("app connected to isolated schema", health.body.activeDatabase, database);
  await db.query(`INSERT INTO attendance_logs(employee_id, work_date, status) VALUES
    (1, CURDATE() - INTERVAL 30 DAY, 'absent'),
    (1, CURDATE() - INTERVAL 29 DAY, 'present'),
    (1, CURDATE(), 'late'),
    (1, CURDATE() + INTERVAL 1 DAY, 'half_day')`);
  const dash = await call("dashboard");
  verify("dashboard includes both boundaries and excludes day -30 and tomorrow",
    Object.fromEntries(dash.body.attendanceBreakdown.map(r => [r.status, r.count])),
    { present: 1, late: 1 });
  const write = (status, employeeId = 2) => call("attendance", "POST", { status, employeeId, workDate: info.today });
  const count = async sql => (await db.query("SELECT COUNT(*) AS n FROM " + sql))[0][0].n;
  const record = await write("present");
  verify("attendance created", record.status, 201);
  const id = Number(record.body.id);
  assert.ok(Number.isSafeInteger(id) && id > 0);
  const route = "attendance/" + id;
  const status = async () => (await db.execute("SELECT status FROM attendance_logs WHERE id = ?", [id]))[0][0]?.status;
  const events = async () => (await db.execute("SELECT action FROM audit_logs WHERE entity_type = 'attendance' AND entity_id = ? ORDER BY id", [String(id)]))[0].map(r => r.action);
  verify("duplicate date returns original row ID", (await write("late")).body.id, id);
  verify("upsert leaves only one row", await count("attendance_logs WHERE employee_id=2"), 1);
  verify("upsert applies correction", await status(), "late");
  verify("PATCH succeeds", (await call(route, "PATCH", {status: "absent"})).status, 200);
  verify("all three mutations are logged", await events(), ["upsert", "upsert", "update"]);
  verify("missing PATCH returns 404", (await call("attendance/999999", "PATCH", {status:"late"})).status, 404);
  verify("missing DELETE returns 404", (await call("attendance/999999", "DELETE")).status, 404);
  verify("invalid POST returns 400", (await write("invalid")).status, 400);
  verify("no audit entry for rejected writes", await count("audit_logs WHERE entity_type='attendance'"), 3);
  await db.query("CREATE TRIGGER fail_audit BEFORE INSERT ON audit_logs FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Simulated audit failure'");
  verify("new row rejected when audit fails", (await write("present", 3)).status, 500);
  verify("failed insert leaves no row", await count("attendance_logs WHERE employee_id=3"), 0);
  verify("upsert rejected when audit fails", (await write("present")).status, 500);
  verify("failed upsert rolled back", await status(), "absent");
  verify("PATCH rejected when audit fails", (await call(route, "PATCH", {status:"late"})).status, 500);
  verify("failed PATCH rolled back", await status(), "absent");
  verify("DELETE rejected when audit fails", (await call(route, "DELETE")).status, 500);
  verify("failed DELETE rolled back", await status(), "absent");
  await db.query("DROP TRIGGER fail_audit");
  verify("DELETE succeeds after recovery", (await call(route, "DELETE")).status, 200);
  verify("deletion logged against same ID", await events(), ["upsert", "upsert", "update", "delete"]);
  verify("deleted row absent", await status(), undefined);
  // Submit competing corrections for one employee and day. Arrival order is
  // deliberately unspecified, so assert identity and history, not the winner.
  const attempts = 12;
  const responses = await Promise.all(
    Array.from({ length: attempts }, (_, i) => write(i % 2 ? "late" : "present", 4))
  );
  verify("all concurrent submissions succeeded",
    responses.filter(r => r.status === 201).length, attempts);

  const [dailyRows] = await db.execute(
    "SELECT id FROM attendance_logs WHERE employee_id = ? AND work_date = ?",
    [4, info.today]
  );
  verify("concurrent submissions leave one daily record", dailyRows.length, 1);
  const sharedId = Number(dailyRows[0].id);
  verify("all concurrent responses identify that same record",
    responses.every(r => Number(r.body.id) === sharedId), true);
  const [history] = await db.execute(
    "SELECT action FROM audit_logs WHERE entity_type = 'attendance' AND entity_id = ?",
    [String(sharedId)]
  );
  verify("each successful submission has its own audit entry",
    history.map(row => row.action), Array(attempts).fill("upsert"));
  console.log(passed, "checks passed");
} finally {
  if (app && app.exitCode === null) {
    const done = once(app, "exit");
    app.kill();
    await done;
  }
  if (created) await db.query("DROP DATABASE " + database);
  await db.end();
}
