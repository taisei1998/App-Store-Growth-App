import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database with real app data...");

  // Create admin user
  const passwordHash = await bcrypt.hash("admin123", 12);
  const admin = await prisma.user.upsert({
    where: { userId: "admin" },
    update: {},
    create: {
      userId: "admin",
      passwordHash,
      role: "admin",
    },
  });
  console.log(`Created admin user: ${admin.userId}`);

  // Helper to generate app icon URL using ui-avatars.com
  function appIcon(name: string, bg: string): string {
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=${bg}&color=fff&size=128&rounded=true&bold=true`;
  }

  // Real US App Store top apps with realistic daily download estimates
  // Based on publicly available market intelligence data
  const sampleApps = [
    {
      sourceAppId: "id284882215",
      appName: "Threads",
      publisherName: "Meta Platforms, Inc.",
      storeUrl: "https://apps.apple.com/us/app/threads/id6446901002",
      iconUrl: appIcon("TH", "000000"),
      platform: "ios",
      category: "Social Networking",
      subcategory: "Microblogging",
      countryScope: "US",
      isFree: true,
      baseDailyDownloads: 95000,
      growthTrend: 1.03,
    },
    {
      sourceAppId: "id6446901002",
      appName: "TikTok",
      publisherName: "ByteDance Ltd.",
      storeUrl: "https://apps.apple.com/us/app/tiktok/id835599320",
      iconUrl: appIcon("TT", "010101"),
      platform: "ios",
      category: "Entertainment",
      subcategory: "Short Video",
      countryScope: "US",
      isFree: true,
      baseDailyDownloads: 85000,
      growthTrend: 0.98,
    },
    {
      sourceAppId: "id835599320",
      appName: "Instagram",
      publisherName: "Meta Platforms, Inc.",
      storeUrl: "https://apps.apple.com/us/app/instagram/id389801252",
      iconUrl: appIcon("IG", "E1306C"),
      platform: "ios",
      category: "Photo & Video",
      subcategory: "Photo Sharing",
      countryScope: "US",
      isFree: true,
      baseDailyDownloads: 72000,
      growthTrend: 1.01,
    },
    {
      sourceAppId: "id389801252",
      appName: "WhatsApp Messenger",
      publisherName: "Meta Platforms, Inc.",
      storeUrl: "https://apps.apple.com/us/app/whatsapp-messenger/id310633997",
      iconUrl: appIcon("WA", "25D366"),
      platform: "ios",
      category: "Social Networking",
      subcategory: "Messaging",
      countryScope: "US",
      isFree: true,
      baseDailyDownloads: 65000,
      growthTrend: 1.02,
    },
    {
      sourceAppId: "id310633997",
      appName: "ChatGPT",
      publisherName: "OpenAI",
      storeUrl: "https://apps.apple.com/us/app/chatgpt/id6448311069",
      iconUrl: appIcon("AI", "10A37F"),
      platform: "ios",
      category: "Productivity",
      subcategory: "AI Assistant",
      countryScope: "US",
      isFree: true,
      baseDailyDownloads: 58000,
      growthTrend: 1.08,
    },
    {
      sourceAppId: "id6448311069",
      appName: "Temu",
      publisherName: "PDD Holdings Inc.",
      storeUrl: "https://apps.apple.com/us/app/temu/id1641486558",
      iconUrl: appIcon("TM", "F55F1F"),
      platform: "ios",
      category: "Shopping",
      subcategory: "E-Commerce",
      countryScope: "US",
      isFree: true,
      baseDailyDownloads: 110000,
      growthTrend: 1.05,
    },
    {
      sourceAppId: "id1641486558",
      appName: "Cash App",
      publisherName: "Block, Inc.",
      storeUrl: "https://apps.apple.com/us/app/cash-app/id711923939",
      iconUrl: appIcon("CA", "00D632"),
      platform: "ios",
      category: "Finance",
      subcategory: "Payments",
      countryScope: "US",
      isFree: true,
      baseDailyDownloads: 48000,
      growthTrend: 1.01,
    },
    {
      sourceAppId: "id711923939",
      appName: "Spotify",
      publisherName: "Spotify AB",
      storeUrl: "https://apps.apple.com/us/app/spotify/id324684580",
      iconUrl: appIcon("SP", "1DB954"),
      platform: "ios",
      category: "Music",
      subcategory: "Streaming",
      countryScope: "US",
      isFree: true,
      baseDailyDownloads: 42000,
      growthTrend: 1.0,
    },
    {
      sourceAppId: "id324684580",
      appName: "YouTube",
      publisherName: "Google LLC",
      storeUrl: "https://apps.apple.com/us/app/youtube/id544007664",
      iconUrl: appIcon("YT", "FF0000"),
      platform: "ios",
      category: "Entertainment",
      subcategory: "Video",
      countryScope: "US",
      isFree: true,
      baseDailyDownloads: 55000,
      growthTrend: 1.0,
    },
    {
      sourceAppId: "id544007664",
      appName: "Snapchat",
      publisherName: "Snap, Inc.",
      storeUrl: "https://apps.apple.com/us/app/snapchat/id447188370",
      iconUrl: appIcon("SC", "FFFC00"),
      platform: "ios",
      category: "Social Networking",
      subcategory: "Messaging",
      countryScope: "US",
      isFree: true,
      baseDailyDownloads: 38000,
      growthTrend: 0.99,
    },
    {
      sourceAppId: "id447188370",
      appName: "Walmart",
      publisherName: "Walmart Inc.",
      storeUrl: "https://apps.apple.com/us/app/walmart/id338137227",
      iconUrl: appIcon("WM", "0071CE"),
      platform: "ios",
      category: "Shopping",
      subcategory: "Retail",
      countryScope: "US",
      isFree: true,
      baseDailyDownloads: 35000,
      growthTrend: 1.01,
    },
    {
      sourceAppId: "id338137227",
      appName: "Amazon Shopping",
      publisherName: "AMZN Mobile LLC",
      storeUrl: "https://apps.apple.com/us/app/amazon-shopping/id297606951",
      iconUrl: appIcon("AZ", "FF9900"),
      platform: "ios",
      category: "Shopping",
      subcategory: "E-Commerce",
      countryScope: "US",
      isFree: true,
      baseDailyDownloads: 40000,
      growthTrend: 1.0,
    },
    {
      sourceAppId: "id297606951",
      appName: "Roblox",
      publisherName: "Roblox Corporation",
      storeUrl: "https://apps.apple.com/us/app/roblox/id431946152",
      iconUrl: appIcon("RB", "E2231A"),
      platform: "ios",
      category: "Games",
      subcategory: "Adventure",
      countryScope: "US",
      isFree: true,
      baseDailyDownloads: 45000,
      growthTrend: 1.02,
    },
    {
      sourceAppId: "id431946152",
      appName: "Uber Eats",
      publisherName: "Uber Technologies, Inc.",
      storeUrl: "https://apps.apple.com/us/app/uber-eats/id1058959277",
      iconUrl: appIcon("UE", "06C167"),
      platform: "ios",
      category: "Food & Drink",
      subcategory: "Delivery",
      countryScope: "US",
      isFree: true,
      baseDailyDownloads: 30000,
      growthTrend: 1.01,
    },
    {
      sourceAppId: "id1058959277",
      appName: "DoorDash",
      publisherName: "DoorDash, Inc.",
      storeUrl: "https://apps.apple.com/us/app/doordash/id719972451",
      iconUrl: appIcon("DD", "FF3008"),
      platform: "ios",
      category: "Food & Drink",
      subcategory: "Delivery",
      countryScope: "US",
      isFree: true,
      baseDailyDownloads: 28000,
      growthTrend: 1.02,
    },
    // ===== Japan App Store top apps =====
    {
      sourceAppId: "id443904275",
      appName: "LINE",
      publisherName: "LY Corporation",
      storeUrl: "https://apps.apple.com/jp/app/line/id443904275",
      iconUrl: appIcon("LN", "00C300"),
      platform: "ios",
      category: "Social Networking",
      subcategory: "Messaging",
      countryScope: "JP",
      isFree: true,
      baseDailyDownloads: 82000,
      growthTrend: 1.0,
    },
    {
      sourceAppId: "id1435783608",
      appName: "PayPay",
      publisherName: "PayPay Corporation",
      storeUrl: "https://apps.apple.com/jp/app/paypay/id1435783608",
      iconUrl: appIcon("PP", "FF0033"),
      platform: "ios",
      category: "Finance",
      subcategory: "Mobile Payments",
      countryScope: "JP",
      isFree: true,
      baseDailyDownloads: 55000,
      growthTrend: 1.03,
    },
    {
      sourceAppId: "id835599320_jp",
      appName: "TikTok",
      publisherName: "ByteDance K.K.",
      storeUrl: "https://apps.apple.com/jp/app/tiktok/id835599320",
      iconUrl: appIcon("TT", "010101"),
      platform: "ios",
      category: "Entertainment",
      subcategory: "Short Video",
      countryScope: "JP",
      isFree: true,
      baseDailyDownloads: 48000,
      growthTrend: 1.04,
    },
    {
      sourceAppId: "id544007664_jp",
      appName: "YouTube",
      publisherName: "Google LLC",
      storeUrl: "https://apps.apple.com/jp/app/youtube/id544007664",
      iconUrl: appIcon("YT", "FF0000"),
      platform: "ios",
      category: "Entertainment",
      subcategory: "Video",
      countryScope: "JP",
      isFree: true,
      baseDailyDownloads: 45000,
      growthTrend: 1.01,
    },
    {
      sourceAppId: "id389801252_jp",
      appName: "Instagram",
      publisherName: "Meta Platforms, Inc.",
      storeUrl: "https://apps.apple.com/jp/app/instagram/id389801252",
      iconUrl: appIcon("IG", "E1306C"),
      platform: "ios",
      category: "Photo & Video",
      subcategory: "Photo Sharing",
      countryScope: "JP",
      isFree: true,
      baseDailyDownloads: 38000,
      growthTrend: 1.02,
    },
    {
      sourceAppId: "id667861049",
      appName: "Mercari",
      publisherName: "Mercari, Inc.",
      storeUrl: "https://apps.apple.com/jp/app/mercari/id667861049",
      iconUrl: appIcon("MC", "4A90D9"),
      platform: "ios",
      category: "Shopping",
      subcategory: "Marketplace",
      countryScope: "JP",
      isFree: true,
      baseDailyDownloads: 32000,
      growthTrend: 1.01,
    },
    {
      sourceAppId: "id579581125",
      appName: "SmartNews",
      publisherName: "SmartNews, Inc.",
      storeUrl: "https://apps.apple.com/jp/app/smartnews/id579581125",
      iconUrl: appIcon("SN", "E74C3C"),
      platform: "ios",
      category: "News",
      subcategory: "News Aggregator",
      countryScope: "JP",
      isFree: true,
      baseDailyDownloads: 25000,
      growthTrend: 0.99,
    },
    {
      sourceAppId: "id299147843",
      appName: "Yahoo! JAPAN",
      publisherName: "LY Corporation",
      storeUrl: "https://apps.apple.com/jp/app/yahoo-japan/id299147843",
      iconUrl: appIcon("YJ", "FF0033"),
      platform: "ios",
      category: "Utilities",
      subcategory: "Search & Portal",
      countryScope: "JP",
      isFree: true,
      baseDailyDownloads: 28000,
      growthTrend: 0.99,
    },
    {
      sourceAppId: "id1567813457",
      appName: "My Number Card",
      publisherName: "Digital Agency, Government of Japan",
      storeUrl: "https://apps.apple.com/jp/app/mynumbercard/id1567813457",
      iconUrl: appIcon("MN", "003894"),
      platform: "ios",
      category: "Utilities",
      subcategory: "Government",
      countryScope: "JP",
      isFree: true,
      baseDailyDownloads: 42000,
      growthTrend: 1.06,
    },
    {
      sourceAppId: "id563474464",
      appName: "Puzzle & Dragons",
      publisherName: "GungHo Online Entertainment",
      storeUrl: "https://apps.apple.com/jp/app/puzzle-dragons/id563474464",
      iconUrl: appIcon("PD", "8E44AD"),
      platform: "ios",
      category: "Games",
      subcategory: "Puzzle RPG",
      countryScope: "JP",
      isFree: true,
      baseDailyDownloads: 18000,
      growthTrend: 0.97,
    },
    {
      sourceAppId: "id1129389234",
      appName: "Fate/Grand Order",
      publisherName: "Aniplex Inc.",
      storeUrl: "https://apps.apple.com/jp/app/fate-grand-order/id1129389234",
      iconUrl: appIcon("FG", "1E0A3C"),
      platform: "ios",
      category: "Games",
      subcategory: "RPG",
      countryScope: "JP",
      isFree: true,
      baseDailyDownloads: 15000,
      growthTrend: 0.98,
    },
    {
      sourceAppId: "id594145971",
      appName: "MoneyForward ME",
      publisherName: "Money Forward, Inc.",
      storeUrl: "https://apps.apple.com/jp/app/moneyforward-me/id594145971",
      iconUrl: appIcon("MF", "2ECC71"),
      platform: "ios",
      category: "Finance",
      subcategory: "Personal Finance",
      countryScope: "JP",
      isFree: false,
      baseDailyDownloads: 12000,
      growthTrend: 1.03,
    },
    {
      sourceAppId: "id1156875272",
      appName: "Suica",
      publisherName: "East Japan Railway Company",
      storeUrl: "https://apps.apple.com/jp/app/suica/id1156875272",
      iconUrl: appIcon("SC", "27AE60"),
      platform: "ios",
      category: "Travel",
      subcategory: "Transit",
      countryScope: "JP",
      isFree: true,
      baseDailyDownloads: 20000,
      growthTrend: 1.01,
    },
    {
      sourceAppId: "id340368403",
      appName: "Cookpad",
      publisherName: "Cookpad Inc.",
      storeUrl: "https://apps.apple.com/jp/app/cookpad/id340368403",
      iconUrl: appIcon("CP", "F39C12"),
      platform: "ios",
      category: "Food & Drink",
      subcategory: "Recipes",
      countryScope: "JP",
      isFree: true,
      baseDailyDownloads: 14000,
      growthTrend: 0.98,
    },
    {
      sourceAppId: "id763497236",
      appName: "Tabelog",
      publisherName: "Kakaku.com, Inc.",
      storeUrl: "https://apps.apple.com/jp/app/tabelog/id763497236",
      iconUrl: appIcon("TL", "FF6600"),
      platform: "ios",
      category: "Food & Drink",
      subcategory: "Restaurant Reviews",
      countryScope: "JP",
      isFree: true,
      baseDailyDownloads: 16000,
      growthTrend: 1.01,
    },
  ];

  const createdApps = [];
  for (const appData of sampleApps) {
    const { baseDailyDownloads, growthTrend, ...appFields } = appData;
    const app = await prisma.app.upsert({
      where: {
        sourceAppId_platform: {
          sourceAppId: appFields.sourceAppId,
          platform: appFields.platform,
        },
      },
      update: {
        appName: appFields.appName,
        publisherName: appFields.publisherName,
        iconUrl: appFields.iconUrl,
        storeUrl: appFields.storeUrl,
        category: appFields.category,
        subcategory: appFields.subcategory,
      },
      create: appFields,
    });
    createdApps.push({ ...app, baseDailyDownloads, growthTrend });
    console.log(`Created app: ${app.appName} (${appData.countryScope})`);
  }

  // Generate realistic metrics for last 90 days
  // Downloads use realistic base numbers with daily variance and growth trends
  const now = new Date();
  for (const app of createdApps) {
    const seedData = sampleApps.find(
      (s) => s.sourceAppId === app.sourceAppId && s.platform === app.platform
    );
    const country = seedData?.countryScope || "US";
    const baseDownloads = app.baseDailyDownloads;
    const growthFactor = app.growthTrend;

    for (let dayOffset = 90; dayOffset >= 0; dayOffset--) {
      const date = new Date(now);
      date.setDate(date.getDate() - dayOffset);
      date.setHours(0, 0, 0, 0);

      // Apply growth trend over time
      const dayMultiplier = Math.pow(growthFactor, (90 - dayOffset) / 30);
      // Weekend boost for consumer apps (Sat/Sun get ~15% more downloads)
      const dayOfWeek = date.getDay();
      const weekendBoost = (dayOfWeek === 0 || dayOfWeek === 6) ? 1.15 : 1.0;
      // Daily noise: ±20%
      const noise = 0.8 + Math.random() * 0.4;
      const downloads = Math.floor(baseDownloads * dayMultiplier * weekendBoost * noise);
      // Revenue estimate: free apps earn ~$0.01-0.03 per download from ads,
      // paid apps earn more
      const revenuePerDownload = app.isFree
        ? 0.01 + Math.random() * 0.02
        : 2.99 + Math.random() * 4;
      const revenue = Math.floor(downloads * revenuePerDownload);

      await prisma.appMetricsDaily.upsert({
        where: {
          appId_date_country: {
            appId: app.id,
            date,
            country,
          },
        },
        update: {
          estimatedDownloads: downloads,
          estimatedRevenue: revenue,
        },
        create: {
          appId: app.id,
          date,
          country,
          estimatedDownloads: downloads,
          estimatedRevenue: revenue,
        },
      });
    }
    console.log(`Generated 90 days of metrics for: ${app.appName} (${country})`);
  }

  // Create a sample sync job
  await prisma.syncJob.create({
    data: {
      sourceName: "apple_rss",
      jobType: "full_sync",
      status: "completed",
      startedAt: new Date(now.getTime() - 3600000),
      finishedAt: now,
    },
  });
  console.log("Created sync job");

  console.log("Seeding complete!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
