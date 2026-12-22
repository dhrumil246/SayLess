import asyncio
from types import SimpleNamespace

import pytest

from app.listener import ClaudeListener, Heard, ListenerError, ListenerTurn, _prompt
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


class FakeClient:
    def __init__(self, response=None, exc=None):
        self.kwargs = None
        self.response, self.exc = response, exc
        self.beta = SimpleNamespace(messages=SimpleNamespace(parse=self.parse))

    async def parse(self, **kwargs):
        self.kwargs = kwargs
        if self.exc:
            raise self.exc
        return self.response


def test_claude_listener_request_is_blind_and_structured():
    resp = SimpleNamespace(stop_reason="end_turn", parsed_output=Heard(guess="fan", strategy="appearance"))
    client = FakeClient(resp)
    heard = asyncio.run(ClaudeListener(client).guess([ListenerTurn("a", "b")], "spins on top"))
    assert heard.guess == "fan"
    k = client.kwargs
    assert k["output_format"] is Heard and k["fallbacks"] == "default"
    assert set(k) == {"model", "max_tokens", "system", "messages", "output_format", "output_config", "betas", "fallbacks"}
    assert len(k["messages"]) == 1 and "spins on top" in k["messages"][0]["content"]


def test_claude_listener_refusal_is_retryable_error():
    client = FakeClient(SimpleNamespace(stop_reason="refusal", parsed_output=None))
    with pytest.raises(ListenerError):
        asyncio.run(ClaudeListener(client).guess([], "x"))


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
