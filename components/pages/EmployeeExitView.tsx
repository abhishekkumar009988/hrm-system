"use client";

import * as React from "react";
import { AlertCircle, LogOut, Plus, RefreshCw, Trash2 } from "lucide-react";
import { cn } from "cn";

import { CATEGORY_LABELS, getAccentStyles } from "@/lib/accent";
import type { ClearanceStatus, EmployeeExitRecord, ExitType } from "@/types/modules";
import type { NavItem, NavTrailItem } from "@/types/navigation";
import { StatusBadge } from "@/components/common/StatusBadge";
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

const CLEARANCE_STYLE: Record<ClearanceStatus, string> = {
  pending: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  in_progress: "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  completed: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
};

export function EmployeeExitView({ item, trail }: ViewProps) {
  const [exits, setExits] = React.useState<EmployeeExitRecord[]>([]);
  const [employees, setEmployees] = React.useState<EmpOption[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [form, setForm] = React.useState({
    employeeId: "",
    exitType: "resignation" as ExitType,
    resignationDate: new Date().toISOString().slice(0, 10),
    lastWorkingDay: new Date().toISOString().slice(0, 10),
    clearanceStatus: "pending" as ClearanceStatus,
    settlementAmount: "0",
    exitNotes: "",
    markEmployeeExited: true,
  });

  const fetchData = React.useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await fetch("/api/exits", { cache: "no-store", signal });
      const data = (await res.json()) as {
        exits?: EmployeeExitRecord[];
        employees?: EmpOption[];
        error?: string;
      };
      if (!res.ok) return { error: data.error ?? "Failed to load exits." };
      return { exits: data.exits ?? [], employees: data.employees ?? [] };
    } catch (err) {
      if ((err as { name?: string }).name === "AbortError") return null;
      return { error: "Network error while loading exits." };
    }
  }, []);

  const refresh = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await fetchData();
    if (result) {
      if (result.error) setError(result.error);
      else {
        setExits(result.exits ?? []);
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
        setExits(result.exits ?? []);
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
      const res = await fetch("/api/exits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeId: Number(form.employeeId),
          exitType: form.exitType,
          resignationDate: form.resignationDate,
          lastWorkingDay: form.lastWorkingDay,
          clearanceStatus: form.clearanceStatus,
          settlementAmount: Number(form.settlementAmount || 0),
          exitNotes: form.exitNotes || null,
          markEmployeeExited: form.markEmployeeExited,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFormError(data.error ?? "Failed to record exit.");
        return;
      }
      setDialogOpen(false);
      await refresh();
    } catch {
      setFormError("Network error while saving exit record.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleClearanceChange = async (id: number, clearanceStatus: ClearanceStatus) => {
    const res = await fetch(`/api/exits/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clearanceStatus }),
    });
    if (res.ok) {
      setExits((prev) =>
        prev.map((x) => (x.id === id ? { ...x, clearanceStatus } : x))
      );
    }
  };

  const handleDelete = async (id: number) => {
    const res = await fetch(`/api/exits/${id}`, { method: "DELETE" });
    if (res.ok) setExits((prev) => prev.filter((x) => x.id !== id));
  };

  const Icon = item.icon ?? LogOut;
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
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Employee Exit &amp; Offboarding</h1>
              <p className="text-sm text-muted-foreground">Manage resignations, clearance status, and final settlements.</p>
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
              Record Exit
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

      <section className="rounded-2xl border border-border bg-card p-5 shadow-xs">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Employee</TableHead>
              <TableHead>Exit Type</TableHead>
              <TableHead>Resignation</TableHead>
              <TableHead>Last Day</TableHead>
              <TableHead>Settlement</TableHead>
              <TableHead>Clearance</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">Loading exit records...</TableCell></TableRow>
            ) : exits.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">No employee exit records yet.</TableCell></TableRow>
            ) : (
              exits.map((ex) => (
                <TableRow key={ex.id}>
                  <TableCell>
                    <div className="font-medium">{ex.employeeName}</div>
                    <div className="font-mono text-[11px] text-muted-foreground">{ex.employeeCode}</div>
                  </TableCell>
                  <TableCell className="capitalize text-xs">{ex.exitType.replace("_", " ")}</TableCell>
                  <TableCell className="font-mono text-xs">{ex.resignationDate}</TableCell>
                  <TableCell className="font-mono text-xs">{ex.lastWorkingDay}</TableCell>
                  <TableCell className="font-mono text-xs">{ex.settlementAmount.toLocaleString()}</TableCell>
                  <TableCell>
                    <select
                      value={ex.clearanceStatus}
                      onChange={(e) => void handleClearanceChange(ex.id, e.target.value as ClearanceStatus)}
                      className={cn("rounded-full border px-2 py-0.5 text-xs font-medium capitalize outline-none cursor-pointer", CLEARANCE_STYLE[ex.clearanceStatus])}
                    >
                      <option value="pending">pending</option>
                      <option value="in_progress">in_progress</option>
                      <option value="completed">completed</option>
                    </select>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon-sm" onClick={() => void handleDelete(ex.id)} className="text-muted-foreground hover:text-destructive cursor-pointer"><Trash2 className="size-4" /></Button>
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
            <DialogTitle>Record Employee Exit</DialogTitle>
            <DialogDescription>Creates an offboarding record in <code className="font-mono">employee_exits</code>.</DialogDescription>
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
                <label className="text-xs font-medium">Exit Type</label>
                <select value={form.exitType} onChange={(e) => setForm((s) => ({ ...s, exitType: e.target.value as ExitType }))} className="h-8 w-full rounded-lg border border-input bg-background px-2 text-sm">
                  <option value="resignation">Resignation</option>
                  <option value="termination">Termination</option>
                  <option value="retirement">Retirement</option>
                  <option value="contract_end">Contract End</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium">Resignation Date</label>
                <Input required type="date" value={form.resignationDate} onChange={(e) => setForm((s) => ({ ...s, resignationDate: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Last Working Day</label>
                <Input required type="date" value={form.lastWorkingDay} onChange={(e) => setForm((s) => ({ ...s, lastWorkingDay: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium">Clearance Status</label>
                <select value={form.clearanceStatus} onChange={(e) => setForm((s) => ({ ...s, clearanceStatus: e.target.value as ClearanceStatus }))} className="h-8 w-full rounded-lg border border-input bg-background px-2 text-sm">
                  <option value="pending">Pending</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Final Settlement</label>
                <Input type="number" min={0} step="0.01" value={form.settlementAmount} onChange={(e) => setForm((s) => ({ ...s, settlementAmount: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">Notes</label>
              <Input placeholder="Optional exit notes" value={form.exitNotes} onChange={(e) => setForm((s) => ({ ...s, exitNotes: e.target.value }))} />
            </div>
            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input type="checkbox" checked={form.markEmployeeExited} onChange={(e) => setForm((s) => ({ ...s, markEmployeeExited: e.target.checked }))} className="size-4 accent-primary" />
              Also mark employee status as &quot;exited&quot;
            </label>
            {formError && <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">{formError}</div>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} className="cursor-pointer">Cancel</Button>
              <Button type="submit" disabled={submitting} className="cursor-pointer">{submitting ? "Saving..." : "Save Exit"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
