"""Post-game coach. Unlike the listener, it may see targets and the full history.

If the coach is unavailable the report still has a real turning point from the
replay and a rule-based suggestion, so the game always finishes.
"""

from __future__ import annotations

import logging
import os
from typing import TYPE_CHECKING

from pydantic import BaseModel, Field

from .llm import OpenModelClient

if TYPE_CHECKING:
    from .engine import Game

log = logging.getLogger("sayless.coach")


class CoachNote(BaseModel):
    misunderstanding: str = Field(description="One specific thing Bobo misunderstood, in one short sentence.")
    quote: str = Field(description="The player's exact clue that resolved it, copied verbatim, or empty if none did.")
    suggestion: str = Field(description="One practical tip for explaining things next time, in one short sentence.")


COACH_SYSTEM = """You coach students who freeze when explaining things, using a describing game as practice.
Given each round's hidden word and the player's clues with the listener's guesses, find the most useful lesson.
Be specific and warm. Quote the player exactly. Keep each field to one short sentence."""


def turning_point(game: "Game") -> dict | None:
    """The first clue that turned a miss into a match."""
    for r in game.rounds:
        for i, t in enumerate(r.turns):
            if t.matched and i > 0:
                return {"round": r.number, "target": r.target.word, "clue": t.clue,
                        "before": r.turns[i - 1].guess, "after": t.guess}
    return None


def _fallback_suggestion(game: "Game") -> str:
    wins = [r.turns[-1].strategy for r in game.rounds if r.solved and r.turns]
    if wins:
        best = max(set(wins), key=wins.count)
        phrase = {"function": "what it does", "appearance": "how it looks",
                  "example": "a real situation where it shows up", "analogy": "what it's like"}[best]
        return f"Your clues landed best when you described {phrase}. Start there next time."
    return "Start with what it does, then add a real situation where you'd find it."


def _transcript(game: "Game") -> str:
    out = []
    for r in game.rounds:
        out.append(f"Round {r.number}: hidden word '{r.target.word}' ({'solved' if r.solved else 'not solved'})")
        for t in r.turns:
            out.append(f'  Clue: "{t.clue}" -> guess: {t.guess}{" (correct)" if t.matched else ""}')
        if not r.turns:
            out.append("  (no clues sent)")
    return "\n".join(out)


class Coach:
    def __init__(self, client: OpenModelClient | None = None, enabled: bool = True):
        self.enabled = enabled
        self._client = client

    @property
    def client(self) -> OpenModelClient:
        if self._client is None:
            self._client = OpenModelClient(timeout=20)  # a slow coach falls back to the rule-based tip
        return self._client

    async def report(self, game: "Game") -> dict:
        tp = turning_point(game)
        report = {
            "turningPoint": (f'"{tp["clue"]}" turned {tp["before"]} into {tp["after"]}.' if tp else None),
            "turningPointDetail": tp,
            "suggestion": _fallback_suggestion(game),
            "misunderstanding": None,
            "coached": False,
        }
        if not self.enabled or not any(r.turns for r in game.rounds):
            return report
        try:
            note = await self.client.parse(COACH_SYSTEM, _transcript(game), CoachNote, temperature=0.3)
        except Exception:  # coach is optional: show the real replay and score anyway
            log.exception("coach unavailable")
            note = None
        if note:
            report.update(suggestion=note.suggestion, misunderstanding=note.misunderstanding, coached=True)
            if note.quote and not tp:
                report["turningPoint"] = f'"{note.quote}"'
        return report


def make_coach() -> Coach:
    return Coach(enabled=os.environ.get("SAYLESS_LISTENER") != "keyword")
