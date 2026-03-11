export type RankingType =
  | "total_downloads"
  | "download_growth_rate"
  | "absolute_downloads"
  | "absolute_growth_rate";

export type Period = "1d" | "1w" | "1m" | "2m" | "3m";

export interface RankingEntry {
  rank: number;
  appId: string;
  sourceAppId: string;
  iconUrl: string | null;
  appName: string;
  publisherName: string;
  category: string | null;
  country: string;
  currentDownloads: number;
  previousDownloads: number;
  growthRate: number;
  absoluteGrowth: number;
  storeUrl: string | null;
  isFree: boolean;
}

export interface RankingFilters {
  country?: string;
  category?: string;
  isFree?: boolean | null;
  period: Period;
  minDownloads?: number;
  minGrowthRate?: number;
  limit?: number;
}

export interface DashboardSummary {
  totalAppsTracked: number;
  totalCountries: number;
  lastSyncTime: string | null;
  topGrowing: RankingEntry[];
  topDownloads: RankingEntry[];
  syncStatus: "idle" | "running" | "error";
}
