"use client";

import * as React from "react";
import { AlertCircle, Building2, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { cn } from "cn";

import { CATEGORY_LABELS, getAccentStyles } from "@/lib/accent";
import type { DepartmentRecord } from "@/types/modules";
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

const EMPTY_FORM = { code: "", name: "", costCenter: "", leadName: "" };

export function DepartmentsView({ item, trail }: ViewProps) {
  const [departments, setDepartments] = React.useState<DepartmentRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<DepartmentRecord | null>(null);
  const [form, setForm] = React.useState(EMPTY_FORM);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const fetchData = React.useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await fetch("/api/departments", { cache: "no-store", signal });
      const data = (await res.json()) as {
        departments?: DepartmentRecord[];
        error?: string;
      };
      if (!res.ok) return { error: data.error ?? "Failed to load departments." };
      return { departments: data.departments ?? [] };
    } catch (err) {
      if ((err as { name?: string }).name === "AbortError") return null;
      return { error: "Network error while loading departments." };
    }
  }, []);

  const refresh = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await fetchData();
    if (result) {
      if (result.error) setError(result.error);
      else setDepartments(result.departments ?? []);
    }
    setLoading(false);
  }, [fetchData]);

  React.useEffect(() => {
    const controller = new AbortController();
    void fetchData(controller.signal).then((result) => {
      if (controller.signal.aborted || !result) return;
      if (result.error) setError(result.error);
      else setDepartments(result.departments ?? []);
      setLoading(false);
    });
    return () => controller.abort();
  }, [fetchData]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setDialogOpen(true);
  };

  const openEdit = (dept: DepartmentRecord) => {
    setEditing(dept);
    setForm({
      code: dept.code,
      name: dept.name,
      costCenter: dept.costCenter ?? "",
      leadName: dept.leadName ?? "",
    });
    setFormError(null);
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      const res = await fetch(
        editing ? `/api/departments/${editing.id}` : "/api/departments",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        }
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFormError(data.error ?? "Could not save department.");
        return;
      }
      setDialogOpen(false);
      await refresh();
    } catch {
      setFormError("Network error while saving department.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    setError(null);
    const res = await fetch(`/api/departments/${id}`, { method: "DELETE" });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error ?? "Failed to delete department.");
      return;
    }
    setDepartments((prev) => prev.filter((d) => d.id !== id));
  };

  const Icon = item.icon ?? Building2;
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
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Department Management</h1>
              <p className="text-sm text-muted-foreground">Manage company departments, cost centers, and team leads.</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={loading} className="cursor-pointer">
              <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
              Refresh
            </Button>
            <Button size="sm" onClick={openCreate} className="cursor-pointer">
              <Plus className="size-4" />
              Add Department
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
              <TableHead>Code</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Cost Center</TableHead>
              <TableHead>Lead</TableHead>
              <TableHead>Employees</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">Loading departments...</TableCell></TableRow>
            ) : departments.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">No departments found.</TableCell></TableRow>
            ) : (
              departments.map((dept) => (
                <TableRow key={dept.id}>
                  <TableCell className="font-mono text-xs font-medium">{dept.code}</TableCell>
                  <TableCell className="font-medium">{dept.name}</TableCell>
                  <TableCell className="font-mono text-xs">{dept.costCenter ?? "—"}</TableCell>
                  <TableCell>{dept.leadName ?? "—"}</TableCell>
                  <TableCell><Badge variant="secondary">{dept.employeeCount}</Badge></TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button variant="ghost" size="icon-sm" onClick={() => openEdit(dept)} className="cursor-pointer"><Pencil className="size-4" /></Button>
                      <Button variant="ghost" size="icon-sm" onClick={() => void handleDelete(dept.id)} className="text-muted-foreground hover:text-destructive cursor-pointer"><Trash2 className="size-4" /></Button>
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
            <DialogTitle>{editing ? `Edit Department: ${editing.name}` : "Add Department"}</DialogTitle>
            <DialogDescription>Saved directly to <code className="font-mono">departments</code>.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-medium">Code</label>
                <Input required placeholder="ENG" value={form.code} onChange={(e) => setForm((s) => ({ ...s, code: e.target.value.toUpperCase() }))} className="font-mono" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Cost Center</label>
                <Input placeholder="CC-500" value={form.costCenter} onChange={(e) => setForm((s) => ({ ...s, costCenter: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">Department Name</label>
              <Input required placeholder="Marketing" value={form.name} onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">Department Lead</label>
              <Input placeholder="Lead full name" value={form.leadName} onChange={(e) => setForm((s) => ({ ...s, leadName: e.target.value }))} />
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
