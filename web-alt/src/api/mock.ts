// In-browser stand-in for B's FastAPI service so the UI can be played end to end.
// It follows the Brain Freeze rules in docs/BUILD.md closely enough to exercise
// every UI state. The real listener, word bank and coach live server-side.

import type { GameApi, GameReport, GameSnapshot, HistoryEntry, Reaction, RoundReport, Strategy } from './types'

interface Target {
  word: string
  aliases: string[]
  forbidden: string[] // ordered: round N uses the first FORBIDDEN_COUNT[N] words
  /** keyword → guess the fake listener makes when a clue contains it */
  leads: Array<[RegExp, string, string | null]>
  hint: string
}

const BANK: Target[] = [
  {
    word: 'helicopter', aliases: ['chopper'], hint: 'Try saying what it is used for.',
    forbidden: ['fly', 'rotor', 'aircraft', 'pilot', 'airplane', 'blades'],
    leads: [
      [/hover|rescue|rooftop|hospital|news/, 'helicopter', 'helicopter'],
      [/sky|air|wings|travel|airport/, 'plane', 'plane'],
      [/spin|top|propeller|fan/, 'ceiling fan', 'fan'],
    ],
  },
  {
    word: 'umbrella', aliases: [], hint: 'Describe when you would open it.',
    forbidden: ['rain', 'wet', 'parasol', 'shade', 'weather', 'drizzle'],
    leads: [
      [/open|fold|handle.*cover|keep.*dry|storm/, 'umbrella', 'umbrella'],
      [/sun|beach/, 'sunhat', null],
      [/stick|handle|walk/, 'walking stick', null],
    ],
  },
  {
    word: 'toothbrush', aliases: [], hint: 'Mention when you use it each day.',
    forbidden: ['teeth', 'brush', 'paste', 'dentist', 'mouth', 'bristles'],
    leads: [
      [/morning.*night|before bed|smile|clean.*after/, 'toothbrush', 'toothbrush'],
      [/hair|comb/, 'comb', null],
      [/clean|scrub|small handle/, 'sponge', null],
    ],
  },
  {
    word: 'library', aliases: ['public library'], hint: 'Say what people borrow there.',
    forbidden: ['books', 'read', 'librarian', 'borrow', 'shelves', 'quiet'],
    leads: [
      [/card|return|due|novels|study.*silent/, 'library', 'library'],
      [/buy|shop|sell/, 'bookshop', null],
      [/study|learn|students/, 'school', null],
    ],
  },
  {
    word: 'volcano', aliases: [], hint: 'Compare it to something boiling over.',
    forbidden: ['lava', 'erupt', 'mountain', 'magma', 'ash', 'crater'],
    leads: [
      [/hot.*rock|explode|pompeii|boil.*over|molten/, 'volcano', 'volcano'],
      [/tall|peak|climb|snow/, 'mountain', 'mountain'],
      [/fire|hot|burn/, 'campfire', null],
    ],
  },
  {
    word: 'penguin', aliases: [], hint: 'Name where it lives and how it moves.',
    forbidden: ['bird', 'ice', 'antarctica', 'tuxedo', 'waddle', 'flightless'],
    leads: [
      [/black and white.*(swim|cold)|cold.*swim|happy feet|emperor/, 'penguin', 'penguin'],
      [/black and white|stripes/, 'zebra', null],
      [/swim|fish|ocean/, 'seal', null],
    ],
  },
  {
    word: 'candle', aliases: [], hint: 'Say what happens when the power goes out.',
    forbidden: ['wax', 'wick', 'flame', 'light', 'birthday', 'burn'],
    leads: [
      [/power cut|blow out|cake|melt/, 'candle', 'candle'],
      [/torch|battery|bright/, 'flashlight', null],
      [/smell|scent|room/, 'air freshener', null],
    ],
  },
]

const SECONDS = [40, 35, 30, 25, 25]
const FORBIDDEN_COUNT = [3, 4, 5, 5, 6]
const ATTEMPTS = 3
const FALLBACK_GUESSES = ['a cloud', 'spaghetti', 'a lamp', 'a hat', 'a teapot', 'a robot']

