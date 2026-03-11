"use client";

import { useEffect, useState, useCallback } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import type { ArticleListItem } from "@/types";

export default function ArticlesPage() {
  const [articles, setArticles] = useState<ArticleListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const fetchArticles = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    params.set("page", String(page));
    params.set("limit", "50");

    try {
      const res = await fetch(`/api/articles?${params}`);
      const data = await res.json();
      setArticles(data.items || []);
      setTotal(data.total || 0);
    } catch {
      console.error("Failed to fetch articles");
    } finally {
      setLoading(false);
    }
  }, [search, page]);

  useEffect(() => {
    fetchArticles();
  }, [fetchArticles]);

  const handleExport = (format: string) => {
    const params = new URLSearchParams();
    params.set("type", "articles");
    params.set("format", format);
    if (search) params.set("search", search);
    window.open(`/api/export?${params}`, "_blank");
  };

  const totalPages = Math.ceil(total / 50);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900">Articles</h1>
            <p className="text-sm text-zinc-500">{total} articles crawled</p>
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

        <Card>
          <CardContent className="pt-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <Input
                placeholder="Search article title or URL..."
                className="pl-9"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Article List</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 10 }).map((_, i) => (
                  <Skeleton key={i} className="h-12" />
                ))}
              </div>
            ) : articles.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-zinc-400">No articles found</p>
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[40%]">Title</TableHead>
                      <TableHead>Company</TableHead>
                      <TableHead>Published</TableHead>
                      <TableHead>Crawled</TableHead>
                      <TableHead>KPI Summary</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {articles.map((a) => (
                      <TableRow key={a.id}>
                        <TableCell>
                          <a
                            href={a.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm font-medium text-zinc-900 hover:text-blue-600 inline-flex items-start gap-1"
                          >
                            <span className="line-clamp-2">{a.title}</span>
                            <ExternalLink className="h-3 w-3 shrink-0 mt-0.5" />
                          </a>
                        </TableCell>
                        <TableCell className="text-sm">
                          {a.companyId ? (
                            <a
                              href={`/companies/${a.companyId}`}
                              className="text-blue-600 hover:underline"
                            >
                              {a.companyName}
                            </a>
                          ) : (
                            <span className="text-zinc-400">-</span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-zinc-500">
                          {a.publishedAt
                            ? new Date(a.publishedAt).toLocaleDateString("ja-JP")
                            : "-"}
                        </TableCell>
                        <TableCell className="text-xs text-zinc-500">
                          {new Date(a.crawledAt).toLocaleDateString("ja-JP")}
                        </TableCell>
                        <TableCell className="max-w-[200px]">
                          <p className="text-xs text-zinc-600 truncate">{a.kpiSummary || "-"}</p>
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
