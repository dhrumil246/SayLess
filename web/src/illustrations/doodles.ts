// Bobo's sketchbook doodles, drawn in a 200 × 140 box.
// Each stroke is [path, fill?, stroke colour?]. Strokes draw on in order.
export type Stroke = [d: string, fill?: string, stroke?: string];

const ink = "#222222",
  tomato = "#FF503D",
  sun = "#FFD84D",
  sky = "#79C7FF",
  mint = "#70D79B",
  lilac = "#BFA4FF",
  cream = "#FFF8E7",
  grey = "#E8E2D6",
  card = "#F2C27B";

export const doodles: Record<string, Stroke[]> = {
  fan: [
    ["M84 10H116V20H84Z", grey],
    ["M100 20V46"],
    ["M92 52C70 44 34 42 22 52C18 60 30 64 46 62C64 60 82 58 92 58Z", grey],
    [
      "M108 52C130 44 166 42 178 52C182 60 170 64 154 62C136 60 118 58 108 58Z",
      grey,
    ],
    [
      "M94 62C88 80 80 104 84 114C92 120 100 108 104 96C108 84 108 72 106 62Z",
      grey,
    ],
    ["M86 55a14 8 0 1 0 28 0a14 8 0 1 0 -28 0Z", cream],
    ["M28 34l10 6M172 34l-10 6M56 104l10-8M146 104l-10-8", "none", sun],
  ],
  plane: [
    [
      "M30 78C30 66 60 62 120 62H160C176 62 186 70 186 76C186 82 176 86 160 86H50C38 86 30 84 30 78Z",
      "#FFFFFF",
    ],
    ["M46 64L34 36H50L72 62Z", tomato],
    ["M104 64L92 46H104L122 62Z", sky],
    ["M96 76L70 112H90L128 78Z", sky],
    ["M164 66C170 67 176 70 178 74H164Z", sky],
    ["M120 72h3M132 72h3M144 72h3"],
    ["M8 60H24M4 74H20M10 88H26", "none", sun],
  ],
  helicopter: [
    ["M30 28H156"],
    ["M92 30V44"],
    [
      "M60 48C88 38 124 46 128 70C130 92 110 98 84 98C56 98 44 86 44 74C44 62 50 52 60 48Z",
      mint,
    ],
    ["M58 56C66 52 76 52 80 54V76H48C48 66 52 60 58 56Z", "#DFF3FF"],
    ["M126 66L176 60V70L126 82Z", mint],
    ["M168 52L184 76M184 52L168 76"],
    ["M64 98V112M104 98V112M40 112H124C128 112 132 110 132 106"],
    ["M24 16l8 6M164 16l-8 6", "none", sun],
  ],
  umbrella: [
    [
      "M24 74C28 38 62 18 100 18C138 18 172 38 176 74C166 66 152 66 142 74C132 66 116 66 100 74C84 66 68 66 58 74C48 66 34 66 24 74Z",
      tomato,
    ],
    ["M100 18C88 34 82 54 80 70M100 18C112 34 118 54 120 70"],
    ["M100 18V8"],
    ["M100 74V116C100 128 84 128 84 116"],
    ["M36 92C32 100 32 104 36 104C40 104 40 100 36 92Z", sky],
    ["M156 90C152 98 152 102 156 102C160 102 160 98 156 90Z", sky],
    ["M170 112C166 120 166 124 170 124C174 124 174 120 170 112Z", sky],
  ],
  headphones: [
    ["M48 84V72C48 40 72 20 100 20C128 20 152 40 152 72V84"],
    ["M34 80C34 74 38 70 44 70H58V122H44C38 122 34 118 34 112Z", sky],
    ["M166 80C166 74 162 70 156 70H142V122H156C162 122 166 118 166 112Z", sky],
    ["M58 74C64 74 66 80 66 96C66 112 64 118 58 118Z", lilac],
    ["M142 74C136 74 134 80 134 96C134 112 136 118 142 118Z", lilac],
    ["M84 58l-7-7M116 58l7-7M100 54V44", "none", sun],
  ],
  refrigerator: [
    [
      "M62 10H138C142 10 146 14 146 18V126C146 130 142 132 138 132H62C58 132 54 130 54 126V18C54 14 58 10 62 10Z",
      "#F4FBFF",
    ],
    ["M54 52H146"],
    ["M66 26V40M66 64V92"],
    ["M120 24a6 6 0 1 0 0.1 0Z", tomato],
    ["M106 68H130V88H106Z", sun],
    ["M24 30l-10-4M22 46H10M176 30l10-4M178 46h12", "none", sky],
  ],
  elevator: [
    ["M40 12H160V132H40Z", lilac],
    ["M82 16H118V26H82Z", sun],
    ["M54 32H98V132H54Z", grey],
    ["M102 32H146V132H102Z", grey],
    ["M168 58H190V102H168Z", cream],
    ["M179 64L173 74H185Z", tomato],
    ["M179 96L173 86H185Z", tomato],
  ],
  ball: [
    ["M44 70a56 56 0 1 0 112 0a56 56 0 1 0 -112 0Z", sun],
    ["M100 14C82 40 82 100 100 126"],
    ["M48 48C80 60 128 56 152 44"],
    ["M50 96C84 84 124 88 152 100"],
    ["M70 32C64 36 60 42 58 50", "none", "#FFFFFF"],
    ["M60 136H140", "none", sky],
  ],
  bottle: [
    ["M86 8H114V22H86Z", tomato],
    [
      "M90 22V34C90 40 70 46 70 60V122C70 128 74 132 80 132H120C126 132 130 128 130 122V60C130 46 110 40 110 34V22Z",
      "#DFF3FF",
    ],
    [
      "M70 74C84 68 96 80 110 74C118 71 124 72 130 74V122C130 128 126 132 120 132H80C74 132 70 128 70 122Z",
      sky,
    ],
    ["M70 90H130V108H70Z", cream],
    ["M80 60V72", "none", "#FFFFFF"],
  ],
  box: [
    ["M40 56H130V128H40Z", card],
    ["M40 56L70 30H160L130 56Z", "#F8D79B"],
    ["M130 56L160 30V102L130 128Z", "#D9A35C"],
    ["M85 56L115 30M85 56V82", "none", tomato],
  ],
};