interface RoundState {
  target: Target
  forbidden: string[]
  deadline: number // epoch ms
  frozenSecondsLeft: number | null // set once the round ends
  attemptsLeft: number
  history: HistoryEntry[]
  penalties: number
  hintUsed: boolean
  status: 'playing' | 'won' | 'lost'
  endReason: 'misses' | 'timeout' | null
  score: number
  seen: Set<string> // requestIds already applied
}

interface Game {
  id: string
  targets: Target[]
  roundIndex: number
  rounds: RoundReport[]
  current: RoundState
  over: boolean
}

const games = new Map<string, Game>()

const normalize = (s: string) =>
  s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim()

/** Whole-word match on the word and simple variants (plural, -ing, -ed). */
function mentions(text: string, word: string): boolean {
  const w = normalize(word).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(^| )${w}(s|es|ing|ed|er)?( |$)`).test(normalize(text))
}

function classify(clue: string): Strategy {
  const t = normalize(clue)
  if (/\b(like|similar|kind of|sort of|imagine)\b/.test(t)) return 'analogy'
  if (/\b(for example|such as|e g|think of)\b/.test(t)) return 'example'
  if (/\b(use|used|can|helps|do|does|when|to)\b/.test(t)) return 'function'
  return 'appearance'
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const shuffle = <T,>(xs: T[]) => xs.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x)

function newRound(game: Game): RoundState {
  const i = game.roundIndex
  const target = game.targets[i]
  return {
    target,
    forbidden: target.forbidden.slice(0, FORBIDDEN_COUNT[i]),
    deadline: Date.now() + SECONDS[i] * 1000,
    frozenSecondsLeft: null,
    attemptsLeft: ATTEMPTS,
    history: [],
    penalties: 0,
    hintUsed: false,
    status: 'playing',
    endReason: null,
    score: 0,
    seen: new Set(),
  }
}

const secondsLeft = (r: RoundState) =>
  r.frozenSecondsLeft ?? Math.max(0, Math.ceil((r.deadline - Date.now()) / 1000))

function checkTimeout(r: RoundState) {
  if (r.status === 'playing' && secondsLeft(r) <= 0) {
    r.status = 'lost'
    r.endReason = 'timeout'
    r.frozenSecondsLeft = 0
  }
}

function finishRound(game: Game) {
  const r = game.current
  game.rounds.push({
    round: game.roundIndex + 1,
    target: r.target.word,
    solved: r.status === 'won',
    score: r.score,
    history: r.history,
  })
}

function buildReport(game: Game): GameReport {
  const solved = game.rounds.filter((r) => r.solved).length
  let turningPoint: GameReport['turningPoint'] = null
  for (const r of game.rounds) {
    const i = r.history.findIndex((h) => h.matched)
    if (i > 0) {
      turningPoint = { round: r.round, clue: r.history[i].clue, before: r.history[i - 1].guess, after: r.history[i].guess }
      break
    }
  }
  const strategies = game.rounds.flatMap((r) => r.history.filter((h) => h.matched).map((h) => h.strategy))
  const best = strategies.sort((a, b) => strategies.filter((s) => s === b).length - strategies.filter((s) => s === a).length)[0]
  const tip = best
    ? `Your winning clues mostly described ${best === 'function' ? 'what things do' : best === 'appearance' ? 'how things look' : best === 'analogy' ? 'what things are like' : 'examples'}. Next time, start there.`
    : 'Next time, start with what it does, then add where you would find it.'
  return { solved, total: game.rounds.length, score: total(game), rounds: game.rounds, turningPoint, tip }
}

const total = (game: Game) => game.rounds.reduce((s, r) => s + r.score, 0)

function snapshot(game: Game, extra: Partial<GameSnapshot> = {}): GameSnapshot {
  const r = game.current
  checkTimeout(r)
  return {
    id: game.id,
    round: game.roundIndex + 1,
    totalRounds: game.targets.length,
    status: game.over ? 'over' : r.status,
    target: r.target.word,
    forbidden: r.forbidden,
    secondsLeft: secondsLeft(r),
    attemptsLeft: r.attemptsLeft,
    score: total(game) + (r.status === 'won' && !game.over ? r.score : 0),
    history: r.history,
    hint: r.hintUsed ? r.target.hint : null,
    endReason: r.endReason,
    report: game.over ? buildReport(game) : null,
    ...extra,
  }
}

function get(id: string): Game {
  const g = games.get(id)
  if (!g) throw new Error('Game not found')
  return g
}

/** The fake blind listener: sees only this clue and earlier accepted clues. */
function listen(target: Target, clues: string[]): { guess: string; visualId: string | null } {
  const text = normalize(clues.join(' '))
  const latest = normalize(clues[clues.length - 1])
  for (const [re, guess, visualId] of target.leads) if (re.test(latest)) return { guess, visualId }
  for (const [re, guess, visualId] of target.leads) if (re.test(text)) return { guess, visualId }
  return { guess: FALLBACK_GUESSES[Math.floor(Math.random() * FALLBACK_GUESSES.length)], visualId: null }
}

export const mockApi: GameApi = {
  async createGame() {
    await sleep(150)
    const id = crypto.randomUUID()
    const game: Game = { id, targets: shuffle(BANK).slice(0, 5), roundIndex: 0, rounds: [], current: null!, over: false }
    game.current = newRound(game)
    games.set(id, game)
    return snapshot(game)
  },

  async sendClue(id, { requestId, round, text }) {
    const game = get(id)
    const r = game.current
    checkTimeout(r)
    if (round !== game.roundIndex + 1 || r.status !== 'playing' || r.seen.has(requestId)) return snapshot(game)

    // Restriction check happens before inference: blocked clues never reach the listener.
    const blocked = [r.target.word, ...r.target.aliases, ...r.forbidden].filter((w) => mentions(text, w))
    if (blocked.length) {
      r.seen.add(requestId)
      r.penalties += 15
      return snapshot(game, { blocked })
    }

    // Inference pauses the clock.
    const started = Date.now()
    await sleep(700 + Math.random() * 700)
    if (Math.random() < 0.05) throw new Error('Bobo dropped his pencil (simulated failure).') // exercise retry
    r.deadline += Date.now() - started
    r.seen.add(requestId)

    const accepted = [...r.history.map((h) => h.clue), text]
    const { guess, visualId } = listen(r.target, accepted)
    const answers = [r.target.word, ...r.target.aliases].map(normalize)
    const matched = answers.includes(normalize(guess))
    const reaction: Reaction = matched ? 'celebrating' : 'puzzled'
    const strategy = classify(text)
    r.history = [...r.history, { clue: text, guess, visualId, reaction, matched, strategy }]
    r.attemptsLeft -= 1

    if (matched) {
      r.status = 'won'
      r.frozenSecondsLeft = secondsLeft(r)
      const prev = r.history[r.history.length - 2]
      const bonus = r.history.length === 1 ? 30 : prev && prev.strategy !== strategy ? 20 : 0
      r.score = Math.max(0, 100 + 2 * r.frozenSecondsLeft + bonus - r.penalties - (r.hintUsed ? 20 : 0))
    } else if (r.attemptsLeft === 0) {
      r.status = 'lost'
      r.endReason = 'misses'
      r.frozenSecondsLeft = secondsLeft(r)
    }
    return snapshot(game)
  },

  async hint(id) {
    await sleep(100)
    const game = get(id)
    if (game.current.status === 'playing') game.current.hintUsed = true
    return snapshot(game)
  },

  async next(id) {
    await sleep(150)
    const game = get(id)
    // Proposed contract: calling next on a round whose clock ran out closes it as a
    // timeout and returns that snapshot without advancing, so the UI can show it.
    const wasPlaying = game.current.status === 'playing'
    checkTimeout(game.current)
    if (game.over || game.current.status === 'playing' || wasPlaying) return snapshot(game)
    finishRound(game)
    if (game.roundIndex + 1 >= game.targets.length) {
      game.over = true
    } else {
      game.roundIndex += 1
      game.current = newRound(game)
    }
    return snapshot(game)
  },
}
