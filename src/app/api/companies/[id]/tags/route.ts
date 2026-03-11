import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const { tag } = await request.json();

  if (!tag || typeof tag !== "string") {
    return NextResponse.json({ error: "Tag is required" }, { status: 400 });
  }

  const companyTag = await prisma.companyTag.upsert({
    where: { companyId_tag: { companyId: id, tag: tag.trim() } },
    update: {},
    create: { companyId: id, tag: tag.trim() },
  });

  return NextResponse.json(companyTag);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const { tag } = await request.json();

  await prisma.companyTag.deleteMany({
    where: { companyId: id, tag },
  });

  return NextResponse.json({ success: true });
}
