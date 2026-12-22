import { apiMode } from '../api/client'
import { Bobo } from '../illustrations/Bobo'
import { getPersonalBest } from '../lib/storage'

export function Start({ onStart, busy, error }: { onStart: () => void; busy: boolean; error: string | null }) {
  const best = getPersonalBest()
  return (
    <main className="start">
      <h1 className="logo logo--big">
        SAY LESS<span className="logo__dot">.</span>
      </h1>
      <p className="tagline">See what they heard.</p>

      <div className="start__bobo">
        <Bobo reaction="listening" size={200} />
        <p className="bubble">I'm listening!</p>
      </div>

      <button type="button" className="btn btn--primary btn--huge" onClick={onStart} disabled={busy} autoFocus>
        <span aria-hidden>▶</span> {busy ? 'Opening sketchbook…' : 'Start playing'}
      </button>

      {error && <p className="error" role="alert">{error}</p>}
      <p className="start__meta">
        Five words, five rounds. Explain each one to Bobo without the forbidden words.
        {best !== null && <> · Personal best <strong>{best}</strong></>}
      </p>
      {apiMode === 'mock' && <p className="start__mode">Offline practice mode: Bobo is a stand-in until the game server is connected.</p>}
    </main>
  )
}
