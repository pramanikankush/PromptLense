"""
PromptLens — Compression Engine
Generates the top 3 compression suggestions for a prompt.
"""

import re
from engines.token_engine import count_tokens
from engines.efficiency_engine import FILLER_PATTERNS, MODAL_WORDS

# ── Strategy implementations ─────────────────────────────────────────────────


def _remove_filler(text: str) -> list[dict]:
    """REMOVE_FILLER — strip filler preambles entirely."""
    suggestions = []
    for pattern in FILLER_PATTERNS:
        for m in re.finditer(pattern, text):
            # Grab the full sentence containing the match
            start = text.rfind(".", 0, m.start())
            start = start + 1 if start != -1 else max(0, m.start() - 20)
            end = text.find(".", m.end())
            end = end + 1 if end != -1 else min(len(text), m.end() + 20)
            original_snippet = text[start:end].strip()
            if len(original_snippet) < 10:
                continue
            rewrite = ""  # Remove entirely
            orig_tokens = count_tokens(original_snippet)
            new_tokens = 0
            delta = orig_tokens - new_tokens
            if orig_tokens > 0:
                delta_pct = round((delta / orig_tokens) * 100, 1)
            else:
                delta_pct = 0
            suggestions.append({
                "strategy": "REMOVE_FILLER",
                "original_snippet": original_snippet,
                "rewrite": rewrite,
                "original_tokens": orig_tokens,
                "rewrite_tokens": new_tokens,
                "delta_tokens": delta,
                "delta_pct": delta_pct,
            })
    return suggestions


def _collapse_verbose(text: str) -> list[dict]:
    """COLLAPSE_VERBOSE — rewrite verbose sentences to imperative form."""
    suggestions = []
    sentences = re.split(r'(?<=[.!?])\s+', text)
    for sentence in sentences:
        lower = sentence.lower()
        modal_count = sum(1 for m in MODAL_WORDS if m in lower)
        if modal_count >= 3:
            original_snippet = sentence.strip()
            # Create a simplified imperative version
            rewrite = _make_imperative(original_snippet)
            orig_tokens = count_tokens(original_snippet)
            new_tokens = count_tokens(rewrite)
            delta = orig_tokens - new_tokens
            if orig_tokens > 0 and delta > 0:
                delta_pct = round((delta / orig_tokens) * 100, 1)
                suggestions.append({
                    "strategy": "COLLAPSE_VERBOSE",
                    "original_snippet": original_snippet,
                    "rewrite": rewrite,
                    "original_tokens": orig_tokens,
                    "rewrite_tokens": new_tokens,
                    "delta_tokens": delta,
                    "delta_pct": delta_pct,
                })
    return suggestions


def _make_imperative(sentence: str) -> str:
    """Simplify a verbose sentence into imperative form."""
    # Remove common modal/filler phrases
    result = sentence
    removals = [
        r"[Pp]lease\s+", r"[Aa]lways\s+", r"[Mm]ake sure\s+(to\s+)?",
        r"[Rr]emember\s+(to\s+)?", r"[Ee]nsure\s+(that\s+)?",
        r"[Kk]indly\s+", r"[Tt]ry to\s+", r"[Bb]e sure to\s+",
        r"[Dd]o not forget\s+(to\s+)?", r"[Yy]ou should\s+",
        r"[Yy]ou must\s+", r"[Yy]ou need to\s+",
        r"[Ii]t is (?:very )?important (?:that you |to )",
    ]
    for pat in removals:
        result = re.sub(pat, "", result, count=1)
    # Capitalize first letter
    result = result.strip()
    if result:
        result = result[0].upper() + result[1:]
    return result


def _deduplicate(text: str) -> list[dict]:
    """DEDUPLICATE — remove near-duplicate sentences, keep first."""
    suggestions = []
    sentences = [s.strip() for s in re.split(r'(?<=[.!?])\s+', text) if len(s.strip()) > 30]
    seen = []
    for sentence in sentences:
        for prev in seen:
            overlap = _char_overlap(sentence, prev)
            if overlap > 0.70:
                original_snippet = sentence
                rewrite = "(removed — duplicate of earlier content)"
                orig_tokens = count_tokens(original_snippet)
                suggestions.append({
                    "strategy": "DEDUPLICATE",
                    "original_snippet": original_snippet[:200],
                    "rewrite": rewrite,
                    "original_tokens": orig_tokens,
                    "rewrite_tokens": 0,
                    "delta_tokens": orig_tokens,
                    "delta_pct": 100.0,
                })
                break
        seen.append(sentence)
    return suggestions


