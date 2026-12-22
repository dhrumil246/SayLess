"""Brain Freeze game rules. The server owns targets, timing, attempts and scores.

Pure game state plus the listener call. All mutations of a game happen while
its lock is held, so retries and double-clicks cannot double-count.
"""

from __future__ import annotations

import asyncio
import random
import secrets
import time
from dataclasses import dataclass, field
from typing import Callable, Literal

from .listener import Listener, ListenerError, ListenerTurn
from .text import find_restricted, is_match
from .visuals import visual_for
from .words import ATTEMPTS, FORBIDDEN_COUNT, ROUNDS, SECONDS, WORDS, Target

Clock = Callable[[], float]
Status = Literal["playing", "round_over", "finished"]
Strategy = Literal["appearance", "function", "example", "analogy"]

BLOCK_PENALTY = 15
HINT_PENALTY = 20
SOLVE_POINTS = 100
POINTS_PER_SECOND = 2
FIRST_GUESS_BONUS = 30
RECOVERY_BONUS = 20


class GameError(Exception):
    def __init__(self, status: int, message: str):
        super().__init__(message)
        self.status = status
        self.message = message


@dataclass
class Turn:
    clue: str
    guess: str
    visual_id: str | None
    matched: bool
    strategy: Strategy

    def public(self) -> dict:
        out = {
            "clue": self.clue,
            "guess": self.guess,
            "reaction": "celebrating" if self.matched else "puzzled",
            "matched": self.matched,
            "strategy": self.strategy,
        }
        if self.visual_id:
            out["visualId"] = self.visual_id
        return out


@dataclass
class Round:
    number: int
    target: Target
    forbidden: list[str]
    started: float
    seconds: int
    paused_total: float = 0.0
    paused_since: float | None = None
    turns: list[Turn] = field(default_factory=list)
    blocked: int = 0
    hint_used: bool = False
    over: bool = False
    end_reason: Literal["solved", "misses", "timeout", "skipped"] | None = None
    frozen_left: int | None = None
    score: int = 0

    # ----- clock -----
    def seconds_left(self, now: float) -> int:
        if self.frozen_left is not None:
            return self.frozen_left
        paused = self.paused_total + ((now - self.paused_since) if self.paused_since is not None else 0.0)
        elapsed = now - self.started - paused
        return max(0, min(self.seconds, int(self.seconds - elapsed + 0.999)))  # ceil without float noise

    def pause(self, now: float) -> None:
        if self.paused_since is None:
            self.paused_since = now

    def resume(self, now: float) -> None:
        if self.paused_since is not None:
            self.paused_total += now - self.paused_since
            self.paused_since = None

    @property
    def attempts_left(self) -> int:
        return ATTEMPTS - len(self.turns)

    @property
    def solved(self) -> bool:
        return self.end_reason == "solved"

    def end(self, now: float, reason: Literal["solved", "misses", "timeout", "skipped"]) -> None:
        self.frozen_left = self.seconds_left(now) if reason != "timeout" else 0
        self.over = True
        self.end_reason = reason
        self.score = self._score() if reason == "solved" else 0

    def _score(self) -> int:
        points = SOLVE_POINTS + POINTS_PER_SECOND * (self.frozen_left or 0)
        if len(self.turns) == 1:
            points += FIRST_GUESS_BONUS
        elif len(self.turns) >= 2 and self.turns[-1].strategy != self.turns[-2].strategy:
            points += RECOVERY_BONUS
        points -= BLOCK_PENALTY * self.blocked
        points -= HINT_PENALTY if self.hint_used else 0
        return max(0, points)

    def check_timeout(self, now: float) -> None:
        if not self.over and self.seconds_left(now) <= 0:
            self.end(now, "timeout")


