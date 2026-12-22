import asyncio
import json

import httpx
import pytest

from app.llm import OpenModelClient
from app.listener import Heard, ListenerError, ListenerTurn, OpenModelListener, _prompt
from app.text import find_restricted, is_match
from app.visuals import visual_for


@pytest.mark.parametrize("text,word", [
    ("It flies!", "fly"), ("FLYING high", "fly"), ("a fly-by", "fly"), ("batteries inside", "battery"),
    ("air ambulance", "air ambulance"), ("an AIR   ambulance", "air ambulance"),
])
def test_restricted_variants(text, word):
    assert find_restricted(text, [word]) == word


@pytest.mark.parametrize("text,word", [("butterfly", "fly"), ("rainbow colors", "rain"), ("covet", "cover")])
def test_restricted_whole_words_only(text, word):
    assert find_restricted(text, [word]) is None


def test_guess_matching():
    assert is_match("The Umbrellas", ["umbrella"])
    assert is_match("a fridge", ["refrigerator", "fridge"])
    assert is_match("boxes", ["box"]) and not is_match("ceiling fan", ["helicopter"])


def test_visuals():
    assert visual_for("ceiling fan") == "fan"
    assert visual_for("a big red ball") == "ball"
    assert visual_for("spaghetti") is None


def test_heard_validation():
    assert Heard(guess='"Ceiling Fan?"', strategy="appearance").guess == "ceiling fan"
    with pytest.raises(ValueError):
        Heard(guess="a very long rambling explanation of things", strategy="appearance")


def test_prompt_contains_only_round_history():
    p = _prompt([ListenerTurn("spins on top", "fan")], "rescues people")
    assert "spins on top" in p and "fan (wrong)" in p and p.rstrip().endswith("guess now?")


def fake_server(*replies, status=200):
    """An OpenAI-compatible model server that answers with the given texts in order."""
    seen = []

    def handle(request: httpx.Request) -> httpx.Response:
        seen.append(json.loads(request.content))
        text = replies[min(len(seen), len(replies)) - 1]
        return httpx.Response(status, json={"choices": [{"message": {"content": text}}]})

    return OpenModelClient(base_url="http://model", model="test", transport=httpx.MockTransport(handle)), seen


def test_open_listener_request_is_blind_and_json():
    client, seen = fake_server('{"guess": "Ceiling Fan.", "strategy": "Appearance"}')
    heard = asyncio.run(OpenModelListener(client).guess([ListenerTurn("a", "b")], "spins on top"))
    assert (heard.guess, heard.strategy) == ("ceiling fan", "appearance")
    body = seen[0]
    assert body["model"] == "test" and body["response_format"] == {"type": "json_object"}
    assert [m["role"] for m in body["messages"]] == ["system", "user"]
    assert "spins on top" in body["messages"][1]["content"]


def test_open_listener_retries_once_on_bad_json_then_gives_retryable_error():
    client, seen = fake_server("I think it is a fan!", '```json\n{"guess": "fan", "strategy": "function"}\n```')
    assert asyncio.run(OpenModelListener(client).guess([], "x")).guess == "fan"
    assert len(seen) == 2
    client, _ = fake_server("no idea", "still no idea")
    with pytest.raises(ListenerError, match="mumbled"):
        asyncio.run(OpenModelListener(client).guess([], "x"))


def test_open_listener_server_errors_are_retryable():
    client, _ = fake_server("", status=429)
    with pytest.raises(ListenerError, match="busy"):
        asyncio.run(OpenModelListener(client).guess([], "x"))
    def refuse(request):
        raise httpx.ConnectError("connection refused", request=request)

    down = OpenModelClient(base_url="http://model", transport=httpx.MockTransport(refuse))
    with pytest.raises(ListenerError, match="isn't running"):
        asyncio.run(OpenModelListener(down).guess([], "x"))


def test_every_visual_id_has_a_drawing():
    """The sketchbook must be able to draw every ID the API sends."""
    import re
    from pathlib import Path

    from app.visuals import VISUAL_IDS
    from app.words import WORDS

    src = (Path(__file__).resolve().parents[2] / "web/src/illustrations/drawings.tsx").read_text(encoding="utf-8")
    block = src.split("export const DRAWINGS", 1)[1]
    drawn = set(re.findall(r'(?:"([a-z ]+)"|\b([a-z]+)):\s*[A-Z]\w*', block))
    drawn = {a or b for a, b in drawn}
    assert VISUAL_IDS <= drawn, sorted(VISUAL_IDS - drawn)
    assert {t.word for t in WORDS} <= VISUAL_IDS  # every target gets a drawing on a win


def test_demo_clues_avoid_every_restricted_word():
    """scripts/record_demo.py must never send a clue the game would block by accident."""
    import json
    from pathlib import Path

    from app.text import find_restricted
    from app.words import WORDS

    clues = json.loads((Path(__file__).resolve().parents[2] / "scripts/demo_clues.json").read_text(encoding="utf-8"))
    assert set(clues) == {t.word for t in WORDS}
    for t in WORDS:
        for clue in clues[t.word]:
            assert find_restricted(clue, [t.word, *t.aliases, *t.forbidden]) is None, (t.word, clue)
