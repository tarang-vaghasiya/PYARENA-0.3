import re
from datetime import datetime, timezone


def slugify(text: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9\s-]", "", text.strip().lower())
    return re.sub(r"[\s_-]+", "-", cleaned).strip("-")


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def today_date() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")
