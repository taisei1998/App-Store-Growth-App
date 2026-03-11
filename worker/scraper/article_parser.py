"""Article page parser - extracts full text and metadata from PR TIMES articles."""

import time
import logging
from datetime import datetime
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright, Page

from .config import REQUEST_DELAY_SECONDS

logger = logging.getLogger(__name__)


def parse_article(url: str, browser_page: Page = None) -> dict:
    """
    Parse a single PR TIMES article page.
    Returns: {url, title, published_at, source_text, company_name}
    """
    should_close = False
    page = browser_page

    if page is None:
        pw = sync_playwright().start()
        browser = pw.chromium.launch(headless=True)
        page = browser.new_page()
        should_close = True

    try:
        page.goto(url, wait_until="domcontentloaded", timeout=30000)
        time.sleep(REQUEST_DELAY_SECONDS)

        html = page.content()
        soup = BeautifulSoup(html, "lxml")

        # Title
        title = ""
        title_tag = soup.select_one("h1.release--title, h1[class*='title']")
        if title_tag:
            title = title_tag.get_text(strip=True)
        elif soup.title:
            title = soup.title.get_text(strip=True)

        # Published date
        published_at = None
        date_tag = soup.select_one("time[datetime], .release--date, .information-release__detail-time")
        if date_tag:
            dt_str = date_tag.get("datetime") or date_tag.get_text(strip=True)
            published_at = _parse_date(dt_str)

        # Body text
        body_tag = soup.select_one(".rich-text, .release--body, article .content")
        source_text = body_tag.get_text(separator="\n", strip=True) if body_tag else ""

        if not source_text:
            # Fallback: get all text from article area
            article_tag = soup.select_one("article, .release, main")
            if article_tag:
                source_text = article_tag.get_text(separator="\n", strip=True)

        # Company name (from the press release publisher)
        company_name = ""
        company_tag = soup.select_one(".company-name, .release--company-name, .information-release__company-name a")
        if company_tag:
            company_name = company_tag.get_text(strip=True)

        if not company_name:
            # Try from meta or breadcrumb
            company_meta = soup.select_one("meta[property='article:author']")
            if company_meta:
                company_name = company_meta.get("content", "")

        return {
            "url": url,
            "title": title,
            "published_at": published_at,
            "source_text": source_text[:50000],  # Limit text size
            "company_name": company_name,
        }

    except Exception as e:
        logger.error(f"Error parsing article {url}: {e}")
        return {
            "url": url,
            "title": "",
            "published_at": None,
            "source_text": "",
            "company_name": "",
        }
    finally:
        if should_close and page:
            page.context.browser.close()


def parse_articles_batch(urls: list[str]) -> list[dict]:
    """Parse multiple articles efficiently using a single browser instance."""
    results = []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        for url in urls:
            result = parse_article(url, browser_page=page)
            results.append(result)

        browser.close()
    return results


def _parse_date(date_str: str) -> datetime | None:
    """Parse various Japanese/ISO date formats."""
    if not date_str:
        return None

    date_str = date_str.strip()

    formats = [
        "%Y-%m-%dT%H:%M:%S%z",
        "%Y-%m-%dT%H:%M:%S",
        "%Y-%m-%d %H:%M:%S",
        "%Y-%m-%d",
        "%Y年%m月%d日 %H:%M",
        "%Y年%m月%d日",
    ]

    for fmt in formats:
        try:
            return datetime.strptime(date_str, fmt)
        except ValueError:
            continue

    return None
