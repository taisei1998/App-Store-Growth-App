"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Globe,
  Clock,
  TrendingUp,
  ArrowRight,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { DashboardSummary } from "@/types/rankings";
import { formatNumber, formatPercent } from "@/lib/utils";

export default function DashboardPage() {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchDashboard() {
      try {
        const res = await fetch("/api/dashboard");
        if (!res.ok) throw new Error("Failed to fetch dashboard data");
        const json = await res.json();
        setData(json);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong");
      } finally {
        setIsLoading(false);
      }
    }
    fetchDashboard();
  }, []);

  return (
    <AppShell>
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Dashboard</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Overview of app store tracking and growth metrics
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            icon={<BarChart3 className="h-5 w-5 text-blue-600" />}
            label="Apps Tracked"
            value={isLoading ? null : String(data?.totalAppsTracked || 0)}
            bgColor="bg-blue-50"
          />
          <StatCard
            icon={<Globe className="h-5 w-5 text-purple-600" />}
            label="Countries"
            value={isLoading ? null : String(data?.totalCountries || 0)}
            bgColor="bg-purple-50"
          />
          <StatCard
            icon={<Clock className="h-5 w-5 text-amber-600" />}
            label="Last Sync"
            value={
              isLoading
                ? null
                : data?.lastSyncTime
                ? new Date(data.lastSyncTime).toLocaleDateString()
                : "Never"
            }
            bgColor="bg-amber-50"
          />
          <StatCard
            icon={<TrendingUp className="h-5 w-5 text-emerald-600" />}
            label="Sync Status"
            value={isLoading ? null : data?.syncStatus || "idle"}
            bgColor="bg-emerald-50"
            badge
          />
        </div>

        {/* Top Rankings Preview */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">Top Growing Apps</CardTitle>
              <Link
                href="/rankings?type=download_growth_rate"
                className="flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-900"
              >
                View all <ArrowRight className="h-3 w-3" />
              </Link>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                  ))}
                </div>
              ) : data?.topGrowing && data.topGrowing.length > 0 ? (
                <div className="space-y-2">
                  {data.topGrowing.map((app, i) => (
                    <Link
                      key={app.appId}
                      href={`/apps/${app.appId}`}
                      className="flex items-center justify-between rounded-lg p-2 transition-colors hover:bg-zinc-50"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-5 text-xs font-bold text-zinc-400">{i + 1}</span>
                        {app.iconUrl ? (
                          <img src={app.iconUrl} alt="" className="h-8 w-8 rounded-lg" />
                        ) : (
                          <div className="h-8 w-8 rounded-lg bg-zinc-200" />
                        )}
                        <div>
                          <p className="text-sm font-medium text-zinc-900">{app.appName}</p>
                          <p className="text-xs text-zinc-500">{app.publisherName}</p>
                        </div>
                      </div>
                      <Badge variant="success">{formatPercent(app.growthRate)}</Badge>
                    </Link>
                  ))}
                </div>
              ) : (
                <EmptyState message="No growth data yet" />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">Top Downloads</CardTitle>
              <Link
                href="/rankings?type=total_downloads"
                className="flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-900"
              >
                View all <ArrowRight className="h-3 w-3" />
              </Link>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                  ))}
                </div>
              ) : data?.topDownloads && data.topDownloads.length > 0 ? (
                <div className="space-y-2">
                  {data.topDownloads.map((app, i) => (
                    <Link
                      key={app.appId}
                      href={`/apps/${app.appId}`}
                      className="flex items-center justify-between rounded-lg p-2 transition-colors hover:bg-zinc-50"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-5 text-xs font-bold text-zinc-400">{i + 1}</span>
                        {app.iconUrl ? (
                          <img src={app.iconUrl} alt="" className="h-8 w-8 rounded-lg" />
                        ) : (
                          <div className="h-8 w-8 rounded-lg bg-zinc-200" />
                        )}
                        <div>
                          <p className="text-sm font-medium text-zinc-900">{app.appName}</p>
                          <p className="text-xs text-zinc-500">{app.publisherName}</p>
                        </div>
                      </div>
                      <span className="text-sm font-medium text-zinc-700">
                        {formatNumber(app.currentDownloads)}
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <EmptyState message="No download data yet" />
              )}
            </CardContent>
          </Card>
        </div>

        <p className="text-center text-xs text-zinc-400">
          Downloads are estimated based on third-party market intelligence data.
        </p>
      </div>
    </AppShell>
  );
}

function StatCard({
  icon,
  label,
  value,
  bgColor,
  badge,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | null;
  bgColor: string;
  badge?: boolean;
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-5">
        <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${bgColor}`}>
          {icon}
        </div>
        <div>
          <p className="text-xs font-medium text-zinc-500">{label}</p>
          {value === null ? (
            <Skeleton className="mt-1 h-6 w-16" />
          ) : badge ? (
            <Badge
              variant={
                value === "running"
                  ? "warning"
                  : value === "error"
                  ? "destructive"
                  : "success"
              }
              className="mt-1"
            >
              {value}
            </Badge>
          ) : (
            <p className="text-lg font-bold text-zinc-900">{value}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-8">
      <div className="h-8 w-8 rounded-full bg-zinc-100" />
      <p className="mt-2 text-sm text-zinc-400">{message}</p>
      <p className="text-xs text-zinc-300">Data will appear after sync</p>
    </div>
  );
}
