"""Small in-memory limits so a public URL can't burn through listener credits.

Fine for the single-worker deployment the game uses. Behind a reverse proxy,
set FORWARDED_ALLOW_IPS so uvicorn trusts X-Forwarded-For and the limits see
real client addresses.
"""

from __future__ import annotations

import asyncio
import os
from collections import deque
from typing import Callable


class RateLimiter:
    """At most `limit` events per `window` seconds per key (sliding window)."""

    def __init__(self, limit: int, window: float, clock: Callable[[], float]):
        self.limit = limit
        self.window = window
        self.clock = clock
        self._hits: dict[str, deque[float]] = {}

    def allow(self, key: str) -> bool:
        if self.limit <= 0:
            return True
        now = self.clock()
        hits = self._hits.setdefault(key, deque())
        while hits and now - hits[0] >= self.window:
            hits.popleft()
        if len(hits) >= self.limit:
            return False
        hits.append(now)
        if len(self._hits) > 10_000:  # forget idle clients
            for k in [k for k, v in self._hits.items() if not v or now - v[-1] >= self.window]:
                del self._hits[k]
        return True


def env_int(name: str, default: int) -> int:
    try:
        return int(os.environ.get(name, default))
    except ValueError:
        return default


GAMES_PER_MINUTE = env_int("SAYLESS_RATE_GAMES", 20)
CLUES_PER_MINUTE = env_int("SAYLESS_RATE_CLUES", 40)
MAX_CONCURRENT_LISTENS = env_int("SAYLESS_MAX_CONCURRENT_LISTENS", 16)


def listen_slots() -> asyncio.Semaphore:
    return asyncio.Semaphore(max(1, MAX_CONCURRENT_LISTENS))
