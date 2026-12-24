"use client";

import * as React from "react";
import {
  AlertCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserCog,
} from "lucide-react";
import { cn } from "cn";

import { CATEGORY_LABELS, getAccentStyles } from "@/lib/accent";
import type { RoleRecord } from "@/types/admin";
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

interface RolesManagementViewProps {
  item: NavItem;
  trail: NavTrailItem[];
  onNavigate: (id: string) => void;
}

const EMPTY_FORM = {
  code: "",
  name: "",
  description: "",
  isActive: true,
};

export function RolesManagementView({
  item,
  trail,
  onNavigate,
}: RolesManagementViewProps) {
  const [roles, setRoles] = React.useState<RoleRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("");

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingRole, setEditingRole] = React.useState<RoleRecord | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [formState, setFormState] = React.useState(EMPTY_FORM);

  const fetchRolesData = React.useCallback(
    async (signal?: AbortSignal) => {
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set("search", search.trim());
        if (statusFilter) params.set("status", statusFilter);

        const res = await fetch(`/api/roles?${params.toString()}`, {
          cache: "no-store",
          signal,
        });
        const data = (await res.json()) as {
          roles?: RoleRecord[];
          error?: string;
        };

        if (!res.ok) {
          return { error: data.error ?? "Failed to load roles from MySQL." };
        }
        return { roles: data.roles ?? [] };
      } catch (err) {
        if ((err as { name?: string }).name === "AbortError") {
          return null;
        }
        return { error: "Network error while fetching roles." };
      }
    },
    [search, statusFilter]
  );

  const loadRoles = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await fetchRolesData();
    if (result) {
      if (result.error) {
        setError(result.error);
      } else {
        setRoles(result.roles ?? []);
      }
    }
    setLoading(false);
  }, [fetchRolesData]);

  React.useEffect(() => {
    const controller = new AbortController();
    void fetchRolesData(controller.signal).then((result) => {
      if (controller.signal.aborted || !result) return;
      if (result.error) {
        setError(result.error);
      } else {
        setError(null);
        setRoles(result.roles ?? []);
      }
      setLoading(false);
    });
    return () => controller.abort();
  }, [fetchRolesData]);

  const openCreateDialog = () => {
    setEditingRole(null);
    setFormState(EMPTY_FORM);
    setFormError(null);
    setDialogOpen(true);
  };

  const openEditDialog = (role: RoleRecord) => {
    setEditingRole(role);
    setFormState({
      code: role.code,
      name: role.name,
      description: role.description ?? "",
      isActive: role.isActive,
    });
    setFormError(null);
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);

    try {
      const endpoint = editingRole
        ? `/api/roles/${editingRole.id}`
        : "/api/roles";
      const method = editingRole ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: formState.code,
          name: formState.name,
          description: formState.description.trim() || null,
          isActive: formState.isActive,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFormError(data.error ?? "Could not save role.");
        return;
      }

      setDialogOpen(false);
      setEditingRole(null);
      setFormState(EMPTY_FORM);
      await loadRoles();
    } catch {
      setFormError("Network error while saving role.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteRole = async (role: RoleRecord) => {
    setError(null);
    try {
      const res = await fetch(`/api/roles/${role.id}`, { method: "DELETE" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to delete role.");
        return;
      }
      setRoles((prev) => prev.filter((item) => item.id !== role.id));
    } catch {
      setError("Network error while deleting role.");
    }
  };

  const Icon = item.icon ?? UserCog;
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
                Roles Management
              </h1>
              <p className="text-sm text-muted-foreground">
                Create, edit, and manage organizational roles stored in MySQL table{" "}
                <code className="font-mono">hrm_system.roles</code>.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onNavigate("admin-users")}
              className="cursor-pointer"
            >
              Manage Users
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadRoles()}
              disabled={loading}
              className="cursor-pointer"
            >
              <RefreshCw
                className={cn("size-3.5", loading && "animate-spin")}
              />
              Refresh
            </Button>
            <Button size="sm" onClick={openCreateDialog} className="cursor-pointer">
              <Plus className="size-4" />
              Add Role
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
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search role name or code..."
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
              aria-label="Filter roles by status"
              value={statusFilter}
              onChange={(e) => {
                setLoading(true);
                setStatusFilter(e.target.value);
              }}
              className="h-8 rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            <Badge variant="outline">{roles.length} roles</Badge>
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Role Name</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Users</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="py-8 text-center text-muted-foreground"
                >
                  Loading roles from MySQL...
                </TableCell>
              </TableRow>
            ) : roles.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="py-8 text-center text-muted-foreground"
                >
                  No roles found.
                </TableCell>
              </TableRow>
            ) : (
              roles.map((role) => (
                <TableRow key={role.id}>
                  <TableCell className="font-mono text-xs font-medium">
                    {role.code}
                  </TableCell>
                  <TableCell className="font-medium text-foreground">
                    {role.name}
                  </TableCell>
                  <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                    {role.description ?? "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{role.userCount}</Badge>
                  </TableCell>
                  <TableCell>
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium",
                        role.isActive
                          ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                          : "border-border bg-muted text-muted-foreground"
                      )}
                    >
                      {role.isActive ? "Active" : "Inactive"}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Edit ${role.name}`}
                        onClick={() => openEditDialog(role)}
                        className="text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Delete ${role.name}`}
                        onClick={() => void handleDeleteRole(role)}
                        className="text-muted-foreground hover:text-destructive cursor-pointer"
                      >
                        <Trash2 className="size-4" />
                      </Button>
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
            <DialogTitle>
              {editingRole ? `Edit Role: ${editingRole.name}` : "Create New Role"}
            </DialogTitle>
            <DialogDescription>
              Saved directly to <code className="font-mono">hrm_system.roles</code>.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Role Name
              </label>
              <Input
                required
                placeholder="e.g. Recruiter"
                value={formState.name}
                onChange={(e) => {
                  const name = e.target.value;
                  setFormState((prev) => ({
                    ...prev,
                    name,
                    code:
                      !editingRole && !prev.code
                        ? name
                            .toLowerCase()
                            .trim()
                            .replace(/[^a-z0-9]+/g, "_")
                            .replace(/^_|_$/g, "")
                        : prev.code,
                  }));
                }}
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Role Code
              </label>
              <Input
                required
                placeholder="e.g. recruiter"
                value={formState.code}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    code: e.target.value.toLowerCase(),
                  }))
                }
                className="font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Description
              </label>
              <textarea
                rows={3}
                placeholder="Briefly describe what this role can access..."
                value={formState.description}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={formState.isActive}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, isActive: e.target.checked }))
                }
                className="size-4 rounded border-input accent-primary"
              />
              Role is active and available for assignment
            </label>

            {formError && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {formError}
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                className="cursor-pointer"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting} className="cursor-pointer">
                {submitting
                  ? "Saving..."
                  : editingRole
                    ? "Save Changes"
                    : "Create Role"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
