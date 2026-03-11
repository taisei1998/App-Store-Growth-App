/**
 * Scheduled Data Sync Service
 *
 * Pulls real app ranking data from Apple RSS feeds for US and JP
 * and stores estimated download metrics in the database.
 *
 * Runs automatically at 3:00 AM JST (18:00 UTC) via node-cron.
 * Can also be triggered manually via POST /api/sync/trigger
 */

import { prisma } from "@/lib/prisma";
import { getDefaultProvider } from "@/lib/providers/registry";
import { format, subDays } from "date-fns";

const SYNC_COUNTRIES = ["US", "JP"];

/**
 * Sync all supported countries (US and JP).
 */
export async function runDailySync() {
  console.log(`[Sync] Starting daily sync for ${SYNC_COUNTRIES.join(", ")}...`);
  const results = [];
  for (const country of SYNC_COUNTRIES) {
    const result = await runFullSync(country);
    results.push({ country, ...result });
    console.log(
      `[Sync] ${country}: ${result.success ? "completed" : "failed"}`
    );
  }
  console.log("[Sync] Daily sync finished.");
  return results;
}

export async function runFullSync(country: string = "US") {
  const provider = getDefaultProvider();

  // Create sync job record
  const job = await prisma.syncJob.create({
    data: {
      sourceName: provider.name,
      jobType: "full_sync",
      status: "running",
      startedAt: new Date(),
    },
  });

  try {
    const endDate = format(new Date(), "yyyy-MM-dd");
    const startDate = format(subDays(new Date(), 7), "yyyy-MM-dd");

    // Step 1: Fetch top apps
    const apps = await provider.fetchTopApps({
      country,
      startDate,
      endDate,
      limit: 200,
    });

    // Step 2: Upsert apps into database
    for (const appInfo of apps) {
      await prisma.app.upsert({
        where: {
          sourceAppId_platform: {
            sourceAppId: appInfo.sourceAppId,
            platform: appInfo.platform,
          },
        },
        update: {
          appName: appInfo.appName,
          publisherName: appInfo.publisherName,
          storeUrl: appInfo.storeUrl,
          iconUrl: appInfo.iconUrl,
          category: appInfo.category,
          subcategory: appInfo.subcategory,
          isFree: appInfo.isFree,
        },
        create: {
          sourceAppId: appInfo.sourceAppId,
          appName: appInfo.appName,
          publisherName: appInfo.publisherName,
          storeUrl: appInfo.storeUrl,
          iconUrl: appInfo.iconUrl,
          platform: appInfo.platform,
          category: appInfo.category,
          subcategory: appInfo.subcategory,
          countryScope: country,
          isFree: appInfo.isFree,
        },
      });
    }

    // Step 3: Fetch daily metrics for all tracked apps
    const trackedApps = await prisma.app.findMany({
      select: { sourceAppId: true },
    });

    const sourceIds = trackedApps.map((a) => a.sourceAppId);
    const metricsStartDate = format(subDays(new Date(), 90), "yyyy-MM-dd");

    if (sourceIds.length > 0) {
      const metrics = await provider.fetchDailyMetrics(sourceIds, {
        country,
        startDate: metricsStartDate,
        endDate,
      });

      // Step 4: Upsert metrics
      for (const metric of metrics) {
        const app = await prisma.app.findFirst({
          where: { sourceAppId: metric.sourceAppId },
        });
        if (!app) continue;

        await prisma.appMetricsDaily.upsert({
          where: {
            appId_date_country: {
              appId: app.id,
              date: new Date(metric.date),
              country: metric.country,
            },
          },
          update: {
            estimatedDownloads: metric.estimatedDownloads,
            estimatedRevenue: metric.estimatedRevenue,
            rankOverall: metric.rankOverall,
            rankCategory: metric.rankCategory,
          },
          create: {
            appId: app.id,
            date: new Date(metric.date),
            country: metric.country,
            estimatedDownloads: metric.estimatedDownloads,
            estimatedRevenue: metric.estimatedRevenue,
            rankOverall: metric.rankOverall,
            rankCategory: metric.rankCategory,
          },
        });
      }
    }

    // Mark job as completed
    await prisma.syncJob.update({
      where: { id: job.id },
      data: {
        status: "completed",
        finishedAt: new Date(),
      },
    });

    return { success: true, jobId: job.id };
  } catch (error) {
    // Mark job as failed
    await prisma.syncJob.update({
      where: { id: job.id },
      data: {
        status: "failed",
        finishedAt: new Date(),
        errorMessage:
          error instanceof Error ? error.message : "Unknown error",
      },
    });

    return { success: false, jobId: job.id, error };
  }
}
