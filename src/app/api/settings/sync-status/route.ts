import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@/lib/prisma";
import { getAllProviders } from "@/lib/providers/registry";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const [recentJobs, providers] = await Promise.all([
      prisma.syncJob.findMany({
        orderBy: { startedAt: "desc" },
        take: 20,
      }),
      Promise.all(
        getAllProviders().map(async (p) => {
          const status = await p.checkConnection();
          return status;
        })
      ),
    ]);

    return NextResponse.json({ syncJobs: recentJobs, providers });
  } catch (error) {
    console.error("Sync status API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch sync status" },
      { status: 500 }
    );
  }
}
