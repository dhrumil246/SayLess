import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { SettingsContext, useSettings } from './useSettings'

// A owns mute and reduced-motion. C's components read them from here.

function stored(key: string, fallback: boolean) {
  const v = localStorage.getItem(key)
  return v === null ? fallback : v === '1'
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const prefersReduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const [muted, setMuted] = useState(() => stored('sayless.muted', false))
  const [reducedMotion, setReducedMotion] = useState(() => stored('sayless.reducedMotion', prefersReduced))

  useEffect(() => localStorage.setItem('sayless.muted', muted ? '1' : '0'), [muted])
  useEffect(() => {
    localStorage.setItem('sayless.reducedMotion', reducedMotion ? '1' : '0')
    document.documentElement.dataset.reducedMotion = reducedMotion ? 'true' : 'false'
  }, [reducedMotion])

  const value = useMemo(() => ({ muted, reducedMotion, setMuted, setReducedMotion }), [muted, reducedMotion])
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}

export function SettingsButtons() {
  const { muted, setMuted, reducedMotion, setReducedMotion } = useSettings()
  return (
    <div className="settings">
      <button
        type="button"
        className="icon-btn"
        aria-pressed={reducedMotion}
        title={reducedMotion ? 'Motion reduced' : 'Reduce motion'}
        onClick={() => setReducedMotion(!reducedMotion)}
      >
        <span aria-hidden>{reducedMotion ? '⏸' : '✦'}</span>
        <span className="sr-only">Reduce motion</span>
      </button>
      <button
        type="button"
        className="icon-btn"
        aria-pressed={muted}
        title={muted ? 'Unmute (M)' : 'Mute (M)'}
        onClick={() => setMuted(!muted)}
      >
        <span aria-hidden>{muted ? '🔇' : '🔊'}</span>
        <span className="sr-only">Mute sound</span>
      </button>
    </div>
  )
}
