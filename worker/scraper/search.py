"""PR TIMES search module - discovers article URLs by keyword."""

import time
import logging
from urllib.parse import urlencode
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright

from .config import PRTIMES_SEARCH_URL, REQUEST_DELAY_SECONDS, MAX_PAGES_PER_KEYWORD

logger = logging.getLogger(__name__)


def search_prtimes(keyword: str, max_pages: int = None) -> list[dict]:
    """
    Search PR TIMES for articles matching a keyword.
    Returns list of dicts: {url, title}
    """
    if max_pages is None:
        max_pages = MAX_PAGES_PER_KEYWORD

    results = []

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        for page_num in range(1, max_pages + 1):
            try:
                params = {
                    "run": "html",
                    "page": "searchkey",
                    "search_word": keyword,
                    "pagenum": page_num,
                }
                url = f"{PRTIMES_SEARCH_URL}?{urlencode(params)}"
                logger.info(f"Searching: {url}")

                page.goto(url, wait_until="domcontentloaded", timeout=30000)
                time.sleep(REQUEST_DELAY_SECONDS)

                html = page.content()
                soup = BeautifulSoup(html, "lxml")

                articles = soup.select("article.list-article__item a.list-article__link")
                if not articles:
                    # Try alternative selectors
                    articles = soup.select("a[href*='/main/html/rd/p/']")

                if not articles:
                    logger.info(f"No more results on page {page_num}")
                    break

                for article_tag in articles:
                    href = article_tag.get("href", "")
                    if not href:
                        continue
                    if href.startswith("/"):
                        href = f"https://prtimes.jp{href}"

                    title_tag = article_tag.select_one("h3, .list-article__title")
                    title = title_tag.get_text(strip=True) if title_tag else article_tag.get_text(strip=True)

                    if href and title:
                        results.append({"url": href, "title": title})

                logger.info(f"Page {page_num}: found {len(articles)} articles")

            except Exception as e:
                logger.error(f"Error searching page {page_num} for '{keyword}': {e}")
                break

        browser.close()

    # Deduplicate by URL
    seen_urls = set()
    unique_results = []
    for r in results:
        if r["url"] not in seen_urls:
            seen_urls.add(r["url"])
            unique_results.append(r)

    return unique_results
