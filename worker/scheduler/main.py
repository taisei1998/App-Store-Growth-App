"""Scheduler - runs the crawl job on a recurring schedule."""

import logging
import schedule
import time

from scraper.runner import run_crawl
from scraper.config import CRAWL_SCHEDULE_HOURS

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)


def scheduled_crawl():
    """Run a scheduled crawl job."""
    logger.info("Starting scheduled crawl...")
    result = run_crawl(job_type="scheduled")
    logger.info(f"Scheduled crawl result: {result}")


def main():
    logger.info(f"Scheduler starting. Crawl interval: every {CRAWL_SCHEDULE_HOURS} hours")

    # Run immediately on startup
    scheduled_crawl()

    # Schedule recurring runs
    schedule.every(CRAWL_SCHEDULE_HOURS).hours.do(scheduled_crawl)

    while True:
        schedule.run_pending()
        time.sleep(60)


if __name__ == "__main__":
    main()
