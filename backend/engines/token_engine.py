"""
PromptLens — Token Engine
Tokenizes text using tiktoken (cl100k_base) and returns counts + per-word token spans.
"""

import tiktoken

ENCODING_NAME = "cl100k_base"
_enc = tiktoken.get_encoding(ENCODING_NAME)


def analyse_tokens(text: str) -> dict:
    """Analyse a prompt string and return token metrics + per-word spans."""
    tokens = _enc.encode(text)
    token_count = len(tokens)
    char_count = len(text)
    words = text.split()
    word_count = len(words)
    tokens_per_word = round(token_count / word_count, 2) if word_count else 0.0

    # Build per-word token spans for the heatmap
    token_spans = []
    for word in words:
        word_tokens = _enc.encode(word)
        token_spans.append({
            "word": word,
            "token_count": len(word_tokens),
        })

    return {
        "token_count": token_count,
        "char_count": char_count,
        "word_count": word_count,
        "tokens_per_word": tokens_per_word,
        "token_spans": token_spans,
    }


def count_tokens(text: str) -> int:
    """Quick helper — return just the token count."""
    return len(_enc.encode(text))
