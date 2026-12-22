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

import anthropic
from pydantic import BaseModel, Field, ValidationError, field_validator

Strategy = Literal["appearance", "function", "example", "analogy"]

MODEL = os.environ.get("SAYLESS_MODEL", "claude-opus-5-5")
EFFORT = os.environ.get("SAYLESS_EFFORT", "low")  # Bobo answers quick hunches
TIMEOUT_S = float(os.environ.get("SAYLESS_LISTENER_TIMEOUT", "12"))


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
Also label the strategy the latest clue used: appearance, function, example or analogy."""


def _prompt(earlier: list[ListenerTurn], clue: str) -> str:
    lines = []
    for i, t in enumerate(earlier, 1):
        lines.append(f"Clue {i}: {t.clue}\nYour guess {i}: {t.guess} (wrong)")
    lines.append(f"Clue {len(earlier) + 1}: {clue}")
    return "\n".join(lines) + "\n\nWhat is your guess now?"


class ClaudeListener:
    def __init__(self, client: anthropic.AsyncAnthropic | None = None):
        self._client = client

    @property
    def client(self) -> anthropic.AsyncAnthropic:
        # Created on first use so the server can start before credentials are set.
        if self._client is None:
            self._client = anthropic.AsyncAnthropic(timeout=TIMEOUT_S, max_retries=1)
        return self._client

    async def guess(self, earlier: list[ListenerTurn], clue: str) -> Heard:
        try:
            response = await self.client.beta.messages.parse(
                model=MODEL,
                max_tokens=4000,
                system=SYSTEM,
                messages=[{"role": "user", "content": _prompt(earlier, clue)}],
                output_format=Heard,
                output_config={"effort": EFFORT},
                # On a safety decline, the API retries on a fallback model in the same call.
                betas=["server-side-fallback-2026-07-01"],
                fallbacks="default",
            )
        except (anthropic.APIConnectionError, anthropic.APITimeoutError) as exc:
            raise ListenerError("Bobo took too long to answer. Try again.") from exc
        except anthropic.RateLimitError as exc:
            raise ListenerError("Bobo is busy right now. Try again in a moment.") from exc
        except anthropic.APIStatusError as exc:
            raise ListenerError(f"Listener error ({exc.status_code}). Try again.") from exc
        except ValidationError as exc:
            raise ListenerError("Bobo mumbled. Try again.") from exc
        except anthropic.AnthropicError as exc:  # e.g. no credentials configured
            raise ListenerError("The listener isn't configured on the server.") from exc

        if response.stop_reason == "refusal":
            raise ListenerError("Bobo couldn't answer that clue. Try rephrasing it.")
        heard = response.parsed_output
        if heard is None:
            raise ListenerError("Bobo mumbled. Try again.")
        return heard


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
    return KeywordListener() if os.environ.get("SAYLESS_LISTENER") == "keyword" else ClaudeListener()
