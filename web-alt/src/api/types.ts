// Shapes shared with B's FastAPI service (see docs/BUILD.md).
// Fields marked "proposed" are not in BUILD.md yet: agree on them with B.

export type Reaction = 'idle' | 'listening' | 'puzzled' | 'panicking' | 'celebrating'

export type Strategy = 'appearance' | 'function' | 'example' | 'analogy'

/** won / lost end the round; the client then calls `next`. `over` carries the report. */
export type GameStatus = 'playing' | 'won' | 'lost' | 'over'

export interface HistoryEntry {
  clue: string
  guess: string
  visualId: string | null
  reaction: Reaction
  matched: boolean
  /** proposed: strategy the listener reported, used for the recovery bonus and replay */
  strategy?: Strategy
}

export interface RoundReport {
  round: number
  target: string
  solved: boolean
  score: number
  history: HistoryEntry[]
}

export interface GameReport {
  solved: number
  total: number
  score: number
  rounds: RoundReport[]
  /** The clue that changed Bobo's mind, if any. */
  turningPoint: { round: number; clue: string; before: string; after: string } | null
  /** One practical coaching tip. Null when the coach is unavailable. */
  tip: string | null
}

export interface GameSnapshot {
  id: string
  round: number
  totalRounds: number // proposed
  status: GameStatus
  target: string
  forbidden: string[]
  secondsLeft: number
  attemptsLeft: number
  score: number
  history: HistoryEntry[]
  /** proposed: restricted words found in the last clue. The clue was not sent to the listener. */
  blocked?: string[]
  /** proposed: hint text after POST /hint */
  hint?: string | null
  /** proposed: why a lost round ended */
  endReason?: 'misses' | 'timeout' | null
  report?: GameReport | null
}

export interface ClueRequest {
  requestId: string
  round: number
  text: string
}

export interface GameApi {
  createGame(): Promise<GameSnapshot>
  sendClue(id: string, clue: ClueRequest): Promise<GameSnapshot>
  hint(id: string): Promise<GameSnapshot>
  next(id: string): Promise<GameSnapshot>
}
