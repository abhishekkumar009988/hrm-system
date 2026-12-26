# NexaHR · HRM Portal

NexaHR brings employee records, leave, attendance and payroll into one Next.js application. Its React dashboard shows attendance over the last 30 days and counts employees by department, including departments that have no staff.

**Stack** · TypeScript, Next.js, React, MySQL 8, mysql2, Zod and Recharts

## What happens when two people correct the same record?

The [attendance API](app/api/attendance/route.ts) uses the unique key on employee ID and work date in the [14-table schema](database/schema.sql). Repeated submissions update one row and return its existing ID. The [transaction helper](lib/audit.ts) writes the attendance change and its audit entry on the same MySQL connection. If the audit insert fails, the change rolls back.

```mermaid
flowchart TD
    A[Validate employee, date and status] --> B[Begin a MySQL transaction]
    B --> C[Insert or update one daily record]
    C --> D[Write audit entry using the same record ID]
    C -->|Write fails| E[Roll back]
    D -->|Audit fails| E
    D -->|Both writes succeed| F[Commit and return the record ID]
```

The [edit and delete routes](app/api/attendance/%5Bid%5D/route.ts) use the same transaction helper. The last committed correction determines the resulting status. The API does not promise that client request order will match commit order.

## Reproduce the attendance test

The [integration suite](tests/attendance.integration.mjs) starts the built application on a temporary port and creates a uniquely named database on a disposable local MySQL 8 server. It loads the sample schema and creates a temporary failure trigger. Use a test account with permissions to create and drop that test database, its tables and triggers. The suite drops its own database on exit.

Use Node.js 20.9 or later and npm. Run these commands from the repository root in Bash. Set the three test variables for your local instance. The build needs network access for Google Fonts.

```bash
npm ci
npm run lint
npm run build
export HRM_TEST_MYSQL_PORT=3306
export HRM_TEST_MYSQL_USER=your_test_user
read -rs -p 'Test database password ' HRM_TEST_MYSQL_PASSWORD
export HRM_TEST_MYSQL_PASSWORD
node tests/attendance.integration.mjs
unset HRM_TEST_MYSQL_PASSWORD
```

The expected final line is `27 checks passed`. Three local runs on MySQL 8.4.13 produced the same results.

| Case | Observed behavior |
| --- | --- |
| 12 simultaneous HTTP submissions for one employee and date | All returned the same ID. MySQL held one daily record and 12 audit entries. |
| Forced audit failure | Inserts, corrections, edits and deletes rolled back. Deletion succeeded after recovery. |
| Dashboard boundaries | Included today and the previous 29 days. Excluded tomorrow and the date 30 days ago. |

This test checks consistency under contention. It does not measure throughput or establish a production user limit.

## Explore the interface locally

After installing dependencies, initialize a separate development database. The script creates `hrm_system` and inserts starter records. Run it on a development instance only.

```bash
mysql -u setup_user -p < database/schema.sql
```

Create an untracked `.env.local` in the repository root using the [connection settings](lib/db.ts).

```dotenv
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_DATABASE=hrm_system
MYSQL_USER=your_local_user
MYSQL_PASSWORD=your_local_password
```

Run `npm run dev` and open [the dashboard](http://localhost:3000) and [database health](http://localhost:3000/api/health). Use the port printed by Next.js. A successful health check reports `connected: true`. For HTTP 503, check the database name and credentials, then restart the app.

## Other workflows to try

- **Headcounts** · Create a department with no employees. The [dashboard query](app/api/dashboard/route.ts) uses a left join and `COUNT(e.id)` to display zero.
- **Payroll** · Generate a draft for a new period. The [payroll API](app/api/payroll/route.ts) commits each run and all its payslips together. A failed payslip write rolls back the run. Payroll audit and notification calls happen after commit.
- **Staff records** · [Find employees](app/api/employees/route.ts) by name, email or code and [review leave](app/api/leaves/route.ts) by status.
