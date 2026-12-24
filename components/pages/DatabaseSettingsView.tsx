"use client";

import * as React from "react";
import {
  AlertCircle,
  CheckCircle2,
  Database,
  RefreshCw,
  Server,
  Table2,
} from "lucide-react";
import { cn } from "cn";

import { CATEGORY_LABELS, getAccentStyles } from "@/lib/accent";
import type { DbHealthResponse } from "@/types/hrm";
import type { NavItem, NavTrailItem } from "@/types/navigation";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface DatabaseSettingsViewProps {
  item: NavItem;
  trail: NavTrailItem[];
  onNavigate: (id: string) => void;
}

export function DatabaseSettingsView({
  item,
  trail,
  onNavigate,
}: DatabaseSettingsViewProps) {
  const [health, setHealth] = React.useState<DbHealthResponse | null>(null);
  const [loading, setLoading] = React.useState(true);

  const loadHealthData = React.useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await fetch("/api/health", { cache: "no-store", signal });
      return (await res.json()) as DbHealthResponse;
    } catch (err) {
      if ((err as { name?: string }).name === "AbortError") {
        return null;
      }
      return {
        connected: false,
        config: {
          host: "127.0.0.1",
          port: 3306,
          user: "root",
          database: "hrm_system",
          passwordConfigured: false,
        },
        latencyMs: 0,
        error: "Unable to reach /api/health endpoint.",
      } satisfies DbHealthResponse;
    }
  }, []);

  const handleRefresh = React.useCallback(async () => {
    setLoading(true);
    const data = await loadHealthData();
    if (data) setHealth(data);
    setLoading(false);
  }, [loadHealthData]);

  React.useEffect(() => {
    const controller = new AbortController();
    void loadHealthData(controller.signal).then((data) => {
      if (controller.signal.aborted || !data) return;
      setHealth(data);
      setLoading(false);
    });
    return () => controller.abort();
  }, [loadHealthData]);

  const Icon = item.icon ?? Database;
  const accent = getAccentStyles(item.accent);
  const categoryLabel = CATEGORY_LABELS[item.category];
  const connected = Boolean(health?.connected);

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
                MySQL &amp; Workbench Connection
              </h1>
              <p className="text-sm text-muted-foreground">
                Live status of your Next.js MySQL connection pool and schema tables shared with MySQL Workbench.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void handleRefresh()}
              disabled={loading}
              className="cursor-pointer"
            >
              <RefreshCw
                className={cn("size-3.5", loading && "animate-spin")}
              />
              Test Connection
            </Button>
            <Button
              size="sm"
              onClick={() => onNavigate("hrm-employee-management")}
              className="cursor-pointer"
            >
              Open Employee Records
            </Button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <Server className="size-4 text-primary" />
                Connection Status
              </span>
              {loading ? (
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                  Checking...
                </span>
              ) : connected ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="size-3.5" />
                  Connected ({health?.latencyMs ?? 0} ms)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full border border-destructive/30 bg-destructive/10 px-2.5 py-0.5 text-xs font-semibold text-destructive">
                  <AlertCircle className="size-3.5" />
                  Disconnected
                </span>
              )}
            </CardTitle>
            <CardDescription>
              Use these exact host, port, and schema values when creating a connection in MySQL Workbench.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg border border-border/70 bg-muted/35 p-3">
                <div className="text-[11px] font-semibold uppercase text-muted-foreground">
                  Hostname
                </div>
                <div className="mt-1 font-mono font-semibold text-foreground">
                  {health?.config.host ?? "127.0.0.1"}
                </div>
              </div>
              <div className="rounded-lg border border-border/70 bg-muted/35 p-3">
                <div className="text-[11px] font-semibold uppercase text-muted-foreground">
                  Port
                </div>
                <div className="mt-1 font-mono font-semibold text-foreground">
                  {health?.config.port ?? 3306}
                </div>
              </div>
              <div className="rounded-lg border border-border/70 bg-muted/35 p-3">
                <div className="text-[11px] font-semibold uppercase text-muted-foreground">
                  Username
                </div>
                <div className="mt-1 font-mono font-semibold text-foreground">
                  {health?.config.user ?? "root"}
                </div>
              </div>
              <div className="rounded-lg border border-border/70 bg-muted/35 p-3">
                <div className="text-[11px] font-semibold uppercase text-muted-foreground">
                  Default Schema
                </div>
                <div className="mt-1 font-mono font-semibold text-foreground">
                  {health?.activeDatabase ?? health?.config.database ?? "hrm_system"}
                </div>
              </div>
            </div>

            {health?.serverVersion && (
              <div className="rounded-lg border border-border/70 bg-muted/25 px-3 py-2 text-xs text-muted-foreground">
                MySQL Server Version:{" "}
                <span className="font-mono font-medium text-foreground">
                  {health.serverVersion}
                </span>
              </div>
            )}

            {!connected && health?.error && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs text-destructive">
                <span className="font-semibold">
                  {health.code ?? "Error"}:
                </span>{" "}
                {health.error}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Table2 className="size-4 text-primary" />
              Database Tables ({health?.tables?.length ?? 0})
            </CardTitle>
            <CardDescription>
              Tables created from <code className="font-mono">database/schema.sql</code> in schema{" "}
              <code className="font-mono">{health?.config.database ?? "hrm_system"}</code>.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {health?.tables && health.tables.length > 0 ? (
              <div className="divide-y divide-border/70 rounded-lg border border-border/70">
                {health.tables.map((tbl) => (
                  <div
                    key={tbl.name}
                    className="flex items-center justify-between px-3 py-2 text-sm"
                  >
                    <span className="font-mono text-xs font-medium text-foreground">
                      {tbl.name}
                    </span>
                    <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                      ~{tbl.rows} rows
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-border p-4 text-xs text-muted-foreground">
                No tables detected yet. Run{" "}
                <code className="font-mono">database/schema.sql</code> in MySQL Workbench or verify your MySQL service is running.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
