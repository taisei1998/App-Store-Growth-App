"use client";

import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { RankingType, Period } from "@/types/rankings";

interface RankingFiltersProps {
  type: RankingType;
  period: Period;
  country: string;
  category: string;
  isFree: string;
  minDownloads: string;
  minGrowthRate: string;
  onTypeChange: (value: RankingType) => void;
  onPeriodChange: (value: Period) => void;
  onCountryChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onIsFreeChange: (value: string) => void;
  onMinDownloadsChange: (value: string) => void;
  onMinGrowthRateChange: (value: string) => void;
  onApply: () => void;
}

const rankingTypes = [
  { value: "total_downloads", label: "Total Downloads" },
  { value: "download_growth_rate", label: "Growth Rate" },
  { value: "absolute_downloads", label: "Absolute Downloads" },
  { value: "absolute_growth_rate", label: "Abs. Growth Rate" },
];

const periods = [
  { value: "1d", label: "1 Day" },
  { value: "1w", label: "1 Week" },
  { value: "1m", label: "1 Month" },
  { value: "2m", label: "2 Months" },
  { value: "3m", label: "3 Months" },
];

const countries = [
  { value: "US", label: "United States" },
  { value: "JP", label: "Japan" },
  { value: "GB", label: "United Kingdom" },
  { value: "DE", label: "Germany" },
  { value: "KR", label: "South Korea" },
  { value: "CN", label: "China" },
  { value: "FR", label: "France" },
  { value: "BR", label: "Brazil" },
  { value: "IN", label: "India" },
  { value: "AU", label: "Australia" },
];

const categories = [
  { value: "", label: "All Categories" },
  { value: "Games", label: "Games" },
  { value: "Business", label: "Business" },
  { value: "Education", label: "Education" },
  { value: "Entertainment", label: "Entertainment" },
  { value: "Finance", label: "Finance" },
  { value: "Health & Fitness", label: "Health & Fitness" },
  { value: "Lifestyle", label: "Lifestyle" },
  { value: "Music", label: "Music" },
  { value: "Photo & Video", label: "Photo & Video" },
  { value: "Productivity", label: "Productivity" },
  { value: "Shopping", label: "Shopping" },
  { value: "Social Networking", label: "Social Networking" },
  { value: "Travel", label: "Travel" },
  { value: "Utilities", label: "Utilities" },
];

const freeOptions = [
  { value: "", label: "All" },
  { value: "true", label: "Free" },
  { value: "false", label: "Paid" },
];

export function RankingFilters({
  type,
  period,
  country,
  category,
  isFree,
  minDownloads,
  minGrowthRate,
  onTypeChange,
  onPeriodChange,
  onCountryChange,
  onCategoryChange,
  onIsFreeChange,
  onMinDownloadsChange,
  onMinGrowthRateChange,
  onApply,
}: RankingFiltersProps) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-7">
        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-500">Ranking Type</label>
          <Select
            options={rankingTypes}
            value={type}
            onChange={(e) => onTypeChange(e.target.value as RankingType)}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-500">Period</label>
          <Select
            options={periods}
            value={period}
            onChange={(e) => onPeriodChange(e.target.value as Period)}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-500">Country</label>
          <Select
            options={countries}
            value={country}
            onChange={(e) => onCountryChange(e.target.value)}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-500">Category</label>
          <Select
            options={categories}
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-500">Pricing</label>
          <Select
            options={freeOptions}
            value={isFree}
            onChange={(e) => onIsFreeChange(e.target.value)}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-500">Min Downloads</label>
          <Input
            type="number"
            placeholder="0"
            value={minDownloads}
            onChange={(e) => onMinDownloadsChange(e.target.value)}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-500">Min Growth Rate</label>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              step="0.01"
              placeholder="0"
              value={minGrowthRate}
              onChange={(e) => onMinGrowthRateChange(e.target.value)}
            />
            <Button onClick={onApply} size="sm">
              Apply
            </Button>
          </div>
        </div>
      </div>
      <p className="mt-3 text-[11px] text-zinc-400">
        Downloads are estimated based on third-party market intelligence data.
      </p>
    </div>
  );
}
