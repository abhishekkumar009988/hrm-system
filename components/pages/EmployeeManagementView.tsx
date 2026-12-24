"use client";

import * as React from "react";
import {
  AlertCircle,
  Download,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import { cn } from "cn";

import { CATEGORY_LABELS, getAccentStyles } from "@/lib/accent";
import type {
  DepartmentOption,
  DesignationOption,
  EmployeeRecord,
  EmploymentStatus,
} from "@/types/hrm";
import type { NavItem, NavTrailItem } from "@/types/navigation";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface EmployeeManagementViewProps {
  item: NavItem;
  trail: NavTrailItem[];
  onNavigate: (id: string) => void;
}

const STATUS_BADGE_MAP: Record<
  EmploymentStatus,
  { label: string; className: string }
> = {
  active: {
    label: "Active",
    className:
      "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  probation: {
    label: "Probation",
    className:
      "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  },
  on_leave: {
    label: "On Leave",
    className:
      "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  },
  exited: {
    label: "Exited",
    className:
      "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  },
};

export function EmployeeManagementView({
  item,
  trail,
  onNavigate,
}: EmployeeManagementViewProps) {
  const [employees, setEmployees] = React.useState<EmployeeRecord[]>([]);
  const [departments, setDepartments] = React.useState<DepartmentOption[]>([]);
  const [designations, setDesignations] = React.useState<DesignationOption[]>(
    []
  );
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("");

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingEmployee, setEditingEmployee] =
    React.useState<EmployeeRecord | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [formState, setFormState] = React.useState({
    fullName: "",
    email: "",
    phone: "",
    departmentId: "",
    designationId: "",
    employmentStatus: "active" as EmploymentStatus,
    hireDate: new Date().toISOString().slice(0, 10),
    baseSalary: "100000",
  });

  const fetchEmployeesData = React.useCallback(
    async (signal?: AbortSignal) => {
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set("search", search.trim());
        if (statusFilter) params.set("status", statusFilter);

        const res = await fetch(`/api/employees?${params.toString()}`, {
          cache: "no-store",
          signal,
        });
        const data = (await res.json()) as {
          employees?: EmployeeRecord[];
          departments?: DepartmentOption[];
          designations?: DesignationOption[];
          error?: string;
        };

        if (!res.ok) {
          return {
            error: data.error ?? "Failed to load employees from MySQL.",
          };
        }

        return {
          employees: data.employees ?? [],
          departments: data.departments ?? [],
          designations: data.designations ?? [],
        };
      } catch (err) {
        if ((err as { name?: string }).name === "AbortError") {
          return null;
        }
        return { error: "Network error while fetching employees." };
      }
    },
    [search, statusFilter]
  );

  const loadEmployees = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await fetchEmployeesData();
    if (result) {
      if (result.error) {
        setError(result.error);
      } else {
        setEmployees(result.employees ?? []);
        setDepartments(result.departments ?? []);
        setDesignations(result.designations ?? []);
      }
    }
    setLoading(false);
  }, [fetchEmployeesData]);

  React.useEffect(() => {
    const controller = new AbortController();
    void fetchEmployeesData(controller.signal).then((result) => {
      if (controller.signal.aborted || !result) return;
      if (result.error) {
        setError(result.error);
      } else {
        setError(null);
        setEmployees(result.employees ?? []);
        setDepartments(result.departments ?? []);
        setDesignations(result.designations ?? []);
      }
      setLoading(false);
    });
    return () => controller.abort();
  }, [fetchEmployeesData]);

  const openCreateDialog = () => {
    setEditingEmployee(null);
    setFormError(null);
    setFormState({
      fullName: "",
      email: "",
      phone: "",
      departmentId: "",
      designationId: "",
      employmentStatus: "active",
      hireDate: new Date().toISOString().slice(0, 10),
      baseSalary: "100000",
    });
    setDialogOpen(true);
  };

  const openEditDialog = (emp: EmployeeRecord) => {
    setEditingEmployee(emp);
    setFormError(null);
    setFormState({
      fullName: emp.fullName,
      email: emp.email,
      phone: emp.phone ?? "",
      departmentId: emp.departmentId ? String(emp.departmentId) : "",
      designationId: emp.designationId ? String(emp.designationId) : "",
      employmentStatus: emp.employmentStatus,
      hireDate: emp.hireDate,
      baseSalary: String(emp.baseSalary ?? 0),
    });
    setDialogOpen(true);
  };

  const handleExportCsv = () => {
    const header = [
      "Employee Code",
      "Full Name",
      "Email",
      "Phone",
      "Department",
      "Designation",
      "Status",
      "Hire Date",
      "Base Salary",
    ];
    const escape = (val: string | number | null | undefined) =>
      `"${String(val ?? "").replace(/"/g, '""')}"`;
    const rows = employees.map((e) => [
      e.employeeCode,
      e.fullName,
      e.email,
      e.phone,
      e.departmentName,
      e.designationTitle,
      e.employmentStatus,
      e.hireDate,
      e.baseSalary,
    ]);
    const csv = [header, ...rows]
      .map((line) => line.map(escape).join(","))
      .join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "employees_export.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);

    try {
      const endpoint = editingEmployee
        ? `/api/employees/${editingEmployee.id}`
        : "/api/employees";
      const method = editingEmployee ? "PATCH" : "POST";

      const payload = editingEmployee
        ? {
            fullName: formState.fullName,
            phone: formState.phone || null,
            departmentId: formState.departmentId
              ? Number(formState.departmentId)
              : null,
            designationId: formState.designationId
              ? Number(formState.designationId)
              : null,
            employmentStatus: formState.employmentStatus,
            baseSalary: Number(formState.baseSalary || 0),
          }
        : {
            fullName: formState.fullName,
            email: formState.email,
            phone: formState.phone || null,
            departmentId: formState.departmentId
              ? Number(formState.departmentId)
              : null,
            designationId: formState.designationId
              ? Number(formState.designationId)
              : null,
            employmentStatus: formState.employmentStatus,
            hireDate: formState.hireDate,
            baseSalary: Number(formState.baseSalary || 0),
          };

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFormError(data.error ?? "Could not save employee.");
        return;
      }

      setDialogOpen(false);
      setEditingEmployee(null);
      setFormState({
        fullName: "",
        email: "",
        phone: "",
        departmentId: "",
        designationId: "",
        employmentStatus: "active",
        hireDate: new Date().toISOString().slice(0, 10),
        baseSalary: "100000",
      });
      await loadEmployees();
    } catch {
      setFormError("Network error while saving employee.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEmployee = async (id: number) => {
    try {
      const res = await fetch(`/api/employees/${id}`, { method: "DELETE" });
      if (res.ok) {
        setEmployees((prev) => prev.filter((emp) => emp.id !== id));
      }
    } catch {
      setError("Failed to delete employee record.");
    }
  };

  const Icon = item.icon ?? Users;
  const accent = getAccentStyles(item.accent);
  const categoryLabel = CATEGORY_LABELS[item.category];

  return (
    <div className="space-y-6 animate-in fade-in-0 slide-in-from-bottom-2 duration-200">
      <section className="rounded-2xl border border-border bg-card p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div
              className={cn(
                "flex size-12 shrink-0 items-center justify-center rounded-2xl border",
                accent.tile
              )}
            >
              <Icon className="size-6" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge label={categoryLabel} tone={item.accent} />
                <span className="text-xs text-muted-foreground">
                  {trail.map((t) => t.label).join(" / ")}
                </span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Employee Directory (MySQL Live)
              </h1>
              <p className="text-sm text-muted-foreground">
                Records added or deleted here are saved directly in the{" "}
                <code className="font-mono">hrm_system.employees</code> table and visible in MySQL Workbench.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              disabled={employees.length === 0}
              className="cursor-pointer"
            >
              <Download className="size-3.5" />
              Export CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadEmployees()}
              disabled={loading}
              className="cursor-pointer"
            >
              <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
              Refresh
            </Button>

            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger
                render={
                  <Button
                    size="sm"
                    onClick={openCreateDialog}
                    className="cursor-pointer"
                  />
                }
              >
                <Plus className="size-4" />
                Add Employee
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>
                    {editingEmployee
                      ? `Edit Employee: ${editingEmployee.fullName}`
                      : "Add New Employee"}
                  </DialogTitle>
                  <DialogDescription>
                    {editingEmployee
                      ? "Updates this employee record in MySQL."
                      : "Inserts a record into MySQL hrm_system.employees."}
                  </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleCreateEmployee} className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-foreground">
                      Full Name
                    </label>
                    <Input
                      required
                      placeholder="e.g. Hamza Siddiqui"
                      value={formState.fullName}
                      onChange={(e) =>
                        setFormState((s) => ({ ...s, fullName: e.target.value }))
                      }
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-foreground">
                        Email
                      </label>
                      <Input
                        required
                        type="email"
                        disabled={Boolean(editingEmployee)}
                        placeholder="hamza@nexahr.local"
                        value={formState.email}
                        onChange={(e) =>
                          setFormState((s) => ({ ...s, email: e.target.value }))
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-foreground">
                        Phone
                      </label>
                      <Input
                        placeholder="+92-300-5550199"
                        value={formState.phone}
                        onChange={(e) =>
                          setFormState((s) => ({ ...s, phone: e.target.value }))
                        }
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-foreground">
                        Department
                      </label>
                      <select
                        value={formState.departmentId}
                        onChange={(e) =>
                          setFormState((s) => ({
                            ...s,
                            departmentId: e.target.value,
                          }))
                        }
                        className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                      >
                        <option value="">Unassigned</option>
                        {departments.map((dept) => (
                          <option key={dept.id} value={dept.id}>
                            {dept.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-foreground">
                        Designation
                      </label>
                      <select
                        value={formState.designationId}
                        onChange={(e) =>
                          setFormState((s) => ({
                            ...s,
                            designationId: e.target.value,
                          }))
                        }
                        className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                      >
                        <option value="">Unassigned</option>
                        {designations.map((des) => (
                          <option key={des.id} value={des.id}>
                            {des.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-foreground">
                        Status
                      </label>
                      <select
                        value={formState.employmentStatus}
                        onChange={(e) =>
                          setFormState((s) => ({
                            ...s,
                            employmentStatus: e.target.value as EmploymentStatus,
                          }))
                        }
                        className="h-8 w-full rounded-lg border border-input bg-background px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                      >
                        <option value="active">Active</option>
                        <option value="probation">Probation</option>
                        <option value="on_leave">On Leave</option>
                        <option value="exited">Exited</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-foreground">
                        Hire Date
                      </label>
                      <Input
                        required
                        type="date"
                        disabled={Boolean(editingEmployee)}
                        value={formState.hireDate}
                        onChange={(e) =>
                          setFormState((s) => ({ ...s, hireDate: e.target.value }))
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-foreground">
                        Base Salary
                      </label>
                      <Input
                        required
                        type="number"
                        min={0}
                        step="0.01"
                        value={formState.baseSalary}
                        onChange={(e) =>
                          setFormState((s) => ({
                            ...s,
                            baseSalary: e.target.value,
                          }))
                        }
                      />
                    </div>
                  </div>

                  {formError && (
                    <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                      {formError}
                    </div>
                  )}

                  <DialogFooter>
                    <Button
                      type="submit"
                      disabled={submitting}
                      className="cursor-pointer"
                    >
                      {submitting ? "Saving..." : "Save Employee"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </section>

      {error && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onNavigate("admin-system-settings")}
            className="shrink-0 cursor-pointer"
          >
            Check Database Settings
          </Button>
        </div>
      )}

      <section className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search name, code, or email..."
              value={search}
              onChange={(e) => {
                setLoading(true);
                setSearch(e.target.value);
              }}
              className="pl-8"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Filter by employment status"
              value={statusFilter}
              onChange={(e) => {
                setLoading(true);
                setStatusFilter(e.target.value);
              }}
              className="h-8 rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="probation">Probation</option>
              <option value="on_leave">On Leave</option>
              <option value="exited">Exited</option>
            </select>
            <Badge variant="outline">{employees.length} records</Badge>
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Employee</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Designation</TableHead>
              <TableHead>Hire Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="py-8 text-center text-muted-foreground"
                >
                  Loading employees from MySQL...
                </TableCell>
              </TableRow>
            ) : employees.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="py-8 text-center text-muted-foreground"
                >
                  No employee records found.
                </TableCell>
              </TableRow>
            ) : (
              employees.map((emp) => {
                const statusInfo = STATUS_BADGE_MAP[emp.employmentStatus];
                return (
                  <TableRow key={emp.id}>
                    <TableCell className="font-mono text-xs font-medium">
                      {emp.employeeCode}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-foreground">
                        {emp.fullName}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {emp.email}
                      </div>
                    </TableCell>
                    <TableCell>{emp.departmentName ?? "—"}</TableCell>
                    <TableCell>{emp.designationTitle ?? "—"}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {emp.hireDate}
                    </TableCell>
                    <TableCell>
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium",
                          statusInfo.className
                        )}
                      >
                        {statusInfo.label}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Edit ${emp.fullName}`}
                          onClick={() => openEditDialog(emp)}
                          className="text-muted-foreground hover:text-foreground cursor-pointer"
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Delete ${emp.fullName}`}
                          onClick={() => void handleDeleteEmployee(emp.id)}
                          className="text-muted-foreground hover:text-destructive cursor-pointer"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </section>
    </div>
  );
}
