"""Company information parser - extracts company details from article text."""

import re
import logging

logger = logging.getLogger(__name__)

# Patterns for extracting company information from Japanese text
WEBSITE_PATTERN = re.compile(r'https?://[\w./\-?=%&#]+')
REPRESENTATIVE_PATTERNS = [
    re.compile(r'代表取締役[社長CEO]*[：:\s]*([^\s、,（(]+)'),
    re.compile(r'代表[：:\s]*([^\s、,（(]+)'),
    re.compile(r'CEO[：:\s]*([^\s、,（(]+)'),
]

BUSINESS_MODEL_KEYWORDS = {
    "SaaS": ["SaaS", "サース", "クラウドサービス"],
    "EC": ["EC", "eコマース", "ネットショップ", "オンラインストア"],
    "Fintech": ["フィンテック", "Fintech", "金融サービス"],
    "EdTech": ["EdTech", "エドテック", "教育テック"],
    "HealthTech": ["HealthTech", "ヘルステック", "医療テック"],
    "AI": ["AI", "人工知能", "機械学習"],
    "D2C": ["D2C", "DtoC"],
    "Marketplace": ["マーケットプレイス", "Marketplace"],
    "HRTech": ["HRTech", "人事テック"],
    "PropTech": ["PropTech", "不動産テック"],
}


def extract_company_info(source_text: str, company_name: str = "") -> dict:
    """
    Extract structured company information from article text.
    Returns: {name, website, business_model, representative, ...}
    """
    info = {"name": company_name}

    if not source_text:
        return info

    # Extract website
    urls = WEBSITE_PATTERN.findall(source_text)
    # Filter for likely corporate URLs (not PR TIMES or image URLs)
    corporate_urls = [
        u for u in urls
        if "prtimes.jp" not in u
        and not u.endswith((".png", ".jpg", ".jpeg", ".gif", ".svg"))
    ]
    if corporate_urls:
        info["website"] = corporate_urls[0]

    # Extract representative
    for pattern in REPRESENTATIVE_PATTERNS:
        match = pattern.search(source_text)
        if match:
            info["representative"] = match.group(1).strip()
            break

    # Detect business model
    detected_models = []
    for model, keywords in BUSINESS_MODEL_KEYWORDS.items():
        for kw in keywords:
            if kw in source_text:
                detected_models.append(model)
                break
    if detected_models:
        info["business_model"] = ", ".join(detected_models)

    return info
