import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const keywords = await prisma.keyword.findMany({
    include: { _count: { select: { articles: true } } },
    orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
  });

  return NextResponse.json(
    keywords.map((k) => ({
      id: k.id,
      term: k.term,
      category: k.category,
      priority: k.priority,
      isActive: k.isActive,
      articleCount: k._count.articles,
      createdAt: k.createdAt,
    }))
  );
}

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const role = (session.user as { role?: string }).role;
  if (role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const { term, category, priority, isActive } = body;

  if (!term || typeof term !== "string") {
    return NextResponse.json({ error: "Term is required" }, { status: 400 });
  }

  const keyword = await prisma.keyword.create({
    data: {
      term: term.trim(),
      category: category || null,
      priority: priority || 0,
      isActive: isActive !== false,
    },
  });

  return NextResponse.json(keyword, { status: 201 });
}

export async function PUT(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const role = (session.user as { role?: string }).role;
  if (role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const { id, term, category, priority, isActive } = body;

  if (!id) {
    return NextResponse.json({ error: "ID is required" }, { status: 400 });
  }

  const data: Record<string, unknown> = {};
  if (term !== undefined) data.term = term.trim();
  if (category !== undefined) data.category = category;
  if (priority !== undefined) data.priority = priority;
  if (isActive !== undefined) data.isActive = isActive;

  const keyword = await prisma.keyword.update({
    where: { id },
    data,
  });

  return NextResponse.json(keyword);
}

export async function DELETE(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const role = (session.user as { role?: string }).role;
  if (role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await request.json();

  await prisma.keyword.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
