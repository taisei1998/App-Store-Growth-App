"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { Download, Search, ExternalLink } from "lucide-react";
import type { CompanyListItem } from "@/types";

const STATUS_OPTIONS = [
  { value: "", label: "All Statuses" },
  { value: "unreviewed", label: "Unreviewed" },
  { value: "reviewing", label: "Reviewing" },
  { value: "contacted", label: "Contacted" },
  { value: "passed", label: "Passed" },
];

const STATUS_COLORS: Record<string, "secondary" | "warning" | "success" | "destructive"> = {
  unreviewed: "secondary",
  reviewing: "warning",
  contacted: "success",
  passed: "destructive",
};

export default function CompaniesPage() {
  const [companies, setCompanies] = useState<CompanyListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const fetchCompanies = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    params.set("page", String(page));
    params.set("limit", "50");

    try {
      const res = await fetch(`/api/companies?${params}`);
      const data = await res.json();
      setCompanies(data.items || []);
      setTotal(data.total || 0);
    } catch {
      console.error("Failed to fetch companies");
    } finally {
      setLoading(false);
    }
  }, [search, status, page]);

  useEffect(() => {
    fetchCompanies();
  }, [fetchCompanies]);

  const handleExport = (format: string) => {
    const params = new URLSearchParams();
    params.set("type", "companies");
    params.set("format", format);
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    window.open(`/api/export?${params}`, "_blank");
  };

  const totalPages = Math.ceil(total / 50);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900">Companies</h1>
            <p className="text-sm text-zinc-500">{total} companies found</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => handleExport("csv")}>
              <Download className="mr-1 h-4 w-4" /> CSV
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleExport("xlsx")}>
              <Download className="mr-1 h-4 w-4" /> Excel
            </Button>
          </div>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <Input
                  placeholder="Search company name, model, representative..."
                  className="pl-9"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                />
              </div>
              <Select
                options={STATUS_OPTIONS}
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
                className="w-48"
              />
            </div>
          </CardContent>
        </Card>

        {/* Table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Company List</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 10 }).map((_, i) => (
                  <Skeleton key={i} className="h-12" />
                ))}
              </div>
            ) : companies.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-zinc-400">No companies found</p>
                <p className="text-sm text-zinc-300 mt-1">
                  Try adjusting your search or run a crawl job
                </p>
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Company</TableHead>
                      <TableHead>Business Model</TableHead>
                      <TableHead>Funding</TableHead>
                      <TableHead>KPI Summary</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Articles</TableHead>
                      <TableHead>Latest</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {companies.map((c) => (
                      <TableRow key={c.id}>
                        <TableCell>
                          <Link
                            href={`/companies/${c.id}`}
                            className="font-medium text-zinc-900 hover:text-blue-600"
                          >
                            {c.name}
                          </Link>
                          {c.website && (
                            <a
                              href={c.website}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="ml-1 inline-block text-zinc-400 hover:text-zinc-600"
                            >
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                          {c.tags.length > 0 && (
                            <div className="mt-1 flex gap-1 flex-wrap">
                              {c.tags.map((tag) => (
                                <Badge key={tag} variant="outline" className="text-[10px] px-1.5 py-0">
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-sm text-zinc-600">{c.businessModel || "-"}</TableCell>
                        <TableCell>
                          <div className="text-sm">
                            {c.fundingRound && <Badge variant="secondary" className="text-xs">{c.fundingRound}</Badge>}
                            {c.fundingAmount && (
                              <div className="text-xs text-zinc-500 mt-0.5">{c.fundingAmount}</div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="max-w-[200px]">
                          <p className="text-xs text-zinc-600 truncate">{c.kpiSummary || "-"}</p>
                        </TableCell>
                        <TableCell>
                          <Badge variant={STATUS_COLORS[c.internalStatus] || "secondary"}>
                            {c.internalStatus}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-zinc-600">{c.articleCount}</TableCell>
                        <TableCell className="text-xs text-zinc-500">
                          {c.latestArticleDate
                            ? new Date(c.latestArticleDate).toLocaleDateString("ja-JP")
                            : "-"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                {/* Pagination */}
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
