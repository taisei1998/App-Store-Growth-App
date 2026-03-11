import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const company = await prisma.company.findUnique({
    where: { id },
    include: {
      tags: { select: { tag: true, id: true } },
      articles: {
        include: {
          kpis: {
            select: { kpiType: true, rawValue: true, unit: true },
          },
        },
        orderBy: { publishedAt: "desc" },
      },
      kpis: {
        include: {
          article: { select: { title: true, url: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!company) {
    return NextResponse.json({ error: "Company not found" }, { status: 404 });
  }

  return NextResponse.json({
    ...company,
    tags: company.tags.map((t) => t.tag),
    articles: company.articles.map((a) => ({
      id: a.id,
      url: a.url,
      title: a.title,
      publishedAt: a.publishedAt,
      crawledAt: a.crawledAt,
      kpiSummary: a.kpis.map((k) => `${k.kpiType}: ${k.rawValue}${k.unit || ""}`).join(", "),
    })),
    kpis: company.kpis.map((k) => ({
      id: k.id,
      kpiType: k.kpiType,
      rawValue: k.rawValue,
      normalizedValue: k.normalizedValue,
      unit: k.unit,
      contextText: k.contextText,
      confidenceScore: k.confidenceScore,
      articleTitle: k.article.title,
      articleUrl: k.article.url,
    })),
  });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json();

  const allowedFields = ["internalStatus", "internalMemo"];
  const data: Record<string, string> = {};
  for (const field of allowedFields) {
    if (body[field] !== undefined) {
      data[field] = body[field];
    }
  }

  const company = await prisma.company.update({
    where: { id },
    data,
  });

  return NextResponse.json(company);
}
