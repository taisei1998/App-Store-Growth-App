"""KPI extractor - extracts growth signals from article text using regex patterns."""

import re
import logging
from typing import Optional

logger = logging.getLogger(__name__)

# KPI extraction patterns for Japanese text
KPI_PATTERNS = [
    # Revenue growth (売上成長)
    {
        "kpi_type": "revenue_growth",
        "patterns": [
            re.compile(r'売上[高額]?[がはを]?[前年同期比で]*?([\d,.]+)[%％](?:増|成長|アップ|UP)'),
            re.compile(r'売上[高額]?(?:が|は)?\s*(?:前年[同期比]*)?(?:比?\s*)([\d,.]+)[%％]\s*(?:増|成長)'),
            re.compile(r'売上([\d,.]+)[倍]'),
            re.compile(r'(?:YoY|前年比|前年同期比)[でが]?\s*(?:売上[高額]?)?\s*([\d,.]+)[%％](?:増|成長)'),
            re.compile(r'revenue.*?grew.*?([\d,.]+)\s*%', re.IGNORECASE),
        ],
        "unit": "%",
    },
    # GMV growth (GMV/流通額)
    {
        "kpi_type": "gmv_growth",
        "patterns": [
            re.compile(r'(?:GMV|流通[額総])[がはを]?\s*(?:前年[同期比]*)?(?:比?\s*)([\d,.]+)[%％](?:増|成長)'),
            re.compile(r'(?:GMV|流通[額総])[がはを]?\s*([\d,.]+)\s*(?:億|万)円'),
            re.compile(r'(?:取扱高|流通総額)[がはを]?\s*([\d,.]+)\s*(?:億|万)円'),
        ],
        "unit": None,  # determined by match
    },
    # ARR (Annual Recurring Revenue)
    {
        "kpi_type": "arr",
        "patterns": [
            re.compile(r'ARR[がはを]?\s*([\d,.]+)\s*(?:億|万)円'),
            re.compile(r'ARR[がはを]?\s*(?:約?\s*)([\d,.]+)\s*(?:billion|million)', re.IGNORECASE),
            re.compile(r'年間(?:経常)?(?:収益|売上)[がはを]?\s*([\d,.]+)\s*(?:億|万)円'),
        ],
        "unit": "円",
    },
    # MRR (Monthly Recurring Revenue)
    {
        "kpi_type": "mrr",
        "patterns": [
            re.compile(r'MRR[がはを]?\s*([\d,.]+)\s*(?:億|万)円'),
            re.compile(r'月[額間](?:経常)?(?:収益|売上)[がはを]?\s*([\d,.]+)\s*(?:億|万)円'),
        ],
        "unit": "円",
    },
    # User growth (ユーザー成長)
    {
        "kpi_type": "user_growth",
        "patterns": [
            re.compile(r'(?:ユーザー|会員|利用者|登録者)[数がはを]*?\s*([\d,.]+)\s*(?:万人?|名)'),
            re.compile(r'(?:ユーザー|会員|利用者)[数がはを]*?(?:が|は)?\s*(?:累計?\s*)([\d,.]+)\s*(?:万人?|名|人)'),
            re.compile(r'(?:ダウンロード|DL)[数がはを]*?\s*([\d,.]+)\s*(?:万|百万)'),
            re.compile(r'(?:導入|契約)(?:企業|社|件)[数がはを]*?\s*([\d,.]+)\s*(?:社|件|企業)'),
            re.compile(r'(?:MAU|DAU)[がはを]?\s*([\d,.]+)\s*(?:万人?)?'),
        ],
        "unit": None,
    },
    # Funding amount (資金調達額)
    {
        "kpi_type": "funding_amount",
        "patterns": [
            re.compile(r'(?:総額?|合計?|約)?\s*([\d,.]+)\s*(?:億|万)円[のを]?\s*(?:資金調達|調達|出資|増資)'),
            re.compile(r'(?:資金調達|調達|出資|増資)[額がはを]?\s*(?:総額?|合計?|約)?\s*([\d,.]+)\s*(?:億|万)円'),
            re.compile(r'(?:シリーズ\s*[A-Z]|シード|プレシリーズ).*?([\d,.]+)\s*(?:億|万)円'),
            re.compile(r'([\d,.]+)\s*(?:億|万)円[のを]?\s*(?:シリーズ\s*[A-Z]|シード|プレシリーズ)'),
        ],
        "unit": "円",
    },
    # Valuation (企業評価額)
    {
        "kpi_type": "valuation",
        "patterns": [
            re.compile(r'(?:企業[価評]値?[額がはを]*|バリュエーション[がはを]*|時価総額[がはを]*)\s*(?:約?\s*)([\d,.]+)\s*(?:億|万)円'),
            re.compile(r'(?:ユニコーン|評価額)[がはを]*\s*(?:約?\s*)([\d,.]+)\s*(?:億|万)円'),
        ],
        "unit": "円",
    },
    # Growth rate (general)
    {
        "kpi_type": "growth_rate",
        "patterns": [
            re.compile(r'(?:前年[同期]*比|YoY)[でが]?\s*([\d,.]+)[%％](?:増|成長|アップ)'),
            re.compile(r'([\d,.]+)[%％](?:の)?(?:成長|増加|伸び)'),
            re.compile(r'(?:成長率|伸び率)[がはを]?\s*([\d,.]+)[%％]'),
        ],
        "unit": "%",
    },
]

