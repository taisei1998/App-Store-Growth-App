import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@/lib/prisma";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

export async function POST() {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const role = (session.user as { role?: string }).role;
  if (role !== "admin") {
    return NextResponse.json({ error: "Forbidden: admin only" }, { status: 403 });
  }

  // Check if there's already a running job
  const runningJob = await prisma.crawlJob.findFirst({
    where: { status: "running" },
  });

  if (runningJob) {
    return NextResponse.json(
      { error: "A crawl job is already running", jobId: runningJob.id },
      { status: 409 }
    );
  }

  // Create a pending job record
  const keywords = await prisma.keyword.findMany({
    where: { isActive: true },
    select: { term: true },
  });

  const job = await prisma.crawlJob.create({
    data: {
      status: "pending",
      jobType: "manual",
      triggeredBy: session.user?.email || "admin",
      keywordsUsed: keywords.map((k) => k.term),
    },
  });

  // Trigger the Python worker asynchronously
  try {
    const workerPath = process.env.WORKER_PATH || "/app/worker";
    execAsync(`cd ${workerPath} && python run_manual.py "${session.user?.email || "admin"}"`)
      .catch((err) => {
        console.error("Worker execution failed:", err);
      });
  } catch {
    // Worker trigger is best-effort; the job record exists for monitoring
    console.error("Failed to trigger worker process");
  }

  return NextResponse.json({ jobId: job.id, status: "pending" }, { status: 202 });
}