@dataclass
class Game:
    id: str
    targets: list[Target]
    clock: Clock
    rounds: list[Round] = field(default_factory=list)
    finished: bool = False
    report: dict | None = None
    created: float = 0.0
    touched: float = 0.0
    lock: asyncio.Lock = field(default_factory=asyncio.Lock)
    # requestId -> snapshot already returned, so a retry gets the same answer.
    replies: dict[str, dict] = field(default_factory=dict)

    @property
    def current(self) -> Round:
        return self.rounds[-1]

    def start_round(self) -> None:
        i = len(self.rounds)
        target = self.targets[i]
        self.rounds.append(
            Round(
                number=i + 1,
                target=target,
                forbidden=list(target.forbidden[: FORBIDDEN_COUNT[i]]),
                started=self.clock(),
                seconds=SECONDS[i],
            )
        )

    @property
    def total(self) -> int:
        return sum(r.score for r in self.rounds)

    # ----- snapshots (what the browser sees) -----
    def snapshot(self, *, blocked_word: str | None = None) -> dict:
        now = self.clock()
        r = self.current
        r.check_timeout(now)
        snap: dict = {
            "id": self.id,
            "round": r.number,
            "totalRounds": ROUNDS,
            "status": "finished" if self.finished else ("round_over" if r.over else "playing"),
            "target": r.target.word,
            "forbidden": r.forbidden,
            "secondsLeft": r.seconds_left(now),
            "attemptsLeft": r.attempts_left,
            "score": self.total,
            "history": [t.public() for t in r.turns],
        }
        if r.hint_used:
            snap["hint"] = r.target.hint
        if blocked_word:
            snap["blockedWord"] = blocked_word
        if r.over:
            snap["endReason"] = r.end_reason
            snap["roundScore"] = r.score
        if self.finished:
            snap["report"] = self.report
            snap["rounds"] = [
                {
                    "round": x.number,
                    "target": x.target.word,
                    "solved": x.solved,
                    "score": x.score,
                    "history": [t.public() for t in x.turns],
                }
                for x in self.rounds
            ]
        return snap


def new_game(clock: Clock = time.monotonic, rng: random.Random | None = None) -> Game:
    rng = rng or random.SystemRandom()
    now = clock()
    game = Game(
        id=secrets.token_urlsafe(12),
        targets=rng.sample(list(WORDS), ROUNDS),
        clock=clock,
        created=now,
        touched=now,
    )
    game.start_round()
    return game


def _check_round(game: Game, round_number: int | None) -> None:
    if game.finished:
        raise GameError(409, "This game is finished. Start a new one.")
    if round_number is not None and round_number != game.current.number:
        raise GameError(409, f"Round {round_number} is not the current round.")


async def submit_clue(game: Game, listener: Listener, round_number: int | None, text: str) -> dict:
    """Validate a clue, call the blind listener, and return the updated snapshot."""
    _check_round(game, round_number)
    r = game.current
    now = game.clock()
    r.check_timeout(now)
    if r.over:
        return game.snapshot()

    text = " ".join(text.split())
    if not text:
        raise GameError(422, "Type a clue first.")
    if len(text) > 300:
        raise GameError(422, "Keep clues under 300 characters.")

    # Restriction check happens before inference: blocked clues never reach the listener.
    blocked = find_restricted(text, [r.target.word, *r.target.aliases, *r.forbidden])
    if blocked:
        r.blocked += 1
        # Never echo an alias the player can't see; report the target instead.
        shown = blocked if blocked in r.forbidden else r.target.word
        return game.snapshot(blocked_word=shown)

    # Only accepted clues and earlier guesses from this round, from an explicit field list.
    turns = [ListenerTurn(clue=t.clue, guess=t.guess) for t in r.turns]
    r.pause(now)
    try:
        heard = await listener.guess(turns, text)
    except ListenerError:
        raise
    except Exception as exc:  # never charge a guess for an unexpected failure
        raise ListenerError("Bobo couldn't answer. Try again.") from exc
    finally:
        r.resume(game.clock())

    matched = is_match(heard.guess, [r.target.word, *r.target.aliases])
    r.turns.append(
        Turn(
            clue=text,
            guess=heard.guess,
            visual_id=visual_for(heard.guess),
            matched=matched,
            strategy=heard.strategy,
        )
    )
    now = game.clock()
    if matched:
        r.end(now, "solved")
    elif r.attempts_left == 0:
        r.end(now, "misses")
    else:
        r.check_timeout(now)
    return game.snapshot()


def use_hint(game: Game, round_number: int | None) -> dict:
    _check_round(game, round_number)
    r = game.current
    r.check_timeout(game.clock())
    if not r.over:
        r.hint_used = True  # charged once; only matters if the round is solved
    return game.snapshot()


async def advance(game: Game, round_number: int | None, coach) -> dict:
    """End the current round (skipping it if still in play) and start the next, or finish."""
    _check_round(game, round_number)
    r = game.current
    now = game.clock()
    r.check_timeout(now)
    if not r.over:
        r.end(now, "skipped")
    if len(game.rounds) < ROUNDS:
        game.start_round()
        return game.snapshot()
    game.finished = True
    game.report = await coach.report(game)
    return game.snapshot()
