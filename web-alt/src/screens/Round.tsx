import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../api/client'
import type { GameSnapshot, Reaction } from '../api/types'
import { useCountdown } from '../hooks/useCountdown'
import { useSpeech } from '../hooks/useSpeech'
import { Bobo } from '../illustrations/Bobo'
import { Sketchbook } from '../illustrations/Sketchbook'

interface Props {
  snapshot: GameSnapshot
  onSnapshot: (s: GameSnapshot) => void
}

type Call = () => Promise<GameSnapshot>
type After = (snap: GameSnapshot) => void

const errorText = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

export function Round({ snapshot: s, onSnapshot }: Props) {
  const [draft, setDraft] = useState('')
  const [interim, setInterim] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<{ message: string; fn: Call; after?: After } | null>(null)
  const [blocked, setBlocked] = useState<string[]>([])
  const [focused, setFocused] = useState(false)
  const requestRef = useRef<{ id: string; text: string } | null>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const nextRef = useRef<HTMLButtonElement>(null)

  const playing = s.status === 'playing'
  const last = s.history[s.history.length - 1]

  // App remounts this component (key) for each round, so local state starts fresh.

  useEffect(() => {
    if (!playing) nextRef.current?.focus()
  }, [playing])

  const call = useCallback(
    async (fn: Call, after?: After) => {
      setBusy(true)
      setError(null)
      try {
        const snap = await fn()
        onSnapshot(snap)
        after?.(snap)
      } catch (e) {
        setError({ message: errorText(e), fn, after })
      } finally {
        setBusy(false)
      }
    },
    [onSnapshot],
  )

  const speech = useSpeech((finalText, interimText) => {
    setDraft(finalText)
    setInterim(interimText)
  })

  const send = () => {
    const text = draft.trim()
    if (!text || busy || !playing) return
    speech.stop()
    // Reuse the requestId when retrying the same text, so the server never double-counts.
    if (!requestRef.current || requestRef.current.text !== text) {
      requestRef.current = { id: crypto.randomUUID(), text }
    }
    const req = { requestId: requestRef.current.id, round: s.round, text }
    void call(
      () => api.sendClue(s.id, req),
      (snap) => {
        requestRef.current = null
        if (snap.blocked?.length) {
          setBlocked(snap.blocked) // keep the draft so the player can rephrase
        } else {
          setBlocked([])
          // Clear only what was sent; keep anything typed while Bobo was drawing.
          setDraft((d) => (d.startsWith(text) ? d.slice(text.length).trimStart() : d.trim() === text ? '' : d))
          setInterim('')
        }
        inputRef.current?.focus()
      },
    )
  }

  const left = useCountdown(s.secondsLeft, s, playing && !busy, () => {
    // Clock hit zero locally: ask the server to close the round.
    void call(() => api.next(s.id))
  })

  const recording = speech.state === 'recording'
  const reaction: Reaction = !playing
    ? (last?.reaction ?? (s.status === 'won' ? 'celebrating' : 'puzzled'))
    : busy || recording || (focused && draft.length > 0)
      ? 'listening'
      : left <= 5
        ? 'panicking'
        : (last?.reaction ?? 'idle')

  const attemptsUsed = s.history.length

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      send()
    }
  }

  // Alt+H hint, Alt+N next round.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey) return
      if (e.key.toLowerCase() === 'h' && playing && !s.hint && !busy) {
        e.preventDefault()
        void call(() => api.hint(s.id))
      }
      if (e.key.toLowerCase() === 'n' && !playing && !busy) {
        e.preventDefault()
        void call(() => api.next(s.id))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [playing, s.hint, s.id, busy, call])

  const holdProps = {
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault()
      speech.start()
    },
    onPointerUp: () => speech.stop(),
    onPointerLeave: () => recording && speech.stop(),
    onKeyDown: (e: React.KeyboardEvent) => {
      if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
        e.preventDefault()
        speech.start()
      }
    },
    onKeyUp: (e: React.KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') speech.stop()
    },
  }

  const micLabel =
    speech.state === 'unsupported' ? 'Voice not supported here'
    : speech.state === 'denied' ? 'Mic blocked: type instead'
    : recording ? 'Listening…'
    : 'Hold to talk'

  return (
    <main className="round">
      <section className="round__left">
        <div className="describe">
          <span className="tag tag--yellow">Describe</span>
          <span className={`timer ${left <= 5 && playing ? 'timer--hurry' : ''}`} aria-label={`${left} seconds left`}>
            ⏱ {left}s
          </span>
        </div>
        <h2 className="target">{s.target}</h2>

        <span className="tag tag--yellow">Don't say</span>
        <ul className="forbidden" aria-label="Forbidden words">
          {s.forbidden.map((w) => (
            <li key={w} className={`slip ${blocked.includes(w) ? 'slip--hit' : ''}`}>{w}</li>
          ))}
        </ul>

        <label className="sr-only" htmlFor="clue">Your clue</label>
        <textarea
          id="clue"
          ref={inputRef}
          autoFocus
          className="clue"
          placeholder={playing ? 'Describe it without the forbidden words… (Enter to send)' : ''}
          value={interim ? `${draft} ${interim}`.trim() : draft}
          onChange={(e) => {
            setDraft(e.target.value)
            setInterim('')
            if (blocked.length) setBlocked([])
          }}
          onKeyDown={onKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          disabled={!playing}
          maxLength={280}
          rows={3}
        />

        {blocked.length > 0 && (
          <p className="warn" role="alert">
            Blocked: <strong>{blocked.join(', ')}</strong>. −15 points. Bobo didn't hear it; try another way.
          </p>
        )}
        {error && (
          <p className="error" role="alert">
            {error.message}{' '}
            <button type="button" className="link" onClick={() => void call(error.fn, error.after)}>Retry</button>
            <span className="muted"> (your guess isn't used up)</span>
          </p>
        )}
        {s.hint && <p className="hint">💡 {s.hint}</p>}

        <div className="controls">
          <button
            type="button"
            className={`btn btn--primary btn--mic ${recording ? 'is-recording' : ''}`}
            disabled={!playing || busy || speech.state === 'unsupported' || speech.state === 'denied'}
            aria-pressed={recording}
            {...holdProps}
          >
            🎤 {micLabel}
          </button>
          <button type="button" className="btn" onClick={send} disabled={!playing || busy || !draft.trim()}>
            {busy ? 'Bobo is drawing…' : 'Send →'}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => void call(() => api.hint(s.id))}
            disabled={!playing || busy || !!s.hint}
            title="Hint costs 20 points (Alt+H)"
          >
            💡 Hint
          </button>
        </div>
      </section>

      <section className="round__right">
        <Sketchbook guess={last?.guess ?? null} visualId={last?.visualId ?? null}>
          {playing ? (
            attemptsUsed > 0 && <p className="pill">Guess {attemptsUsed} of 3</p>
          ) : (
            <div className="round-end">
              {s.status === 'won' ? (
                <p className="round-end__title">Bobo got it! 🎉</p>
              ) : (
                <p className="round-end__title">
                  {s.endReason === 'timeout' ? "Time's up!" : 'Out of guesses.'} It was <strong>{s.target}</strong>.
                </p>
              )}
              <button ref={nextRef} type="button" className="btn btn--primary" onClick={() => void call(() => api.next(s.id))} disabled={busy}>
                {s.round >= s.totalRounds ? 'See report card' : 'Next round'} →
              </button>
            </div>
          )}
        </Sketchbook>
        <div className="round__bobo">
          <Bobo reaction={reaction} size={150} />
        </div>

        {s.history.length > 0 && (
          <ol className="history" aria-label="This round so far">
            {s.history.map((h, i) => (
              <li key={i} className={h.matched ? 'history--hit' : ''}>
                <span className="history__clue">“{h.clue}”</span>
                <span className="history__guess">→ {h.guess}{h.matched ? ' ✓' : ''}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </main>
  )
}
