export type UserRole = "admin" | "viewer";

export type CompanyStatus = "unreviewed" | "reviewing" | "contacted" | "passed";

export type KpiType =
  | "revenue_growth"
  | "gmv_growth"
  | "arr"
  | "mrr"
  | "user_growth"
  | "funding_amount"
  | "valuation"
  | "growth_rate"
  | "other";

export type CrawlJobStatus = "pending" | "running" | "completed" | "failed";

export interface DashboardStats {
  totalCompanies: number;
  totalArticles: number;
  newCompanies7d: number;
  newCompanies30d: number;
  newArticles7d: number;
  newArticles30d: number;
  kpiBreakdown: { type: string; count: number }[];
  fundingBreakdown: { round: string; count: number }[];
  recentJobs: CrawlJobSummary[];
}

export interface CrawlJobSummary {
  id: string;
  status: CrawlJobStatus;
  jobType: string;
  articlesFound: number;
  companiesFound: number;
  kpisExtracted: number;
  startedAt: string | null;
  finishedAt: string | null;
  createdAt: string;
}

export interface CompanyListItem {
  id: string;
  name: string;
  website: string | null;
  businessModel: string | null;
  representative: string | null;
  fundingRound: string | null;
  fundingAmount: string | null;
  valuation: string | null;
  internalStatus: CompanyStatus;
  latestArticleDate: string | null;
  articleCount: number;
  kpiSummary: string;
  tags: string[];
}

export interface CompanyDetail {
  id: string;
  name: string;
  nameReading: string | null;
  website: string | null;
  businessModel: string | null;
  representative: string | null;
  fundingRound: string | null;
  fundingAmount: string | null;
  valuation: string | null;
  description: string | null;
  internalStatus: CompanyStatus;
  internalMemo: string | null;
  tags: string[];
  articles: ArticleListItem[];
  kpis: ExtractedKpiItem[];
  createdAt: string;
  updatedAt: string;
}

export interface ArticleListItem {
  id: string;
  url: string;
  title: string;
  companyId: string | null;
  companyName: string | null;
  publishedAt: string | null;
  crawledAt: string;
  kpiSummary: string;
}

export interface ExtractedKpiItem {
  id: string;
  kpiType: KpiType;
  rawValue: string;
  normalizedValue: number | null;
  unit: string | null;
  contextText: string | null;
  confidenceScore: number;
  articleTitle: string;
  articleUrl: string;
}

export interface KeywordItem {
  id: string;
  term: string;
  category: string | null;
  priority: number;
  isActive: boolean;
  articleCount: number;
  createdAt: string;
}
