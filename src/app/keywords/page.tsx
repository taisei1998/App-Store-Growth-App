"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { Plus, Pencil, Trash2, Check, X } from "lucide-react";
import type { KeywordItem } from "@/types";

export default function KeywordsPage() {
  const { data: session } = useSession();
  const isAdmin = (session?.user as { role?: string })?.role === "admin";
  const [keywords, setKeywords] = useState<KeywordItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [newTerm, setNewTerm] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [newPriority, setNewPriority] = useState("0");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTerm, setEditTerm] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editPriority, setEditPriority] = useState("");

  const fetchKeywords = async () => {
    try {
      const res = await fetch("/api/keywords");
      const data = await res.json();
      setKeywords(data);
    } catch {
      console.error("Failed to fetch keywords");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKeywords();
  }, []);

  const addKeyword = async () => {
    if (!newTerm.trim()) return;
    const res = await fetch("/api/keywords", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        term: newTerm.trim(),
        category: newCategory || null,
        priority: parseInt(newPriority) || 0,
      }),
    });
    if (res.ok) {
      setNewTerm("");
      setNewCategory("");
      setNewPriority("0");
      fetchKeywords();
    }
  };

  const updateKeyword = async (id: string, data: Record<string, unknown>) => {
    await fetch("/api/keywords", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...data }),
    });
    fetchKeywords();
  };

  const deleteKeyword = async (id: string) => {
    if (!confirm("Delete this keyword?")) return;
    await fetch("/api/keywords", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    fetchKeywords();
  };

  const toggleActive = async (kw: KeywordItem) => {
    await updateKeyword(kw.id, { isActive: !kw.isActive });
  };

  const startEdit = (kw: KeywordItem) => {
    setEditingId(kw.id);
    setEditTerm(kw.term);
    setEditCategory(kw.category || "");
    setEditPriority(String(kw.priority));
  };

  const saveEdit = async () => {
    if (!editingId || !editTerm.trim()) return;
    await updateKeyword(editingId, {
      term: editTerm.trim(),
      category: editCategory || null,
      priority: parseInt(editPriority) || 0,
    });
    setEditingId(null);
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Keywords</h1>
          <p className="text-sm text-zinc-500">
            Manage search keywords for PR TIMES crawling
          </p>
        </div>

        {/* Add Keyword */}
        {isAdmin && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Add Keyword</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-3">
                <Input
                  placeholder="Keyword term (e.g. 資金調達)"
                  value={newTerm}
                  onChange={(e) => setNewTerm(e.target.value)}
                  className="flex-1"
                  onKeyDown={(e) => e.key === "Enter" && addKeyword()}
                />
                <Input
                  placeholder="Category"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-40"
                />
                <Input
                  type="number"
                  placeholder="Priority"
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value)}
                  className="w-24"
                />
                <Button onClick={addKeyword}>
                  <Plus className="mr-1 h-4 w-4" /> Add
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Keyword List */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Keyword List ({keywords.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-12" />
                ))}
              </div>
            ) : keywords.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-zinc-400">No keywords configured</p>
                <p className="text-sm text-zinc-300 mt-1">
                  Add keywords to start crawling PR TIMES
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Term</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Articles</TableHead>
                    <TableHead>Created</TableHead>
                    {isAdmin && <TableHead>Actions</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {keywords.map((kw) => (
                    <TableRow key={kw.id}>
                      {editingId === kw.id ? (
                        <>
                          <TableCell>
                            <Input
                              value={editTerm}
                              onChange={(e) => setEditTerm(e.target.value)}
                              className="h-8"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              value={editCategory}
                              onChange={(e) => setEditCategory(e.target.value)}
                              className="h-8 w-28"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              value={editPriority}
                              onChange={(e) => setEditPriority(e.target.value)}
                              className="h-8 w-16"
                            />
                          </TableCell>
                          <TableCell>-</TableCell>
                          <TableCell>-</TableCell>
                          <TableCell>-</TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              <Button size="icon" variant="ghost" onClick={saveEdit}>
                                <Check className="h-4 w-4 text-emerald-600" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => setEditingId(null)}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </>
                      ) : (
                        <>
                          <TableCell className="font-medium text-zinc-900">{kw.term}</TableCell>
                          <TableCell className="text-sm text-zinc-600">{kw.category || "-"}</TableCell>
                          <TableCell className="text-sm text-zinc-600">{kw.priority}</TableCell>
                          <TableCell>
                            <button onClick={() => isAdmin && toggleActive(kw)}>
                              <Badge variant={kw.isActive ? "success" : "secondary"}>
                                {kw.isActive ? "Active" : "Inactive"}
                              </Badge>
                            </button>
                          </TableCell>
                          <TableCell className="text-sm text-zinc-600">{kw.articleCount}</TableCell>
                          <TableCell className="text-xs text-zinc-500">
                            {new Date(kw.createdAt).toLocaleDateString("ja-JP")}
                          </TableCell>
                          {isAdmin && (
                            <TableCell>
                              <div className="flex gap-1">
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  onClick={() => startEdit(kw)}
                                >
                                  <Pencil className="h-4 w-4" />
                                </Button>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  onClick={() => deleteKeyword(kw.id)}
                                >
                                  <Trash2 className="h-4 w-4 text-red-500" />
                                </Button>
                              </div>
                            </TableCell>
                          )}
                        </>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
