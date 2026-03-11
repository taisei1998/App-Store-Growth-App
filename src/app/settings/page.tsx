"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle, XCircle, Clock, AlertTriangle } from "lucide-react";

interface SyncJob {
  id: string;
  sourceName: string;
  jobType: string;
  status: string;
  startedAt: string | null;
  finishedAt: string | null;
  errorMessage: string | null;
}

interface ProviderStatus {
  name: string;
  connected: boolean;
  error?: string;
  rateLimitRemaining?: number;
}

interface SyncStatusData {
  syncJobs: SyncJob[];
  providers: ProviderStatus[];
}

export default function SettingsPage() {
  const [data, setData] = useState<SyncStatusData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchStatus() {
      try {
        const res = await fetch("/api/settings/sync-status");
        if (!res.ok) throw new Error("Failed to fetch sync status");
        const json = await res.json();
        setData(json);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong");
      } finally {
        setIsLoading(false);
      }
    }
    fetchStatus();
  }, []);

  return (
    <AppShell>
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Settings</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Data sync status and provider configuration
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        {/* Provider Status */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Data Providers</CardTitle>
            <CardDescription>
              Status of connected market intelligence data providers
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 2 }).map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : data?.providers && data.providers.length > 0 ? (
              <div className="space-y-3">
                {data.providers.map((provider) => (
                  <div
                    key={provider.name}
                    className="flex items-center justify-between rounded-lg border border-zinc-100 p-4"
                  >
                    <div className="flex items-center gap-3">
                      {provider.connected ? (
                        <CheckCircle className="h-5 w-5 text-emerald-500" />
                      ) : (
                        <XCircle className="h-5 w-5 text-red-500" />
                      )}
                      <div>
                        <p className="text-sm font-medium text-zinc-900 capitalize">
                          {provider.name}
                        </p>
                        {provider.error && (
                          <p className="text-xs text-red-500">{provider.error}</p>
                        )}
                      </div>
                    </div>
                    <Badge variant={provider.connected ? "success" : "destructive"}>
                      {provider.connected ? "Connected" : "Disconnected"}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center py-8">
                <AlertTriangle className="h-8 w-8 text-zinc-300" />
                <p className="mt-2 text-sm text-zinc-400">No providers configured</p>
                <p className="text-xs text-zinc-300">
                  Set APPFIGURES_API_KEY in your .env file
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Sync Jobs */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Sync Jobs</CardTitle>
            <CardDescription>
              History of data synchronization jobs
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : data?.syncJobs && data.syncJobs.length > 0 ? (
              <div className="space-y-2">
                {data.syncJobs.map((job) => (
                  <div
                    key={job.id}
                    className="flex items-center justify-between rounded-lg border border-zinc-100 p-3"
                  >
                    <div className="flex items-center gap-3">
                      <StatusIcon status={job.status} />
                      <div>
                        <p className="text-sm font-medium text-zinc-900">
                          {job.sourceName} - {job.jobType}
                        </p>
                        <p className="text-xs text-zinc-500">
                          {job.startedAt
                            ? new Date(job.startedAt).toLocaleString()
                            : "Not started"}
                          {job.finishedAt &&
                            ` → ${new Date(job.finishedAt).toLocaleString()}`}
                        </p>
                        {job.errorMessage && (
                          <p className="text-xs text-red-500">{job.errorMessage}</p>
                        )}
                      </div>
                    </div>
                    <Badge
                      variant={
                        job.status === "completed"
                          ? "success"
                          : job.status === "running"
                          ? "warning"
                          : job.status === "failed"
                          ? "destructive"
                          : "secondary"
                      }
                    >
                      {job.status}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center py-8">
                <Clock className="h-8 w-8 text-zinc-300" />
                <p className="mt-2 text-sm text-zinc-400">No sync jobs yet</p>
                <p className="text-xs text-zinc-300">
                  Jobs will appear here when data sync runs
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Info */}
        <div className="rounded-xl bg-zinc-100 p-4">
          <p className="text-xs text-zinc-500">
            Data sync is managed via scheduled jobs. Configure the sync interval
            and provider settings through environment variables. Downloads are
            estimated based on third-party market intelligence data.
          </p>
        </div>
      </div>
    </AppShell>
  );
}

function StatusIcon({ status }: { status: string }) {
  switch (status) {
    case "completed":
      return <CheckCircle className="h-4 w-4 text-emerald-500" />;
    case "running":
      return <Clock className="h-4 w-4 text-amber-500" />;
    case "failed":
      return <XCircle className="h-4 w-4 text-red-500" />;
    default:
      return <Clock className="h-4 w-4 text-zinc-400" />;
  }
}
