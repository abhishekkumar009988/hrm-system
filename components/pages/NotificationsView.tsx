"use client";

import * as React from "react";
import { AlertCircle, Bell, CheckCheck, Plus, RefreshCw } from "lucide-react";
import { cn } from "cn";

import { CATEGORY_LABELS, getAccentStyles } from "@/lib/accent";
import type { NotificationRecord, NotificationSeverity } from "@/types/modules";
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

interface ViewProps {
  item: NavItem;
  trail: NavTrailItem[];
  onNavigate: (id: string) => void;
}

const SEV_STYLE: Record<NotificationSeverity, string> = {
  info: "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  success: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  warning: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  danger: "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300",
};

export function NotificationsView({ item, trail, onNavigate }: ViewProps) {
  const [notifications, setNotifications] = React.useState<NotificationRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [form, setForm] = React.useState({
    title: "",
    message: "",
    severity: "info" as NotificationSeverity,
  });

  const fetchData = React.useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store", signal });
      const data = (await res.json()) as {
        notifications?: NotificationRecord[];
        error?: string;
      };
      if (!res.ok) return { error: data.error ?? "Failed to load notifications." };
      return { notifications: data.notifications ?? [] };
    } catch (err) {
      if ((err as { name?: string }).name === "AbortError") return null;
      return { error: "Network error while loading notifications." };
    }
  }, []);

  const refresh = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await fetchData();
    if (result) {
      if (result.error) setError(result.error);
      else setNotifications(result.notifications ?? []);
    }
    setLoading(false);
  }, [fetchData]);

  React.useEffect(() => {
    const controller = new AbortController();
    void fetchData(controller.signal).then((result) => {
      if (controller.signal.aborted || !result) return;
      if (result.error) setError(result.error);
      else setNotifications(result.notifications ?? []);
      setLoading(false);
    });
    return () => controller.abort();
  }, [fetchData]);

  const handleMarkRead = async (id?: number) => {
    const body = id ? { id } : { markAllRead: true };
    const res = await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      setNotifications((prev) =>
        prev.map((n) => (!id || n.id === id ? { ...n, isRead: true } : n))
      );
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setDialogOpen(false);
      setForm({ title: "", message: "", severity: "info" });
      await refresh();
    }
  };

  const Icon = item.icon ?? Bell;
  const accent = getAccentStyles(item.accent);
  const unreadCount = notifications.filter((n) => !n.isRead).length;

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
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Notifications</h1>
              <p className="text-sm text-muted-foreground">Live system alerts for leaves, payroll runs, and offboarding events.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={loading} className="cursor-pointer">
              <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
              Refresh
            </Button>
            {unreadCount > 0 && (
              <Button variant="outline" size="sm" onClick={() => void handleMarkRead()} className="cursor-pointer">
                <CheckCheck className="size-4" />
                Mark All Read ({unreadCount})
              </Button>
            )}
            <Button size="sm" onClick={() => setDialogOpen(true)} className="cursor-pointer">
              <Plus className="size-4" />
              New Alert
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

      <section className="space-y-3">
        {loading ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">Loading notifications...</div>
        ) : notifications.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">No notifications yet.</div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              className={cn(
                "flex flex-col justify-between gap-3 rounded-2xl border bg-card p-4 shadow-xs sm:flex-row sm:items-center",
                n.isRead ? "border-border opacity-75" : "border-primary/40"
              )}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={cn("inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase", SEV_STYLE[n.severity])}>
                    {n.severity}
                  </span>
                  <span className="font-semibold text-foreground">{n.title}</span>
                  {!n.isRead && <Badge>New</Badge>}
                </div>
                <p className="text-sm text-muted-foreground">{n.message}</p>
                <span className="font-mono text-[11px] text-muted-foreground">{n.createdAt}</span>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {n.targetNavId && (
                  <Button variant="outline" size="xs" onClick={() => onNavigate(n.targetNavId!)} className="cursor-pointer">
                    Open
                  </Button>
                )}
                {!n.isRead && (
                  <Button variant="ghost" size="xs" onClick={() => void handleMarkRead(n.id)} className="cursor-pointer">
                    Mark Read
                  </Button>
                )}
              </div>
            </div>
          ))
        )}
      </section>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create System Alert</DialogTitle>
            <DialogDescription>Saved directly to <code className="font-mono">notifications</code>.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-medium">Title</label>
              <Input required value={form.title} onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">Message</label>
              <Input required value={form.message} onChange={(e) => setForm((s) => ({ ...s, message: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">Severity</label>
              <select value={form.severity} onChange={(e) => setForm((s) => ({ ...s, severity: e.target.value as NotificationSeverity }))} className="h-8 w-full rounded-lg border border-input bg-background px-2 text-sm">
                <option value="info">Info</option>
                <option value="success">Success</option>
                <option value="warning">Warning</option>
                <option value="danger">Danger</option>
              </select>
            </div>
            <DialogFooter>
              <Button type="submit" className="cursor-pointer">Create Alert</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
