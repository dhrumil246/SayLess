// Bobo's sketchbook doodles, drawn in a 200 × 140 box.
// Each stroke is [path, fill?, stroke colour?, width?]. Strokes draw on in order.
export type Stroke = [
  d: string,
  fill?: string,
  stroke?: string,
  width?: number,
];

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
  // The remaining word-bank targets, so every win gets a drawing.
  toothbrush: [
    ["M24 112L150 62L156 72L30 122C22 124 18 114 24 112Z", sky],
    ["M150 62L184 48L190 58L156 72Z", "#FFFFFF"],
    ["M158 58L152 40M166 55L160 37M174 52L168 34M182 49L176 31"],
    ["M150 36C156 24 178 18 184 28C176 32 162 36 150 36Z", mint],
  ],
  library: [
    ["M30 48L100 14L170 48Z", tomato],
    ["M30 48H170V56H30Z", cream],
    ["M46 56V118M70 56V118M130 56V118M154 56V118"],
    ["M88 82H112V118H88Z", sun],
    ["M22 118H178V128H22Z", grey],
  ],
  volcano: [
    ["M20 128L74 40H126L180 128Z", "#D9A35C"],
    [
      "M74 40C80 52 88 46 92 58C96 46 104 54 108 44C114 56 120 48 126 40Z",
      tomato,
    ],
    ["M92 58C90 70 96 76 94 88", "none", tomato],
    ["M90 30C80 22 92 10 102 16C108 6 124 12 118 24", "none", lilac],
    ["M68 24l-6-6M132 24l6-6", "none", sun],
  ],
  penguin: [
    [
      "M100 14C70 14 60 50 60 80C60 110 76 128 100 128C124 128 140 110 140 80C140 50 130 14 100 14Z",
      ink,
    ],
    [
      "M100 40C84 40 76 64 76 88C76 110 86 122 100 122C114 122 124 110 124 88C124 64 116 40 100 40Z",
      "#FFFFFF",
    ],
    ["M90 30h1M109 30h1", "none", "#FFFFFF"],
    ["M93 37L100 46L107 37Z", sun],
    ["M62 70C50 84 52 98 58 104M138 70C150 84 148 98 142 104"],
    ["M80 130h14M106 130h14", "none", sun],
  ],
  candle: [
    ["M78 56H122V128H78Z", lilac],
    ["M78 58C80 68 86 68 88 60C90 72 96 72 98 60"],
    ["M100 56V44"],
    ["M100 42C90 34 94 22 100 10C106 22 110 34 100 42Z", sun],
    ["M100 38C96 34 98 28 100 24C102 28 104 34 100 38Z", tomato],
    ["M60 128H140"],
    ["M74 26l-8-4M126 26l8-4", "none", sun],
  ],
  bicycle: [
    ["M26 96a28 28 0 1 0 56 0a28 28 0 1 0 -56 0Z"],
    ["M118 96a28 28 0 1 0 56 0a28 28 0 1 0 -56 0Z"],
    ["M54 96L80 56H138L146 96M80 56L100 96H54M100 96L138 56", "none", tomato],
    ["M80 56V46M70 46H92"],
    ["M138 56L132 40H148"],
  ],
  passport: [
    [
      "M56 12H144C148 12 150 14 150 18V124C150 128 148 130 144 130H56C52 130 50 128 50 124V18C50 14 52 12 56 12Z",
      tomato,
    ],
    ["M78 62a22 22 0 1 0 44 0a22 22 0 1 0 -44 0Z", sun],
    ["M78 62H122M100 40C90 52 90 72 100 84C110 72 110 52 100 40"],
    ["M76 104H124M84 114H116", "none", sun],
  ],
  piano: [
    ["M20 36H180V60H20Z", tomato],
    ["M20 60H180V116H20Z", "#FFFFFF"],
    ["M43 60V116M66 60V116M89 60V116M112 60V116M135 60V116M158 60V116"],
    [
      "M37 60h12v32h-12ZM60 60h12v32h-12ZM106 60h12v32h-12ZM129 60h12v32h-12ZM152 60h12v32h-12Z",
      ink,
    ],
    ["M150 26V10L166 6V22", "none", sun],
  ],
  lighthouse: [
    ["M80 124L88 46H112L120 124Z", "#FFFFFF"],
    ["M86 62H114L115 74H85ZM84 86H116L117 100H83Z", tomato],
    ["M86 30H114V46H86Z", sun],
    ["M82 30L100 14L118 30Z", tomato],
    ["M80 36L30 24M80 40L30 52M120 36L170 24M120 40L170 52", "none", sun],
    [
      "M20 128C36 120 48 134 64 126C80 118 92 134 108 126C124 118 136 134 152 126C164 120 172 128 180 126",
      "none",
      sky,
    ],
  ],
  calendar: [
    ["M36 24H164V128H36Z", "#FFFFFF"],
    ["M36 24H164V50H36Z", tomato],
    ["M66 14V32M134 14V32"],
    ["M36 76H164M36 102H164M68 50V128M100 50V128M132 50V128"],
    ["M134 89a14 11 0 1 0 28 0a14 11 0 1 0 -28 0Z", "none", lilac],
  ],
  scissors: [
    ["M96 74L178 30C182 28 184 34 180 36Z", grey],
    ["M96 66L178 110C182 112 184 106 180 104Z", grey],
    ["M76 50L100 70M76 90L100 70"],
    ["M40 40a20 16 0 1 0 40 0a20 16 0 1 0 -40 0Z", tomato],
    ["M40 100a20 16 0 1 0 40 0a20 16 0 1 0 -40 0Z", tomato],
    [
      "M50 40a10 7 0 1 0 20 0a10 7 0 1 0 -20 0ZM50 100a10 7 0 1 0 20 0a10 7 0 1 0 -20 0Z",
      "#FFFFFF",
    ],
  ],
  telescope: [
    ["M40 74L148 30L160 56L50 98Z", sky],
    ["M146 26L164 20L176 50L158 58Z", lilac],
    ["M40 74L28 80L36 98L50 98Z", grey],
    ["M100 76L76 130M100 76L124 130M100 76V130"],
    ["M172 86l4 8 8 2-8 2-4 8-4-8-8-2 8-2Z", sun, sun],
  ],
  pillow: [
    [
      "M30 40C60 30 140 30 170 40C178 60 178 90 170 106C140 116 60 116 30 106C22 90 22 60 30 40Z",
      lilac,
    ],
    ["M46 52C80 46 120 46 154 52"],
    ["M140 14h12l-12 12h12M162 4h8l-8 8h8", "none", sky],
  ],
  wallet: [
    ["M40 44V24H150V44Z", mint],
    [
      "M30 44H160C166 44 170 48 170 54V118C170 124 166 128 160 128H30C24 128 20 124 20 118V54C20 48 24 44 30 44Z",
      card,
    ],
    ["M130 70H176V100H130Z", "#D9A35C"],
    ["M146 85a5 5 0 1 0 10 0a5 5 0 1 0 -10 0Z", sun],
  ],
  rainbow: [
    ["M20 120A80 80 0 0 1 180 120", "none", tomato, 10],
    ["M34 120A66 66 0 0 1 166 120", "none", sun, 10],
    ["M48 120A52 52 0 0 1 152 120", "none", mint, 10],
    ["M62 120A38 38 0 0 1 138 120", "none", sky, 10],
    ["M8 124C8 110 26 108 30 116C34 104 54 106 52 124Z", "#FFFFFF"],
    ["M148 124C148 110 166 108 170 116C174 104 194 106 192 124Z", "#FFFFFF"],
  ],
  microwave: [
    ["M20 30H180V118H20Z", grey],
    ["M32 42H130V106H32Z", "#FFF1B8"],
    ["M144 42H170V60H144Z", ink],
    ["M151 74h1M163 74h1M151 88h1M163 88h1"],
    ["M50 92C60 98 100 98 112 92"],
    ["M36 118v6M164 118v6"],
  ],
  ladder: [
    ["M70 10L58 132M130 10L142 132", "none", ink, 6],
    ["M69 30H131M67 54H133M64 78H136M62 102H138M60 124H140", "none", card, 6],
  ],
  compass: [
    ["M40 70a60 60 0 1 0 120 0a60 60 0 1 0 -120 0Z", tomato],
    ["M52 70a48 48 0 1 0 96 0a48 48 0 1 0 -96 0Z", "#FFFFFF"],
    ["M100 24V30M146 70H140M100 116V110M54 70H60"],
    ["M92 70L100 32L108 70Z", tomato],
    ["M92 70L100 108L108 70Z", sky],
  ],
  snowman: [
    ["M56 102a44 30 0 1 0 88 0a44 30 0 1 0 -88 0Z", "#FFFFFF"],
    ["M76 62a24 24 0 1 0 48 0a24 24 0 1 0 -48 0Z", "#FFFFFF"],
    ["M84 26a16 16 0 1 0 32 0a16 16 0 1 0 -32 0Z", "#FFFFFF"],
    ["M88 11V1H112V11Z", ink],
    ["M80 12H120"],
    ["M100 28L122 32L100 35Z", "#FF8A3D"],
    ["M94 22h1M106 22h1M100 56h1M100 70h1"],
    ["M80 44C92 48 108 48 120 44", "none", tomato, 6],
    ["M76 60L50 44M124 60L150 44", "none", "#8A5A2B"],
  ],
  hourglass: [
    ["M60 10H140V20H60ZM60 120H140V130H60Z", card],
    [
      "M68 20C68 50 96 60 96 70C96 80 68 90 68 120H132C132 90 104 80 104 70C104 60 132 50 132 20Z",
      "#DFF3FF",
    ],
    ["M76 36H124C118 48 104 56 100 62C96 56 82 48 76 36Z", sun],
    ["M74 118C80 100 92 96 100 96C108 96 120 100 126 118Z", sun],
    ["M100 64V96", "none", sun],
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
  earbuds: "headphones",
  bike: "bicycle",
  cycle: "bicycle",
  keyboard: "piano",
  planner: "calendar",
  cushion: "pillow",
  purse: "wallet",
  stepladder: "ladder",
  "snow man": "snowman",
  "sand timer": "hourglass",
  "egg timer": "hourglass",
  "microwave oven": "microwave",
};

export function doodleFor(guess: string, visualId?: string | null) {
  if (visualId && Object.hasOwn(doodles, visualId)) return doodles[visualId];
  const key = guess
    .toLowerCase()
    .replace(/[^a-z ]/g, "")
    .trim();
  const last = key.split(" ").at(-1) ?? "";
  for (const k of [key, last]) {
    const id = Object.hasOwn(doodles, k) ? k : Object.hasOwn(aliases, k) ? aliases[k] : undefined;
    if (id) return doodles[id];
  }
}
