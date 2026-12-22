"""The blind listener: Bobo hears clues and guesses, without knowing the answer.

The request is built from an explicit field list: the current valid clue plus
this round's earlier accepted clues and Bobo's guesses. It never receives the
game object, target, aliases, restricted words, artwork, blocked drafts or
coach feedback.
"""

from __future__ import annotations

import os
import re
from dataclasses import dataclass
from typing import Literal, Protocol

from pydantic import BaseModel, Field, field_validator

from .llm import LLMError, OpenModelClient

Strategy = Literal["appearance", "function", "example", "analogy"]

TIMEOUT_S = float(os.environ.get("SAYLESS_LISTENER_TIMEOUT", "25"))


class ListenerError(Exception):
    """The listener failed. The client keeps the draft and retries; no guess is charged."""


@dataclass(frozen=True)
class ListenerTurn:
    clue: str
    guess: str


class Heard(BaseModel):
    """What Bobo returns. Validated with Pydantic before the game uses it."""

    guess: str = Field(description="Bobo's single best guess: a short, common noun phrase of 1 to 3 words.")
    strategy: Strategy = Field(
        description=(
            "How the latest clue explained the thing: appearance (what it looks like), "
            "function (what it does or is used for), example (a situation or instance where it shows up), "
            "or analogy (what it is like)."
        )
    )

    @field_validator("strategy", mode="before")
    @classmethod
    def _strategy_word(cls, v):
        v = str(v).strip().lower()
        return next((s for s in ("appearance", "function", "example", "analogy") if s in v), "appearance")

    @field_validator("guess")
    @classmethod
    def _short_guess(cls, v: str) -> str:
        v = re.sub(r"[\"“”?!.]+", "", v).strip()
        if not v or len(v) > 40 or len(v.split()) > 4:
            raise ValueError("guess must be a short noun phrase")
        return v.lower()


class Listener(Protocol):
    async def guess(self, earlier: list[ListenerTurn], clue: str) -> Heard: ...


SYSTEM = """You are Bobo, a curious, literal-minded friend playing a describing game.
A player is describing one everyday thing to you without naming it. You do not know the answer.

Guess the single thing the clues most plausibly describe, as a short common noun phrase (1-3 words, no article).
- Take the clues at face value. If they are vague, guess the most ordinary thing that fits; don't overthink.
- Use every clue so far in this round. Do not repeat a guess you already made unless the new clue clearly points back to it.
- Never ask questions or explain. Just guess.
Also label the strategy the latest clue used: appearance, function, example or analogy.
The user turn never contains the answer; never invent one from outside the clues."""


def _prompt(earlier: list[ListenerTurn], clue: str) -> str:
    lines = []
    for i, t in enumerate(earlier, 1):
        lines.append(f"Clue {i}: {t.clue}\nYour guess {i}: {t.guess} (wrong)")
    lines.append(f"Clue {len(earlier) + 1}: {clue}")
    return "\n".join(lines) + "\n\nWhat is your guess now?"


class OpenModelListener:
    """Bobo on a free open model (Ollama locally, or a free hosted open-model API)."""

    def __init__(self, client: OpenModelClient | None = None):
        self._client = client

    @property
    def client(self) -> OpenModelClient:
        if self._client is None:
            self._client = OpenModelClient(timeout=TIMEOUT_S)
        return self._client

    async def guess(self, earlier: list[ListenerTurn], clue: str) -> Heard:
        try:
            return await self.client.parse(SYSTEM, _prompt(earlier, clue), Heard)
        except LLMError as exc:
            message = {
                "timeout": "Bobo took too long to answer. Try again.",
                "busy": "Bobo is busy right now. Try again in a moment.",
                "unreachable": "Bobo's brain (the model server) isn't running. Try again.",
                "invalid": "Bobo mumbled. Try again.",
            }.get(exc.kind, "Listener error. Try again.")
            raise ListenerError(message) from exc


class KeywordListener:
    """Offline stand-in for local development and tests (SAYLESS_LISTENER=keyword).

    It is not a fallback for failed API requests.
    """

    _LEADS: tuple[tuple[str, str], ...] = (
        (r"hover|rooftop|rescue|helipad", "helicopter"),
        (r"storm|downpour|keep you dry|canopy", "umbrella"),
        (r"songs?|podcast|over your head.*listen|noise.?cancel", "headphones"),
        (r"milk|leftovers.*cold|spoil|groceries", "refrigerator"),
        (r"storey|level \d+|skyscraper|hotel room|going between floors", "elevator"),
        (r"sky|wings|airport", "plane"),
        (r"spin|blades?|breeze", "ceiling fan"),
        (r"water|drink|liquid", "bottle"),
        (r"round|bounce|kick", "ball"),
    )

    async def guess(self, earlier: list[ListenerTurn], clue: str) -> Heard:
        text = clue.lower()
        guess = next((g for pat, g in self._LEADS if re.search(pat, text)), None)
        if guess is None:
            pool = " ".join(t.clue for t in earlier).lower()
            guess = next((g for pat, g in self._LEADS if re.search(pat, pool)), "box")
        return Heard(guess=guess, strategy=classify(clue))


def classify(clue: str) -> Strategy:
    t = clue.lower()
    if re.search(r"\b(like|similar|kind of|sort of|imagine)\b", t):
        return "analogy"
    if re.search(r"\b(for example|such as|e\.g|when you|if you)\b", t):
        return "example"
    if re.search(r"\b(use|used|can|helps?|does|lets you|to)\b", t):
        return "function"
    return "appearance"


def make_listener() -> Listener:
    return KeywordListener() if os.environ.get("SAYLESS_LISTENER") == "keyword" else OpenModelListener()
