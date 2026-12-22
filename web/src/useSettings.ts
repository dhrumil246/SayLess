import { createContext, useContext } from 'react'

// A owns mute and reduced-motion. C's components read them with useSettings().
export interface Settings {
  muted: boolean
  reducedMotion: boolean
  setMuted: (v: boolean) => void
  setReducedMotion: (v: boolean) => void
}

export const SettingsContext = createContext<Settings | null>(null)

export function useSettings(): Settings {
  const ctx = useContext(SettingsContext)
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider')
  return ctx
}
