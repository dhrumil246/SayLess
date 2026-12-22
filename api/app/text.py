"""Normalization and whole-word matching for restricted words and guesses."""

from __future__ import annotations

import re
import unicodedata

_NON_WORD = re.compile(r"[^\w\s]+", re.UNICODE)
_SPACES = re.compile(r"\s+")
_ARTICLES = re.compile(r"^(a|an|the|some)\s+")
# Simple configured variants: plural, verb forms, comparative.
_SUFFIXES = r"(?:s|es|ing|ed|d|er|ers)?"


def normalize(text: str) -> str:
    text = unicodedata.normalize("NFKC", text).lower()
    text = text.replace("_", " ").replace("-", " ")
    text = _NON_WORD.sub(" ", text)
    return _SPACES.sub(" ", text).strip()


def _pattern(word: str) -> re.Pattern[str]:
    parts = [re.escape(p) for p in normalize(word).split(" ") if p]
    body = r"\s+".join(parts)
    # Allow "y" -> "ies" (e.g. "battery" / "batteries").
    if parts and parts[-1].endswith("y"):
        body = body[:-1] + r"(?:y|ies)"
    return re.compile(rf"(?:^|\s){body}{_SUFFIXES}(?=\s|$)")


def find_restricted(text: str, words: list[str]) -> str | None:
    """Return the first restricted word the text uses, ignoring case and punctuation."""
    norm = normalize(text)
    for word in words:
        if word and _pattern(word).search(norm):
            return word
    return None


def guess_key(guess: str) -> str:
    """Canonical form for comparing a guess to accepted answers."""
    g = _ARTICLES.sub("", normalize(guess))
    if g.endswith("es") and len(g) > 4 and g[:-2].endswith(("sh", "ch", "x", "s")):
        g = g[:-2]
    elif g.endswith("s") and not g.endswith("ss") and len(g) > 3:
        g = g[:-1]
    return g


def is_match(guess: str, answers: list[str]) -> bool:
    key = guess_key(guess)
    return any(key == guess_key(a) for a in answers)
