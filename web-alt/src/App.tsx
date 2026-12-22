import { useCallback, useEffect, useState } from 'react'
import { api } from './api/client'
import type { GameSnapshot } from './api/types'
import { Report } from './screens/Report'
import { Round } from './screens/Round'
import { Start } from './screens/Start'
import { SettingsButtons } from './settings'
import { useSettings } from './useSettings'

export default function App() {
  const [snapshot, setSnapshot] = useState<GameSnapshot | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { muted, setMuted } = useSettings()

  const start = useCallback(async () => {
    setBusy(true)
    setError(null)
    try {
      setSnapshot(await api.createGame()) // fresh session, empty history
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start a game.')
      setSnapshot(null)
    } finally {
      setBusy(false)
    }
  }, [])

  // Alt+M toggles mute anywhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'm') {
        e.preventDefault()
        setMuted(!muted)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [muted, setMuted])

  const inGame = snapshot && snapshot.status !== 'over'

  return (
    <div className="app">
      <header className="topbar">
        {snapshot ? (
          <button type="button" className="logo logo--small link-reset" onClick={() => setSnapshot(null)} title="Back to start">
            SAY LESS<span className="logo__dot">.</span>
          </button>
        ) : (
          <span />
        )}
        <p className="round-count">{inGame ? `Round ${snapshot.round}/${snapshot.totalRounds}` : ''}</p>
        <div className="topbar__right">
          {inGame && <span className="pill score" aria-label={`Score ${snapshot.score}`}>★ {snapshot.score}</span>}
          <SettingsButtons />
        </div>
      </header>

      {!snapshot && <Start onStart={start} busy={busy} error={error} />}
      {inGame && <Round key={`${snapshot.id}:${snapshot.round}`} snapshot={snapshot} onSnapshot={setSnapshot} />}
      {snapshot?.status === 'over' && snapshot.report && <Report report={snapshot.report} onReplay={start} busy={busy} />}
    </div>
  )
}
