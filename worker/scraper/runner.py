"""Crawl job runner - orchestrates search, parse, extract, and store pipeline."""

import logging
import traceback

from . import db
from .search import search_prtimes
from .article_parser import parse_articles_batch
from .company_parser import extract_company_info
from .kpi_extractor import extract_kpis, extract_funding_round
from .config import MAX_ARTICLES_PER_CRAWL

logger = logging.getLogger(__name__)


def run_crawl(job_type: str = "scheduled", triggered_by: str = None) -> dict:
    """
    Run a full crawl job:
    1. Fetch active keywords from DB
    2. Search PR TIMES for each keyword
    3. Parse each new article
    4. Extract company info and KPIs
    5. Store everything in the database
    6. Update crawl job record with results

    Returns: {job_id, status, articles_found, companies_found, kpis_extracted}
    """
    # Get active keywords
    keywords = db.get_active_keywords()
    if not keywords:
        logger.warning("No active keywords found. Skipping crawl.")
        return {"status": "skipped", "reason": "no_active_keywords"}

    keyword_terms = [kw["term"] for kw in keywords]
    keyword_map = {kw["term"]: kw["id"] for kw in keywords}

    # Create crawl job
    job_id = db.create_crawl_job(
        job_type=job_type,
        triggered_by=triggered_by,
        keywords_used=keyword_terms,
    )

    articles_found = 0
    companies_found = 0
    kpis_extracted = 0
    errors = []

    try:
        # Phase 1: Search for article URLs
        all_article_refs = []  # (url, title, keyword_id)
        seen_urls = set()

        for kw in keywords:
            try:
                search_results = search_prtimes(kw["term"])
                for result in search_results:
                    if result["url"] not in seen_urls:
                        seen_urls.add(result["url"])
                        all_article_refs.append({
                            "url": result["url"],
                            "title": result["title"],
                            "keyword_id": kw["id"],
                        })
            except Exception as e:
                msg = f"Search error for keyword '{kw['term']}': {e}"
                logger.error(msg)
                errors.append(msg)

        logger.info(f"Found {len(all_article_refs)} unique article URLs across {len(keywords)} keywords")

        # Filter out already-crawled articles
        new_refs = [ref for ref in all_article_refs if not db.article_exists(ref["url"])]
        logger.info(f"{len(new_refs)} new articles to process")

        # Limit articles per crawl
        new_refs = new_refs[:MAX_ARTICLES_PER_CRAWL]

        # Phase 2: Parse articles
        if new_refs:
            urls = [ref["url"] for ref in new_refs]
            parsed_articles = parse_articles_batch(urls)

            # Phase 3: Process each article
            for i, parsed in enumerate(parsed_articles):
                try:
                    ref = new_refs[i]
                    source_text = parsed.get("source_text", "")
                    company_name = parsed.get("company_name", "")

                    # Extract company info
                    company_id = None
                    if company_name:
                        company_info = extract_company_info(source_text, company_name)

                        # Extract funding round from article
                        funding_round = extract_funding_round(source_text)
                        if funding_round:
                            company_info["funding_round"] = funding_round

                        company_id = db.upsert_company(company_info)
                        companies_found += 1

                    # Store article
                    article_id = db.insert_article({
                        "url": parsed["url"],
                        "title": parsed.get("title") or ref["title"],
                        "published_at": parsed.get("published_at"),
                        "source_text": source_text,
                        "company_id": company_id,
                        "crawl_job_id": job_id,
                    })
                    articles_found += 1

                    # Link to keyword
                    db.link_article_keyword(article_id, ref["keyword_id"])

                    # Extract KPIs
                    kpis = extract_kpis(source_text)
                    for kpi in kpis:
                        kpi["article_id"] = article_id
                        kpi["company_id"] = company_id
                        db.insert_extracted_kpi(kpi)
                        kpis_extracted += 1

                        # Update company funding amount if found
                        if kpi["kpi_type"] == "funding_amount" and company_id:
                            db.upsert_company({
                                "name": company_name,
                                "funding_amount": kpi["raw_value"] + (kpi.get("unit") or ""),
                            })

                except Exception as e:
                    msg = f"Error processing article {new_refs[i]['url']}: {e}"
                    logger.error(msg)
                    errors.append(msg)

        # Update crawl job as completed
        db.update_crawl_job(
            job_id=job_id,
            status="completed",
            articles_found=articles_found,
            companies_found=companies_found,
            kpis_extracted=kpis_extracted,
            error_log="\n".join(errors) if errors else None,
        )

        logger.info(
            f"Crawl completed: {articles_found} articles, "
            f"{companies_found} companies, {kpis_extracted} KPIs"
        )

        return {
            "job_id": job_id,
            "status": "completed",
            "articles_found": articles_found,
            "companies_found": companies_found,
            "kpis_extracted": kpis_extracted,
        }

    except Exception as e:
        error_msg = str(e)
        error_log = traceback.format_exc()
        logger.error(f"Crawl job failed: {error_msg}")

        db.update_crawl_job(
            job_id=job_id,
            status="failed",
            articles_found=articles_found,
            companies_found=companies_found,
            kpis_extracted=kpis_extracted,
            error_message=error_msg,
            error_log=error_log,
        )

        return {
            "job_id": job_id,
            "status": "failed",
            "error": error_msg,
        }
