/**
 * Manual sync script — fetches real App Store rankings from Apple RSS
 * for US and JP, estimates downloads from rank position, and stores
 * metrics in the database.
 *
 * Usage: npx tsx scripts/sync-now.ts
 */
import { PrismaClient } from "@prisma/client";
import { format } from "date-fns";

const prisma = new PrismaClient();

const COUNTRIES = ["US", "JP"];
const APPS_PER_COUNTRY = 30;

// Base daily downloads for #1 ranked app by country
const COUNTRY_BASE_DOWNLOADS: Record<string, number> = {
  US: 200000,
  JP: 120000,
};

const REVENUE_PER_DOWNLOAD: Record<string, number> = {
  US: 0.02,
  JP: 0.015,
};

interface AppleRssApp {
  id: string;
  name: string;
  url: string;
  artistName: string;
  artworkUrl100: string;
  genres: { genreId: string; name: string; url: string }[];
}

function estimateDownloadsFromRank(rank: number, country: string): number {
  const base = COUNTRY_BASE_DOWNLOADS[country] || 100000;
  return Math.round(base * Math.pow(rank, -0.75));
}

async function fetchAndSync(country: string) {
  const cc = country.toLowerCase();
  const url = `https://rss.applemarketingtools.com/api/v2/${cc}/apps/top-free/${APPS_PER_COUNTRY}/apps.json`;

  console.log(`[${country}] Fetching ${url}`);
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Apple RSS returned HTTP ${res.status} for ${country}`);
  }

  const data = await res.json();
  const apps: AppleRssApp[] = data.feed?.results || [];
  console.log(`[${country}] Got ${apps.length} apps from Apple RSS`);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStr = format(today, "yyyy-MM-dd");

  let synced = 0;
  for (let i = 0; i < apps.length; i++) {
    const rssApp = apps[i];
    const rank = i + 1;
    const downloads = estimateDownloadsFromRank(rank, country);
    const revenueRate = REVENUE_PER_DOWNLOAD[country] || 0.015;
    const revenue = Math.round(downloads * revenueRate);

    // Upsert app
    const app = await prisma.app.upsert({
      where: {
        sourceAppId_platform: {
          sourceAppId: rssApp.id,
          platform: "ios",
        },
      },
      update: {
        appName: rssApp.name,
        publisherName: rssApp.artistName,
        storeUrl: rssApp.url,
        iconUrl: rssApp.artworkUrl100,
        category: rssApp.genres?.[0]?.name || "Unknown",
        subcategory: rssApp.genres?.[1]?.name || undefined,
      },
      create: {
        sourceAppId: rssApp.id,
        appName: rssApp.name,
        publisherName: rssApp.artistName,
        storeUrl: rssApp.url,
        iconUrl: rssApp.artworkUrl100,
        platform: "ios",
        category: rssApp.genres?.[0]?.name || "Unknown",
        subcategory: rssApp.genres?.[1]?.name || undefined,
        countryScope: country,
        isFree: true,
      },
    });

    // Upsert today's metrics
    await prisma.appMetricsDaily.upsert({
      where: {
        appId_date_country: {
          appId: app.id,
          date: today,
          country,
        },
      },
      update: {
        estimatedDownloads: downloads,
        estimatedRevenue: revenue,
        rankOverall: rank,
      },
      create: {
        appId: app.id,
        date: today,
        country,
        estimatedDownloads: downloads,
        estimatedRevenue: revenue,
        rankOverall: rank,
      },
    });

    synced++;
    console.log(
      `  #${rank} ${rssApp.name} — ~${downloads.toLocaleString()} downloads/day`
    );
  }

  // Record sync job
  await prisma.syncJob.create({
    data: {
      sourceName: "apple_rss",
      jobType: "daily_sync",
      status: "completed",
      startedAt: new Date(),
      finishedAt: new Date(),
    },
  });

  console.log(`[${country}] Synced ${synced} apps\n`);
}

async function main() {
  console.log("=== App Store Sync ===\n");
  console.log(`Fetching real rankings from Apple RSS for: ${COUNTRIES.join(", ")}\n`);

  for (const country of COUNTRIES) {
    try {
      await fetchAndSync(country);
    } catch (error) {
      console.error(`[${country}] Failed:`, error);
    }
  }

  console.log("Sync complete!");
}

main()
  .catch((e) => {
    console.error("Sync error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
