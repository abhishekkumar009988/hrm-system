"use client";

import * as React from "react";
import { AlertCircle, CalendarCheck, Plus, RefreshCw, Trash2 } from "lucide-react";
import { cn } from "cn";

import { CATEGORY_LABELS, getAccentStyles } from "@/lib/accent";
import type { AttendanceRecord, AttendanceStatus } from "@/types/modules";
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

interface ViewProps {
  item: NavItem;
  trail: NavTrailItem[];
}

interface EmpOption {
  id: number;
  employeeCode: string;
  fullName: string;
}

const STATUS_STYLE: Record<AttendanceStatus, string> = {
  present: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  late: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  half_day: "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  absent: "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300",
};

export function AttendanceView({ item, trail }: ViewProps) {
  const [logs, setLogs] = React.useState<AttendanceRecord[]>([]);
  const [employees, setEmployees] = React.useState<EmpOption[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [dateFilter, setDateFilter] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [form, setForm] = React.useState({
    employeeId: "",
    workDate: new Date().toISOString().slice(0, 10),
    checkIn: "09:00",
    checkOut: "18:00",
    status: "present" as AttendanceStatus,
    notes: "",
  });

  const fetchData = React.useCallback(
    async (signal?: AbortSignal) => {
      try {
        const params = new URLSearchParams();
        if (dateFilter) params.set("date", dateFilter);
        if (statusFilter) params.set("status", statusFilter);
        const res = await fetch(`/api/attendance?${params.toString()}`, {
          cache: "no-store",
          signal,
        });
        const data = (await res.json()) as {
          logs?: AttendanceRecord[];
          employees?: EmpOption[];
          error?: string;
        };
        if (!res.ok) return { error: data.error ?? "Failed to load attendance." };
        return { logs: data.logs ?? [], employees: data.employees ?? [] };
      } catch (err) {
        if ((err as { name?: string }).name === "AbortError") return null;
        return { error: "Network error while loading attendance." };
      }
    },
    [dateFilter, statusFilter]
  );

  const refresh = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await fetchData();
    if (result) {
      if (result.error) setError(result.error);
      else {
        setLogs(result.logs ?? []);
        setEmployees(result.employees ?? []);
      }
    }
    setLoading(false);
  }, [fetchData]);

  React.useEffect(() => {
    const controller = new AbortController();
    void fetchData(controller.signal).then((result) => {
      if (controller.signal.aborted || !result) return;
      if (result.error) setError(result.error);
      else {
        setError(null);
        setLogs(result.logs ?? []);
        setEmployees(result.employees ?? []);
      }
      setLoading(false);
    });
    return () => controller.abort();
  }, [fetchData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeId: Number(form.employeeId),
          workDate: form.workDate,
          checkIn: form.status === "absent" ? null : form.checkIn,
          checkOut: form.status === "absent" ? null : form.checkOut,
          status: form.status,
          notes: form.notes || null,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFormError(data.error ?? "Failed to mark attendance.");
        return;
      }
      setDialogOpen(false);
      await refresh();
    } catch {
      setFormError("Network error while saving attendance.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    const res = await fetch(`/api/attendance/${id}`, { method: "DELETE" });
    if (res.ok) setLogs((prev) => prev.filter((l) => l.id !== id));
  };

  const Icon = item.icon ?? CalendarCheck;
  const accent = getAccentStyles(item.accent);

  return (
    <div className="space-y-6 animate-in fade-in-0 slide-in-from-bottom-2 duration-200">
      <section className="rounded-2xl border border-border bg-card p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className={cn("flex size-12 shrink-0 items-center justify-center rounded-2xl border", accent.tile)}>
              <Icon className="size-6" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge label={CATEGORY_LABELS[item.category]} tone={item.accent} />
                <span className="text-xs text-muted-foreground">{trail.map((t) => t.label).join(" / ")}</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Attendance</h1>
              <p className="text-sm text-muted-foreground">Track daily check-ins, check-outs, and attendance status.</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={loading} className="cursor-pointer">
              <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
              Refresh
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setFormError(null);
                setForm((s) => ({
                  ...s,
                  employeeId: s.employeeId || (employees[0] ? String(employees[0].id) : ""),
                }));
                setDialogOpen(true);
              }}
              className="cursor-pointer"
            >
              <Plus className="size-4" />
              Mark Attendance
            </Button>
          </div>
        </div>
      </section>

      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <section className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="date"
            value={dateFilter}
            onChange={(e) => {
              setLoading(true);
              setDateFilter(e.target.value);
            }}
            className="w-44"
          />
          <select
            value={statusFilter}
            onChange={(e) => {
              setLoading(true);
              setStatusFilter(e.target.value);
            }}
            className="h-8 rounded-lg border border-input bg-background px-2.5 text-sm outline-none"
          >
            <option value="">All Statuses</option>
            <option value="present">Present</option>
            <option value="late">Late</option>
            <option value="half_day">Half Day</option>
            <option value="absent">Absent</option>
          </select>
          <Badge variant="outline">{logs.length} logs</Badge>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Employee</TableHead>
              <TableHead>Check In</TableHead>
              <TableHead>Check Out</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Notes</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">Loading attendance...</TableCell></TableRow>
            ) : logs.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">No attendance logs found.</TableCell></TableRow>
            ) : (
              logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="font-mono text-xs">{log.workDate}</TableCell>
                  <TableCell>
                    <div className="font-medium">{log.employeeName}</div>
                    <div className="font-mono text-[11px] text-muted-foreground">{log.employeeCode}</div>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{log.checkIn ?? "—"}</TableCell>
                  <TableCell className="font-mono text-xs">{log.checkOut ?? "—"}</TableCell>
                  <TableCell>
                    <span className={cn("inline-flex rounded-full border px-2 py-0.5 text-xs font-medium capitalize", STATUS_STYLE[log.status])}>
                      {log.status.replace("_", " ")}
                    </span>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{log.notes ?? "—"}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon-sm" onClick={() => void handleDelete(log.id)} className="text-muted-foreground hover:text-destructive cursor-pointer"><Trash2 className="size-4" /></Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </section>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Mark / Update Attendance</DialogTitle>
            <DialogDescription>If a log already exists for that date, it will be updated.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-medium">Employee</label>
              <select required value={form.employeeId} onChange={(e) => setForm((s) => ({ ...s, employeeId: e.target.value }))} className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm">
                <option value="">Select employee</option>
                {employees.map((e) => <option key={e.id} value={e.id}>{e.fullName} ({e.employeeCode})</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium">Date</label>
                <Input required type="date" value={form.workDate} onChange={(e) => setForm((s) => ({ ...s, workDate: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Status</label>
                <select value={form.status} onChange={(e) => setForm((s) => ({ ...s, status: e.target.value as AttendanceStatus }))} className="h-8 w-full rounded-lg border border-input bg-background px-2 text-sm">
                  <option value="present">Present</option>
                  <option value="late">Late</option>
                  <option value="half_day">Half Day</option>
                  <option value="absent">Absent</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium">Check In</label>
                <Input type="time" disabled={form.status === "absent"} value={form.checkIn} onChange={(e) => setForm((s) => ({ ...s, checkIn: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Check Out</label>
                <Input type="time" disabled={form.status === "absent"} value={form.checkOut} onChange={(e) => setForm((s) => ({ ...s, checkOut: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">Notes</label>
              <Input placeholder="Optional note" value={form.notes} onChange={(e) => setForm((s) => ({ ...s, notes: e.target.value }))} />
            </div>
            {formError && <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">{formError}</div>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} className="cursor-pointer">Cancel</Button>
              <Button type="submit" disabled={submitting} className="cursor-pointer">{submitting ? "Saving..." : "Save"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
