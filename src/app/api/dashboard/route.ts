import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const d7 = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const d30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [
    totalCompanies,
    totalArticles,
    newCompanies7d,
    newCompanies30d,
    newArticles7d,
    newArticles30d,
    kpiBreakdown,
    fundingBreakdown,
    recentJobs,
  ] = await Promise.all([
    prisma.company.count(),
    prisma.article.count(),
    prisma.company.count({ where: { createdAt: { gte: d7 } } }),
    prisma.company.count({ where: { createdAt: { gte: d30 } } }),
    prisma.article.count({ where: { createdAt: { gte: d7 } } }),
    prisma.article.count({ where: { createdAt: { gte: d30 } } }),
    prisma.extractedKPI.groupBy({
      by: ["kpiType"],
      _count: { id: true },
      orderBy: { _count: { id: "desc" } },
    }),
    prisma.company.groupBy({
      by: ["fundingRound"],
      _count: { id: true },
      where: { fundingRound: { not: null } },
      orderBy: { _count: { id: "desc" } },
    }),
    prisma.crawlJob.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  return NextResponse.json({
    totalCompanies,
    totalArticles,
    newCompanies7d,
    newCompanies30d,
    newArticles7d,
    newArticles30d,
    kpiBreakdown: kpiBreakdown.map((k) => ({ type: k.kpiType, count: k._count.id })),
    fundingBreakdown: fundingBreakdown.map((f) => ({
      round: f.fundingRound || "Unknown",
      count: f._count.id,
    })),
    recentJobs: recentJobs.map((j) => ({
      id: j.id,
      status: j.status,
      jobType: j.jobType,
      articlesFound: j.articlesFound,
      companiesFound: j.companiesFound,
      kpisExtracted: j.kpisExtracted,
      startedAt: j.startedAt,
      finishedAt: j.finishedAt,
      createdAt: j.createdAt,
    })),
  });
}
