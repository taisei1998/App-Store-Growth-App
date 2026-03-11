import {
  MarketIntelligenceProvider,
  AppInfo,
  DailyMetrics,
  ProviderStatus,
  FetchOptions,
} from "@/types/provider";

export class AppfiguresProvider implements MarketIntelligenceProvider {
  readonly name = "appfigures";
  private baseUrl = "https://api.appfigures.com/v2";
  private apiKey: string;

  constructor(apiKey?: string) {
    this.apiKey = apiKey || process.env.APPFIGURES_API_KEY || "";
  }

  private get headers(): Record<string, string> {
    return {
      Authorization: `Bearer ${this.apiKey}`,
      "Content-Type": "application/json",
    };
  }

  async checkConnection(): Promise<ProviderStatus> {
    if (!this.apiKey) {
      return {
        name: this.name,
        connected: false,
        error: "API key not configured",
      };
    }

    try {
      const response = await fetch(`${this.baseUrl}/users/me`, {
        headers: this.headers,
      });

      if (response.ok) {
        return { name: this.name, connected: true };
      }

      return {
        name: this.name,
        connected: false,
        error: `API returned status ${response.status}`,
      };
    } catch (error) {
      return {
        name: this.name,
        connected: false,
        error: error instanceof Error ? error.message : "Connection failed",
      };
    }
  }

  async fetchTopApps(options: FetchOptions): Promise<AppInfo[]> {
    // Scaffold: In production, this would call Appfigures' rankings/top endpoint
    // GET /v2/ranks/top?country={country}&category={category}&date={date}
    try {
      const params = new URLSearchParams({
        country: options.country || "US",
        ...(options.category && { category: options.category }),
        start_date: options.startDate,
        end_date: options.endDate,
        ...(options.limit && { count: String(options.limit) }),
      });

      const response = await fetch(
        `${this.baseUrl}/ranks/top?${params.toString()}`,
        { headers: this.headers }
      );

      if (!response.ok) {
        throw new Error(`Appfigures API error: ${response.status}`);
      }

      const data = await response.json();
      return this.mapToAppInfo(data);
    } catch (error) {
      console.error("[AppfiguresProvider] fetchTopApps error:", error);
      return [];
    }
  }

  async fetchDailyMetrics(
    sourceAppIds: string[],
    options: FetchOptions
  ): Promise<DailyMetrics[]> {
    // Scaffold: In production, this calls Appfigures' sales/dates endpoint
    // GET /v2/sales/dates/{start_date}/{end_date}?products={ids}&country={country}&group_by=date,product
    try {
      const params = new URLSearchParams({
        products: sourceAppIds.join(","),
        country: options.country || "US",
        group_by: "date,product",
      });

      const response = await fetch(
        `${this.baseUrl}/sales/dates/${options.startDate}/${options.endDate}?${params.toString()}`,
        { headers: this.headers }
      );

      if (!response.ok) {
        throw new Error(`Appfigures API error: ${response.status}`);
      }

      const data = await response.json();
      return this.mapToDailyMetrics(data, options.country || "US");
    } catch (error) {
      console.error("[AppfiguresProvider] fetchDailyMetrics error:", error);
      return [];
    }
  }

  async fetchAppDetails(sourceAppId: string): Promise<AppInfo | null> {
    try {
      const response = await fetch(
        `${this.baseUrl}/products/${sourceAppId}`,
        { headers: this.headers }
      );

      if (!response.ok) return null;

      const data = await response.json();
      return {
        sourceAppId: String(data.id),
        appName: data.name || "",
        publisherName: data.developer || "",
        storeUrl: data.store_url || "",
        iconUrl: data.icon || "",
        platform: "ios",
        category: data.category || "",
        subcategory: data.subcategory,
        isFree: data.price === 0,
      };
    } catch (error) {
      console.error("[AppfiguresProvider] fetchAppDetails error:", error);
      return null;
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private mapToAppInfo(data: any[]): AppInfo[] {
    if (!Array.isArray(data)) return [];
    return data.map((item) => ({
      sourceAppId: String(item.id || item.product_id),
      appName: item.name || item.product_name || "",
      publisherName: item.developer || item.publisher || "",
      storeUrl: item.store_url || "",
      iconUrl: item.icon || "",
      platform: "ios",
      category: item.category || "",
      subcategory: item.subcategory,
      isFree: item.price === 0,
    }));
  }

  private mapToDailyMetrics(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    data: Record<string, any>,
    country: string
  ): DailyMetrics[] {
    const metrics: DailyMetrics[] = [];

    for (const [date, products] of Object.entries(data)) {
      if (typeof products !== "object" || products === null) continue;
      for (const [productId, values] of Object.entries(
        products as Record<string, { downloads?: number; revenue?: number }>
      )) {
        metrics.push({
          sourceAppId: productId,
          date,
          country,
          estimatedDownloads: values?.downloads || 0,
          estimatedRevenue: values?.revenue || 0,
        });
      }
    }

    return metrics;
  }
}
