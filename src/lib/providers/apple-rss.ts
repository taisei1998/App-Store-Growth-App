import {
  MarketIntelligenceProvider,
  AppInfo,
  DailyMetrics,
  ProviderStatus,
  FetchOptions,
} from "@/types/provider";

/**
 * Apple RSS Feed Provider
 *
 * Fetches real top app chart data from Apple's free RSS feeds.
 * Downloads are estimated from chart rank using a power-law model
 * calibrated against publicly available market research:
 *   - US App Store: ~200K downloads/day for #1 free app
 *   - JP App Store: ~120K downloads/day for #1 free app
 *   - Downloads ≈ baseForCountry * rank^(-0.75)
 *
 * Feed URL format:
 *   https://rss.applemarketingtools.com/api/v2/{country}/apps/top-free/{limit}/apps.json
 */

interface AppleRssApp {
  id: string;
  name: string;
  url: string;
  artistName: string;
  artworkUrl100: string;
  genres: { genreId: string; name: string; url: string }[];
  releaseDate?: string;
}

interface AppleRssFeed {
  feed: {
    title: string;
    results: AppleRssApp[];
  };
}

// Base daily downloads for #1 ranked app by country (calibrated from public data)
const COUNTRY_BASE_DOWNLOADS: Record<string, number> = {
  US: 200000,
  JP: 120000,
};

// Revenue per download estimates (ad-supported free apps)
const REVENUE_PER_DOWNLOAD: Record<string, number> = {
  US: 0.02,
  JP: 0.015,
};

/**
 * Estimate daily downloads from chart rank using power-law model.
 * Research shows app store downloads follow: downloads ≈ C * rank^(-α)
 * where α ≈ 0.75 for top charts.
 */
function estimateDownloadsFromRank(rank: number, country: string): number {
  const base = COUNTRY_BASE_DOWNLOADS[country] || 100000;
  const alpha = 0.75;
  return Math.round(base * Math.pow(rank, -alpha));
}

function estimateRevenueFromDownloads(downloads: number, country: string): number {
  const ratePerDownload = REVENUE_PER_DOWNLOAD[country] || 0.015;
  return Math.round(downloads * ratePerDownload);
}

export class AppleRssProvider implements MarketIntelligenceProvider {
  readonly name = "apple_rss";

  private buildFeedUrl(country: string, limit: number): string {
    const cc = country.toLowerCase();
    return `https://rss.applemarketingtools.com/api/v2/${cc}/apps/top-free/${limit}/apps.json`;
  }

  async checkConnection(): Promise<ProviderStatus> {
    try {
      const res = await fetch(this.buildFeedUrl("us", 1));
      if (res.ok) {
        return { name: this.name, connected: true };
      }
      return {
        name: this.name,
        connected: false,
        error: `HTTP ${res.status}`,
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
    const country = options.country || "US";
    const limit = options.limit || 25;

    try {
      const url = this.buildFeedUrl(country, limit);
      console.log(`[AppleRSS] Fetching ${url}`);

      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) {
        throw new Error(`Apple RSS returned HTTP ${res.status}`);
      }

      const data: AppleRssFeed = await res.json();
      const results = data.feed?.results || [];

      return results.map((app) => ({
        sourceAppId: app.id,
        appName: app.name,
        publisherName: app.artistName,
        storeUrl: app.url,
        iconUrl: app.artworkUrl100,
        platform: "ios",
        category: app.genres?.[0]?.name || "Unknown",
        subcategory: app.genres?.[1]?.name,
        isFree: true,
      }));
    } catch (error) {
      console.error("[AppleRSS] fetchTopApps error:", error);
      return [];
    }
  }

  /**
   * Generate daily metrics from current rank positions.
   * Since Apple RSS only gives current rankings (not historical),
   * we record today's snapshot as a daily metric entry.
   */
  async fetchDailyMetrics(
    sourceAppIds: string[],
    options: FetchOptions
  ): Promise<DailyMetrics[]> {
    const country = options.country || "US";
    const limit = Math.max(sourceAppIds.length, 100);

    try {
      const url = this.buildFeedUrl(country, limit);
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) {
        throw new Error(`Apple RSS returned HTTP ${res.status}`);
      }

      const data: AppleRssFeed = await res.json();
      const results = data.feed?.results || [];
      const today = new Date().toISOString().split("T")[0];

      const metrics: DailyMetrics[] = [];

      for (let i = 0; i < results.length; i++) {
        const app = results[i];
        const rank = i + 1;

        // Only include apps we're tracking, or all if no filter
        if (sourceAppIds.length > 0 && !sourceAppIds.includes(app.id)) {
          continue;
        }

        const downloads = estimateDownloadsFromRank(rank, country);
        const revenue = estimateRevenueFromDownloads(downloads, country);

        metrics.push({
          sourceAppId: app.id,
          date: today,
          country,
          estimatedDownloads: downloads,
          estimatedRevenue: revenue,
          rankOverall: rank,
        });
      }

      return metrics;
    } catch (error) {
      console.error("[AppleRSS] fetchDailyMetrics error:", error);
      return [];
    }
  }

  async fetchAppDetails(sourceAppId: string): Promise<AppInfo | null> {
    // Use iTunes Lookup API for individual app details
    try {
      const res = await fetch(
        `https://itunes.apple.com/lookup?id=${sourceAppId}`
      );
      if (!res.ok) return null;

      const data = await res.json();
      const result = data.results?.[0];
      if (!result) return null;

      return {
        sourceAppId: String(result.trackId),
        appName: result.trackName,
        publisherName: result.artistName,
        storeUrl: result.trackViewUrl,
        iconUrl: result.artworkUrl100,
        platform: "ios",
        category: result.primaryGenreName || "",
        isFree: result.price === 0,
      };
    } catch (error) {
      console.error("[AppleRSS] fetchAppDetails error:", error);
      return null;
    }
  }
}
