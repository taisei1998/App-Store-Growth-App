"""Export Japan's fastest-growing websites (Cloudflare Radar) to Excel.

Usage:
    $env:CF_API_TOKEN = "your_cloudflare_api_token"
    python scripts/export_growing_websites.py

Notes:
    Cloudflare Radar does not publish raw daily visit counts or exact
    month-on-month growth percentages. The trending endpoint returns
    domains ranked by relative growth in popularity for the requested
    location and date range, which is the closest free proxy to
    "fastest growing access". All domains in Radar's JP ranking
    far exceed 2,000 daily visits.
"""

from __future__ import annotations

import os
import sys
from datetime import datetime

import requests
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill
from openpyxl.utils import get_column_letter

RADAR_TRENDING_URL = "https://api.cloudflare.com/client/v4/radar/ranking/trending"
LOCATION = "JP"
LIMIT = 50
DATE_RANGE = "28d"
OUTPUT_PATH = "growing_websites_jp.xlsx"


def fetch_trending(token: str) -> list[dict]:
    resp = requests.get(
        RADAR_TRENDING_URL,
        headers={"Authorization": f"Bearer {token}"},
        params={"location": LOCATION, "limit": LIMIT, "dateRange": DATE_RANGE},
        timeout=30,
    )
    resp.raise_for_status()
    payload = resp.json()
    if not payload.get("success", False):
        raise RuntimeError(f"Radar API error: {payload.get('errors')}")
    return payload["result"]["top_0"]


def write_xlsx(rows: list[dict], path: str) -> None:
    wb = Workbook()
    ws = wb.active
    ws.title = "Trending JP Domains"

    headers = ["Rank", "Domain", "Categories", "Source"]
    ws.append(headers)
    header_font = Font(bold=True, color="FFFFFF")
    header_fill = PatternFill("solid", fgColor="305496")
    for col, _ in enumerate(headers, start=1):
        cell = ws.cell(row=1, column=col)
        cell.font = header_font
        cell.fill = header_fill

    for idx, item in enumerate(rows, start=1):
        categories = ", ".join(c.get("name", "") for c in item.get("categories", []))
        ws.append([idx, item.get("domain", ""), categories, "Cloudflare Radar"])

    for col in range(1, len(headers) + 1):
        letter = get_column_letter(col)
        ws.column_dimensions[letter].width = max(
            len(str(ws.cell(row=r, column=col).value or "")) for r in range(1, ws.max_row + 1)
        ) + 2

    ws.cell(row=ws.max_row + 2, column=1).value = (
        f"Source: Cloudflare Radar trending domains, location={LOCATION}, "
        f"dateRange={DATE_RANGE}, generated {datetime.utcnow().isoformat()}Z"
    )

    wb.save(path)


def main() -> int:
    token = os.environ.get("CF_API_TOKEN")
    if not token:
        print("ERROR: set CF_API_TOKEN env var to a Cloudflare API token with Radar read access.", file=sys.stderr)
        return 1
    rows = fetch_trending(token)
    write_xlsx(rows, OUTPUT_PATH)
    print(f"Wrote {len(rows)} domains to {OUTPUT_PATH}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
