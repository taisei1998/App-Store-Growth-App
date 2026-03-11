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
  const type = searchParams.get("type") || "companies"; // companies | articles
  const format = searchParams.get("format") || "csv"; // csv | xlsx
  const search = searchParams.get("search") || "";
  const status = searchParams.get("status") || "";

  if (type === "companies") {
    return await exportCompanies(search, status, format);
  } else if (type === "articles") {
    return await exportArticles(search, format);
  }

  return NextResponse.json({ error: "Invalid type" }, { status: 400 });
}

async function exportCompanies(search: string, status: string, format: string) {
  const where: Record<string, unknown> = {};
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { businessModel: { contains: search, mode: "insensitive" } },
    ];
  }
  if (status) {
    where.internalStatus = status;
  }

  const companies = await prisma.company.findMany({
    where,
    include: {
      tags: { select: { tag: true } },
      kpis: {
        select: { kpiType: true, rawValue: true, unit: true },
        take: 5,
        orderBy: { createdAt: "desc" },
      },
      _count: { select: { articles: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const headers = [
    "Name", "Website", "Business Model", "Representative",
    "Funding Round", "Funding Amount", "Valuation",
    "Status", "Tags", "Article Count", "KPI Summary", "Memo",
  ];

  const rows = companies.map((c) => [
    c.name,
    c.website || "",
    c.businessModel || "",
    c.representative || "",
    c.fundingRound || "",
    c.fundingAmount || "",
    c.valuation || "",
    c.internalStatus,
    c.tags.map((t) => t.tag).join("; "),
    String(c._count.articles),
    c.kpis.map((k) => `${k.kpiType}: ${k.rawValue}${k.unit || ""}`).join("; "),
    c.internalMemo || "",
  ]);

  return buildExportResponse(headers, rows, format, "companies");
}

async function exportArticles(search: string, format: string) {
  const where: Record<string, unknown> = {};
  if (search) {
    where.OR = [
      { title: { contains: search, mode: "insensitive" } },
      { url: { contains: search, mode: "insensitive" } },
    ];
  }

  const articles = await prisma.article.findMany({
    where,
    include: {
      company: { select: { name: true } },
      kpis: {
        select: { kpiType: true, rawValue: true, unit: true },
        take: 5,
      },
    },
    orderBy: { crawledAt: "desc" },
  });

  const headers = [
    "Title", "URL", "Company", "Published Date", "Crawled Date", "KPI Summary",
  ];

  const rows = articles.map((a) => [
    a.title,
    a.url,
    a.company?.name || "",
    a.publishedAt?.toISOString() || "",
    a.crawledAt.toISOString(),
    a.kpis.map((k) => `${k.kpiType}: ${k.rawValue}${k.unit || ""}`).join("; "),
  ]);

  return buildExportResponse(headers, rows, format, "articles");
}

function buildExportResponse(
  headers: string[],
  rows: string[][],
  format: string,
  filename: string
) {
  if (format === "xlsx") {
    // For XLSX, build a simple XML spreadsheet (SpreadsheetML)
    const xmlRows = rows
      .map(
        (row) =>
          "<Row>" +
          row.map((cell) => `<Cell><Data ss:Type="String">${escapeXml(cell)}</Data></Cell>`).join("") +
          "</Row>"
      )
      .join("\n");

    const headerRow =
      "<Row>" +
      headers.map((h) => `<Cell><Data ss:Type="String">${escapeXml(h)}</Data></Cell>`).join("") +
      "</Row>";

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Worksheet ss:Name="Sheet1">
    <Table>
      ${headerRow}
      ${xmlRows}
    </Table>
  </Worksheet>
</Workbook>`;

    return new NextResponse(xml, {
      headers: {
        "Content-Type": "application/vnd.ms-excel",
        "Content-Disposition": `attachment; filename="${filename}_${new Date().toISOString().slice(0, 10)}.xls"`,
      },
    });
  }

  // CSV format (default)
  const bom = "\uFEFF"; // UTF-8 BOM for Japanese character support
  const csvContent =
    bom +
    headers.map(escapeCsv).join(",") +
    "\n" +
    rows.map((row) => row.map(escapeCsv).join(",")).join("\n");

  return new NextResponse(csvContent, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}_${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}

function escapeCsv(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return '"' + value.replace(/"/g, '""') + '"';
  }
  return value;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