def _trim_examples(text: str) -> list[dict]:
    """TRIM_EXAMPLES — suggest reducing N-shot examples to 2-3."""
    suggestions = []
    # Detect example blocks (numbered, bulleted, or "Example N:" patterns)
    example_markers = list(re.finditer(
        r'(?:^|\n)\s*(?:Example\s+\d+|Input\s*\d*\s*:|Output\s*\d*\s*:|\d+\.\s)',
        text, re.IGNORECASE
    ))
    if len(example_markers) >= 8:  # At least 4 input/output pairs (8 markers)
        # Find span from 3rd pair onwards
        cut_start = example_markers[6].start()  # 4th pair start (index 6 = 7th marker)
        cut_end_match = re.search(r'\n\s*(?:Now|Finally|Actual|Query|Classify)',
                                  text[cut_start:], re.IGNORECASE)
        if cut_end_match:
            cut_end = cut_start + cut_end_match.start()
        else:
            cut_end = len(text)
        original_snippet = text[cut_start:cut_end].strip()
        if len(original_snippet) > 30:
            orig_tokens = count_tokens(original_snippet)
            suggestions.append({
                "strategy": "TRIM_EXAMPLES",
                "original_snippet": original_snippet[:300],
                "rewrite": "(remove extra examples — 3 are sufficient for few-shot)",
                "original_tokens": orig_tokens,
                "rewrite_tokens": 0,
                "delta_tokens": orig_tokens,
                "delta_pct": 100.0,
            })
    return suggestions


def _compress_format(text: str) -> list[dict]:
    """COMPRESS_FORMAT — replace verbose format spec with bullet shorthand."""
    suggestions = []
    # Look for blocks that list formatting rules verbosely
    format_block = re.search(
        r'((?:^|\n)(?:.*(?:format|structure|output|respond).*\n){3,})',
        text, re.IGNORECASE
    )
    if format_block:
        original_snippet = format_block.group(1).strip()
        lines = [l.strip() for l in original_snippet.split('\n') if l.strip()]
        rewrite = "Output format:\n" + "\n".join(f"- {l[:60]}" for l in lines[:4])
        orig_tokens = count_tokens(original_snippet)
        new_tokens = count_tokens(rewrite)
        delta = orig_tokens - new_tokens
        if delta > 0:
            delta_pct = round((delta / orig_tokens) * 100, 1)
            suggestions.append({
                "strategy": "COMPRESS_FORMAT",
                "original_snippet": original_snippet[:300],
                "rewrite": rewrite,
                "original_tokens": orig_tokens,
                "rewrite_tokens": new_tokens,
                "delta_tokens": delta,
                "delta_pct": delta_pct,
            })
    return suggestions


def _char_overlap(a: str, b: str) -> float:
    """Character-bigram overlap ratio."""
    a_l, b_l = a.lower(), b.lower()
    if not a_l or not b_l:
        return 0.0
    ba = {a_l[i:i + 2] for i in range(len(a_l) - 1)}
    bb = {b_l[i:i + 2] for i in range(len(b_l) - 1)}
    if not ba or not bb:
        return 0.0
    return len(ba & bb) / min(len(ba), len(bb))


# ── Public API ────────────────────────────────────────────────────────────────


def generate_compressions(text: str, max_suggestions: int = 3) -> list[dict]:
    """
    Generate the top *max_suggestions* compression suggestions.

    Strategies are tried in order of typical impact and the best
    (highest delta_pct) are returned.
    """
    all_suggestions: list[dict] = []
    all_suggestions.extend(_remove_filler(text))
    all_suggestions.extend(_collapse_verbose(text))
    all_suggestions.extend(_deduplicate(text))
    all_suggestions.extend(_trim_examples(text))
    all_suggestions.extend(_compress_format(text))

    # Sort by absolute token savings descending
    all_suggestions.sort(key=lambda s: s["delta_tokens"], reverse=True)

    # Deduplicate strategies — at most one suggestion per strategy to give variety
    seen_strategies: set[str] = set()
    unique: list[dict] = []
    for s in all_suggestions:
        if s["strategy"] not in seen_strategies:
            seen_strategies.add(s["strategy"])
            unique.append(s)
        if len(unique) >= max_suggestions:
            break

    # If we don't have enough unique strategies, fill from remaining
    if len(unique) < max_suggestions:
        for s in all_suggestions:
            if s not in unique:
                unique.append(s)
            if len(unique) >= max_suggestions:
                break

    # Assign IDs
    for i, s in enumerate(unique[:max_suggestions], start=1):
        s["id"] = i

    return unique[:max_suggestions]
