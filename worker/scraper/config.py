import os
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/growth_radar")

PRTIMES_BASE_URL = "https://prtimes.jp"
PRTIMES_SEARCH_URL = "https://prtimes.jp/main/action.php"

# Crawl settings
REQUEST_DELAY_SECONDS = float(os.getenv("REQUEST_DELAY_SECONDS", "2.0"))
MAX_PAGES_PER_KEYWORD = int(os.getenv("MAX_PAGES_PER_KEYWORD", "5"))
MAX_ARTICLES_PER_CRAWL = int(os.getenv("MAX_ARTICLES_PER_CRAWL", "200"))

# Scheduler
CRAWL_SCHEDULE_HOURS = int(os.getenv("CRAWL_SCHEDULE_HOURS", "6"))
