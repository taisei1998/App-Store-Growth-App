"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Globe } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { DownloadsChart } from "@/components/charts/downloads-chart";
import { formatNumber } from "@/lib/utils";

interface AppDetail {
  id: string;
  sourceAppId: string;
  appName: string;
  publisherName: string;
  storeUrl: string | null;
  iconUrl: string | null;
  platform: string;
  category: string | null;
  subcategory: string | null;
  countryScope: string | null;
  isFree: boolean;
  metrics: {
    id: string;
    date: string;
    country: string;
    estimatedDownloads: number;
    estimatedRevenue: number;
    rankOverall: number | null;
    rankCategory: number | null;
  }[];
}

export default function AppDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [app, setApp] = useState<AppDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchApp() {
      try {
        const res = await fetch(`/api/apps/${id}`);
        if (res.status === 404) {
          setError("App not found");
          return;
        }
        if (!res.ok) throw new Error("Failed to fetch app details");
        const data = await res.json();
        setApp(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong");
      } finally {
        setIsLoading(false);
      }
    }
    fetchApp();
  }, [id]);

  const chartData = app
    ? app.metrics
        .map((m) => ({
          date: m.date,
          downloads: m.estimatedDownloads,
          revenue: m.estimatedRevenue,
        }))
        .reverse()
    : [];

  const totalDownloads = app
    ? app.metrics.reduce((sum, m) => sum + m.estimatedDownloads, 0)
    : 0;

  const totalRevenue = app
    ? app.metrics.reduce((sum, m) => sum + m.estimatedRevenue, 0)
    : 0;

  return (
    <AppShell>
      <div className="space-y-6">
        <Link
          href="/rankings"
          className="inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Rankings
        </Link>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        {isLoading ? (
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <Skeleton className="h-16 w-16 rounded-xl" />
              <div className="space-y-2">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-32" />
              </div>
            </div>
            <Skeleton className="h-80 w-full" />
          </div>
        ) : app ? (
          <>
            {/* App Header */}
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-4">
                {app.iconUrl ? (
                  <img
                    src={app.iconUrl}
                    alt={app.appName}
                    className="h-16 w-16 rounded-xl shadow-sm"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-zinc-200 text-xl font-bold text-zinc-400">
                    {app.appName.charAt(0)}
                  </div>
                )}
                <div>
                  <h1 className="text-2xl font-bold text-zinc-900">{app.appName}</h1>
                  <p className="text-sm text-zinc-500">{app.publisherName}</p>
                  <div className="mt-2 flex items-center gap-2">
                    {app.category && <Badge variant="secondary">{app.category}</Badge>}
                    <Badge variant={app.isFree ? "success" : "outline"}>
                      {app.isFree ? "Free" : "Paid"}
                    </Badge>
                    <Badge variant="secondary">
                      <Globe className="mr-1 h-3 w-3" />
                      {app.platform.toUpperCase()}
                    </Badge>
                  </div>
                </div>
              </div>
              {app.storeUrl && (
                <Button variant="outline" size="sm" asChild>
                  <a href={app.storeUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="mr-2 h-4 w-4" />
                    View in Store
                  </a>
                </Button>
              )}
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs font-medium text-zinc-500">Total Downloads (90d)</p>
                  <p className="mt-1 text-2xl font-bold text-zinc-900">
                    {formatNumber(totalDownloads)}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs font-medium text-zinc-500">Est. Revenue (90d)</p>
                  <p className="mt-1 text-2xl font-bold text-zinc-900">
                    ${formatNumber(totalRevenue)}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs font-medium text-zinc-500">Data Points</p>
                  <p className="mt-1 text-2xl font-bold text-zinc-900">{app.metrics.length}</p>
                </CardContent>
              </Card>
            </div>

            {/* Chart */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Daily Downloads</CardTitle>
              </CardHeader>
              <CardContent>
                <DownloadsChart data={chartData} />
              </CardContent>
            </Card>

            <p className="text-center text-xs text-zinc-400">
              Downloads are estimated based on third-party market intelligence data.
            </p>
          </>
        ) : null}
      </div>
    </AppShell>
  );
}
