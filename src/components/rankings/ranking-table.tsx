"use client";

import Image from "next/image";
import Link from "next/link";
import { ExternalLink, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { RankingEntry } from "@/types/rankings";
import { formatNumber, formatPercent, formatGrowth } from "@/lib/utils";

interface RankingTableProps {
  entries: RankingEntry[];
  isLoading?: boolean;
}

function GrowthIndicator({ rate }: { rate: number }) {
  if (rate > 0.01) {
    return <TrendingUp className="h-4 w-4 text-emerald-600" />;
  }
  if (rate < -0.01) {
    return <TrendingDown className="h-4 w-4 text-red-500" />;
  }
  return <Minus className="h-4 w-4 text-zinc-400" />;
}

export function RankingTable({ entries, isLoading }: RankingTableProps) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="h-12 animate-pulse rounded-lg bg-zinc-100" />
        ))}
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 py-16">
        <Trophy className="h-10 w-10 text-zinc-300" />
        <p className="mt-3 text-sm font-medium text-zinc-600">No ranking data available</p>
        <p className="mt-1 text-xs text-zinc-400">
          Data will appear here once the sync job completes.
        </p>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-12">#</TableHead>
          <TableHead>App</TableHead>
          <TableHead>Publisher</TableHead>
          <TableHead>Category</TableHead>
          <TableHead>Country</TableHead>
          <TableHead className="text-right">Downloads</TableHead>
          <TableHead className="text-right">Prev Downloads</TableHead>
          <TableHead className="text-right">Growth Rate</TableHead>
          <TableHead className="text-right">Abs. Growth</TableHead>
          <TableHead className="w-10" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {entries.map((entry) => (
          <TableRow key={entry.appId}>
            <TableCell className="font-bold text-zinc-400">{entry.rank}</TableCell>
            <TableCell>
              <Link
                href={`/apps/${entry.appId}`}
                className="flex items-center gap-3 hover:underline"
              >
                {entry.iconUrl ? (
                  <Image
                    src={entry.iconUrl}
                    alt={entry.appName}
                    width={32}
                    height={32}
                    className="rounded-lg"
                  />
                ) : (
                  <div className="h-8 w-8 rounded-lg bg-zinc-200" />
                )}
                <div>
                  <p className="font-medium text-zinc-900 text-sm">{entry.appName}</p>
                  <Badge variant={entry.isFree ? "secondary" : "outline"} className="mt-0.5 text-[10px]">
                    {entry.isFree ? "Free" : "Paid"}
                  </Badge>
                </div>
              </Link>
            </TableCell>
            <TableCell className="text-zinc-600 text-sm">{entry.publisherName}</TableCell>
            <TableCell>
              {entry.category && (
                <Badge variant="secondary" className="text-xs">{entry.category}</Badge>
              )}
            </TableCell>
            <TableCell className="text-sm">{entry.country}</TableCell>
            <TableCell className="text-right font-medium tabular-nums">
              {formatNumber(entry.currentDownloads)}
            </TableCell>
            <TableCell className="text-right text-zinc-500 tabular-nums">
              {formatNumber(entry.previousDownloads)}
            </TableCell>
            <TableCell className="text-right">
              <div className="flex items-center justify-end gap-1.5">
                <GrowthIndicator rate={entry.growthRate} />
                <span
                  className={
                    entry.growthRate > 0
                      ? "text-emerald-600 font-medium tabular-nums"
                      : entry.growthRate < 0
                      ? "text-red-500 font-medium tabular-nums"
                      : "text-zinc-500 tabular-nums"
                  }
                >
                  {formatPercent(entry.growthRate)}
                </span>
              </div>
            </TableCell>
            <TableCell className="text-right tabular-nums">
              <span
                className={
                  entry.absoluteGrowth > 0
                    ? "text-emerald-600"
                    : entry.absoluteGrowth < 0
                    ? "text-red-500"
                    : "text-zinc-500"
                }
              >
                {formatGrowth(entry.absoluteGrowth)}
              </span>
            </TableCell>
            <TableCell>
              {entry.storeUrl && (
                <a
                  href={entry.storeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-zinc-400 hover:text-zinc-600"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function Trophy(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" /><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" /><path d="M4 22h16" /><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" /><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" /><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </svg>
  );
}
