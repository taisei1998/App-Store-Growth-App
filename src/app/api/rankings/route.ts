import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { getRankings } from "@/lib/services/rankings";
import { RankingType, Period } from "@/types/rankings";

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const type = (searchParams.get("type") || "total_downloads") as RankingType;
  const period = (searchParams.get("period") || "1m") as Period;
  const country = searchParams.get("country") || "US";
  const category = searchParams.get("category") || undefined;
  const isFreeParam = searchParams.get("isFree");
  const minDownloads = searchParams.get("minDownloads");
  const minGrowthRate = searchParams.get("minGrowthRate");
  const limit = searchParams.get("limit");

  try {
    const rankings = await getRankings(type, {
      period,
      country,
      category,
      isFree: isFreeParam === null ? null : isFreeParam === "true",
      minDownloads: minDownloads ? parseInt(minDownloads, 10) : undefined,
      minGrowthRate: minGrowthRate ? parseFloat(minGrowthRate) : undefined,
      limit: limit ? parseInt(limit, 10) : 30,
    });

    return NextResponse.json({ rankings });
  } catch (error) {
    console.error("Rankings API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch rankings" },
      { status: 500 }
    );
  }
}
