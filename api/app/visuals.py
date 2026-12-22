"""Map a free-form guess to a drawing ID the sketchbook can render.

Artwork choices stay on the server and never go to the listener. Every ID here
has a drawing in web/src/illustrations/drawings.tsx; keep the two in step.
Unknown guesses return None and the sketchbook shows handwriting alone.
"""

from __future__ import annotations

from .text import guess_key

# visual ID -> guesses that should show it (the ID itself always counts)
_VISUALS: dict[str, tuple[str, ...]] = {
    # The 25 targets
    "helicopter": ("chopper", "air ambulance"),
    "umbrella": ("brolly", "parasol"),
    "headphones": ("headphone", "earphones", "earbuds", "earpods"),
    "refrigerator": ("fridge", "freezer", "icebox", "cooler"),
    "elevator": ("lift", "escalator"),
    "toothbrush": ("tooth brush",),
    "library": ("bookshop", "bookstore", "bookshelf"),
    "volcano": (),
    "penguin": (),
    "candle": ("tealight",),
    "bicycle": ("bike", "cycle", "tricycle", "scooter"),
    "passport": ("id card", "identity card", "visa"),
    "piano": ("keyboard", "organ", "grand piano"),
    "lighthouse": ("beacon",),
    "calendar": ("planner", "diary", "schedule"),
    "scissors": ("shears",),
    "telescope": ("binoculars", "microscope"),
    "pillow": ("cushion",),
    "wallet": ("purse",),
    "rainbow": (),
    "microwave": ("microwave oven", "oven", "toaster oven"),
    "ladder": ("stepladder", "step ladder", "stairs", "staircase"),
    "compass": (),
    "snowman": ("snow man",),
    "hourglass": ("sand timer", "egg timer", "timer"),
    # Common guesses along the way
    "fan": ("ceiling fan", "table fan", "pedestal fan", "windmill", "propeller"),
    "plane": ("airplane", "aeroplane", "jet", "aircraft", "airliner", "drone", "glider"),
    "ball": ("football", "soccer ball", "basketball", "volleyball", "tennis ball"),
    "bottle": ("water bottle", "flask", "jug", "milk"),
    "box": ("crate", "package", "parcel", "carton", "cardboard box"),
    "headset": (),
    "lamp": ("lantern", "desk lamp"),
    "car": ("taxi", "truck", "van", "jeep"),
    "bus": ("coach",),
    "train": ("metro", "subway", "tram"),
    "boat": ("sailboat", "yacht", "canoe", "kayak"),
    "ship": ("submarine", "ferry", "anchor"),
    "rocket": ("spaceship", "space shuttle"),
    "cloud": (),
    "sun": (),
    "moon": (),
    "star": (),
    "key": (),
    "phone": ("smartphone", "mobile", "mobile phone", "cell phone", "telephone"),
    "laptop": ("computer", "pc"),
    "tv": ("television", "screen", "monitor"),
    "camera": (),
    "watch": ("wristwatch",),
    "clock": ("alarm clock", "wall clock"),
    "glasses": ("spectacles", "sunglasses"),
    "shirt": ("t shirt", "tshirt", "jacket", "coat"),
    "fish": ("shark", "whale", "dolphin"),
    "cat": ("kitten",),
    "dog": ("puppy",),
    "bird": ("parrot", "pigeon", "eagle", "duck", "owl", "chicken"),
    "tree": ("pine tree", "christmas tree"),
    "flower": ("rose", "tulip", "sunflower"),
    "leaf": (),
    "house": ("home", "hut", "cottage"),
    "building": ("skyscraper", "office", "hotel", "apartment"),
    "castle": ("palace", "fort"),
    "bell": (),
    "gift": ("present",),
    "guitar": ("violin", "ukulele"),
    "drum": (),
    "pencil": ("pen", "crayon"),
    "book": ("novel", "textbook"),
    "notebook": ("diary", "journal"),
    "backpack": ("bag", "school bag", "rucksack"),
    "toilet": (),
    "bathtub": ("bath", "tub"),
    "shower": (),
    "sofa": ("couch",),
    "chair": ("armchair", "stool"),
    "table": ("desk",),
    "coffee": ("cup", "mug", "tea"),
    "pizza": (),
    "apple": (),
    "banana": (),
    "carrot": (),
    "egg": (),
    "ice cream": ("icecream",),
    "cookie": ("biscuit",),
    "sandwich": ("burger",),
    "soup": ("bowl",),
    "hammer": (),
    "wrench": ("spanner", "tool"),
    "lightbulb": ("light bulb", "bulb"),
    "battery": (),
    "magnet": (),
    "map": (),
    "globe": ("earth", "world"),
    "mountain": ("hill",),
    "snowy mountain": ("glacier",),
    "fire": ("flame", "campfire", "bonfire", "torch"),
    "flashlight": (),
    "tent": (),
    "trophy": ("cup trophy", "award"),
    "ticket": (),
    "letter": ("envelope", "mail"),
    "robot": (),
    "cake": ("cupcake",),
    "bed": (),
    "snowflake": ("snow", "ice"),
    "brush": ("paintbrush", "comb", "hairbrush"),
    "crown": (),
}

_LOOKUP: dict[str, str] = {}
for vid, aliases in _VISUALS.items():
    for name in (vid, *aliases):
        _LOOKUP.setdefault(guess_key(name), vid)

VISUAL_IDS = frozenset(_VISUALS)


def visual_for(guess: str) -> str | None:
    key = guess_key(guess)
    if key in _LOOKUP:
        return _LOOKUP[key]
    # "a big red ball" -> ball: try the last word.
    return _LOOKUP.get(key.rsplit(" ", 1)[-1])
