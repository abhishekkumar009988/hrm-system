"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, KeyRound, Save } from "lucide-react";
import { cn } from "cn";

import { CATEGORY_LABELS, getAccentStyles } from "@/lib/accent";
import type { PermissionMatrixEntry } from "@/types/modules";
import type { NavItem, NavTrailItem } from "@/types/navigation";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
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

interface RoleChoice {
  id: number;
  code: string;
  name: string;
}

interface ModuleChoice {
  key: string;
  label: string;
}

export function PermissionsView({ item, trail }: ViewProps) {
  const [roles, setRoles] = React.useState<RoleChoice[]>([]);
  const [modules, setModules] = React.useState<ModuleChoice[]>([]);
  const [selectedRoleId, setSelectedRoleId] = React.useState<number>(0);
  const [permissions, setPermissions] = React.useState<PermissionMatrixEntry[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [savedMsg, setSavedMsg] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const fetchMatrix = React.useCallback(async (roleId?: number, signal?: AbortSignal) => {
    try {
      const qs = roleId ? `?roleId=${roleId}` : "";
      const res = await fetch(`/api/permissions${qs}`, { cache: "no-store", signal });
      const data = (await res.json()) as {
        roles?: RoleChoice[];
        selectedRoleId?: number;
        modules?: ModuleChoice[];
        permissions?: PermissionMatrixEntry[];
        error?: string;
      };
      if (!res.ok) return { error: data.error ?? "Failed to load permissions." };
      return data;
    } catch (err) {
      if ((err as { name?: string }).name === "AbortError") return null;
      return { error: "Network error while loading permissions." };
    }
  }, []);

  React.useEffect(() => {
    const controller = new AbortController();
    void fetchMatrix(undefined, controller.signal).then((data) => {
      if (controller.signal.aborted || !data) return;
      if ("error" in data && data.error) {
        setError(data.error);
      } else {
        setRoles(data.roles ?? []);
        setModules(data.modules ?? []);
        setSelectedRoleId(data.selectedRoleId ?? 0);
        setPermissions(data.permissions ?? []);
      }
      setLoading(false);
    });
    return () => controller.abort();
  }, [fetchMatrix]);

  const handleSelectRole = async (roleId: number) => {
    setSelectedRoleId(roleId);
    setSavedMsg(null);
    setError(null);
    setLoading(true);
    const data = await fetchMatrix(roleId);
    if (data && !("error" in data && data.error)) {
      setPermissions(data.permissions ?? []);
    } else if (data && "error" in data) {
      setError(data.error ?? "Failed to load permissions.");
    }
    setLoading(false);
  };

  const toggleFlag = (
    moduleKey: string,
    field: "canRead" | "canWrite" | "canDelete"
  ) => {
    setSavedMsg(null);
    setPermissions((prev) =>
      prev.map((row) => {
        if (row.moduleKey !== moduleKey) return row;
        const nextVal = !row[field];
        return {
          ...row,
          [field]: nextVal,
          canRead:
            (field === "canWrite" || field === "canDelete") && nextVal
              ? true
              : field === "canRead"
                ? nextVal
                : row.canRead,
        };
      })
    );
  };

  const handleSave = async () => {
    if (!selectedRoleId) return;
    setSaving(true);
    setError(null);
    setSavedMsg(null);
    try {
      const res = await fetch("/api/permissions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roleId: selectedRoleId, permissions }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to save permissions.");
        return;
      }
      setSavedMsg("Permissions saved to database.");
    } catch {
      setError("Network error while saving permissions.");
    } finally {
      setSaving(false);
    }
  };

  const Icon = item.icon ?? KeyRound;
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
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Role Permissions Matrix</h1>
              <p className="text-sm text-muted-foreground">Configure module-level Read, Write, and Delete permissions per role.</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedRoleId || ""}
              onChange={(e) => void handleSelectRole(Number(e.target.value))}
              className="h-8 rounded-lg border border-input bg-background px-2.5 text-sm outline-none"
            >
              {roles.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
            <Button size="sm" onClick={() => void handleSave()} disabled={saving || loading || !selectedRoleId} className="cursor-pointer">
              <Save className="size-4" />
              {saving ? "Saving..." : "Save Permissions"}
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

      {savedMsg && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="size-4" />
          <span>{savedMsg}</span>
        </div>
      )}

      <section className="rounded-2xl border border-border bg-card p-5 shadow-xs">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Module</TableHead>
              <TableHead className="text-center">Read</TableHead>
              <TableHead className="text-center">Write</TableHead>
              <TableHead className="text-center">Delete</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={4} className="py-8 text-center text-muted-foreground">Loading permission matrix...</TableCell></TableRow>
            ) : (
              modules.map((mod) => {
                const entry = permissions.find((p) => p.moduleKey === mod.key) ?? {
                  moduleKey: mod.key,
                  canRead: false,
                  canWrite: false,
                  canDelete: false,
                };
                return (
                  <TableRow key={mod.key}>
                    <TableCell className="font-medium">{mod.label}</TableCell>
                    <TableCell className="text-center">
                      <input type="checkbox" checked={entry.canRead} onChange={() => toggleFlag(mod.key, "canRead")} className="size-4 accent-primary cursor-pointer" />
                    </TableCell>
                    <TableCell className="text-center">
                      <input type="checkbox" checked={entry.canWrite} onChange={() => toggleFlag(mod.key, "canWrite")} className="size-4 accent-primary cursor-pointer" />
                    </TableCell>
                    <TableCell className="text-center">
                      <input type="checkbox" checked={entry.canDelete} onChange={() => toggleFlag(mod.key, "canDelete")} className="size-4 accent-primary cursor-pointer" />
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
