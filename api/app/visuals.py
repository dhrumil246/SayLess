"""Map a free-form guess to a drawing ID the sketchbook can render.

Artwork choices stay on the server and never go to the listener. IDs match the
icons the web art adapter supports today; C can extend this list as drawings
land. Unknown guesses return None and the sketchbook shows handwriting.
"""

from __future__ import annotations

from .text import guess_key

_VISUALS: dict[str, tuple[str, ...]] = {
    "umbrella": ("umbrella", "parasol", "brolly"),
    "headphones": ("headphone", "earphone", "headset", "earbud"),
    "refrigerator": ("refrigerator", "fridge", "freezer"),
    "fan": ("fan", "ceiling fan", "table fan", "pedestal fan", "windmill", "propeller"),
    "plane": ("plane", "airplane", "aeroplane", "jet", "aircraft", "airliner", "drone"),
    "helicopter": ("helicopter", "chopper"),
    "elevator": ("elevator", "lift", "escalator"),
    "ball": ("ball", "football", "soccer ball", "basketball", "volleyball", "globe"),
    "bottle": ("bottle", "water bottle", "flask", "jug"),
    "box": ("box", "crate", "package", "parcel", "carton"),
}

_LOOKUP = {guess_key(alias): vid for vid, aliases in _VISUALS.items() for alias in aliases}


def visual_for(guess: str) -> str | None:
    key = guess_key(guess)
    if key in _LOOKUP:
        return _LOOKUP[key]
    # "a big red ball" -> ball: try the last word.
    last = key.rsplit(" ", 1)[-1]
    return _LOOKUP.get(last)
