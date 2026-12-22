"""Say Less game API.

Run with a single worker: sessions live in memory.
    uvicorn app.main:app --port 8000
"""

from __future__ import annotations

import logging
import os
import time
from pathlib import Path

from fastapi import Body, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from . import engine
from .coach import Coach, make_coach
from .limits import CLUES_PER_MINUTE, GAMES_PER_MINUTE, RateLimiter, listen_slots
from .listener import Listener, ListenerError, make_listener

log = logging.getLogger("sayless")

SESSION_TTL_S = 2 * 60 * 60
MAX_SESSIONS = 1000
WEB_DIST = Path(os.environ.get("SAYLESS_WEB_DIST", Path(__file__).resolve().parents[2] / "web" / "dist"))


class ClueIn(BaseModel):
    requestId: str = Field(min_length=1, max_length=100)
    round: int | None = None
    text: str = Field(max_length=2000)


class ActionIn(BaseModel):
    requestId: str | None = Field(default=None, max_length=100)
    round: int | None = None


def create_app(
    listener: Listener | None = None,
    coach: Coach | None = None,
    clock=time.monotonic,
    games_per_minute: int = GAMES_PER_MINUTE,
    clues_per_minute: int = CLUES_PER_MINUTE,
) -> FastAPI:
    app = FastAPI(title="Say Less API", version="0.1.0")
    app.state.listener = listener or make_listener()
    app.state.coach = coach or make_coach()
    games: dict[str, engine.Game] = {}
    app.state.games = games
    game_limit = RateLimiter(games_per_minute, 60, clock)
    clue_limit = RateLimiter(clues_per_minute, 60, clock)
    slots = listen_slots()

    class BoboListener:
        """Wraps the listener with a cap on simultaneous calls."""

        async def guess(self, earlier, clue):
            async with slots:
                return await app.state.listener.guess(earlier, clue)

    limited_listener = BoboListener()

    def client_key(request: Request) -> str:
        return request.client.host if request.client else "unknown"

    def check_rate(limiter: RateLimiter, request: Request, what: str) -> None:
        if not limiter.allow(client_key(request)):
            raise engine.GameError(429, f"Too many {what} from your connection. Wait a minute and try again.")

    origins = [o for o in os.environ.get("SAYLESS_CORS_ORIGINS", "").split(",") if o]
    if origins:
        app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=["*"], allow_headers=["*"])

    @app.exception_handler(engine.GameError)
    async def _game_error(_: Request, exc: engine.GameError):
        return JSONResponse({"detail": exc.message}, status_code=exc.status)

    @app.exception_handler(ListenerError)
    async def _listener_error(_: Request, exc: ListenerError):
        # The clue was not charged. The client keeps the draft and retries with the same requestId.
        return JSONResponse({"detail": str(exc), "retry": True}, status_code=503)

    def prune() -> None:
        now = clock()
        for gid in [g for g, game in games.items() if now - game.touched > SESSION_TTL_S]:
            games.pop(gid, None)
        while len(games) >= MAX_SESSIONS:
            games.pop(min(games, key=lambda g: games[g].touched), None)

    def get(game_id: str) -> engine.Game:
        game = games.get(game_id)
        if game is None:
            raise HTTPException(404, "Game not found. Start a new game.")
        game.touched = clock()
        return game

    async def once(game: engine.Game, request_id: str | None, action):
        """Run an action at most once per requestId, under the game's lock."""
        async with game.lock:
            if request_id and request_id in game.replies:
                return game.replies[request_id]
            snap = await action()
            if request_id:
                game.replies[request_id] = snap
            return snap

    @app.get("/api/health")
    async def health():
        return {"ok": True, "sessions": len(games)}

    @app.post("/api/games")
    async def create_game(request: Request):
        check_rate(game_limit, request, "new games")
        prune()
        game = engine.new_game(clock=clock)
        games[game.id] = game
        return game.snapshot()

    @app.post("/api/games/{game_id}/clues")
    async def clue(game_id: str, body: ClueIn, request: Request):
        game = get(game_id)
        if body.requestId not in game.replies:  # replays of an answered request are free
            check_rate(clue_limit, request, "clues")

        async def run():
            return await engine.submit_clue(game, limited_listener, body.round, body.text)

        return await once(game, body.requestId, run)

    @app.post("/api/games/{game_id}/hint")
    async def hint(game_id: str, body: ActionIn | None = Body(default=None)):
        body = body or ActionIn()
        game = get(game_id)

        async def run():
            return engine.use_hint(game, body.round)

        return await once(game, body.requestId, run)

    @app.post("/api/games/{game_id}/next")
    async def next_round(game_id: str, body: ActionIn | None = Body(default=None)):
        body = body or ActionIn()
        game = get(game_id)

        async def run():
            return await engine.advance(game, body.round, app.state.coach)

        return await once(game, body.requestId, run)

    # Serve the production frontend from the same origin when it has been built.
    if WEB_DIST.is_dir():
        app.mount("/", StaticFiles(directory=WEB_DIST, html=True), name="web")

    return app


app = create_app()
