"use client";

import * as React from "react";
import {
  AlertCircle,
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
  EmployeeLinkOption,
  RoleOption,
  SystemUserRecord,
} from "@/types/admin";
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

interface UsersManagementViewProps {
  item: NavItem;
  trail: NavTrailItem[];
  onNavigate: (id: string) => void;
}

const EMPTY_FORM = {
  username: "",
  email: "",
  roleId: "",
  employeeId: "",
  isActive: true,
};

export function UsersManagementView({
  item,
  trail,
  onNavigate,
}: UsersManagementViewProps) {
  const [users, setUsers] = React.useState<SystemUserRecord[]>([]);
  const [roles, setRoles] = React.useState<RoleOption[]>([]);
  const [employees, setEmployees] = React.useState<EmployeeLinkOption[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [roleFilter, setRoleFilter] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("");

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingUser, setEditingUser] = React.useState<SystemUserRecord | null>(
    null
  );
  const [submitting, setSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [formState, setFormState] = React.useState(EMPTY_FORM);

  const fetchUsersData = React.useCallback(
    async (signal?: AbortSignal) => {
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set("search", search.trim());
        if (roleFilter) params.set("roleId", roleFilter);
        if (statusFilter) params.set("status", statusFilter);

        const res = await fetch(`/api/users?${params.toString()}`, {
          cache: "no-store",
          signal,
        });
        const data = (await res.json()) as {
          users?: SystemUserRecord[];
          roles?: RoleOption[];
          employees?: EmployeeLinkOption[];
          error?: string;
        };

        if (!res.ok) {
          return { error: data.error ?? "Failed to load users from MySQL." };
        }
        return {
          users: data.users ?? [],
          roles: data.roles ?? [],
          employees: data.employees ?? [],
        };
      } catch (err) {
        if ((err as { name?: string }).name === "AbortError") {
          return null;
        }
        return { error: "Network error while fetching users." };
      }
    },
    [search, roleFilter, statusFilter]
  );

  const loadUsers = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await fetchUsersData();
    if (result) {
      if (result.error) {
        setError(result.error);
      } else {
        setUsers(result.users ?? []);
        setRoles(result.roles ?? []);
        setEmployees(result.employees ?? []);
      }
    }
    setLoading(false);
  }, [fetchUsersData]);

  React.useEffect(() => {
    const controller = new AbortController();
    void fetchUsersData(controller.signal).then((result) => {
      if (controller.signal.aborted || !result) return;
      if (result.error) {
        setError(result.error);
      } else {
        setError(null);
        setUsers(result.users ?? []);
        setRoles(result.roles ?? []);
        setEmployees(result.employees ?? []);
      }
      setLoading(false);
    });
    return () => controller.abort();
  }, [fetchUsersData]);

  const openCreateDialog = () => {
    setEditingUser(null);
    const defaultRoleId = roles.find((r) => r.isActive)?.id ?? roles[0]?.id;
    setFormState({
      ...EMPTY_FORM,
      roleId: defaultRoleId ? String(defaultRoleId) : "",
    });
    setFormError(null);
    setDialogOpen(true);
  };

  const openEditDialog = (user: SystemUserRecord) => {
    setEditingUser(user);
    setFormState({
      username: user.username,
      email: user.email,
      roleId: user.roleId ? String(user.roleId) : "",
      employeeId: user.employeeId ? String(user.employeeId) : "",
      isActive: user.isActive,
    });
    setFormError(null);
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);

    try {
      const endpoint = editingUser
        ? `/api/users/${editingUser.id}`
        : "/api/users";
      const method = editingUser ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: formState.username,
          email: formState.email,
          roleId: Number(formState.roleId),
          employeeId: formState.employeeId ? Number(formState.employeeId) : null,
          isActive: formState.isActive,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFormError(data.error ?? "Could not save user.");
        return;
      }

      setDialogOpen(false);
      setEditingUser(null);
      setFormState(EMPTY_FORM);
      await loadUsers();
    } catch {
      setFormError("Network error while saving user.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteUser = async (user: SystemUserRecord) => {
    setError(null);
    try {
      const res = await fetch(`/api/users/${user.id}`, { method: "DELETE" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to delete user.");
        return;
      }
      setUsers((prev) => prev.filter((item) => item.id !== user.id));
    } catch {
      setError("Network error while deleting user.");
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
                Users Management
              </h1>
              <p className="text-sm text-muted-foreground">
                Manage system user accounts, assign roles, and control access in{" "}
                <code className="font-mono">hrm_system.system_users</code>.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onNavigate("admin-roles")}
              className="cursor-pointer"
            >
              Manage Roles
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadUsers()}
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
              Add User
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
              placeholder="Search username, email, or employee..."
              value={search}
              onChange={(e) => {
                setLoading(true);
                setSearch(e.target.value);
              }}
              className="pl-8"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter users by role"
              value={roleFilter}
              onChange={(e) => {
                setLoading(true);
                setRoleFilter(e.target.value);
              }}
              className="h-8 rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <option value="">All Roles</option>
              {roles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter users by status"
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
            <Badge variant="outline">{users.length} users</Badge>
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Username</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Linked Employee</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="py-8 text-center text-muted-foreground"
                >
                  Loading users from MySQL...
                </TableCell>
              </TableRow>
            ) : users.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="py-8 text-center text-muted-foreground"
                >
                  No users found.
                </TableCell>
              </TableRow>
            ) : (
              users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-mono text-xs font-semibold text-foreground">
                    {user.username}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {user.email}
                  </TableCell>
                  <TableCell>
                    {user.employeeName ? (
                      <div>
                        <div className="text-sm font-medium text-foreground">
                          {user.employeeName}
                        </div>
                        <div className="font-mono text-[11px] text-muted-foreground">
                          {user.employeeCode}
                        </div>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{user.roleLabel}</Badge>
                  </TableCell>
                  <TableCell>
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium",
                        user.isActive
                          ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                          : "border-border bg-muted text-muted-foreground"
                      )}
                    >
                      {user.isActive ? "Active" : "Inactive"}
                    </span>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {user.createdAt}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Edit ${user.username}`}
                        onClick={() => openEditDialog(user)}
                        className="text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Delete ${user.username}`}
                        onClick={() => void handleDeleteUser(user)}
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
              {editingUser ? `Edit User: ${editingUser.username}` : "Create New User"}
            </DialogTitle>
            <DialogDescription>
              Saved directly to{" "}
              <code className="font-mono">hrm_system.system_users</code>.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Username
              </label>
              <Input
                required
                placeholder="e.g. sara.payroll"
                value={formState.username}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    username: e.target.value.toLowerCase(),
                  }))
                }
                className="font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Email
              </label>
              <Input
                required
                type="email"
                placeholder="sara.raza@nexahr.local"
                value={formState.email}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, email: e.target.value }))
                }
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">
                  Assigned Role
                </label>
                <select
                  required
                  value={formState.roleId}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, roleId: e.target.value }))
                  }
                  className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <option value="">Select role</option>
                  {roles.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">
                  Link Employee (optional)
                </label>
                <select
                  value={formState.employeeId}
                  onChange={(e) => {
                    const employeeId = e.target.value;
                    const linked = employees.find(
                      (emp) => String(emp.id) === employeeId
                    );
                    setFormState((prev) => ({
                      ...prev,
                      employeeId,
                      email: !editingUser && !prev.email && linked ? linked.email : prev.email,
                    }));
                  }}
                  className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <option value="">Not linked</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.fullName} ({emp.employeeCode})
                    </option>
                  ))}
                </select>
              </div>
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
              Account is active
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
                  : editingUser
                    ? "Save Changes"
                    : "Create User"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
