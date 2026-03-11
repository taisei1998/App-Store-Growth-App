import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { getAppDetail } from "@/lib/services/rankings";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const app = await getAppDetail(id);
    if (!app) {
      return NextResponse.json({ error: "App not found" }, { status: 404 });
    }
    return NextResponse.json(app);
  } catch (error) {
    console.error("App detail API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch app details" },
      { status: 500 }
    );
  }
}
