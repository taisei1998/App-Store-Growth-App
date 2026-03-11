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
  const companyId = searchParams.get("companyId") || "";
  const sortBy = searchParams.get("sortBy") || "crawledAt";
  const sortOrder = (searchParams.get("sortOrder") || "desc") as "asc" | "desc";
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "50");
  const offset = (page - 1) * limit;

  const where: Record<string, unknown> = {};
  if (search) {
    where.OR = [
      { title: { contains: search, mode: "insensitive" } },
      { url: { contains: search, mode: "insensitive" } },
    ];
  }
  if (companyId) {
    where.companyId = companyId;
  }

  const [articles, total] = await Promise.all([
    prisma.article.findMany({
      where,
      include: {
        company: { select: { id: true, name: true } },
        kpis: {
          select: { kpiType: true, rawValue: true, unit: true },
          take: 5,
        },
      },
      orderBy: { [sortBy]: sortOrder },
      skip: offset,
      take: limit,
    }),
    prisma.article.count({ where }),
  ]);

  const items = articles.map((a) => ({
    id: a.id,
    url: a.url,
    title: a.title,
    companyId: a.company?.id || null,
    companyName: a.company?.name || null,
    publishedAt: a.publishedAt,
    crawledAt: a.crawledAt,
    kpiSummary: a.kpis.map((k) => `${k.kpiType}: ${k.rawValue}${k.unit || ""}`).join(", "),
  }));

  return NextResponse.json({ items, total, page, limit });
}
