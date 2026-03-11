/**
 * Scheduled Data Sync Service
 *
 * This module provides the sync architecture for pulling data from
 * market intelligence providers and storing it in the local database.
 *
 * In production, this would be triggered by:
 * - A cron job (e.g., via node-cron, Vercel Cron, or system crontab)
 * - A webhook endpoint
 * - A manual trigger from the admin UI
 *
 * Example cron setup (run daily at 2 AM):
 *   0 2 * * * curl -X POST http://localhost:3000/api/sync/trigger
 */

import { prisma } from "@/lib/prisma";
import { getDefaultProvider } from "@/lib/providers/registry";
import { format, subDays } from "date-fns";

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