# Funding round patterns
FUNDING_ROUND_PATTERNS = [
    (re.compile(r'シリーズ\s*([A-Z])', re.IGNORECASE), lambda m: f"Series {m.group(1).upper()}"),
    (re.compile(r'シード(?:ラウンド)?'), lambda m: "Seed"),
    (re.compile(r'プレシリーズ\s*([A-Z])', re.IGNORECASE), lambda m: f"Pre-Series {m.group(1).upper()}"),
    (re.compile(r'Series\s*([A-Z])', re.IGNORECASE), lambda m: f"Series {m.group(1).upper()}"),
    (re.compile(r'Seed\s*(?:Round)?', re.IGNORECASE), lambda m: "Seed"),
    (re.compile(r'IPO|上場'), lambda m: "IPO"),
]


def extract_kpis(source_text: str) -> list[dict]:
    """
    Extract all KPI signals from article text.
    Returns list of: {kpi_type, raw_value, normalized_value, unit, context_text, confidence_score}
    """
    if not source_text:
        return []

    results = []

    for kpi_def in KPI_PATTERNS:
        kpi_type = kpi_def["kpi_type"]
        default_unit = kpi_def["unit"]

        for pattern in kpi_def["patterns"]:
            for match in pattern.finditer(source_text):
                raw_value = match.group(1)

                # Extract surrounding context (up to 100 chars each side)
                start = max(0, match.start() - 100)
                end = min(len(source_text), match.end() + 100)
                context_text = source_text[start:end].strip()

                # Determine unit from context
                unit = default_unit
                full_match = match.group(0)
                if "億" in full_match:
                    unit = "億円"
                elif "万" in full_match:
                    unit = "万円"
                elif "%" in full_match or "％" in full_match:
                    unit = "%"
                elif "倍" in full_match:
                    unit = "倍"
                elif "社" in full_match or "件" in full_match:
                    unit = "件"
                elif "万人" in full_match or "人" in full_match or "名" in full_match:
                    unit = "人"

                normalized = _normalize_value(raw_value, unit)
                confidence = _calculate_confidence(kpi_type, raw_value, context_text)

                results.append({
                    "kpi_type": kpi_type,
                    "raw_value": raw_value,
                    "normalized_value": normalized,
                    "unit": unit,
                    "context_text": context_text[:500],
                    "confidence_score": confidence,
                })

    # Deduplicate similar KPIs
    results = _deduplicate_kpis(results)

    return results


def extract_funding_round(source_text: str) -> Optional[str]:
    """Extract funding round information from text."""
    if not source_text:
        return None

    for pattern, formatter in FUNDING_ROUND_PATTERNS:
        match = pattern.search(source_text)
        if match:
            return formatter(match)
    return None


def _normalize_value(raw_value: str, unit: Optional[str]) -> Optional[float]:
    """Convert raw string value to a normalized float."""
    try:
        cleaned = raw_value.replace(",", "").replace(".", ".")
        value = float(cleaned)

        if unit == "億円":
            value *= 100_000_000
        elif unit == "万円":
            value *= 10_000
        elif unit == "万人" or unit == "万":
            value *= 10_000

        return value
    except (ValueError, TypeError):
        return None


def _calculate_confidence(kpi_type: str, raw_value: str, context: str) -> float:
    """Calculate a confidence score for the extraction."""
    score = 0.5

    # Higher confidence for specific KPI keywords near the value
    high_confidence_markers = {
        "revenue_growth": ["売上", "revenue"],
        "funding_amount": ["資金調達", "調達", "出資"],
        "arr": ["ARR", "年間経常収益"],
        "mrr": ["MRR", "月額経常収益"],
        "user_growth": ["ユーザー", "会員", "利用者"],
        "valuation": ["評価額", "バリュエーション", "時価総額"],
    }

    markers = high_confidence_markers.get(kpi_type, [])
    for marker in markers:
        if marker in context:
            score += 0.15
            break

    # Numeric value sanity check
    try:
        val = float(raw_value.replace(",", ""))
        if 0 < val < 1_000_000:
            score += 0.1
    except ValueError:
        score -= 0.1

    return min(max(score, 0.1), 1.0)


def _deduplicate_kpis(kpis: list[dict]) -> list[dict]:
    """Remove duplicate KPI extractions from the same context."""
    seen = set()
    unique = []
    for kpi in kpis:
        key = (kpi["kpi_type"], kpi["raw_value"])
        if key not in seen:
            seen.add(key)
            unique.append(kpi)
    return unique
