"use client";

import * as React from "react";
import { AlertCircle, FileCheck2, Plus, RefreshCw, Trash2 } from "lucide-react";
import { cn } from "cn";

import { CATEGORY_LABELS, getAccentStyles } from "@/lib/accent";
import type { DocumentStatus, EmployeeDocumentRecord } from "@/types/modules";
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

const DOC_STATUS_STYLE: Record<DocumentStatus, string> = {
  valid: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  expiring_soon: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  expired: "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300",
};

export function DocumentsView({ item, trail }: ViewProps) {
  const [documents, setDocuments] = React.useState<EmployeeDocumentRecord[]>([]);
  const [employees, setEmployees] = React.useState<EmpOption[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [form, setForm] = React.useState({
    employeeId: "",
    docType: "contract",
    title: "",
    fileRef: "",
    expiryDate: "",
    status: "valid" as DocumentStatus,
    notes: "",
  });

  const fetchData = React.useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await fetch("/api/documents", { cache: "no-store", signal });
      const data = (await res.json()) as {
        documents?: EmployeeDocumentRecord[];
        employees?: EmpOption[];
        error?: string;
      };
      if (!res.ok) return { error: data.error ?? "Failed to load documents." };
      return { documents: data.documents ?? [], employees: data.employees ?? [] };
    } catch (err) {
      if ((err as { name?: string }).name === "AbortError") return null;
      return { error: "Network error while loading documents." };
    }
  }, []);

  const refresh = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await fetchData();
    if (result) {
      if (result.error) setError(result.error);
      else {
        setDocuments(result.documents ?? []);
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
        setDocuments(result.documents ?? []);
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
      const res = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeId: Number(form.employeeId),
          docType: form.docType,
          title: form.title,
          fileRef: form.fileRef || null,
          expiryDate: form.expiryDate || null,
          status: form.status,
          notes: form.notes || null,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFormError(data.error ?? "Could not add document.");
        return;
      }
      setDialogOpen(false);
      await refresh();
    } catch {
      setFormError("Network error while saving document.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    const res = await fetch(`/api/documents/${id}`, { method: "DELETE" });
    if (res.ok) setDocuments((prev) => prev.filter((d) => d.id !== id));
  };

  const Icon = item.icon ?? FileCheck2;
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
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Employee Documents</h1>
              <p className="text-sm text-muted-foreground">Track contracts, ID proofs, offer letters, and expiry dates.</p>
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
                  title: "",
                  fileRef: "",
                }));
                setDialogOpen(true);
              }}
              className="cursor-pointer"
            >
              <Plus className="size-4" />
              Add Document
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
              <TableHead>Type</TableHead>
              <TableHead>Document Title</TableHead>
              <TableHead>File Ref</TableHead>
              <TableHead>Expiry Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">Loading documents...</TableCell></TableRow>
            ) : documents.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">No documents recorded.</TableCell></TableRow>
            ) : (
              documents.map((doc) => (
                <TableRow key={doc.id}>
                  <TableCell>
                    <div className="font-medium">{doc.employeeName}</div>
                    <div className="font-mono text-[11px] text-muted-foreground">{doc.employeeCode}</div>
                  </TableCell>
                  <TableCell className="capitalize text-xs">{doc.docType.replace("_", " ")}</TableCell>
                  <TableCell className="font-medium">{doc.title}</TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">{doc.fileRef ?? "—"}</TableCell>
                  <TableCell className="font-mono text-xs">{doc.expiryDate ?? "No expiry"}</TableCell>
                  <TableCell>
                    <span className={cn("inline-flex rounded-full border px-2 py-0.5 text-xs font-medium capitalize", DOC_STATUS_STYLE[doc.status])}>
                      {doc.status.replace("_", " ")}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon-sm" onClick={() => void handleDelete(doc.id)} className="text-muted-foreground hover:text-destructive cursor-pointer"><Trash2 className="size-4" /></Button>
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
            <DialogTitle>Add Document Record</DialogTitle>
            <DialogDescription>Saved directly to <code className="font-mono">employee_documents</code>.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium">Employee</label>
                <select required value={form.employeeId} onChange={(e) => setForm((s) => ({ ...s, employeeId: e.target.value }))} className="h-8 w-full rounded-lg border border-input bg-background px-2 text-sm">
                  <option value="">Select</option>
                  {employees.map((e) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Type</label>
                <select value={form.docType} onChange={(e) => setForm((s) => ({ ...s, docType: e.target.value }))} className="h-8 w-full rounded-lg border border-input bg-background px-2 text-sm">
                  <option value="contract">Contract</option>
                  <option value="offer_letter">Offer Letter</option>
                  <option value="id_proof">ID Proof</option>
                  <option value="certificate">Certificate</option>
                  <option value="policy">Policy</option>
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">Document Title</label>
              <Input required placeholder="Signed NDA Agreement" value={form.title} onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">File Path / URL</label>
              <Input placeholder="docs/nda-2026.pdf" value={form.fileRef} onChange={(e) => setForm((s) => ({ ...s, fileRef: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium">Expiry Date</label>
                <Input type="date" value={form.expiryDate} onChange={(e) => setForm((s) => ({ ...s, expiryDate: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Status</label>
                <select value={form.status} onChange={(e) => setForm((s) => ({ ...s, status: e.target.value as DocumentStatus }))} className="h-8 w-full rounded-lg border border-input bg-background px-2 text-sm">
                  <option value="valid">Valid</option>
                  <option value="expiring_soon">Expiring Soon</option>
                  <option value="expired">Expired</option>
                </select>
              </div>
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
