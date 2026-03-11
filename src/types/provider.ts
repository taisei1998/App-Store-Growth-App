export interface AppInfo {
  sourceAppId: string;
  appName: string;
  publisherName: string;
  storeUrl: string;
  iconUrl: string;
  platform: string;
  category: string;
  subcategory?: string;
  isFree: boolean;
}

export interface DailyMetrics {
  sourceAppId: string;
  date: string;
  country: string;
  estimatedDownloads: number;
  estimatedRevenue: number;
  rankOverall?: number;
  rankCategory?: number;
}

export interface ProviderStatus {
  name: string;
  connected: boolean;
  lastSync?: Date;
  error?: string;
  rateLimitRemaining?: number;
}

export interface FetchOptions {
  country?: string;
  category?: string;
  startDate: string;
  endDate: string;
  limit?: number;
}

export interface MarketIntelligenceProvider {
  readonly name: string;

  checkConnection(): Promise<ProviderStatus>;

  fetchTopApps(options: FetchOptions): Promise<AppInfo[]>;

  fetchDailyMetrics(
    sourceAppIds: string[],
    options: FetchOptions
  ): Promise<DailyMetrics[]>;

  fetchAppDetails(sourceAppId: string): Promise<AppInfo | null>;
}
