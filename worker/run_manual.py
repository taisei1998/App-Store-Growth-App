"""Manual crawl trigger - called by API or CLI."""

import sys
import json
import logging

from scraper.runner import run_crawl

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)


def main():
    triggered_by = sys.argv[1] if len(sys.argv) > 1 else "manual"
    result = run_crawl(job_type="manual", triggered_by=triggered_by)
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
