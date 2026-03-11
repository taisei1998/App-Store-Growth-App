import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // Create admin user
  const passwordHash = await bcrypt.hash("admin123", 12);
  const admin = await prisma.user.upsert({
    where: { email: "admin@example.com" },
    update: {},
    create: {
      email: "admin@example.com",
      name: "Admin",
      passwordHash,
      role: "admin",
    },
  });
  console.log(`Created admin user: ${admin.email}`);

  // Create viewer user
  const viewerHash = await bcrypt.hash("viewer123", 12);
  const viewer = await prisma.user.upsert({
    where: { email: "viewer@example.com" },
    update: {},
    create: {
      email: "viewer@example.com",
      name: "Viewer",
      passwordHash: viewerHash,
      role: "viewer",
    },
  });
  console.log(`Created viewer user: ${viewer.email}`);

  // Create sample keywords
  const keywordData = [
    { term: "SaaS 成長", category: "SaaS", priority: 1 },
    { term: "ARR 達成", category: "SaaS", priority: 1 },
    { term: "資金調達", category: "Funding", priority: 2 },
    { term: "シリーズA", category: "Funding", priority: 2 },
    { term: "シリーズB", category: "Funding", priority: 2 },
    { term: "GMV 成長", category: "Marketplace", priority: 1 },
    { term: "売上成長", category: "Revenue", priority: 1 },
    { term: "ユーザー数 突破", category: "User Growth", priority: 1 },
    { term: "MRR", category: "SaaS", priority: 1 },
    { term: "バリュエーション", category: "Funding", priority: 3 },
  ];

  for (const kw of keywordData) {
    await prisma.keyword.upsert({
      where: { term: kw.term },
      update: {},
      create: kw,
    });
  }
  console.log(`Created ${keywordData.length} keywords`);

  // Create sample companies
  const companies = await Promise.all([
    prisma.company.create({
      data: {
        name: "株式会社クラウドワークス",
        website: "https://crowdworks.jp",
        businessModel: "Marketplace / SaaS",
        representative: "吉田 浩一郎",
        fundingRound: "Series C",
        fundingAmount: "30億円",
        description: "日本最大級のクラウドソーシングプラットフォームを運営",
        internalStatus: "reviewing",
      },
    }),
    prisma.company.create({
      data: {
        name: "株式会社SmartHR",
        website: "https://smarthr.jp",
        businessModel: "SaaS",
        representative: "芹澤 雅人",
        fundingRound: "Series D",
        fundingAmount: "156億円",
        valuation: "1700億円",
        description: "クラウド人事労務ソフト「SmartHR」を開発・運営",
        internalStatus: "contacted",
      },
    }),
    prisma.company.create({
      data: {
        name: "株式会社LayerX",
        website: "https://layerx.co.jp",
        businessModel: "SaaS",
        representative: "福島 良典",
        fundingRound: "Series A",
        fundingAmount: "55億円",
        description: "法人支出管理サービス「バクラク」を開発・運営",
        internalStatus: "unreviewed",
      },
    }),
    prisma.company.create({
      data: {
        name: "株式会社ANDPAD",
        website: "https://andpad.co.jp",
        businessModel: "SaaS",
        representative: "稲田 武夫",
        fundingRound: "Series D",
        fundingAmount: "70億円",
        description: "建設・建築業界向けクラウド施工管理アプリ",
        internalStatus: "unreviewed",
      },
    }),
    prisma.company.create({
      data: {
        name: "株式会社Ubie",
        website: "https://ubie.life",
        businessModel: "SaaS / Healthcare",
        representative: "阿部 吉倫",
        fundingRound: "Series C",
        fundingAmount: "43億円",
        description: "AI問診サービスを提供するヘルステックスタートアップ",
        internalStatus: "reviewing",
      },
    }),
  ]);
  console.log(`Created ${companies.length} sample companies`);

  // Create sample articles
  const now = new Date();
  const articles = [];
  const articleData = [
    {
      title: "クラウドワークス、GMV前年比150%成長を達成",
      url: "https://prtimes.jp/main/html/rd/p/000000100.000012345.html",
      publishedAt: new Date(now.getTime() - 3 * 24 * 3600000),
      companyId: companies[0].id,
    },
    {
      title: "SmartHR、ARR100億円を突破。SaaS業界の新記録",
      url: "https://prtimes.jp/main/html/rd/p/000000200.000023456.html",
      publishedAt: new Date(now.getTime() - 5 * 24 * 3600000),
      companyId: companies[1].id,
    },
    {
      title: "SmartHR、シリーズDで156億円の資金調達を完了",
      url: "https://prtimes.jp/main/html/rd/p/000000201.000023456.html",
      publishedAt: new Date(now.getTime() - 10 * 24 * 3600000),
      companyId: companies[1].id,
    },
    {
      title: "LayerX、バクラクの導入企業数が1万社を突破",
      url: "https://prtimes.jp/main/html/rd/p/000000050.000034567.html",
      publishedAt: new Date(now.getTime() - 2 * 24 * 3600000),
      companyId: companies[2].id,
    },
    {
      title: "ANDPAD、売上高が前年比200%成長。建設DX加速",
      url: "https://prtimes.jp/main/html/rd/p/000000080.000045678.html",
      publishedAt: new Date(now.getTime() - 7 * 24 * 3600000),
      companyId: companies[3].id,
    },
    {
      title: "Ubie、シリーズCで43億円調達。累計70億円に",
      url: "https://prtimes.jp/main/html/rd/p/000000030.000056789.html",
      publishedAt: new Date(now.getTime() - 14 * 24 * 3600000),
      companyId: companies[4].id,
    },
    {
      title: "Ubie、AI問診ユーザー数1000万人突破",
      url: "https://prtimes.jp/main/html/rd/p/000000031.000056789.html",
      publishedAt: new Date(now.getTime() - 1 * 24 * 3600000),
      companyId: companies[4].id,
    },
  ];

  for (const ad of articleData) {
    const article = await prisma.article.create({ data: ad });
    articles.push(article);
  }
  console.log(`Created ${articles.length} sample articles`);

  // Create sample KPIs
  const kpiData = [
    {
      articleId: articles[0].id,
      companyId: companies[0].id,
      kpiType: "gmv_growth",
      rawValue: "150%",
      normalizedValue: 150,
      unit: "%",
      contextText: "GMV前年比150%成長を達成",
      confidenceScore: 0.9,
    },
    {
      articleId: articles[1].id,
      companyId: companies[1].id,
      kpiType: "arr",
      rawValue: "100億円",
      normalizedValue: 10000000000,
      unit: "円",
      contextText: "ARR100億円を突破",
      confidenceScore: 0.95,
    },
    {
      articleId: articles[2].id,
      companyId: companies[1].id,
      kpiType: "funding_amount",
      rawValue: "156億円",
      normalizedValue: 15600000000,
      unit: "円",
      contextText: "シリーズDで156億円の資金調達を完了",
      confidenceScore: 0.98,
    },
    {
      articleId: articles[3].id,
      companyId: companies[2].id,
      kpiType: "user_growth",
      rawValue: "1万社",
      normalizedValue: 10000,
      unit: "社",
      contextText: "導入企業数が1万社を突破",
      confidenceScore: 0.92,
    },
    {
      articleId: articles[4].id,
      companyId: companies[3].id,
      kpiType: "revenue_growth",
      rawValue: "200%",
      normalizedValue: 200,
      unit: "%",
      contextText: "売上高が前年比200%成長",
      confidenceScore: 0.88,
    },
    {
      articleId: articles[5].id,
      companyId: companies[4].id,
      kpiType: "funding_amount",
      rawValue: "43億円",
      normalizedValue: 4300000000,
      unit: "円",
      contextText: "シリーズCで43億円調達",
      confidenceScore: 0.97,
    },
    {
      articleId: articles[6].id,
      companyId: companies[4].id,
      kpiType: "user_growth",
      rawValue: "1000万人",
      normalizedValue: 10000000,
      unit: "人",
      contextText: "AI問診ユーザー数1000万人突破",
      confidenceScore: 0.93,
    },
  ];

  for (const kpi of kpiData) {
    await prisma.extractedKPI.create({ data: kpi });
  }
  console.log(`Created ${kpiData.length} sample KPIs`);

  // Create sample tags
  await prisma.companyTag.createMany({
    data: [
      { companyId: companies[0].id, tag: "marketplace" },
      { companyId: companies[0].id, tag: "high-growth" },
      { companyId: companies[1].id, tag: "HR-tech" },
      { companyId: companies[1].id, tag: "unicorn" },
      { companyId: companies[2].id, tag: "fintech" },
      { companyId: companies[3].id, tag: "construction-tech" },
      { companyId: companies[4].id, tag: "health-tech" },
    ],
    skipDuplicates: true,
  });
  console.log("Created sample tags");

  // Create a sample crawl job
  await prisma.crawlJob.create({
    data: {
      status: "completed",
      jobType: "manual",
      triggeredBy: "admin@example.com",
      keywordsUsed: ["SaaS 成長", "資金調達", "ARR 達成"],
      articlesFound: 7,
      companiesFound: 5,
      kpisExtracted: 7,
      startedAt: new Date(now.getTime() - 3600000),
      finishedAt: new Date(now.getTime() - 3000000),
    },
  });
  console.log("Created sample crawl job");

  console.log("\nSeeding complete!");
  console.log("Login with: admin@example.com / admin123");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
