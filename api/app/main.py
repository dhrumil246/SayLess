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


def create_app(listener: Listener | None = None, coach: Coach | None = None, clock=time.monotonic) -> FastAPI:
    app = FastAPI(title="Say Less API", version="0.1.0")
    app.state.listener = listener or make_listener()
    app.state.coach = coach or make_coach()
    games: dict[str, engine.Game] = {}
    app.state.games = games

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
    async def create_game():
        prune()
        game = engine.new_game(clock=clock)
        games[game.id] = game
        return game.snapshot()

    @app.post("/api/games/{game_id}/clues")
    async def clue(game_id: str, body: ClueIn):
        game = get(game_id)

        async def run():
            return await engine.submit_clue(game, app.state.listener, body.round, body.text)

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
