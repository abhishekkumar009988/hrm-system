# NexaHR · HRM Portal

NexaHR brings employee records, attendance, leave requests and payroll into one web application. The dashboard shows department headcounts, attendance by status, pending leave requests and the latest payroll total.

**Built with** Next.js, React, TypeScript, MySQL, mysql2, Zod and Recharts.

## Key workflows

| Workflow | Implementation | Source |
| --- | --- | --- |
| Correct attendance | A unique key on employee ID and work date keeps one daily record. Saving a correction updates that row and logs the change. | [Attendance API](app/api/attendance/route.ts) · [Schema](database/schema.sql) |
| Generate payroll | One MySQL transaction saves a draft payroll run and all its payslips. A failed payslip insert rolls back the run. | [Payroll API](app/api/payroll/route.ts) |
| Review headcount | A SQL left join and `COUNT(e.id)` keep departments with zero employees visible. A separate query groups attendance by status over a 30-day window. | [Dashboard queries](app/api/dashboard/route.ts) · [Charts](components/pages/DashboardPage.tsx) |
| Find employees | Search by name, email or employee code and filter by employment status. | [Employee API](app/api/employees/route.ts) |
| Review leave | Record leave dates and track pending, approved and rejected requests. | [Leave API](app/api/leaves/route.ts) |

## How a payroll run works

```mermaid
flowchart TD
    A[Validate the pay period, date and deduction rate] --> B[Start a MySQL transaction]
    B --> C[Load eligible employees]
    C --> D{Any eligible employees?}
    D -->|No| E[Roll back]
    D -->|Yes| F[Insert the draft run and individual payslips]
    F -->|Insert fails| E
    F -->|All inserts succeed| G[Commit the run]
    G --> H[Record an audit entry and create a notification]
```

Employees who are active, on probation or on leave qualify for payroll. The API calculates each deduction from the base salary and rounds it to two decimal places. The [validation rules](lib/hrm-modules-validation.ts) accept rates from 0% to 50% and default to 5%.

## Run locally

Use Node.js 20.9 or later, npm and MySQL 8. Use a separate development instance with sample data. The [schema script](database/schema.sql) creates a database named `hrm_system`, defines 14 tables and inserts starter records.

1. Clone the repository and install its dependencies.

   ```sh
   git clone https://github.com/abhishekkumar009988/hrm-system.git
   cd hrm-system
   npm ci
   ```

2. Run `database/schema.sql` in MySQL Workbench or run the following command from the project root in Bash. Replace `setup_user` with a local account that can create the database and tables.

   ```sh
   mysql -u setup_user -p < database/schema.sql
   ```

3. Create `.env.local` in the project root. Replace the placeholders with credentials for a local account that can read and write the development database. Keep this file private. See the [connection settings](lib/db.ts).

   ```dotenv
   MYSQL_HOST=127.0.0.1
   MYSQL_PORT=3306
   MYSQL_DATABASE=hrm_system
   MYSQL_USER=your_local_user
   MYSQL_PASSWORD=your_local_password
   ```

4. Start the development server.

   ```sh
   npm run dev
   ```

5. Open [NexaHR](http://localhost:3000) and the [database health check](http://localhost:3000/api/health). Use the port printed in the terminal if it differs. A successful connection returns HTTP 200 with `connected` set to `true`. For HTTP 503, check the MySQL service, credentials and database name, then restart Next.js after any environment changes.

## Try it with the starter data

- Create a department without employees. Check that the dashboard lists it with a headcount of zero.
- Record attendance for employee `EMP-1001`, then correct the status for the same date. Check that only one row remains for that employee and day.
- Create a draft payroll run for a new period. Compare each payslip's gross pay, deductions and net pay. Check that the gross amounts add up to the run total.

## Development checks

Run `npm run lint` to check the source and `npm run build` to compile the application. The build downloads Google Fonts. Run `npm start` after a successful build to preview the compiled app locally.
