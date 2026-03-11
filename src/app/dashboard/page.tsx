"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Building2, FileText, TrendingUp, Zap } from "lucide-react";
import type { DashboardStats } from "@/types";

const KPI_TYPE_LABELS: Record<string, string> = {
  revenue_growth: "Revenue Growth",
  gmv_growth: "GMV Growth",
  arr: "ARR",
  mrr: "MRR",
  user_growth: "User Growth",
  funding_amount: "Funding",
  valuation: "Valuation",
  growth_rate: "Growth Rate",
};

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((res) => res.json())
      .then(setStats)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Dashboard</h1>
          <p className="text-sm text-zinc-500">PR TIMES KPI Growth Monitor overview</p>
        </div>

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
        ) : stats ? (
          <>
            {/* Summary Cards */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <StatCard
                title="Total Companies"
                value={stats.totalCompanies}
                sub7d={stats.newCompanies7d}
                sub30d={stats.newCompanies30d}
                icon={<Building2 className="h-5 w-5 text-blue-600" />}
              />
              <StatCard
                title="Total Articles"
                value={stats.totalArticles}
                sub7d={stats.newArticles7d}
                sub30d={stats.newArticles30d}
                icon={<FileText className="h-5 w-5 text-emerald-600" />}
              />
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-zinc-500">KPI Types</CardTitle>
                  <TrendingUp className="h-5 w-5 text-orange-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {stats.kpiBreakdown.reduce((sum, k) => sum + k.count, 0)}
                  </div>
                  <p className="text-xs text-zinc-500">
                    {stats.kpiBreakdown.length} distinct types
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-zinc-500">Crawl Jobs</CardTitle>
                  <Zap className="h-5 w-5 text-purple-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.recentJobs.length}</div>
                  <p className="text-xs text-zinc-500">recent jobs</p>
                </CardContent>
              </Card>
            </div>

            {/* KPI Breakdown & Funding */}
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">KPI Type Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                  {stats.kpiBreakdown.length === 0 ? (
                    <p className="text-sm text-zinc-400">No KPIs extracted yet</p>
                  ) : (
                    <div className="space-y-3">
                      {stats.kpiBreakdown.map((k) => (
                        <div key={k.type} className="flex items-center justify-between">
                          <span className="text-sm text-zinc-700">
                            {KPI_TYPE_LABELS[k.type] || k.type}
                          </span>
                          <div className="flex items-center gap-2">
                            <div
                              className="h-2 rounded-full bg-emerald-500"
                              style={{
                                width: `${Math.min(
                                  (k.count / Math.max(...stats.kpiBreakdown.map((x) => x.count))) * 120,
                                  120
                                )}px`,
                              }}
                            />
                            <span className="text-sm font-medium text-zinc-900 w-8 text-right">
                              {k.count}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Funding Round Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                  {stats.fundingBreakdown.length === 0 ? (
                    <p className="text-sm text-zinc-400">No funding data yet</p>
                  ) : (
                    <div className="space-y-3">
                      {stats.fundingBreakdown.map((f) => (
                        <div key={f.round} className="flex items-center justify-between">
                          <span className="text-sm text-zinc-700">{f.round}</span>
                          <Badge variant="secondary">{f.count}</Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Recent Crawl Jobs */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Recent Crawl Jobs</CardTitle>
              </CardHeader>
              <CardContent>
                {stats.recentJobs.length === 0 ? (
                  <p className="text-sm text-zinc-400">No crawl jobs yet</p>
                ) : (
                  <div className="space-y-2">
                    {stats.recentJobs.slice(0, 5).map((job) => (
                      <div
                        key={job.id}
                        className="flex items-center justify-between rounded-lg border border-zinc-100 px-4 py-3"
                      >
                        <div className="flex items-center gap-3">
                          <StatusBadge status={job.status} />
                          <div>
                            <span className="text-sm font-medium text-zinc-900">
                              {job.jobType === "manual" ? "Manual" : "Scheduled"}
                            </span>
                            <p className="text-xs text-zinc-500">
                              {new Date(job.createdAt).toLocaleString("ja-JP")}
                            </p>
                          </div>
                        </div>
                        <div className="flex gap-4 text-xs text-zinc-500">
                          <span>{job.articlesFound} articles</span>
                          <span>{job.companiesFound} companies</span>
                          <span>{job.kpisExtracted} KPIs</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        ) : (
          <p className="text-zinc-500">Failed to load dashboard data.</p>
        )}
      </div>
    </AppShell>
  );
}

function StatCard({
  title,
  value,
  sub7d,
  sub30d,
  icon,
}: {
  title: string;
  value: number;
  sub7d: number;
  sub30d: number;
  icon: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-zinc-500">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value.toLocaleString()}</div>
        <p className="text-xs text-zinc-500">
          +{sub7d} (7d) / +{sub30d} (30d)
        </p>
      </CardContent>
    </Card>
  );
}

function StatusBadge({ status }: { status: string }) {
  const variants: Record<string, "success" | "warning" | "destructive" | "secondary"> = {
    completed: "success",
    running: "warning",
    failed: "destructive",
    pending: "secondary",
  };
  return <Badge variant={variants[status] || "secondary"}>{status}</Badge>;
}