// Shown when Bobo has a guess but no drawing for it: a scribbled attempt.
export const scribble: Stroke[] = [
  ["M38 30H162V118H38Z", "#FFFFFF"],
  [
    "M62 92C50 62 90 44 108 62C128 82 88 100 80 80C70 58 122 50 132 70C142 92 104 108 94 90",
    "none",
    lilac,
  ],
  ["M52 104C70 100 120 104 150 98", "none", sun],
];

// Shown before the first clue: Bobo's pencil, ready.
export const pencil: Stroke[] = [
  ["M60 108L136 32L154 50L78 126Z", sun],
  ["M60 108L52 132L78 126Z", "#F8D79B"],
  ["M55 124L52 132L60 130Z", ink],
  [
    "M136 32L144 24C148 20 154 20 158 24L160 26C164 30 164 36 160 40L154 50Z",
    tomato,
  ],
  ["M24 128C34 118 40 134 50 124", "none", sky],
];

// Accept the free-form guess too, so practice mode (no visualId) still draws.
const aliases: Record<string, string> = {
  "ceiling fan": "fan",
  "table fan": "fan",
  windmill: "fan",
  propeller: "fan",
  airplane: "plane",
  aeroplane: "plane",
  jet: "plane",
  aircraft: "plane",
  drone: "plane",
  chopper: "helicopter",
  parasol: "umbrella",
  brolly: "umbrella",
  headphone: "headphones",
  earphones: "headphones",
  headset: "headphones",
  fridge: "refrigerator",
  freezer: "refrigerator",
  lift: "elevator",
  football: "ball",
  basketball: "ball",
  volleyball: "ball",
  globe: "ball",
  flask: "bottle",
  jug: "bottle",
  crate: "box",
  package: "box",
  parcel: "box",
};

export function doodleFor(guess: string, visualId?: string | null) {
  if (visualId && doodles[visualId]) return doodles[visualId];
  const key = guess
    .toLowerCase()
    .replace(/[^a-z ]/g, "")
    .trim();
  const last = key.split(" ").at(-1) ?? "";
  for (const k of [key, last]) {
    const id = doodles[k] ? k : aliases[k];
    if (id) return doodles[id];
  }
}
