"use client";

import { useEffect, useState, use } from "react";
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
import { ArrowLeft, ExternalLink, Plus, X } from "lucide-react";
import type { CompanyDetail } from "@/types";

const STATUS_OPTIONS = [
  { value: "unreviewed", label: "Unreviewed" },
  { value: "reviewing", label: "Reviewing" },
  { value: "contacted", label: "Contacted" },
  { value: "passed", label: "Passed" },
];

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

export default function CompanyDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [company, setCompany] = useState<CompanyDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [memo, setMemo] = useState("");
  const [newTag, setNewTag] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`/api/companies/${id}`)
      .then((res) => res.json())
      .then((data) => {
        setCompany(data);
        setMemo(data.internalMemo || "");
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  const updateStatus = async (newStatus: string) => {
    setSaving(true);
    await fetch(`/api/companies/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ internalStatus: newStatus }),
    });
    setCompany((prev) => (prev ? { ...prev, internalStatus: newStatus as CompanyDetail["internalStatus"] } : null));
    setSaving(false);
  };

  const saveMemo = async () => {
    setSaving(true);
    await fetch(`/api/companies/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ internalMemo: memo }),
    });
    setSaving(false);
  };

  const addTag = async () => {
    if (!newTag.trim()) return;
    await fetch(`/api/companies/${id}/tags`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tag: newTag.trim() }),
    });
    setCompany((prev) =>
      prev ? { ...prev, tags: [...prev.tags, newTag.trim()] } : null
    );
    setNewTag("");
  };

  const removeTag = async (tag: string) => {
    await fetch(`/api/companies/${id}/tags`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tag }),
    });
    setCompany((prev) =>
      prev ? { ...prev, tags: prev.tags.filter((t) => t !== tag) } : null
    );
  };

  if (loading) {
    return (
      <AppShell>
        <div className="space-y-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-48" />
          <Skeleton className="h-64" />
        </div>
      </AppShell>
    );
  }

  if (!company) {
    return (
      <AppShell>
        <div className="py-12 text-center">
          <p className="text-zinc-500">Company not found</p>
          <Link href="/companies">
            <Button variant="link" className="mt-2">Back to Companies</Button>
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link href="/companies">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-zinc-900">{company.name}</h1>
            {company.nameReading && (
              <p className="text-sm text-zinc-400">{company.nameReading}</p>
            )}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Company Profile */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Company Profile</CardTitle>
              </CardHeader>
              <CardContent>
                <dl className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <dt className="text-zinc-500">Website</dt>
                    <dd>
                      {company.website ? (
                        <a
                          href={company.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:underline inline-flex items-center gap-1"
                        >
                          {company.website} <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-zinc-400">-</span>
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-zinc-500">Business Model</dt>
                    <dd className="text-zinc-900">{company.businessModel || "-"}</dd>
                  </div>
                  <div>
                    <dt className="text-zinc-500">Representative</dt>
                    <dd className="text-zinc-900">{company.representative || "-"}</dd>
                  </div>
                  <div>
                    <dt className="text-zinc-500">Funding Round</dt>
                    <dd className="text-zinc-900">{company.fundingRound || "-"}</dd>
                  </div>
                  <div>
                    <dt className="text-zinc-500">Funding Amount</dt>
                    <dd className="text-zinc-900">{company.fundingAmount || "-"}</dd>
                  </div>
                  <div>
                    <dt className="text-zinc-500">Valuation</dt>
                    <dd className="text-zinc-900">{company.valuation || "-"}</dd>
                  </div>
                </dl>
                {company.description && (
                  <p className="mt-4 text-sm text-zinc-600">{company.description}</p>
                )}
              </CardContent>
            </Card>

            {/* KPIs */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Extracted KPIs ({company.kpis.length})</CardTitle>
              </CardHeader>
              <CardContent>
                {company.kpis.length === 0 ? (
                  <p className="text-sm text-zinc-400">No KPIs extracted</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Type</TableHead>
                        <TableHead>Value</TableHead>
                        <TableHead>Confidence</TableHead>
                        <TableHead>Source</TableHead>
                        <TableHead>Context</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {company.kpis.map((kpi) => (
                        <TableRow key={kpi.id}>
                          <TableCell>
                            <Badge variant="secondary">
                              {KPI_TYPE_LABELS[kpi.kpiType] || kpi.kpiType}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-medium">
                            {kpi.rawValue}{kpi.unit || ""}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="h-1.5 w-16 rounded-full bg-zinc-100">
                                <div
                                  className="h-full rounded-full bg-emerald-500"
                                  style={{ width: `${kpi.confidenceScore * 100}%` }}
                                />
                              </div>
                              <span className="text-xs text-zinc-500">
                                {(kpi.confidenceScore * 100).toFixed(0)}%
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <a
                              href={kpi.articleUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-blue-600 hover:underline truncate max-w-[200px] block"
                            >
                              {kpi.articleTitle}
                            </a>
                          </TableCell>
                          <TableCell className="max-w-[200px]">
                            <p className="text-xs text-zinc-500 truncate">
                              {kpi.contextText || "-"}
                            </p>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            {/* Articles */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Related Articles ({company.articles.length})</CardTitle>
              </CardHeader>
              <CardContent>
                {company.articles.length === 0 ? (
                  <p className="text-sm text-zinc-400">No articles found</p>
                ) : (
                  <div className="space-y-3">
                    {company.articles.map((article) => (
                      <div
                        key={article.id}
                        className="flex items-start justify-between rounded-lg border border-zinc-100 p-4"
                      >
                        <div className="flex-1 min-w-0">
                          <a
                            href={article.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm font-medium text-zinc-900 hover:text-blue-600"
                          >
                            {article.title}
                          </a>
                          {article.kpiSummary && (
                            <p className="mt-1 text-xs text-zinc-500">{article.kpiSummary}</p>
                          )}
                        </div>
                        <span className="ml-4 shrink-0 text-xs text-zinc-400">
                          {article.publishedAt
                            ? new Date(article.publishedAt).toLocaleDateString("ja-JP")
                            : "-"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar: Status, Tags, Memo */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Internal Status</CardTitle>
              </CardHeader>
              <CardContent>
                <Select
                  options={STATUS_OPTIONS}
                  value={company.internalStatus}
                  onChange={(e) => updateStatus(e.target.value)}
                  disabled={saving}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Tags</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2 mb-3">
                  {company.tags.length === 0 && (
                    <p className="text-sm text-zinc-400">No tags</p>
                  )}
                  {company.tags.map((tag) => (
                    <Badge key={tag} variant="secondary" className="gap-1">
                      {tag}
                      <button onClick={() => removeTag(tag)}>
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input
                    placeholder="Add tag..."
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addTag()}
                    className="flex-1"
                  />
                  <Button size="icon" variant="outline" onClick={addTag}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Internal Memo</CardTitle>
              </CardHeader>
              <CardContent>
                <textarea
                  className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-zinc-400 min-h-[120px]"
                  value={memo}
                  onChange={(e) => setMemo(e.target.value)}
                  placeholder="Write internal notes..."
                />
                <Button
                  size="sm"
                  className="mt-2"
                  onClick={saveMemo}
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Memo"}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
