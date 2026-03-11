"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { Play, RefreshCw } from "lucide-react";
import type { CrawlJobSummary, CrawlJobStatus } from "@/types";

const STATUS_FILTER_OPTIONS = [
  { value: "", label: "All Statuses" },
  { value: "completed", label: "Completed" },
  { value: "running", label: "Running" },
  { value: "failed", label: "Failed" },
  { value: "pending", label: "Pending" },
];

const STATUS_VARIANTS: Record<string, "success" | "warning" | "destructive" | "secondary"> = {
  completed: "success",
  running: "warning",
  failed: "destructive",
  pending: "secondary",
};

export default function CrawlJobsPage() {
  const { data: session } = useSession();
  const isAdmin = (session?.user as { role?: string })?.role === "admin";
  const [jobs, setJobs] = useState<CrawlJobSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [triggering, setTriggering] = useState(false);
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    params.set("page", String(page));
    params.set("limit", "20");

    try {
      const res = await fetch(`/api/crawl-jobs?${params}`);
      const data = await res.json();
      setJobs(data.items || []);
      setTotal(data.total || 0);
    } catch {
      console.error("Failed to fetch crawl jobs");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const triggerCrawl = async () => {
    setTriggering(true);
    try {
      const res = await fetch("/api/crawl-jobs/trigger", { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        alert(`Crawl job triggered (ID: ${data.jobId})`);
        fetchJobs();
      } else {
        alert(data.error || "Failed to trigger crawl");
      }
    } catch {
      alert("Failed to trigger crawl job");
    } finally {
      setTriggering(false);
    }
  };

  const totalPages = Math.ceil(total / 20);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900">Crawl Jobs</h1>
            <p className="text-sm text-zinc-500">
              Monitor and manage PR TIMES crawl operations
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={fetchJobs}>
              <RefreshCw className="mr-1 h-4 w-4" /> Refresh
            </Button>
            {isAdmin && (
              <Button size="sm" onClick={triggerCrawl} disabled={triggering}>
                <Play className="mr-1 h-4 w-4" />
                {triggering ? "Triggering..." : "Run Crawl Now"}
              </Button>
            )}
          </div>
        </div>

        <Card>
          <CardContent className="pt-6">
            <Select
              options={STATUS_FILTER_OPTIONS}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-48"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Job History ({total})</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-12" />
                ))}
              </div>
            ) : jobs.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-zinc-400">No crawl jobs found</p>
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Status</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Articles</TableHead>
                      <TableHead>Companies</TableHead>
                      <TableHead>KPIs</TableHead>
                      <TableHead>Started</TableHead>
                      <TableHead>Finished</TableHead>
                      <TableHead>Error</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {jobs.map((job) => (
                      <TableRow key={job.id}>
                        <TableCell>
                          <Badge variant={STATUS_VARIANTS[job.status as CrawlJobStatus] || "secondary"}>
                            {job.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-zinc-600">{job.jobType}</TableCell>
                        <TableCell className="text-sm font-medium">{job.articlesFound}</TableCell>
                        <TableCell className="text-sm font-medium">{job.companiesFound}</TableCell>
                        <TableCell className="text-sm font-medium">{job.kpisExtracted}</TableCell>
                        <TableCell className="text-xs text-zinc-500">
                          {job.startedAt
                            ? new Date(job.startedAt).toLocaleString("ja-JP")
                            : "-"}
                        </TableCell>
                        <TableCell className="text-xs text-zinc-500">
                          {job.finishedAt
                            ? new Date(job.finishedAt).toLocaleString("ja-JP")
                            : "-"}
                        </TableCell>
                        <TableCell className="max-w-[200px]">
                          {(job as unknown as { errorMessage?: string }).errorMessage ? (
                            <p className="text-xs text-red-600 truncate">
                              {(job as unknown as { errorMessage: string }).errorMessage}
                            </p>
                          ) : (
                            <span className="text-xs text-zinc-400">-</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                {totalPages > 1 && (
                  <div className="mt-4 flex items-center justify-between">
                    <p className="text-sm text-zinc-500">
                      Page {page} of {totalPages}
                    </p>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        disabled={page <= 1}
                      >
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        disabled={page >= totalPages}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
