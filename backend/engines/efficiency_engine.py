"""
PromptLens — Efficiency Engine
Scores prompt efficiency (0-100) and detects waste flags.
"""

import re
from engines.token_engine import count_tokens

# ── Filler preamble patterns ──────────────────────────────────────────────────
FILLER_PATTERNS = [
    r"[Aa]s an AI language model",
    r"I want you to act as",
    r"[Pp]lease note that",
    r"[Ii]t is important to note",
    r"[Pp]lease always remember to ensure that",
    r"[Pp]lease make sure to always",
    r"[Aa]lways ensure that you",
    r"[Ii] would like you to",
    r"[Yy]ou are expected to",
    r"[Pp]lease be aware that",
    r"[Kk]indly note that",
    r"[Ii]t should be noted that",
]

# Modal / hedge words that signal verbosity
MODAL_WORDS = [
    "please", "always", "make sure", "remember", "ensure",
    "kindly", "try to", "be sure to", "do not forget",
]

# Formatting directive patterns
FORMAT_DIRECTIVES = [
    r"format (?:your |the )?(?:output|response|answer)",
    r"use (?:the following |this )?format",
    r"output format",
    r"respond in (?:the following |this )?format",
    r"structure (?:your |the )?(?:output|response|answer)",
    r"return (?:the result|output|response) (?:as|in)",
    r"provide (?:your |the )?(?:answer|response) in",
]

# Stopwords for density calculation
STOPWORDS = {
    "the", "a", "an", "is", "are", "was", "were", "be", "been", "being",
    "have", "has", "had", "do", "does", "did", "will", "would", "could",
    "should", "may", "might", "shall", "can", "need", "dare", "ought",
    "to", "of", "in", "for", "on", "with", "at", "by", "from", "as",
    "into", "through", "during", "before", "after", "above", "below",
    "between", "out", "off", "over", "under", "again", "further", "then",
    "once", "here", "there", "when", "where", "why", "how", "all", "each",
    "every", "both", "few", "more", "most", "other", "some", "such", "no",
    "nor", "not", "only", "own", "same", "so", "than", "too", "very",
    "just", "because", "but", "and", "or", "if", "while", "that", "this",
    "it", "its", "i", "me", "my", "we", "our", "you", "your", "he", "him",
    "his", "she", "her", "they", "them", "their", "what", "which", "who",
}


def _detect_filler_preamble(text: str) -> list[dict]:
    """Detect filler preamble phrases."""
    flags = []
    for pattern in FILLER_PATTERNS:
        for m in re.finditer(pattern, text):
            matched = m.group(0)
            flags.append({
                "type": "FILLER_PREAMBLE",
                "matched_text": matched,
                "token_cost": count_tokens(matched),
                "suggestion": f"Remove: \"{matched}\" adds no value to the instruction.",
            })
    return flags


def _detect_verbose_instructions(text: str) -> list[dict]:
    """Detect sentences with >4 modal / hedge words."""
    flags = []
    sentences = re.split(r'(?<=[.!?])\s+', text)
    for sentence in sentences:
        lower = sentence.lower()
        modal_count = sum(1 for m in MODAL_WORDS if m in lower)
        if modal_count > 4:
            flags.append({
                "type": "VERBOSE_INSTRUCTION",
                "matched_text": sentence.strip()[:120],
                "token_cost": count_tokens(sentence),
                "suggestion": "Rewrite as a concise imperative — remove modal verbs.",
            })
    return flags


def _detect_repeated_context(text: str) -> list[dict]:
    """Detect near-duplicate sentences (>70% character overlap)."""
    flags = []
    sentences = [s.strip() for s in re.split(r'(?<=[.!?])\s+', text) if len(s.strip()) > 30]
    seen = []
    for sentence in sentences:
        for prev in seen:
            overlap = _char_overlap(sentence, prev)
            if overlap > 0.70:
                flags.append({
                    "type": "REPEATED_CONTEXT",
                    "matched_text": sentence[:120],
                    "token_cost": count_tokens(sentence),
                    "suggestion": "Remove duplicate — this repeats content already provided.",
                })
                break
        seen.append(sentence)
    return flags


def _char_overlap(a: str, b: str) -> float:
    """Simple character-bigram overlap ratio."""
    a_lower, b_lower = a.lower(), b.lower()
    if not a_lower or not b_lower:
        return 0.0
    bigrams_a = {a_lower[i:i + 2] for i in range(len(a_lower) - 1)}
    bigrams_b = {b_lower[i:i + 2] for i in range(len(b_lower) - 1)}
    if not bigrams_a or not bigrams_b:
        return 0.0
    intersection = bigrams_a & bigrams_b
    return len(intersection) / min(len(bigrams_a), len(bigrams_b))


def _detect_excessive_format(text: str) -> list[dict]:
    """Detect >3 formatting directives for simple tasks."""
    flags = []
    matches = []
    for pattern in FORMAT_DIRECTIVES:
        matches.extend(re.finditer(pattern, text, re.IGNORECASE))
    if len(matches) > 3:
        combined_text = "; ".join(m.group(0) for m in matches[:4])
        flags.append({
            "type": "EXCESSIVE_FORMAT",
            "matched_text": combined_text[:120],
            "token_cost": sum(count_tokens(m.group(0)) for m in matches),
            "suggestion": "Consolidate formatting directives into a single spec block.",
        })
    return flags


def _detect_whitespace(text: str) -> list[dict]:
    """Detect more than 2 consecutive blank lines."""
    flags = []
    runs = re.findall(r'\n{4,}', text)
    if runs:
        total_extra = sum(len(r) - 2 for r in runs)
        flags.append({
            "type": "WHITESPACE",
            "matched_text": f"{len(runs)} block(s) of excessive blank lines",
            "token_cost": total_extra,  # rough — each newline ≈ 1 token
            "suggestion": "Reduce to single blank lines between sections.",
        })
    return flags


def analyse_efficiency(text: str, token_count: int) -> dict:
    """
    Score prompt efficiency and detect all waste flags.

    Returns:
        score:  0-100 float
        grade:  A / B / C / D / F
        waste_flags: list of flag dicts
    """
    if token_count == 0:
        return {"score": 100.0, "grade": "A", "waste_flags": []}

    words = text.lower().split()
    meaningful_words = [w for w in words if w not in STOPWORDS and len(w) > 1]

    # ── Collect all waste flags ──────────────────────────────────────────
    waste_flags = []
    waste_flags.extend(_detect_filler_preamble(text))
    waste_flags.extend(_detect_verbose_instructions(text))
    waste_flags.extend(_detect_repeated_context(text))
    waste_flags.extend(_detect_excessive_format(text))
    waste_flags.extend(_detect_whitespace(text))

    waste_tokens = sum(f["token_cost"] for f in waste_flags)

    # ── Scoring ──────────────────────────────────────────────────────────
    density = len(meaningful_words) / token_count if token_count else 0
    clarity = 1 - (waste_tokens / token_count) if token_count else 1
    clarity = max(0.0, clarity)
    brevity = min(1.0, 100 / token_count) if token_count else 1

    score = round((density * 0.40 + clarity * 0.35 + brevity * 0.25) * 100, 1)
    score = max(0.0, min(100.0, score))

    # ── Grade ────────────────────────────────────────────────────────────
    if score >= 80:
        grade = "A"
    elif score >= 60:
        grade = "B"
    elif score >= 40:
        grade = "C"
    elif score >= 20:
        grade = "D"
    else:
        grade = "F"

    return {
        "score": score,
        "grade": grade,
        "waste_flags": waste_flags,
    }
