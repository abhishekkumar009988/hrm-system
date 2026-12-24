"use client";

import * as React from "react";
import { AlertCircle, CalendarClock, Check, Plus, RefreshCw, Trash2, X } from "lucide-react";
import { cn } from "cn";

import { CATEGORY_LABELS, getAccentStyles } from "@/lib/accent";
import type { LeaveRequestRecord, LeaveStatus, LeaveType } from "@/types/modules";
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

const STATUS_STYLE: Record<LeaveStatus, string> = {
  pending: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  approved: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  rejected: "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300",
};

export function LeaveManagementView({ item, trail }: ViewProps) {
  const [leaves, setLeaves] = React.useState<LeaveRequestRecord[]>([]);
  const [employees, setEmployees] = React.useState<EmpOption[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [statusFilter, setStatusFilter] = React.useState("");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [form, setForm] = React.useState({
    employeeId: "",
    leaveType: "annual" as LeaveType,
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date().toISOString().slice(0, 10),
    reason: "",
  });

  const fetchData = React.useCallback(
    async (signal?: AbortSignal) => {
      try {
        const params = new URLSearchParams();
        if (statusFilter) params.set("status", statusFilter);
        const res = await fetch(`/api/leaves?${params.toString()}`, {
          cache: "no-store",
          signal,
        });
        const data = (await res.json()) as {
          leaves?: LeaveRequestRecord[];
          employees?: EmpOption[];
          error?: string;
        };
        if (!res.ok) return { error: data.error ?? "Failed to load leaves." };
        return { leaves: data.leaves ?? [], employees: data.employees ?? [] };
      } catch (err) {
        if ((err as { name?: string }).name === "AbortError") return null;
        return { error: "Network error while loading leave requests." };
      }
    },
    [statusFilter]
  );

  const refresh = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await fetchData();
    if (result) {
      if (result.error) setError(result.error);
      else {
        setLeaves(result.leaves ?? []);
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
        setLeaves(result.leaves ?? []);
        setEmployees(result.employees ?? []);
      }
      setLoading(false);
    });
    return () => controller.abort();
  }, [fetchData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      const res = await fetch("/api/leaves", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeId: Number(form.employeeId),
          leaveType: form.leaveType,
          startDate: form.startDate,
          endDate: form.endDate,
          reason: form.reason || null,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFormError(data.error ?? "Failed to submit leave request.");
        return;
      }
      setDialogOpen(false);
      await refresh();
    } catch {
      setFormError("Network error while creating leave request.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (id: number, status: LeaveStatus) => {
    const res = await fetch(`/api/leaves/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setLeaves((prev) =>
        prev.map((l) => (l.id === id ? { ...l, status } : l))
      );
    }
  };

  const handleDelete = async (id: number) => {
    const res = await fetch(`/api/leaves/${id}`, { method: "DELETE" });
    if (res.ok) setLeaves((prev) => prev.filter((l) => l.id !== id));
  };

  const Icon = item.icon ?? CalendarClock;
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
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Leave Management</h1>
              <p className="text-sm text-muted-foreground">Submit, approve, or reject employee leave requests.</p>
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
              Apply Leave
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
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => {
              setLoading(true);
              setStatusFilter(e.target.value);
            }}
            className="h-8 rounded-lg border border-input bg-background px-2.5 text-sm outline-none"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
          <Badge variant="outline">{leaves.length} requests</Badge>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Employee</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Dates</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">Loading leaves...</TableCell></TableRow>
            ) : leaves.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">No leave requests found.</TableCell></TableRow>
            ) : (
              leaves.map((l) => (
                <TableRow key={l.id}>
                  <TableCell>
                    <div className="font-medium">{l.employeeName}</div>
                    <div className="font-mono text-[11px] text-muted-foreground">{l.employeeCode}</div>
                  </TableCell>
                  <TableCell className="capitalize">{l.leaveType}</TableCell>
                  <TableCell className="font-mono text-xs">{l.startDate} → {l.endDate}</TableCell>
                  <TableCell className="max-w-xs truncate text-xs text-muted-foreground">{l.reason ?? "—"}</TableCell>
                  <TableCell>
                    <span className={cn("inline-flex rounded-full border px-2 py-0.5 text-xs font-medium capitalize", STATUS_STYLE[l.status])}>
                      {l.status}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      {l.status === "pending" && (
                        <>
                          <Button variant="ghost" size="icon-sm" title="Approve" onClick={() => void handleStatusChange(l.id, "approved")} className="text-emerald-600 hover:bg-emerald-500/10 cursor-pointer"><Check className="size-4" /></Button>
                          <Button variant="ghost" size="icon-sm" title="Reject" onClick={() => void handleStatusChange(l.id, "rejected")} className="text-rose-600 hover:bg-rose-500/10 cursor-pointer"><X className="size-4" /></Button>
                        </>
                      )}
                      <Button variant="ghost" size="icon-sm" onClick={() => void handleDelete(l.id)} className="text-muted-foreground hover:text-destructive cursor-pointer"><Trash2 className="size-4" /></Button>
                    </div>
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
            <DialogTitle>Apply Leave Request</DialogTitle>
            <DialogDescription>Creates a pending request in <code className="font-mono">leave_requests</code>.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium">Employee</label>
                <select required value={form.employeeId} onChange={(e) => setForm((s) => ({ ...s, employeeId: e.target.value }))} className="h-8 w-full rounded-lg border border-input bg-background px-2 text-sm">
                  <option value="">Select</option>
                  {employees.map((e) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Leave Type</label>
                <select value={form.leaveType} onChange={(e) => setForm((s) => ({ ...s, leaveType: e.target.value as LeaveType }))} className="h-8 w-full rounded-lg border border-input bg-background px-2 text-sm">
                  <option value="annual">Annual</option>
                  <option value="sick">Sick</option>
                  <option value="casual">Casual</option>
                  <option value="unpaid">Unpaid</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium">Start Date</label>
                <Input required type="date" value={form.startDate} onChange={(e) => setForm((s) => ({ ...s, startDate: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">End Date</label>
                <Input required type="date" value={form.endDate} onChange={(e) => setForm((s) => ({ ...s, endDate: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">Reason</label>
              <Input placeholder="Optional reason" value={form.reason} onChange={(e) => setForm((s) => ({ ...s, reason: e.target.value }))} />
            </div>
            {formError && <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">{formError}</div>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} className="cursor-pointer">Cancel</Button>
              <Button type="submit" disabled={submitting} className="cursor-pointer">{submitting ? "Submitting..." : "Submit"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
