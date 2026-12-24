"use client";

import * as React from "react";
import {
  AlertCircle,
  Bell,
  Building2,
  CalendarCheck,
  CalendarClock,
  RefreshCw,
  Users,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "cn";

import { CATEGORY_LABELS, getAccentStyles } from "@/lib/accent";
import type { DashboardData } from "@/types/modules";
import type { NavItem, NavTrailItem } from "@/types/navigation";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface DomainPageProps {
  item: NavItem;
  trail: NavTrailItem[];
  siblings: NavItem[];
  onNavigate: (id: string) => void;
}

export function DashboardPage({ item, trail, onNavigate }: DomainPageProps) {
  const [data, setData] = React.useState<DashboardData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const fetchDashboard = React.useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store", signal });
      const json = (await res.json()) as DashboardData & { error?: string };
      if (!res.ok) {
        return { error: json.error ?? "Failed to load dashboard metrics." };
      }
      return { data: json };
    } catch (err) {
      if ((err as { name?: string }).name === "AbortError") return null;
      return { error: "Network error while loading dashboard." };
    }
  }, []);

  const handleRefresh = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await fetchDashboard();
    if (result) {
      if (result.error) setError(result.error);
      else if (result.data) setData(result.data);
    }
    setLoading(false);
  }, [fetchDashboard]);

  React.useEffect(() => {
    const controller = new AbortController();
    void fetchDashboard(controller.signal).then((result) => {
      if (controller.signal.aborted || !result) return;
      if (result.error) setError(result.error);
      else if (result.data) setData(result.data);
      setLoading(false);
    });
    return () => controller.abort();
  }, [fetchDashboard]);

  const accent = getAccentStyles(item.accent);
  const kpis = data?.kpis;

  const statCards = [
    {
      label: "Total Employees",
      value: kpis?.totalEmployees ?? 0,
      sub: `${kpis?.activeEmployees ?? 0} active`,
      icon: Users,
      target: "hrm-employee-management",
    },
    {
      label: "Departments",
      value: kpis?.totalDepartments ?? 0,
      sub: "Active org units",
      icon: Building2,
      target: "hrm-department-management",
    },
    {
      label: "Present Today",
      value: kpis?.presentToday ?? 0,
      sub: `${kpis?.attendanceTodayTotal ?? 0} logged today`,
      icon: CalendarCheck,
      target: "hrm-attendance",
    },
    {
      label: "Pending Leaves",
      value: kpis?.pendingLeaves ?? 0,
      sub: "Awaiting approval",
      icon: CalendarClock,
      target: "hrm-leave-management",
    },
    {
      label: "Latest Payroll",
      value: `${Number(kpis?.latestPayrollTotal ?? 0).toLocaleString()}`,
      sub: "Gross salary total",
      icon: Wallet,
      target: "hrm-payroll-pay-list",
    },
    {
      label: "Unread Alerts",
      value: kpis?.unreadNotifications ?? 0,
      sub: "System notifications",
      icon: Bell,
      target: "admin-notifications",
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in-0 slide-in-from-bottom-2 duration-200">
      <section className="rounded-2xl border border-border bg-card p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge
                label={CATEGORY_LABELS[item.category]}
                tone={item.accent}
              />
              <span className="text-xs text-muted-foreground">
                {trail.map((t) => t.label).join(" / ")}
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Executive HRM Dashboard
            </h1>
            <p className="text-sm text-muted-foreground">
              Real-time workforce metrics, charts, and recent activity from your connected database.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void handleRefresh()}
            disabled={loading}
            className={cn("cursor-pointer", accent.ring)}
          >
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {statCards.map((card) => {
          const CardIcon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigate(card.target)}
              className="group rounded-2xl border border-border bg-card p-5 text-left shadow-xs transition-all hover:border-primary/40 hover:shadow-sm cursor-pointer"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                    {card.label}
                  </span>
                  <div className="mt-2 font-sans text-3xl font-bold tracking-tight tabular-nums text-foreground">
                    {loading ? "—" : card.value}
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">{card.sub}</div>
                </div>
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/18 bg-secondary/75 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <CardIcon className="size-4.5" />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Employees by Department</CardTitle>
            <CardDescription>Live headcount across organizational units</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data?.departmentBreakdown ?? []}
                layout="vertical"
                margin={{ left: 8, right: 16 }}
              >
                <CartesianGrid strokeDasharray="3 3" opacity={0.18} horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="var(--chart-1)" radius={[0, 6, 6, 0]} barSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Attendance Summary (Last 30 Days)</CardTitle>
            <CardDescription>Logged attendance distribution by status</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.attendanceBreakdown ?? []}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="var(--chart-2)" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest recorded changes from audit logs</CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onNavigate("admin-audit-logs")}
            className="cursor-pointer"
          >
            View All Logs
          </Button>
        </CardHeader>
        <CardContent>
          {data?.recentLogs && data.recentLogs.length > 0 ? (
            <div className="divide-y divide-border/70">
              {data.recentLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-col justify-between gap-1 py-2.5 text-sm sm:flex-row sm:items-center"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary" className="font-mono text-[10px]">
                      {log.action}
                    </Badge>
                    <span className="text-foreground">{log.summary}</span>
                  </div>
                  <span className="shrink-0 font-mono text-xs text-muted-foreground">
                    {log.createdAt}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">No audit events recorded yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
