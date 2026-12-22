"""Release checks from docs/BUILD.md, run against the HTTP API with a fake clock
and a scripted listener (no network, no API key)."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from app.coach import Coach
from app.listener import Heard, ListenerError, ListenerTurn
from app.main import create_app
from app.words import WORDS


class FakeClock:
    def __init__(self) -> None:
        self.t = 1000.0

    def __call__(self) -> float:
        return self.t

    def advance(self, seconds: float) -> None:
        self.t += seconds


class ScriptedListener:
    """Returns queued guesses and records exactly what it was sent."""

    def __init__(self, clock: FakeClock | None = None, think_s: float = 0.0) -> None:
        self.queue: list[Heard | Exception] = []
        self.calls: list[tuple[list[ListenerTurn], str]] = []
        self.clock = clock
        self.think_s = think_s

    def say(self, guess: str, strategy: str = "appearance") -> "ScriptedListener":
        self.queue.append(Heard(guess=guess, strategy=strategy))
        return self

    def fail(self) -> "ScriptedListener":
        self.queue.append(ListenerError("Bobo dropped his pencil."))
        return self

    async def guess(self, earlier, clue):
        self.calls.append((list(earlier), clue))
        if self.clock and self.think_s:
            self.clock.advance(self.think_s)  # inference time
        item = self.queue.pop(0)
        if isinstance(item, Exception):
            raise item
        return item


def target(word: str):
    return next(t for t in WORDS if t.word == word)


@pytest.fixture
def env():
    clock = FakeClock()
    listener = ScriptedListener(clock)
    app = create_app(listener=listener, coach=Coach(enabled=False), clock=clock)
    client = TestClient(app)

    def start(*words: str) -> str:
        gid = client.post("/api/games").json()["id"]
        game = app.state.games[gid]
        if words:
            chosen = [target(w) for w in words]
            rest = [t for t in WORDS if t not in chosen]
            game.targets = (chosen + rest)[:5]
            game.rounds.clear()
            game.start_round()
        return gid

    counter = iter(range(10_000))

    def clue(gid: str, text: str, rnd: int = 1, rid: str | None = None):
        return client.post(f"/api/games/{gid}/clues",
                           json={"requestId": rid or f"r{next(counter)}", "round": rnd, "text": text})

    def act(gid: str, action: str, rnd: int | None = None, rid: str | None = None):
        return client.post(f"/api/games/{gid}/{action}", json={"requestId": rid or f"a{next(counter)}", "round": rnd})

    return type("Env", (), dict(clock=clock, listener=listener, app=app, client=client,
                                start=staticmethod(start), clue=staticmethod(clue), act=staticmethod(act)))


def test_new_game_snapshot_shape(env):
    snap = env.client.post("/api/games").json()
    assert snap["status"] == "playing" and snap["round"] == 1
    assert snap["secondsLeft"] == 40 and snap["attemptsLeft"] == 3 and snap["score"] == 0
    assert len(snap["forbidden"]) == 3 and snap["history"] == []


def test_blocked_clue_never_reaches_listener(env):
    gid = env.start("umbrella")  # forbidden: rain, wet, cover
    for text in ["It keeps off the RAIN!", "you stay un-wet", "rains a lot", "covering you"]:
        snap = env.clue(gid, text).json()
        assert snap["blockedWord"] in {"rain", "wet", "cover"}, text
    snap = env.clue(gid, "You open an umbrella").json()
    assert snap["blockedWord"] == "umbrella"
    assert env.listener.calls == []
    assert snap["attemptsLeft"] == 3 and snap["status"] == "playing"


def test_alias_is_blocked_but_not_revealed(env):
    gid = env.start("refrigerator")
    snap = env.clue(gid, "It's a fridge").json()
    assert snap["blockedWord"] == "refrigerator"
    assert env.listener.calls == []


def test_listener_is_blind(env):
    gid = env.start("helicopter")
    env.listener.say("ceiling fan").say("helicopter", "example")
    env.clue(gid, "Something spins fast on top")
    env.clue(gid, "It hovers over a rooftop to rescue people")
    earlier, clue = env.listener.calls[1]
    assert clue == "It hovers over a rooftop to rescue people"
    assert earlier == [ListenerTurn(clue="Something spins fast on top", guess="ceiling fan")]
    sent = repr(env.listener.calls)
    for secret in ["helicopter", "rotor", "pilot", "chopper"]:
        assert secret not in sent


def test_wrong_guess_then_recovery_bonus(env):
    gid = env.start("helicopter")
    env.listener.say("ceiling fan", "appearance").say("helicopter", "function")
    miss = env.clue(gid, "Something spins fast on top").json()
    assert miss["history"][-1] == {"clue": "Something spins fast on top", "guess": "ceiling fan", "visualId": "fan",
                                   "reaction": "puzzled", "matched": False, "strategy": "appearance"}
    assert miss["attemptsLeft"] == 2 and miss["status"] == "playing"
    env.clock.advance(10)
    win = env.clue(gid, "It can rescue people from rooftops").json()
    assert win["status"] == "round_over" and win["history"][-1]["reaction"] == "celebrating"
    assert win["history"][-1]["visualId"] == "helicopter"
    # 100 + 2*30s left + 20 recovery
    assert win["score"] == 180 and win["roundScore"] == 180


def test_same_strategy_gets_no_recovery_bonus(env):
    gid = env.start("helicopter")
    env.listener.say("fan", "appearance").say("helicopter", "appearance")
    env.clue(gid, "spins on top")
    assert env.clue(gid, "big glass bubble with a tail").json()["score"] == 100 + 2 * 40


def test_first_guess_bonus_and_synonym_match(env):
    gid = env.start("refrigerator")
    env.listener.say("the fridges", "function")
    snap = env.clue(gid, "Keeps your milk from spoiling").json()
    assert snap["history"][-1]["matched"] is True
    assert snap["score"] == 100 + 2 * 40 + 30


def test_blocked_and_hint_penalties_apply_on_solve(env):
    gid = env.start("candle")
    env.clue(gid, "It has a wick")  # blocked: -15
    hint = env.act(gid, "hint", 1).json()
    assert hint["hint"]
    env.act(gid, "hint", 1)  # charged once
    env.listener.say("candle", "example")
    assert env.clue(gid, "You blow it out on a cake").json()["score"] == 100 + 80 + 30 - 15 - 20


def test_three_misses_end_round_with_zero(env):
    gid = env.start("piano")
    env.listener.say("box").say("table").say("bench")
    for i in range(3):
        snap = env.clue(gid, f"clue {i}").json()
    assert snap["status"] == "round_over" and snap["endReason"] == "misses"
    assert snap["attemptsLeft"] == 0 and snap["score"] == 0
    assert env.clue(gid, "one more").json()["status"] == "round_over"
    assert len(env.listener.calls) == 3


def test_timeout_ends_round_and_skips_listener(env):
    gid = env.start("piano")
    env.clock.advance(41)
    snap = env.clue(gid, "late clue").json()
    assert snap["status"] == "round_over" and snap["endReason"] == "timeout" and snap["secondsLeft"] == 0
    assert env.listener.calls == []


def test_inference_pauses_the_clock(env):
    gid = env.start("piano")
    env.listener.think_s = 5
    env.listener.say("box")
    env.clock.advance(10)
    snap = env.clue(gid, "black and white").json()
    assert snap["secondsLeft"] == 30  # 40 - 10; the 5s of inference doesn't count


def test_blocked_clue_keeps_the_clock_running(env):
    gid = env.start("umbrella")
    env.clock.advance(7)
    assert env.clue(gid, "rain").json()["secondsLeft"] == 33


def test_failed_request_retry_charges_once(env):
    gid = env.start("candle")
    env.listener.fail().say("candle", "function")
    failed = env.clue(gid, "You light it when the power goes out", rid="same")
    assert failed.status_code == 503 and failed.json()["retry"] is True
    snap = env.app.state.games[gid].snapshot()
    assert snap["attemptsLeft"] == 3 and snap["history"] == []
    ok = env.clue(gid, "You light it when the power goes out", rid="same").json()
    again = env.clue(gid, "You light it when the power goes out", rid="same").json()
    assert ok == again and ok["score"] == 100 + 80 + 30
    assert len(env.listener.calls) == 2  # failure + one success; the replay didn't call Bobo


def test_retry_of_blocked_clue_does_not_double_penalize(env):
    gid = env.start("candle")
    env.clue(gid, "wax", rid="b1")
    env.clue(gid, "wax", rid="b1")
    assert env.app.state.games[gid].current.blocked == 1


def test_next_skips_and_finishes_with_report(env):
    gid = env.start("candle")
    env.listener.say("lamp").say("candle", "example")
    env.clue(gid, "it glows")
    env.clue(gid, "you blow it out on a cake")
    for rnd in range(1, 5):
        snap = env.act(gid, "next", rnd).json()
        assert snap["round"] == rnd + 1 and snap["status"] == "playing" and snap["history"] == []
    final = env.act(gid, "next", 5).json()
    assert final["status"] == "finished"
    assert [r["solved"] for r in final["rounds"]] == [True, False, False, False, False]
    assert final["score"] == final["rounds"][0]["score"] > 0
    assert final["report"]["turningPoint"] == '"you blow it out on a cake" turned lamp into candle.'
    assert final["report"]["suggestion"]
    assert env.act(gid, "next", 5).status_code == 409


def test_next_replay_does_not_skip_two_rounds(env):
    gid = env.start()
    first = env.act(gid, "next", 1, rid="n1").json()
    second = env.act(gid, "next", 1, rid="n1").json()
    assert first == second and second["round"] == 2


def test_round_mismatch_and_unknown_game(env):
    gid = env.start()
    assert env.clue(gid, "hello", rnd=2).status_code == 409
    assert env.client.post("/api/games/nope/clues", json={"requestId": "x", "round": 1, "text": "hi"}).status_code == 404


def test_hint_and_next_accept_empty_body(env):
    gid = env.start()
    assert env.client.post(f"/api/games/{gid}/hint").json()["hint"]
    assert env.client.post(f"/api/games/{gid}/next").json()["round"] == 2


def test_second_game_has_empty_history(env):
    gid = env.start("candle")
    env.listener.say("lamp")
    env.clue(gid, "it glows")
    other = env.client.post("/api/games").json()
    assert other["id"] != gid and other["history"] == [] and other["score"] == 0
    assert len(env.app.state.games[gid].current.turns) == 1


def test_round_timing_and_forbidden_counts(env):
    gid = env.start()
    seen = []
    for rnd in range(1, 6):
        game = env.app.state.games[gid]
        seen.append((game.current.seconds, len(game.current.forbidden)))
        if rnd < 5:
            env.act(gid, "next", rnd)
    assert seen == [(40, 3), (35, 4), (30, 5), (25, 5), (25, 6)]


def test_rate_limits_new_games_and_clues():
    clock = FakeClock()
    listener = ScriptedListener()
    app = create_app(listener=listener, coach=Coach(enabled=False), clock=clock,
                     games_per_minute=2, clues_per_minute=2)
    client = TestClient(app)
    assert client.post("/api/games").status_code == 200
    gid = client.post("/api/games").json()["id"]
    blocked = client.post("/api/games")
    assert blocked.status_code == 429 and "Wait a minute" in blocked.json()["detail"]
    listener.say("box").say("cat")
    for i in range(2):
        assert client.post(f"/api/games/{gid}/clues", json={"requestId": f"c{i}", "round": 1, "text": f"clue {i}"}).status_code == 200
    assert client.post(f"/api/games/{gid}/clues", json={"requestId": "c9", "round": 1, "text": "more"}).status_code == 429
    # A retry of an answered request is a free replay, not a new listener call.
    assert client.post(f"/api/games/{gid}/clues", json={"requestId": "c0", "round": 1, "text": "clue 0"}).status_code == 200
    clock.advance(61)
    assert client.post("/api/games").status_code == 200
