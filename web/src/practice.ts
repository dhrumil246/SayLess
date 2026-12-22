import type { Game, Action } from "./api";
// Local interaction fixture only. Never used as a fallback for failed API requests.
const cards = [
  [
    "umbrella",
    "rain wet cover",
    "storm|dry|canopy|downpour|drizzle|weather|pouring|pours|over my head",
    "Think about walking home during a storm.",
  ],
  [
    "headphones",
    "ears music sound listen",
    "audio|songs?|noise|podcast|beats|head|wear|bluetooth",
    "Where do you wear them?",
  ],
  [
    "helicopter",
    "fly rotor aircraft pilot airplane",
    "hover|rooftop|rescue|chopper|helipad|air ambulance",
    "What can it do that a jet cannot?",
  ],
  [
    "refrigerator",
    "cold kitchen fridge food freezer",
    "fresh|cool|milk|spoil|chill|ice|vegetables|groceries",
    "What happens to milk without one?",
  ],
  [
    "elevator",
    "lift floor up down building stairs",
    "storey|level|buttons?|vertical|skyscraper|apartment|tower|hotel|doors?",
    "How would you reach a hotel room on level 20?",
  ],
];
export function practice(
  action: Action,
  g: Game | null,
  text: string,
  seconds: number,
  penalty: number,
): Game {
  if (action === "start" || action === "next") {
    const i = action === "start" ? 0 : g!.round;
    if (i === cards.length) return { ...g!, status: "finished" };
    const [target, words] = cards[i];
    return {
      id: "practice",
      round: i + 1,
      status: "playing",
      target,
      forbidden: words.split(" "),
      secondsLeft: [40, 35, 30, 25, 25][i],
      score: i ? g!.score : 0,
      attemptsLeft: 3,
      history: [],
    };
  }
  const game = { ...g!, blockedWord: undefined, secondsLeft: seconds };
  if (action === "hint") return { ...game, hint: cards[game.round - 1][3] };
  const blockedWord = [game.target, ...game.forbidden].find((w) =>
    new RegExp("\\b" + w + "(s|es|ing)?\\b", "i").test(text),
  );
  if (blockedWord) return { ...game, blockedWord };
  const clue = [...game.history.map((h) => h.clue), text].join(" ");
  const guess =
    cards.find((c) =>
      new RegExp("\\b(" + c[2] + ")\\b", "i").test(text),
    )?.[0] ||
    (/sky|wings/i.test(clue)
      ? "plane"
      : /spin|blade/i.test(clue)
        ? "ceiling fan"
        : /water|liquid/i.test(clue)
          ? "bottle"
          : /round/i.test(clue)
            ? "ball"
            : "box");
  const matched = guess === game.target;
  game.attemptsLeft--;
  game.history = [
    ...game.history,
    {
      clue: text,
      guess,
      matched,
      reaction: matched ? "celebrating" : "puzzled",
    },
  ];
  if (matched || !game.attemptsLeft) game.status = "round_over";
  if (matched)
    game.score += Math.max(
      0,
      100 + seconds * 2 + (game.attemptsLeft === 2 ? 30 : 0) - penalty,
    );
  return game;
}
