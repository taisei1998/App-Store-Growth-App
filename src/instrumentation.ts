/**
 * Next.js Instrumentation — runs once when the server starts.
 * Sets up the daily cron job to sync Apple App Store rankings
 * at 3:00 AM JST (18:00 UTC) for US and JP.
 */
export async function register() {
  // Only run cron on the server, not during build or in Edge runtime
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const cron = await import("node-cron");

    // 3:00 AM JST = 18:00 UTC (previous day)
    // Cron expression: minute hour * * * (UTC)
    cron.default.schedule("0 18 * * *", async () => {
      console.log(
        `[Cron] Starting daily sync at ${new Date().toISOString()} (3:00 AM JST)`
      );
      try {
        const { runDailySync } = await import("@/lib/services/sync");
        const results = await runDailySync();
        console.log("[Cron] Sync results:", JSON.stringify(results, null, 2));
      } catch (error) {
        console.error("[Cron] Sync failed:", error);
      }
    });

    console.log("[Cron] Scheduled daily sync at 3:00 AM JST (18:00 UTC)");
  }
}
