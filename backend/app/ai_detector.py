import re
from typing import Any

AI_STRIKE_THRESHOLD = 3
AI_STRIKE_SCORE_MIN = 50

_AI_PHRASE_PATTERNS = [
    re.compile(
        r"#\s*(step\s*\d+|time\s*complexity|space\s*complexity|edge\s*case|helper\s*function|explanation)",
        re.I,
    ),
    re.compile(
        r"//\s*(step\s*\d+|time\s*complexity|space\s*complexity|edge\s*case|helper\s*function)",
        re.I,
    ),
    re.compile(r"O\(\s*n\s*(log\s*n|\^2)?\s*\)", re.I),
    re.compile(r'"""[\s\S]{40,}"""'),
    re.compile(r"/\*\*[\s\S]{40,}\*/"),
]

_TYPE_HINT_PATTERN = re.compile(
    r"def\s+\w+\([^)]*:\s*[A-Za-z\[\], ]+\)\s*->\s*[A-Za-z\[\], ]+:"
)
_MAIN_GUARD_PATTERN = re.compile(r'if\s+__name__\s*==\s*[\'"]__main__[\'"]\s*:')


def analyze_code_for_ai_signals(code: str, language: str) -> dict[str, Any]:
    """Compute a transparent, heuristic AI-likelihood signal from code style patterns.

    NOTE: This is an estimate only and cannot prove whether AI was used.
    """
    text = code or ""
    lines = [ln for ln in text.splitlines() if ln.strip()]
    line_count = len(lines)
    if line_count == 0:
        return {"score": 0, "level": "Low", "signals": []}

    score = 0
    signals: list[str] = []

    comment_lines = sum(
        1 for ln in lines if ln.lstrip().startswith(("#", "//", "/*", "*"))
    )
    comment_ratio = comment_lines / max(1, line_count)
    if comment_lines >= 4 and comment_ratio >= 0.25:
        score += 28
        signals.append(
            f"High comment density ({round(comment_ratio * 100)}% of non-empty lines)"
        )
    elif comment_lines >= 3 and comment_ratio >= 0.15:
        score += 14
        signals.append("Multiple structured explanatory comments")

    phrase_hits = sum(1 for pat in _AI_PHRASE_PATTERNS if pat.search(text))
    if phrase_hits >= 2:
        score += 32
        signals.append("Contains typical AI-style docstring or complexity/step comments")
    elif phrase_hits == 1:
        score += 16
        signals.append("Contains structured comment/docstring phrasing")

    if language == "Python":
        if _TYPE_HINT_PATTERN.search(text):
            score += 18
            signals.append(
                "Uses full Python function type annotations (param & return hints)"
            )
        if _MAIN_GUARD_PATTERN.search(text) and line_count >= 12:
            score += 10
            signals.append("Uses formal `if __name__ == '__main__':` entry guard")

    long_identifier_lines = sum(1 for ln in lines if len(ln.strip()) >= 65)
    if line_count >= 20 and long_identifier_lines >= 4:
        score += 12
        signals.append("Verbose, highly polished multi-line implementation")

    score = min(100, score)
    if score >= 60:
        level = "High"
    elif score >= 30:
        level = "Medium"
    else:
        level = "Low"

    return {"score": score, "level": level, "signals": signals}
