import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search") || "";
  const status = searchParams.get("status") || "";
  const fundingRound = searchParams.get("fundingRound") || "";
  const sortBy = searchParams.get("sortBy") || "createdAt";
  const sortOrder = (searchParams.get("sortOrder") || "desc") as "asc" | "desc";
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "50");
  const offset = (page - 1) * limit;

  const where: Record<string, unknown> = {};
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { businessModel: { contains: search, mode: "insensitive" } },
      { representative: { contains: search, mode: "insensitive" } },
    ];
  }
  if (status) {
    where.internalStatus = status;
  }
  if (fundingRound) {
    where.fundingRound = fundingRound;
  }

  const [companies, total] = await Promise.all([
    prisma.company.findMany({
      where,
      include: {
        tags: { select: { tag: true } },
        articles: {
          select: { publishedAt: true },
          orderBy: { publishedAt: "desc" },
          take: 1,
        },
        kpis: {
          select: { kpiType: true, rawValue: true, unit: true },
          take: 3,
          orderBy: { createdAt: "desc" },
        },
        _count: { select: { articles: true } },
      },
      orderBy: { [sortBy]: sortOrder },
      skip: offset,
      take: limit,
    }),
    prisma.company.count({ where }),
  ]);

  const items = companies.map((c) => ({
    id: c.id,
    name: c.name,
    website: c.website,
    businessModel: c.businessModel,
    representative: c.representative,
    fundingRound: c.fundingRound,
    fundingAmount: c.fundingAmount,
    valuation: c.valuation,
    internalStatus: c.internalStatus,
    latestArticleDate: c.articles[0]?.publishedAt || null,
    articleCount: c._count.articles,
    kpiSummary: c.kpis.map((k) => `${k.kpiType}: ${k.rawValue}${k.unit || ""}`).join(", "),
    tags: c.tags.map((t) => t.tag),
  }));

  return NextResponse.json({ items, total, page, limit });
}
