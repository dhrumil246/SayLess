"""Curated Brain Freeze word bank: 25 targets.

Each target lists accepted aliases, forbidden words in the order they unlock
(round N uses the first FORBIDDEN_COUNT[N-1]) and a strategy hint. The listener
never sees any of this.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Target:
    word: str
    aliases: tuple[str, ...]
    forbidden: tuple[str, ...]  # at least 6, easiest-to-avoid last
    hint: str


WORDS: tuple[Target, ...] = (
    Target("helicopter", ("chopper",), ("fly", "rotor", "aircraft", "pilot", "airplane", "blades"),
           "What can it do that a jet cannot?"),
    Target("umbrella", ("brolly",), ("rain", "wet", "cover", "parasol", "weather", "shade"),
           "Think about walking home during a storm."),
    Target("headphones", ("earphones", "headset", "earbuds"), ("ears", "music", "sound", "listen", "audio", "speaker"),
           "Where do you wear them, and when?"),
    Target("refrigerator", ("fridge",), ("cold", "kitchen", "food", "freezer", "cool", "ice"),
           "What happens to milk without one?"),
    Target("elevator", ("lift",), ("floor", "up", "down", "building", "stairs", "button"),
           "How would you reach a hotel room on level 20?"),
    Target("toothbrush", (), ("teeth", "brush", "paste", "dentist", "mouth", "bristles"),
           "Mention when you use it each day."),
    Target("library", (), ("books", "read", "borrow", "librarian", "shelves", "quiet"),
           "Say what you give back before the due date."),
    Target("volcano", (), ("lava", "erupt", "mountain", "magma", "ash", "crater"),
           "Compare it to a pot boiling over."),
    Target("penguin", (), ("bird", "ice", "antarctica", "tuxedo", "waddle", "cold"),
           "Name where it lives and how it moves."),
    Target("candle", (), ("wax", "wick", "flame", "light", "birthday", "fire"),
           "What do you reach for when the power goes out?"),
    Target("bicycle", ("bike", "cycle"), ("pedal", "wheels", "ride", "chain", "two", "handlebars"),
           "How might a kid get to school without a car?"),
    Target("passport", (), ("travel", "country", "airport", "visa", "border", "stamp"),
           "What do you show before boarding an international flight?"),
    Target("piano", ("keyboard",), ("keys", "music", "instrument", "play", "black", "white"),
           "Think of a concert and what sits on the stage."),
    Target("lighthouse", (), ("light", "ships", "sea", "tower", "coast", "beam"),
           "What keeps boats off the rocks at night?"),
    Target("calendar", ("planner",), ("date", "month", "days", "year", "schedule", "week"),
           "Where would you check when your exam is?"),
    Target("scissors", (), ("cut", "paper", "blades", "sharp", "snip", "hair"),
           "What does a tailor use before sewing?"),
    Target("telescope", (), ("stars", "space", "lens", "planets", "zoom", "astronomy"),
           "How do you see craters on the moon?"),
    Target("pillow", ("cushion",), ("sleep", "bed", "head", "soft", "feathers", "night"),
           "What do people fight with at sleepovers?"),
    Target("wallet", ("purse",), ("money", "cash", "cards", "pocket", "leather", "coins"),
           "What do you check for after a pickpocket bumps into you?"),
    Target("rainbow", (), ("colors", "rain", "sky", "arc", "sun", "seven"),
           "What appears after a storm when the sun comes out?"),
    Target("microwave", ("microwave oven",), ("heat", "food", "kitchen", "oven", "popcorn", "warm"),
           "How do you reheat leftovers in two minutes?"),
    Target("ladder", ("stepladder",), ("climb", "steps", "rungs", "high", "roof", "up"),
           "How would you rescue a cat stuck in a tree?"),
    Target("compass", (), ("north", "direction", "needle", "navigate", "magnet", "map"),
           "What does a hiker use when the trail disappears?"),
    Target("snowman", ("snow man",), ("snow", "winter", "carrot", "cold", "frosty", "build"),
           "What do kids make in the yard after a blizzard?"),
    Target("hourglass", ("sand timer", "egg timer"), ("sand", "time", "glass", "timer", "minutes", "flip"),
           "What did people use to time things before clocks?"),
)

SECONDS = (40, 35, 30, 25, 25)
FORBIDDEN_COUNT = (3, 4, 5, 5, 6)
ROUNDS = 5
ATTEMPTS = 3

assert len(WORDS) == 25 and all(len(t.forbidden) >= 6 for t in WORDS)
