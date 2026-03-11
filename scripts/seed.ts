import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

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

  // Create sample apps
  const sampleApps = [
    {
      sourceAppId: "app_001",
      appName: "PhotoEditor Pro",
      publisherName: "Creative Tools Inc.",
      storeUrl: "https://apps.apple.com/app/id000001",
      iconUrl: appIcon("PE", "6C5CE7"),
      platform: "ios",
      category: "Photo & Video",
      subcategory: "Photo Editing",
      countryScope: "US",
      isFree: true,
    },
    {
      sourceAppId: "app_002",
      appName: "FitTracker",
      publisherName: "HealthTech Labs",
      storeUrl: "https://apps.apple.com/app/id000002",
      iconUrl: appIcon("FT", "00B894"),
      platform: "ios",
      category: "Health & Fitness",
      subcategory: "Fitness",
      countryScope: "US",
      isFree: true,
    },
    {
      sourceAppId: "app_003",
      appName: "BudgetWise",
      publisherName: "FinApp Co.",
      storeUrl: "https://apps.apple.com/app/id000003",
      iconUrl: appIcon("BW", "0984E3"),
      platform: "ios",
      category: "Finance",
      subcategory: "Personal Finance",
      countryScope: "US",
      isFree: false,
    },
    {
      sourceAppId: "app_004",
      appName: "QuickNotes",
      publisherName: "Productivity Works",
      storeUrl: "https://apps.apple.com/app/id000004",
      iconUrl: appIcon("QN", "FDCB6E"),
      platform: "ios",
      category: "Productivity",
      subcategory: "Notes",
      countryScope: "US",
      isFree: true,
    },
    {
      sourceAppId: "app_005",
      appName: "GameBlast",
      publisherName: "Fun Studios",
      storeUrl: "https://apps.apple.com/app/id000005",
      iconUrl: appIcon("GB", "E17055"),
      platform: "ios",
      category: "Games",
      subcategory: "Action",
      countryScope: "US",
      isFree: true,
    },
    {
      sourceAppId: "app_006",
      appName: "LearnCode",
      publisherName: "EduTech Global",
      storeUrl: "https://apps.apple.com/app/id000006",
      iconUrl: appIcon("LC", "00CEC9"),
      platform: "ios",
      category: "Education",
      subcategory: "Coding",
      countryScope: "US",
      isFree: false,
    },
    {
      sourceAppId: "app_007",
      appName: "ShopDeal",
      publisherName: "Commerce Plus",
      storeUrl: "https://apps.apple.com/app/id000007",
      iconUrl: appIcon("SD", "E84393"),
      platform: "ios",
      category: "Shopping",
      subcategory: "Deals",
      countryScope: "US",
      isFree: true,
    },
    {
      sourceAppId: "app_008",
      appName: "TravelMate",
      publisherName: "Voyage Apps",
      storeUrl: "https://apps.apple.com/app/id000008",
      iconUrl: appIcon("TM", "0652DD"),
      platform: "ios",
      category: "Travel",
      subcategory: "Trip Planning",
      countryScope: "US",
      isFree: true,
    },
    {
      sourceAppId: "app_009",
      appName: "MusicFlow",
      publisherName: "AudioWave Inc.",
      storeUrl: "https://apps.apple.com/app/id000009",
      iconUrl: appIcon("MF", "A29BFE"),
      platform: "ios",
      category: "Music",
      subcategory: "Streaming",
      countryScope: "US",
      isFree: true,
    },
    {
      sourceAppId: "app_010",
      appName: "SocialBuzz",
      publisherName: "ConnectApp Ltd.",
      storeUrl: "https://apps.apple.com/app/id000010",
      iconUrl: appIcon("SB", "FF6348"),
      platform: "ios",
      category: "Social Networking",
      subcategory: "Messaging",
      countryScope: "US",
      isFree: true,
    },
  ];

  const createdApps = [];
  for (const appData of sampleApps) {
    const app = await prisma.app.upsert({
      where: {
        sourceAppId_platform: {
          sourceAppId: appData.sourceAppId,
          platform: appData.platform,
        },
      },
      update: { iconUrl: appData.iconUrl },
      create: appData,
    });
    createdApps.push(app);
    console.log(`Created app: ${app.appName}`);
  }

  // Generate sample metrics for last 90 days
  const now = new Date();
  for (const app of createdApps) {
    const baseDownloads = Math.floor(Math.random() * 5000) + 500;
    const growthFactor = 0.95 + Math.random() * 0.15; // 0.95 to 1.10

    for (let dayOffset = 90; dayOffset >= 0; dayOffset--) {
      const date = new Date(now);
      date.setDate(date.getDate() - dayOffset);
      date.setHours(0, 0, 0, 0);

      const dayMultiplier = Math.pow(growthFactor, (90 - dayOffset) / 30);
      const noise = 0.7 + Math.random() * 0.6;
      const downloads = Math.floor(baseDownloads * dayMultiplier * noise);
      const revenue = app.isFree ? 0 : downloads * (0.99 + Math.random() * 4);

      await prisma.appMetricsDaily.upsert({
        where: {
          appId_date_country: {
            appId: app.id,
            date,
            country: "US",
          },
        },
        update: {
          estimatedDownloads: downloads,
          estimatedRevenue: Math.floor(revenue),
        },
        create: {
          appId: app.id,
          date,
          country: "US",
          estimatedDownloads: downloads,
          estimatedRevenue: Math.floor(revenue),
        },
      });
    }
    console.log(`Generated metrics for: ${app.appName}`);
  }

  // Create a sample sync job
  await prisma.syncJob.create({
    data: {
      sourceName: "appfigures",
      jobType: "full_sync",
      status: "completed",
      startedAt: new Date(now.getTime() - 3600000),
      finishedAt: now,
    },
  });
  console.log("Created sample sync job");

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
