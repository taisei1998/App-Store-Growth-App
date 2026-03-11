import { prisma } from "@/lib/prisma";
import { RankingEntry, RankingFilters, RankingType, Period } from "@/types/rankings";
import { subDays, subMonths, format } from "date-fns";

const GROWTH_RATE_THRESHOLD = parseInt(
  process.env.GROWTH_RATE_THRESHOLD || "100",
  10
);
const MIN_BASELINE_DOWNLOADS = parseInt(
  process.env.MIN_BASELINE_DOWNLOADS || "10",
  10
);

function getPeriodDates(period: Period): { start: Date; end: Date; prevStart: Date; prevEnd: Date } {
  const end = new Date();
  let start: Date;
  let prevStart: Date;
  let prevEnd: Date;

  switch (period) {
    case "1d":
      start = subDays(end, 1);
      prevEnd = subDays(start, 1);
      prevStart = subDays(prevEnd, 1);
      break;
    case "1w":
      start = subDays(end, 7);
      prevEnd = subDays(start, 1);
      prevStart = subDays(prevEnd, 7);
      break;
    case "1m":
      start = subMonths(end, 1);
      prevEnd = subDays(start, 1);
      prevStart = subMonths(prevEnd, 1);
      break;
    case "2m":
      start = subMonths(end, 2);
      prevEnd = subDays(start, 1);
      prevStart = subMonths(prevEnd, 2);
      break;
    case "3m":
      start = subMonths(end, 3);
      prevEnd = subDays(start, 1);
      prevStart = subMonths(prevEnd, 3);
      break;
    default:
      start = subMonths(end, 1);
      prevEnd = subDays(start, 1);
      prevStart = subMonths(prevEnd, 1);
  }

  return { start, end, prevStart, prevEnd };
}

export async function getRankings(
  type: RankingType,
  filters: RankingFilters
): Promise<RankingEntry[]> {
  const { start, end, prevStart, prevEnd } = getPeriodDates(filters.period);
  const limit = filters.limit || 30;

  const startStr = format(start, "yyyy-MM-dd");
  const endStr = format(end, "yyyy-MM-dd");
  const prevStartStr = format(prevStart, "yyyy-MM-dd");
  const prevEndStr = format(prevEnd, "yyyy-MM-dd");

  const countryFilter = filters.country || "US";

  // Build where conditions for apps
  const appWhere: Record<string, unknown> = {};
  if (filters.category) appWhere.category = filters.category;
  if (filters.isFree !== null && filters.isFree !== undefined) {
    appWhere.isFree = filters.isFree;
  }

  // Get apps with current period metrics
  const apps = await prisma.app.findMany({
    where: appWhere,
    include: {
      metrics: {
        where: {
          country: countryFilter,
          date: { gte: new Date(prevStartStr), lte: new Date(endStr) },
        },
        orderBy: { date: "asc" },
      },
    },
  });

  const entries: RankingEntry[] = [];

  for (const app of apps) {
    const currentMetrics = app.metrics.filter(
      (m) => m.date >= new Date(startStr) && m.date <= new Date(endStr)
    );
    const prevMetrics = app.metrics.filter(
      (m) => m.date >= new Date(prevStartStr) && m.date <= new Date(prevEndStr)
    );

    const currentDownloads = currentMetrics.reduce(
      (sum, m) => sum + m.estimatedDownloads,
      0
    );
    const previousDownloads = prevMetrics.reduce(
      (sum, m) => sum + m.estimatedDownloads,
      0
    );

    // Skip noisy apps with very small baselines
    if (currentDownloads < MIN_BASELINE_DOWNLOADS && previousDownloads < MIN_BASELINE_DOWNLOADS) {
      continue;
    }

    if (filters.minDownloads && currentDownloads < filters.minDownloads) {
      continue;
    }

    const absoluteGrowth = currentDownloads - previousDownloads;
    const growthRate =
      (currentDownloads - previousDownloads) /
      Math.max(previousDownloads, GROWTH_RATE_THRESHOLD);

    if (filters.minGrowthRate && growthRate < filters.minGrowthRate) {
      continue;
    }

    entries.push({
      rank: 0,
      appId: app.id,
      sourceAppId: app.sourceAppId,
      iconUrl: app.iconUrl,
      appName: app.appName,
      publisherName: app.publisherName,
      category: app.category,
      country: countryFilter,
      currentDownloads,
      previousDownloads,
      growthRate,
      absoluteGrowth,
      storeUrl: app.storeUrl,
      isFree: app.isFree,
    });
  }

  // Sort based on ranking type
  switch (type) {
    case "total_downloads":
    case "absolute_downloads":
      entries.sort((a, b) => b.currentDownloads - a.currentDownloads);
      break;
    case "download_growth_rate":
    case "absolute_growth_rate":
      entries.sort((a, b) => b.growthRate - a.growthRate);
      break;
  }

  // Assign ranks and limit
  return entries.slice(0, limit).map((entry, index) => ({
    ...entry,
    rank: index + 1,
  }));
}

export async function getDashboardSummary() {
  const [totalApps, countries, lastSync] = await Promise.all([
    prisma.app.count(),
    prisma.appMetricsDaily.groupBy({ by: ["country"] }).then((r) => r.length),
    prisma.syncJob.findFirst({
      where: { status: "completed" },
      orderBy: { finishedAt: "desc" },
    }),
  ]);

  const runningSyncs = await prisma.syncJob.count({
    where: { status: "running" },
  });

  const topGrowing = await getRankings("download_growth_rate", {
    period: "1m",
    limit: 5,
  });

  const topDownloads = await getRankings("total_downloads", {
    period: "1m",
    limit: 5,
  });

  return {
    totalAppsTracked: totalApps,
    totalCountries: countries || 1,
    lastSyncTime: lastSync?.finishedAt?.toISOString() || null,
    topGrowing,
    topDownloads,
    syncStatus: runningSyncs > 0 ? ("running" as const) : ("idle" as const),
  };
}

export async function getAppDetail(appId: string) {
  const app = await prisma.app.findUnique({
    where: { id: appId },
    include: {
      metrics: {
        orderBy: { date: "desc" },
        take: 90,
      },
    },
  });

  return app;
}
