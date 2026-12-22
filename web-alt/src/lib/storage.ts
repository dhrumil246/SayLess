const KEY = 'sayless.personalBest'

export function getPersonalBest(): number | null {
  const v = Number(localStorage.getItem(KEY))
  return Number.isFinite(v) && v > 0 ? v : null
}

/** Saves the score if it beats the stored best. Returns true for a new best. */
export function recordScore(score: number): boolean {
  const best = getPersonalBest()
  if (score <= 0 || (best !== null && score <= best)) return false
  localStorage.setItem(KEY, String(score))
  return true
}
