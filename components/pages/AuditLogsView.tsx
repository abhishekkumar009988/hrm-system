"use client";

import * as React from "react";
import { AlertCircle, History, RefreshCw, Search } from "lucide-react";
import { cn } from "cn";

import { CATEGORY_LABELS, getAccentStyles } from "@/lib/accent";
import type { AuditLogRecord } from "@/types/modules";
import type { NavItem, NavTrailItem } from "@/types/navigation";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

export function AuditLogsView({ item, trail }: ViewProps) {
  const [logs, setLogs] = React.useState<AuditLogRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [entityType, setEntityType] = React.useState("");

  const fetchLogs = React.useCallback(
    async (signal?: AbortSignal) => {
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set("search", search.trim());
        if (entityType) params.set("entityType", entityType);
        const res = await fetch(`/api/audit-logs?${params.toString()}`, {
          cache: "no-store",
          signal,
        });
        const data = (await res.json()) as {
          logs?: AuditLogRecord[];
          error?: string;
        };
        if (!res.ok) return { error: data.error ?? "Failed to load audit logs." };
        return { logs: data.logs ?? [] };
      } catch (err) {
        if ((err as { name?: string }).name === "AbortError") return null;
        return { error: "Network error while loading audit logs." };
      }
    },
    [search, entityType]
  );

  const refresh = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await fetchLogs();
    if (result) {
      if (result.error) setError(result.error);
      else setLogs(result.logs ?? []);
    }
    setLoading(false);
  }, [fetchLogs]);

  React.useEffect(() => {
    const controller = new AbortController();
    void fetchLogs(controller.signal).then((result) => {
      if (controller.signal.aborted || !result) return;
      if (result.error) setError(result.error);
      else {
        setError(null);
        setLogs(result.logs ?? []);
      }
      setLoading(false);
    });
    return () => controller.abort();
  }, [fetchLogs]);

  const Icon = item.icon ?? History;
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
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Audit Logs</h1>
              <p className="text-sm text-muted-foreground">Chronological history of HRM and administration changes.</p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={loading} className="cursor-pointer">
            <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
            Refresh
          </Button>
        </div>
      </section>

      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <section className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search actor, action, or summary..."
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
              value={entityType}
              onChange={(e) => {
                setLoading(true);
                setEntityType(e.target.value);
              }}
              className="h-8 rounded-lg border border-input bg-background px-2.5 text-sm outline-none"
            >
              <option value="">All Modules</option>
              <option value="department">Department</option>
              <option value="designation">Designation</option>
              <option value="attendance">Attendance</option>
              <option value="leave_request">Leave Request</option>
              <option value="payroll_run">Payroll Run</option>
              <option value="employee_document">Document</option>
              <option value="employee_exit">Employee Exit</option>
              <option value="role_permissions">Permissions</option>
              <option value="notification">Notification</option>
            </select>
            <Badge variant="outline">{logs.length} events</Badge>
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Timestamp</TableHead>
              <TableHead>Actor</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Module</TableHead>
              <TableHead>Summary</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">Loading audit logs...</TableCell></TableRow>
            ) : logs.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">No audit events found.</TableCell></TableRow>
            ) : (
              logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="font-mono text-xs text-muted-foreground whitespace-nowrap">{log.createdAt}</TableCell>
                  <TableCell className="text-xs font-medium">{log.actorName}</TableCell>
                  <TableCell><Badge variant="secondary" className="font-mono text-[10px]">{log.action}</Badge></TableCell>
                  <TableCell className="font-mono text-xs">{log.entityType}</TableCell>
                  <TableCell className="text-xs">{log.summary}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </section>
    </div>
  );
}
