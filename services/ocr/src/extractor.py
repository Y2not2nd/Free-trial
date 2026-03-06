"""Extract trial-related structured data from raw OCR text."""

import re
from datetime import datetime, timedelta
from dataclasses import dataclass, field
from dateutil import parser as date_parser


@dataclass
class ExtractionCandidate:
    value: str
    confidence: float
    source: str  # which pattern matched


@dataclass
class ExtractionResult:
    service_name: ExtractionCandidate | None = None
    end_date: ExtractionCandidate | None = None
    start_date: ExtractionCandidate | None = None
    price: ExtractionCandidate | None = None
    currency: str = "USD"
    trial_days: ExtractionCandidate | None = None
    raw_text: str = ""
    overall_confidence: float = 0.0
    matched_keywords: list[str] = field(default_factory=list)


# Trial confirmation patterns (high confidence)
TRIAL_CONFIRM_PATTERNS = [
    (r"(?:your|the)\s+(?:free\s+)?trial\s+(?:has\s+)?(?:started|begun|activated|is\s+active)", 0.9),
    (r"welcome\s+to\s+your\s+(?:free\s+)?trial", 0.9),
    (r"(?:free\s+)?trial\s+(?:ends?|expires?)\s+(?:on|in)", 0.85),
    (r"(\d+)[- ]day\s+free\s+trial", 0.85),
    (r"you(?:'re|are)\s+(?:on|using)\s+(?:a\s+)?(?:the\s+)?free\s+(?:trial|plan)", 0.8),
    (r"trial\s+period\s+(?:has\s+)?(?:started|begun)", 0.85),
    (r"enjoy\s+your\s+free\s+trial", 0.8),
]

# Date extraction patterns
DATE_PATTERNS = [
    r"(?:ends?|expires?|renews?|until|through|by)\s+(?:on\s+)?(\w+\s+\d{1,2},?\s*\d{4})",
    r"(?:ends?|expires?|renews?)\s+(?:on\s+)?(\d{1,2}/\d{1,2}/\d{2,4})",
    r"(?:ends?|expires?)\s+(?:on\s+)?(\d{4}-\d{2}-\d{2})",
]

# Trial duration patterns (extracts number of days)
DURATION_PATTERNS = [
    r"(\d{1,3})\s+days?\s+(?:remaining|left|free|trial)",
    r"(?:free\s+for|trial\s+period[:\s]+)\s*(\d{1,3})\s*days?",
    r"(\d{1,3})[- ]day\s+(?:free\s+)?trial",
]

# Price patterns
PRICE_PATTERNS = [
    r"\$(\d+(?:\.\d{2})?)\s*/?\s*(?:mo(?:nth)?|yr|year|week)",
    r"(\d+(?:\.\d{2})?)\s*(?:USD|EUR|GBP)\s*/?\s*(?:mo(?:nth)?|yr|year)",
    r"(?:charged?|billed?|costs?|priced?)\s+\$(\d+(?:\.\d{2})?)",
    r"(?:then|after\s+trial)\s+\$(\d+(?:\.\d{2})?)",
]

# Currency detection
CURRENCY_PATTERNS = {
    "USD": [r"\$", r"USD"],
    "EUR": [r"\u20ac", r"EUR"],
    "GBP": [r"\u00a3", r"GBP"],
}


def extract_trial_data(text: str, page_title: str = "", page_url: str = "") -> ExtractionResult:
    """Parse raw text (from OCR or DOM) and extract trial-related structured data."""
    result = ExtractionResult(raw_text=text[:5000])

    if not text.strip():
        return result

    text_lower = text.lower()

    # 1. Check for trial confirmation keywords
    keyword_confidence = 0.0
    for pattern, confidence in TRIAL_CONFIRM_PATTERNS:
        match = re.search(pattern, text_lower)
        if match:
            result.matched_keywords.append(match.group(0))
            keyword_confidence = max(keyword_confidence, confidence)

    if not result.matched_keywords:
        # No trial keywords found at all
        result.overall_confidence = 0.1
        return result

    # 2. Extract dates
    for pattern in DATE_PATTERNS:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            raw_date = match.group(1)
            try:
                parsed = date_parser.parse(raw_date, fuzzy=True)
                result.end_date = ExtractionCandidate(
                    value=parsed.strftime("%Y-%m-%d"),
                    confidence=0.8,
                    source=f"date_pattern: {pattern[:40]}",
                )
                break
            except (ValueError, OverflowError):
                continue

    # 3. Extract trial duration (fallback if no explicit date found)
    if not result.end_date:
        for pattern in DURATION_PATTERNS:
            match = re.search(pattern, text, re.IGNORECASE)
            if match:
                days = int(match.group(1))
                if 1 <= days <= 365:
                    end = datetime.now() + timedelta(days=days)
                    result.trial_days = ExtractionCandidate(
                        value=str(days),
                        confidence=0.7,
                        source=f"duration_pattern: {pattern[:40]}",
                    )
                    result.end_date = ExtractionCandidate(
                        value=end.strftime("%Y-%m-%d"),
                        confidence=0.6,  # lower because we're estimating from today
                        source="computed_from_duration",
                    )
                    break

    # 4. Extract price
    for pattern in PRICE_PATTERNS:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            price_str = match.group(1)
            try:
                price_val = float(price_str)
                if 0 < price_val < 10000:
                    result.price = ExtractionCandidate(
                        value=price_str,
                        confidence=0.75,
                        source=f"price_pattern: {pattern[:40]}",
                    )
                    break
            except ValueError:
                continue

    # 5. Detect currency
    for currency, patterns in CURRENCY_PATTERNS.items():
        for pattern in patterns:
            if re.search(pattern, text):
                result.currency = currency
                break

    # 6. Extract service name from page title or URL
    if page_title:
        # Clean common suffixes from titles
        clean_title = re.sub(
            r"\s*[-|]\s*(dashboard|account|billing|settings|subscription|plan|welcome|getting started).*$",
            "",
            page_title,
            flags=re.IGNORECASE,
        ).strip()
        if clean_title and len(clean_title) < 100:
            result.service_name = ExtractionCandidate(
                value=clean_title,
                confidence=0.7,
                source="page_title",
            )
    elif page_url:
        # Extract domain as fallback service name
        domain_match = re.search(r"https?://(?:www\.)?([^/]+)", page_url)
        if domain_match:
            domain = domain_match.group(1)
            name = domain.split(".")[0].capitalize()
            result.service_name = ExtractionCandidate(
                value=name,
                confidence=0.5,
                source="url_domain",
            )

    # 7. Compute overall confidence
    scores = [keyword_confidence]
    if result.end_date:
        scores.append(result.end_date.confidence)
    if result.price:
        scores.append(result.price.confidence)
    if result.service_name:
        scores.append(result.service_name.confidence)

    result.overall_confidence = round(sum(scores) / len(scores), 2)

    return result
