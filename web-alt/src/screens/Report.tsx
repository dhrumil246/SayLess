import { useEffect, useRef, useState } from 'react'
import type { GameReport } from '../api/types'
import { Bobo } from '../illustrations/Bobo'
import { getPersonalBest, recordScore } from '../lib/storage'

export function Report({ report, onReplay, busy }: { report: GameReport; onReplay: () => void; busy: boolean }) {
  const [newBest] = useState(() => recordScore(report.score))
  const best = getPersonalBest()
  const tp = report.turningPoint
  const tpRound = tp ? report.rounds.find((r) => r.round === tp.round) : undefined
  const againRef = useRef<HTMLButtonElement>(null)
  useEffect(() => againRef.current?.focus(), [])

  return (
    <main className="report">
      <article className="report__card">
        <h2 className="report__title">Bobo's report card</h2>
        <div className="report__stats">
          <span className="pill pill--big">{report.solved}/{report.total} solved</span>
          <span className="pill pill--big">★ {report.score} points</span>
        </div>
        <p className="muted center">
          {newBest ? '🏆 New personal best!' : best !== null ? `Personal best: ${best}` : null}
        </p>

        {tp && tpRound && (
          <section className="turning">
            <h3>Turning point · {tpRound.target}</h3>
            <ol className="turning__strip">
              {tpRound.history.map((h, i) => (
                <li key={i} className={h.matched ? 'is-hit' : h.clue === tp.clue ? '' : 'is-miss'}>
                  <span className="turning__guess">{h.guess}{h.matched ? ' ✓' : ''}</span>
                </li>
              ))}
            </ol>
            <p className="turning__quote">
              <mark>“{tp.clue}”</mark> turned <em>{tp.before}</em> into <em>{tp.after}</em>.
            </p>
          </section>
        )}

        {report.tip && <p className="tip">{report.tip}</p>}

        <details className="replay">
          <summary>Replay every clue</summary>
          {report.rounds.map((r) => (
            <div key={r.round} className="replay__round">
              <h4>
                Round {r.round}: {r.target} {r.solved ? `✓ +${r.score}` : '✗ 0'}
              </h4>
              {r.history.length === 0 ? (
                <p className="muted">No clues sent.</p>
              ) : (
                <ol>
                  {r.history.map((h, i) => (
                    <li key={i}>“{h.clue}” → <strong>{h.guess}</strong>{h.strategy ? <span className="muted"> · {h.strategy}</span> : null}</li>
                  ))}
                </ol>
              )}
            </div>
          ))}
        </details>

        <button ref={againRef} type="button" className="btn btn--primary btn--huge" onClick={onReplay} disabled={busy}>
          ↻ Play again
        </button>
      </article>
      <div className="report__bobo">
        <Bobo reaction={report.solved > 0 ? 'celebrating' : 'puzzled'} size={180} />
      </div>
    </main>
  )
}
