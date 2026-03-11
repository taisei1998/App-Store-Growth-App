# PR TIMES KPI Growth Monitor

An internal web application that monitors PR TIMES press releases for high-growth company signals. Built on top of an existing Python scraper that extracts KPI growth data from Japanese PR articles.

## Tech Stack

- **Frontend**: Next.js 16 (App Router) + TypeScript + Tailwind CSS
- **Backend**: Next.js API Routes
- **Database**: PostgreSQL + Prisma ORM
- **Auth**: NextAuth.js (email/password credentials)
- **Scraper Worker**: Python + Playwright + BeautifulSoup
- **Scheduler**: Python `schedule` library
- **Containerization**: Docker + Docker Compose

## Features

### Authentication
- Email/password login for internal users
- Role-based access: **admin** (full access) and **viewer** (read-only)

### Dashboard
- Total companies and articles (with 7d/30d new counts)
- KPI type breakdown (revenue growth, GMV, ARR, MRR, user growth, funding, valuation)
- Funding round breakdown
- Recent crawl job results

### Company Management
- Browse companies with search, filter by status, and pagination
- Company detail page with profile, KPIs, related articles
- Internal status tracking: unreviewed → reviewing → contacted → passed
- Internal tags and memo fields
- Export to CSV/Excel

### Article Browser
- Browse scraped articles with search and pagination
- View extracted KPIs per article
- Link to original PR TIMES source

### Keyword Management (Admin)
- Add/edit/delete search keywords
- Activate/deactivate keywords
- Assign categories and priority

### Crawl Jobs
- View crawl job history with status, counts, errors
- Admin can trigger manual crawl via UI
- Scheduled recurring crawl via Python worker

### Export
- Export companies or articles to CSV or Excel (XLS)
- UTF-8 BOM for Japanese character support

## Quick Start

### Prerequisites

- Node.js 20+
- PostgreSQL 16+
- Python 3.12+ (for the scraper worker)

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Set up environment variables
cp .env.example .env
# Edit .env with your database URL and secrets

# 3. Push database schema
npm run db:push

# 4. Seed the database with sample data
npm run db:seed

# 5. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and login with:
- **Email**: `admin@example.com`
- **Password**: `admin123`

### Python Worker Setup

```bash
cd worker
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
playwright install chromium

# Run a manual crawl
python run_manual.py

# Or start the scheduler
python -m scheduler.main
```

### Docker Setup

```bash
# Start all services (PostgreSQL, web app, scraper worker)
docker compose up -d

# Run migrations
docker compose exec app npx prisma db push

# Seed data
docker compose exec app npx tsx scripts/seed.ts
```

## Project Structure

```
src/
├── app/                        # Next.js App Router pages
│   ├── api/                    # API routes
│   │   ├── auth/[...nextauth]  # NextAuth endpoint
│   │   ├── dashboard/          # Dashboard summary
│   │   ├── companies/          # Companies CRUD + tags
│   │   ├── articles/           # Articles list
│   │   ├── keywords/           # Keywords CRUD
│   │   ├── crawl-jobs/         # Job list + manual trigger
│   │   └── export/             # CSV/Excel export
│   ├── login/                  # Login page
│   ├── dashboard/              # Dashboard page
│   ├── companies/              # Company list + detail
│   ├── articles/               # Article list
│   ├── keywords/               # Keyword management
│   └── crawl-jobs/             # Crawl job monitor
├── components/
│   ├── ui/                     # Base UI components
│   ├── layout/                 # App shell + sidebar
│   └── providers/              # SessionProvider
├── lib/
│   ├── auth/                   # NextAuth config + helpers
│   ├── prisma.ts               # Prisma client singleton
│   └── utils.ts                # Utility functions
└── types/
    └── index.ts                # TypeScript type definitions

worker/
├── scraper/
│   ├── config.py               # Configuration
│   ├── search.py               # PR TIMES search module
│   ├── article_parser.py       # Article page parser
│   ├── company_parser.py       # Company info extraction
│   ├── kpi_extractor.py        # KPI regex extraction
│   ├── db.py                   # Database writer (SQLAlchemy)
│   └── runner.py               # Crawl job orchestrator
├── scheduler/
│   └── main.py                 # Scheduled job runner
├── run_manual.py               # Manual crawl CLI
├── requirements.txt
└── Dockerfile

prisma/
└── schema.prisma               # Database schema (8 models)
scripts/
└── seed.ts                     # Sample data seed
```

## Data Model

| Model | Description |
|-------|-------------|
| **User** | Internal users with email/password and role |
| **Keyword** | Search terms used for crawling PR TIMES |
| **CrawlJob** | Crawl execution records with status and counts |
| **Company** | Normalized company profiles |
| **Article** | Scraped PR TIMES articles |
| **ExtractedKPI** | KPI signals with type, value, confidence score |
| **CompanyTag** | User-defined tags per company |
| **ArticleKeyword** | Which keywords found which articles |

## KPI Types

The scraper extracts these KPI signals from Japanese press releases:

- `revenue_growth` - 売上成長率
- `gmv_growth` - GMV/流通総額の成長
- `arr` - Annual Recurring Revenue
- `mrr` - Monthly Recurring Revenue
- `user_growth` - ユーザー数の増加
- `funding_amount` - 資金調達額
- `valuation` - 企業評価額/バリュエーション
- `growth_rate` - その他の成長率

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | Required |
| `NEXTAUTH_URL` | App base URL | `http://localhost:3000` |
| `NEXTAUTH_SECRET` | Session encryption secret | Required |
| `CRAWL_INTERVAL_HOURS` | Scheduled crawl interval | `6` |
| `CRAWL_MAX_PAGES` | Max search result pages per keyword | `3` |

## Extending

### Adding New Sources

The scraper is modularized so you can add sources beyond PR TIMES:

1. Create a new search module in `worker/scraper/`
2. Implement the same interface as `search.py` (return list of article URLs)
3. Reuse `article_parser.py`, `kpi_extractor.py`, and `db.py`
4. Register the new source in `runner.py`
