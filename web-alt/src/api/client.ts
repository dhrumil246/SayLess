import { mockApi } from './mock'
import type { ClueRequest, GameApi, GameSnapshot } from './types'

export class ApiError extends Error {
  readonly status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

const BASE = import.meta.env.VITE_API_BASE ?? ''
const TIMEOUT_MS = 20_000

async function post<T>(path: string, body?: unknown): Promise<T> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(`${BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: ctrl.signal,
    })
    if (!res.ok) {
      const text = await res.text().catch(() => '')
      throw new ApiError(text || res.statusText, res.status)
    }
    return (await res.json()) as T
  } catch (err) {
    if (err instanceof ApiError) throw err
    throw new ApiError(ctrl.signal.aborted ? 'Bobo took too long to answer.' : 'Could not reach the game server.', 0)
  } finally {
    clearTimeout(timer)
  }
}

const httpApi: GameApi = {
  createGame: () => post<GameSnapshot>('/api/games'),
  sendClue: (id, clue: ClueRequest) => post<GameSnapshot>(`/api/games/${encodeURIComponent(id)}/clues`, clue),
  hint: (id) => post<GameSnapshot>(`/api/games/${encodeURIComponent(id)}/hint`),
  next: (id) => post<GameSnapshot>(`/api/games/${encodeURIComponent(id)}/next`),
}

/** Set VITE_API_MODE=live once B's API is up. Until then the in-browser mock plays the game. */
export const apiMode: 'live' | 'mock' = import.meta.env.VITE_API_MODE === 'live' ? 'live' : 'mock'

export const api: GameApi = apiMode === 'live' ? httpApi : mockApi
