"use client";

import { Suspense, useEffect, useState, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { RankingTable } from "@/components/rankings/ranking-table";
import { RankingFilters } from "@/components/rankings/ranking-filters";
import { RankingEntry, RankingType, Period } from "@/types/rankings";

function RankingsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [type, setType] = useState<RankingType>(
    (searchParams.get("type") as RankingType) || "total_downloads"
  );
  const [period, setPeriod] = useState<Period>(
    (searchParams.get("period") as Period) || "1m"
  );
  const [country, setCountry] = useState(searchParams.get("country") || "US");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [isFree, setIsFree] = useState(searchParams.get("isFree") || "");
  const [minDownloads, setMinDownloads] = useState(searchParams.get("minDownloads") || "");
  const [minGrowthRate, setMinGrowthRate] = useState(searchParams.get("minGrowthRate") || "");

  const [entries, setEntries] = useState<RankingEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRankings = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    const params = new URLSearchParams({
      type,
      period,
      country,
      ...(category && { category }),
      ...(isFree && { isFree }),
      ...(minDownloads && { minDownloads }),
      ...(minGrowthRate && { minGrowthRate }),
      limit: "30",
    });

    try {
      const res = await fetch(`/api/rankings?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch rankings");
      const data = await res.json();
      setEntries(data.rankings || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setIsLoading(false);
    }
  }, [type, period, country, category, isFree, minDownloads, minGrowthRate]);

  useEffect(() => {
    fetchRankings();
  }, [fetchRankings]);

  function handleApply() {
    const params = new URLSearchParams({ type, period, country });
    if (category) params.set("category", category);
    if (isFree) params.set("isFree", isFree);
    if (minDownloads) params.set("minDownloads", minDownloads);
    if (minGrowthRate) params.set("minGrowthRate", minGrowthRate);
    router.push(`/rankings?${params.toString()}`);
    fetchRankings();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900">Rankings</h1>
        <p className="mt-1 text-sm text-zinc-500">
          App download rankings and growth metrics
        </p>
      </div>

      <RankingFilters
        type={type}
        period={period}
        country={country}
        category={category}
        isFree={isFree}
        minDownloads={minDownloads}
        minGrowthRate={minGrowthRate}
        onTypeChange={setType}
        onPeriodChange={setPeriod}
        onCountryChange={setCountry}
        onCategoryChange={setCategory}
        onIsFreeChange={setIsFree}
        onMinDownloadsChange={setMinDownloads}
        onMinGrowthRateChange={setMinGrowthRate}
        onApply={handleApply}
      />

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}

      <div className="rounded-xl border border-zinc-200 bg-white">
        <RankingTable entries={entries} isLoading={isLoading} />
      </div>
    </div>
  );
}

export default function RankingsPage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="space-y-6">
            <div>
              <div className="h-8 w-32 animate-pulse rounded bg-zinc-200" />
              <div className="mt-2 h-4 w-64 animate-pulse rounded bg-zinc-100" />
            </div>
            <div className="h-16 animate-pulse rounded-xl bg-zinc-100" />
            <div className="space-y-3">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="h-12 animate-pulse rounded bg-zinc-100" />
              ))}
            </div>
          </div>
        }
      >
        <RankingsContent />
      </Suspense>
    </AppShell>
  );
}
