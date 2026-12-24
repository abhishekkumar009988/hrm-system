"use client";

import * as React from "react";
import { AlertCircle, Plus, Printer, RefreshCw, Trash2, Wallet } from "lucide-react";
import { cn } from "cn";

import { CATEGORY_LABELS, getAccentStyles } from "@/lib/accent";
import type { PaySlipRecord, PayrollRunRecord, PayrollStatus } from "@/types/modules";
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
  defaultTab?: "runs" | "slips";
}

const RUN_STYLE: Record<PayrollStatus, string> = {
  draft: "border-border bg-muted text-muted-foreground",
  processed: "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  paid: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
};

export function PayrollView({ item, trail, defaultTab = "runs" }: ViewProps) {
  const [tab, setTab] = React.useState<"runs" | "slips">(defaultTab);
  const [runs, setRuns] = React.useState<PayrollRunRecord[]>([]);
  const [slips, setSlips] = React.useState<PaySlipRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [selectedSlip, setSelectedSlip] = React.useState<PaySlipRecord | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [form, setForm] = React.useState({
    periodLabel: "January 2027",
    payDate: new Date().toISOString().slice(0, 10),
    deductionRatePercent: "5",
  });

  const fetchData = React.useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await fetch("/api/payroll", { cache: "no-store", signal });
      const data = (await res.json()) as {
        runs?: PayrollRunRecord[];
        slips?: PaySlipRecord[];
        error?: string;
      };
      if (!res.ok) return { error: data.error ?? "Failed to load payroll." };
      return { runs: data.runs ?? [], slips: data.slips ?? [] };
    } catch (err) {
      if ((err as { name?: string }).name === "AbortError") return null;
      return { error: "Network error while loading payroll." };
    }
  }, []);

  const refresh = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await fetchData();
    if (result) {
      if (result.error) setError(result.error);
      else {
        setRuns(result.runs ?? []);
        setSlips(result.slips ?? []);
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
        setRuns(result.runs ?? []);
        setSlips(result.slips ?? []);
      }
      setLoading(false);
    });
    return () => controller.abort();
  }, [fetchData]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      const res = await fetch("/api/payroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          periodLabel: form.periodLabel,
          payDate: form.payDate,
          deductionRatePercent: Number(form.deductionRatePercent || 0),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFormError(data.error ?? "Failed to generate payroll.");
        return;
      }
      setDialogOpen(false);
      await refresh();
    } catch {
      setFormError("Network error while generating payroll.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (id: number, status: PayrollStatus) => {
    const res = await fetch(`/api/payroll/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setRuns((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
      setSlips((prev) =>
        prev.map((s) => (s.payrollRunId === id ? { ...s, runStatus: status } : s))
      );
    }
  };

  const handleDeleteRun = async (id: number) => {
    const res = await fetch(`/api/payroll/${id}`, { method: "DELETE" });
    if (res.ok) {
      setRuns((prev) => prev.filter((r) => r.id !== id));
      setSlips((prev) => prev.filter((s) => s.payrollRunId !== id));
    }
  };

  const Icon = item.icon ?? Wallet;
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
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Payroll Management</h1>
              <p className="text-sm text-muted-foreground">Generate monthly pay runs, update payout status, and print itemized pay slips.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={loading} className="cursor-pointer">
              <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
              Refresh
            </Button>
            <Button size="sm" onClick={() => { setFormError(null); setDialogOpen(true); }} className="cursor-pointer">
              <Plus className="size-4" />
              Generate Payroll Run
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

      <div className="flex items-center gap-2">
        <Button variant={tab === "runs" ? "default" : "outline"} size="sm" onClick={() => setTab("runs")} className="cursor-pointer">
          Pay List ({runs.length})
        </Button>
        <Button variant={tab === "slips" ? "default" : "outline"} size="sm" onClick={() => setTab("slips")} className="cursor-pointer">
          Pay Slips ({slips.length})
        </Button>
      </div>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-xs">
        {tab === "runs" ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Period</TableHead>
                <TableHead>Pay Date</TableHead>
                <TableHead>Slips</TableHead>
                <TableHead>Total Gross</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">Loading payroll runs...</TableCell></TableRow>
              ) : runs.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">No payroll runs yet.</TableCell></TableRow>
              ) : (
                runs.map((run) => (
                  <TableRow key={run.id}>
                    <TableCell className="font-medium">{run.periodLabel}</TableCell>
                    <TableCell className="font-mono text-xs">{run.payDate}</TableCell>
                    <TableCell><Badge variant="secondary">{run.slipCount}</Badge></TableCell>
                    <TableCell className="font-mono font-medium">{run.totalGross.toLocaleString()}</TableCell>
                    <TableCell>
                      <select
                        value={run.status}
                        onChange={(e) => void handleStatusChange(run.id, e.target.value as PayrollStatus)}
                        className={cn("rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize outline-none cursor-pointer", RUN_STYLE[run.status])}
                      >
                        <option value="draft">draft</option>
                        <option value="processed">processed</option>
                        <option value="paid">paid</option>
                      </select>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon-sm" onClick={() => void handleDeleteRun(run.id)} className="text-muted-foreground hover:text-destructive cursor-pointer"><Trash2 className="size-4" /></Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Period</TableHead>
                <TableHead>Employee</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Gross</TableHead>
                <TableHead>Deductions</TableHead>
                <TableHead>Net Pay</TableHead>
                <TableHead className="text-right">Slip</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">Loading pay slips...</TableCell></TableRow>
              ) : slips.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">No pay slips generated yet.</TableCell></TableRow>
              ) : (
                slips.map((slip) => (
                  <TableRow key={slip.id}>
                    <TableCell className="text-xs font-medium">{slip.periodLabel}</TableCell>
                    <TableCell>
                      <div className="font-medium">{slip.employeeName}</div>
                      <div className="font-mono text-[11px] text-muted-foreground">{slip.employeeCode}</div>
                    </TableCell>
                    <TableCell className="text-xs">{slip.departmentName ?? "—"}</TableCell>
                    <TableCell className="font-mono text-xs">{slip.grossSalary.toLocaleString()}</TableCell>
                    <TableCell className="font-mono text-xs text-rose-600">-{slip.deductions.toLocaleString()}</TableCell>
                    <TableCell className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-300">{slip.netSalary.toLocaleString()}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="xs" onClick={() => setSelectedSlip(slip)} className="cursor-pointer">
                        <Printer className="size-3.5" />
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </section>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Generate Monthly Payroll Run</DialogTitle>
            <DialogDescription>Automatically creates pay slips for all active/probation/on-leave employees.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleGenerate} className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-medium">Period Label</label>
              <Input required placeholder="January 2027" value={form.periodLabel} onChange={(e) => setForm((s) => ({ ...s, periodLabel: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium">Pay Date</label>
                <Input required type="date" value={form.payDate} onChange={(e) => setForm((s) => ({ ...s, payDate: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Deduction %</label>
                <Input required type="number" min={0} max={50} step="0.5" value={form.deductionRatePercent} onChange={(e) => setForm((s) => ({ ...s, deductionRatePercent: e.target.value }))} />
              </div>
            </div>
            {formError && <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">{formError}</div>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} className="cursor-pointer">Cancel</Button>
              <Button type="submit" disabled={submitting} className="cursor-pointer">{submitting ? "Generating..." : "Generate"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(selectedSlip)} onOpenChange={(open) => !open && setSelectedSlip(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Employee Pay Slip</DialogTitle>
            <DialogDescription>{selectedSlip?.periodLabel} &bull; Paid on {selectedSlip?.payDate}</DialogDescription>
          </DialogHeader>
          {selectedSlip && (
            <div className="space-y-3 rounded-xl border border-border bg-muted/25 p-4 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Employee</span><span className="font-semibold">{selectedSlip.employeeName}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Code</span><span className="font-mono">{selectedSlip.employeeCode}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Department</span><span>{selectedSlip.departmentName ?? "—"}</span></div>
              <div className="border-t border-border pt-2 flex justify-between"><span className="text-muted-foreground">Gross Salary</span><span className="font-mono">{selectedSlip.grossSalary.toLocaleString()}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Deductions</span><span className="font-mono text-rose-600">-{selectedSlip.deductions.toLocaleString()}</span></div>
              <div className="border-t border-border pt-2 flex justify-between text-base font-bold"><span>Net Pay</span><span className="font-mono text-emerald-700 dark:text-emerald-300">{selectedSlip.netSalary.toLocaleString()}</span></div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => window.print()} className="cursor-pointer">
              <Printer className="size-4" />
              Print Pay Slip
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
