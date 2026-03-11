"""Database access layer for the scraper worker."""

from datetime import datetime, timezone
from typing import Optional
from sqlalchemy import create_engine, text
from .config import DATABASE_URL

engine = create_engine(DATABASE_URL, pool_pre_ping=True)


def get_active_keywords() -> list[dict]:
    """Fetch all active keywords from the database."""
    with engine.connect() as conn:
        result = conn.execute(
            text("SELECT id, term, category, priority FROM keywords WHERE is_active = true ORDER BY priority DESC")
        )
        return [dict(row._mapping) for row in result]


def create_crawl_job(job_type: str = "scheduled", triggered_by: Optional[str] = None, keywords_used: list[str] = None) -> str:
    """Create a new crawl job record and return its ID."""
    with engine.connect() as conn:
        result = conn.execute(
            text("""
                INSERT INTO crawl_jobs (id, status, job_type, triggered_by, keywords_used, started_at, created_at)
                VALUES (gen_random_uuid()::text, 'running', :job_type, :triggered_by, :keywords_used, :started_at, :created_at)
                RETURNING id
            """),
            {
                "job_type": job_type,
                "triggered_by": triggered_by,
                "keywords_used": keywords_used or [],
                "started_at": datetime.now(timezone.utc),
                "created_at": datetime.now(timezone.utc),
            },
        )
        conn.commit()
        return result.scalar_one()


def update_crawl_job(
    job_id: str,
    status: str,
    articles_found: int = 0,
    companies_found: int = 0,
    kpis_extracted: int = 0,
    error_message: Optional[str] = None,
    error_log: Optional[str] = None,
):
    """Update a crawl job with results."""
    with engine.connect() as conn:
        conn.execute(
            text("""
                UPDATE crawl_jobs
                SET status = :status,
                    articles_found = :articles_found,
                    companies_found = :companies_found,
                    kpis_extracted = :kpis_extracted,
                    error_message = :error_message,
                    error_log = :error_log,
                    finished_at = :finished_at
                WHERE id = :job_id
            """),
            {
                "job_id": job_id,
                "status": status,
                "articles_found": articles_found,
                "companies_found": companies_found,
                "kpis_extracted": kpis_extracted,
                "error_message": error_message,
                "error_log": error_log,
                "finished_at": datetime.now(timezone.utc),
            },
        )
        conn.commit()


def upsert_company(company_data: dict) -> str:
    """Upsert a company by name and return its ID."""
    with engine.connect() as conn:
        # Try to find existing company by name
        existing = conn.execute(
            text("SELECT id FROM companies WHERE name = :name LIMIT 1"),
            {"name": company_data["name"]},
        ).fetchone()

        if existing:
            company_id = existing[0]
            # Update fields that may have new data
            updates = []
            params = {"company_id": company_id}
            for field in ["website", "business_model", "representative", "funding_round", "funding_amount", "valuation", "description", "name_reading"]:
                if company_data.get(field):
                    updates.append(f"{field} = :{field}")
                    params[field] = company_data[field]
            if updates:
                updates.append("updated_at = NOW()")
                conn.execute(
                    text(f"UPDATE companies SET {', '.join(updates)} WHERE id = :company_id"),
                    params,
                )
                conn.commit()
            return company_id
        else:
            result = conn.execute(
                text("""
                    INSERT INTO companies (id, name, name_reading, website, business_model, representative,
                        funding_round, funding_amount, valuation, description, internal_status, created_at, updated_at)
                    VALUES (gen_random_uuid()::text, :name, :name_reading, :website, :business_model, :representative,
                        :funding_round, :funding_amount, :valuation, :description, 'unreviewed', NOW(), NOW())
                    RETURNING id
                """),
                {
                    "name": company_data["name"],
                    "name_reading": company_data.get("name_reading"),
                    "website": company_data.get("website"),
                    "business_model": company_data.get("business_model"),
                    "representative": company_data.get("representative"),
                    "funding_round": company_data.get("funding_round"),
                    "funding_amount": company_data.get("funding_amount"),
                    "valuation": company_data.get("valuation"),
                    "description": company_data.get("description"),
                },
            )
            conn.commit()
            return result.scalar_one()


def article_exists(url: str) -> bool:
    """Check if an article URL already exists in the database."""
    with engine.connect() as conn:
        result = conn.execute(
            text("SELECT 1 FROM articles WHERE url = :url LIMIT 1"),
            {"url": url},
        ).fetchone()
        return result is not None


def insert_article(article_data: dict) -> str:
    """Insert an article and return its ID."""
    with engine.connect() as conn:
        result = conn.execute(
            text("""
                INSERT INTO articles (id, url, title, published_at, source_text, company_id, crawl_job_id, crawled_at, created_at)
                VALUES (gen_random_uuid()::text, :url, :title, :published_at, :source_text, :company_id, :crawl_job_id, NOW(), NOW())
                ON CONFLICT (url) DO UPDATE SET
                    title = EXCLUDED.title,
                    source_text = EXCLUDED.source_text,
                    company_id = COALESCE(EXCLUDED.company_id, articles.company_id)
                RETURNING id
            """),
            {
                "url": article_data["url"],
                "title": article_data["title"],
                "published_at": article_data.get("published_at"),
                "source_text": article_data.get("source_text"),
                "company_id": article_data.get("company_id"),
                "crawl_job_id": article_data.get("crawl_job_id"),
            },
        )
        conn.commit()
        return result.scalar_one()


def insert_extracted_kpi(kpi_data: dict) -> str:
    """Insert an extracted KPI and return its ID."""
    with engine.connect() as conn:
        result = conn.execute(
            text("""
                INSERT INTO extracted_kpis (id, article_id, company_id, kpi_type, raw_value, normalized_value, unit, context_text, confidence_score, created_at)
                VALUES (gen_random_uuid()::text, :article_id, :company_id, :kpi_type, :raw_value, :normalized_value, :unit, :context_text, :confidence_score, NOW())
                RETURNING id
            """),
            {
                "article_id": kpi_data["article_id"],
                "company_id": kpi_data.get("company_id"),
                "kpi_type": kpi_data["kpi_type"],
                "raw_value": kpi_data["raw_value"],
                "normalized_value": kpi_data.get("normalized_value"),
                "unit": kpi_data.get("unit"),
                "context_text": kpi_data.get("context_text"),
                "confidence_score": kpi_data.get("confidence_score", 0.5),
            },
        )
        conn.commit()
        return result.scalar_one()


def link_article_keyword(article_id: str, keyword_id: str):
    """Link an article to a keyword."""
    with engine.connect() as conn:
        conn.execute(
            text("""
                INSERT INTO article_keywords (id, article_id, keyword_id)
                VALUES (gen_random_uuid()::text, :article_id, :keyword_id)
                ON CONFLICT (article_id, keyword_id) DO NOTHING
            """),
            {"article_id": article_id, "keyword_id": keyword_id},
        )
        conn.commit()
