import { NextResponse } from "next/server";
import { runDailySync } from "@/lib/services/sync";

/**
 * POST /api/sync — Trigger a manual sync of US and JP app rankings.
 * Protected by a simple secret token to prevent unauthorized triggers.
 */
export async function POST(request: Request) {
  // Simple auth: check for sync secret or valid session
  const authHeader = request.headers.get("authorization");
  const syncSecret = process.env.SYNC_SECRET || "sync-secret-dev";

  if (authHeader !== `Bearer ${syncSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const results = await runDailySync();
    return NextResponse.json({ success: true, results });
  } catch (error) {
    console.error("[SyncAPI] Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Sync failed" },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    message: "Use POST to trigger sync",
    schedule: "Daily at 3:00 AM JST (18:00 UTC)",
    countries: ["US", "JP"],
  });
}
