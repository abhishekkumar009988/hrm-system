"use client";

import * as React from "react";
import { AlertCircle, Award, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { cn } from "cn";

import { CATEGORY_LABELS, getAccentStyles } from "@/lib/accent";
import type { DesignationRecord } from "@/types/modules";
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

const EMPTY_FORM = { code: "", title: "", gradeLevel: "" };

export function DesignationsView({ item, trail }: ViewProps) {
  const [designations, setDesignations] = React.useState<DesignationRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<DesignationRecord | null>(null);
  const [form, setForm] = React.useState(EMPTY_FORM);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const fetchData = React.useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await fetch("/api/designations", { cache: "no-store", signal });
      const data = (await res.json()) as {
        designations?: DesignationRecord[];
        error?: string;
      };
      if (!res.ok) return { error: data.error ?? "Failed to load designations." };
      return { designations: data.designations ?? [] };
    } catch (err) {
      if ((err as { name?: string }).name === "AbortError") return null;
      return { error: "Network error while loading designations." };
    }
  }, []);

  const refresh = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await fetchData();
    if (result) {
      if (result.error) setError(result.error);
      else setDesignations(result.designations ?? []);
    }
    setLoading(false);
  }, [fetchData]);

  React.useEffect(() => {
    const controller = new AbortController();
    void fetchData(controller.signal).then((result) => {
      if (controller.signal.aborted || !result) return;
      if (result.error) setError(result.error);
      else setDesignations(result.designations ?? []);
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

  const openEdit = (des: DesignationRecord) => {
    setEditing(des);
    setForm({ code: des.code, title: des.title, gradeLevel: des.gradeLevel ?? "" });
    setFormError(null);
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      const res = await fetch(
        editing ? `/api/designations/${editing.id}` : "/api/designations",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        }
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFormError(data.error ?? "Could not save designation.");
        return;
      }
      setDialogOpen(false);
      await refresh();
    } catch {
      setFormError("Network error while saving designation.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    setError(null);
    const res = await fetch(`/api/designations/${id}`, { method: "DELETE" });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error ?? "Failed to delete designation.");
      return;
    }
    setDesignations((prev) => prev.filter((d) => d.id !== id));
  };

  const Icon = item.icon ?? Award;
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
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Designation Management</h1>
              <p className="text-sm text-muted-foreground">Maintain job titles, career bands, and grade levels.</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={loading} className="cursor-pointer">
              <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
              Refresh
            </Button>
            <Button size="sm" onClick={openCreate} className="cursor-pointer">
              <Plus className="size-4" />
              Add Designation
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
              <TableHead>Title</TableHead>
              <TableHead>Grade Level</TableHead>
              <TableHead>Employees</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">Loading designations...</TableCell></TableRow>
            ) : designations.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">No designations found.</TableCell></TableRow>
            ) : (
              designations.map((des) => (
                <TableRow key={des.id}>
                  <TableCell className="font-mono text-xs font-medium">{des.code}</TableCell>
                  <TableCell className="font-medium">{des.title}</TableCell>
                  <TableCell><Badge variant="outline">{des.gradeLevel ?? "—"}</Badge></TableCell>
                  <TableCell><Badge variant="secondary">{des.employeeCount}</Badge></TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button variant="ghost" size="icon-sm" onClick={() => openEdit(des)} className="cursor-pointer"><Pencil className="size-4" /></Button>
                      <Button variant="ghost" size="icon-sm" onClick={() => void handleDelete(des.id)} className="text-muted-foreground hover:text-destructive cursor-pointer"><Trash2 className="size-4" /></Button>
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
            <DialogTitle>{editing ? `Edit Designation: ${editing.title}` : "Add Designation"}</DialogTitle>
            <DialogDescription>Saved directly to <code className="font-mono">designations</code>.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-medium">Code</label>
                <Input required placeholder="SWE-JR" value={form.code} onChange={(e) => setForm((s) => ({ ...s, code: e.target.value.toUpperCase() }))} className="font-mono" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Grade Level</label>
                <Input placeholder="L3 / M1" value={form.gradeLevel} onChange={(e) => setForm((s) => ({ ...s, gradeLevel: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">Job Title</label>
              <Input required placeholder="Software Engineer" value={form.title} onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))} />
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
