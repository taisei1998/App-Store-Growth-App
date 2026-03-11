# App Store Growth Radar

A production-quality SaaS dashboard that monitors Apple App Store apps and ranks those with rapidly growing downloads. Built with a pluggable provider architecture for third-party market intelligence data.

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS + shadcn/ui components
- **Database**: PostgreSQL + Prisma ORM
- **Auth**: NextAuth.js (Credentials provider)
- **Charts**: Recharts
- **Icons**: Lucide React
- **Containerization**: Docker + Docker Compose

## Features

- Authenticated login with user ID and password
- Dashboard with summary stats and top apps preview
- Ranking pages with multiple ranking types:
  - Total download rankings (1m, 2m, 3m)
  - Download growth rate rankings (1m, 2m, 3m)
  - Absolute download rankings (1d, 1w, 1m)
  - Absolute growth rate rankings (1d, 1w, 1m)
- Filters: country, category, free/paid, period, minimum downloads, minimum growth rate
- App detail page with download charts
- Settings page with provider status and sync job history
- Pluggable provider architecture (Appfigures scaffold included)
- Scheduled data sync service

## Quick Start

### Prerequisites

- Node.js 20+
- PostgreSQL 16+
- npm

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
- **User ID**: `admin`
- **Password**: `admin123`

### Docker Setup

```bash
# Start PostgreSQL and the app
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
│   │   ├── dashboard/          # Dashboard summary API
│   │   ├── rankings/           # Rankings API
│   │   ├── apps/[id]/          # App detail API
│   │   └── settings/           # Sync status API
│   ├── login/                  # Login page
│   ├── dashboard/              # Dashboard page
│   ├── rankings/               # Rankings page
│   ├── apps/[id]/              # App detail page
│   └── settings/               # Settings page
├── components/
│   ├── ui/                     # Base UI components
│   ├── layout/                 # App shell and sidebar
│   ├── rankings/               # Ranking table and filters
│   ├── charts/                 # Recharts chart components
│   └── providers/              # React context providers
├── lib/
│   ├── auth/                   # NextAuth configuration
│   ├── providers/              # Data provider abstraction
│   │   ├── appfigures.ts       # Appfigures provider scaffold
│   │   └── registry.ts         # Provider registry
│   ├── services/               # Business logic
│   │   ├── rankings.ts         # Ranking calculations
│   │   └── sync.ts             # Data sync service
│   ├── prisma.ts               # Prisma client singleton
│   └── utils.ts                # Utility functions
├── types/
│   ├── provider.ts             # Provider interface types
│   └── rankings.ts             # Ranking types
prisma/
│   └── schema.prisma           # Database schema
scripts/
│   └── seed.ts                 # Database seed script
```

## Provider Architecture

The system uses a pluggable provider pattern. To add a new data provider:

1. Create a new class implementing `MarketIntelligenceProvider` in `src/lib/providers/`
2. Register it in `src/lib/providers/registry.ts`
3. Set `DEFAULT_PROVIDER` in `.env`

```typescript
// Example: Adding a new provider
import { MarketIntelligenceProvider } from "@/types/provider";

export class DataAiProvider implements MarketIntelligenceProvider {
  readonly name = "data.ai";
  // Implement all interface methods...
}
```

## Ranking Formulas

- **Total Downloads**: Sum of daily downloads during the period
- **Absolute Growth**: `current_period_downloads - previous_period_downloads`
- **Growth Rate**: `(current - previous) / max(previous, threshold)`
- Threshold is configurable via `GROWTH_RATE_THRESHOLD` env var
- Apps below `MIN_BASELINE_DOWNLOADS` are excluded

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | Required |
| `NEXTAUTH_URL` | App URL for NextAuth | `http://localhost:3000` |
| `NEXTAUTH_SECRET` | Secret for session encryption | Required |
| `DEFAULT_PROVIDER` | Active data provider | `appfigures` |
| `APPFIGURES_API_KEY` | Appfigures API key | Optional |
| `GROWTH_RATE_THRESHOLD` | Denominator floor for growth rate | `100` |
| `MIN_BASELINE_DOWNLOADS` | Min downloads to include in rankings | `10` |

## Data Disclaimer

Downloads are estimated based on third-party market intelligence data. Actual download numbers may differ from estimates shown in the dashboard.
