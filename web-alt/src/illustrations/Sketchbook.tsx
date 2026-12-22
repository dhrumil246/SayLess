// PLACEHOLDER owned by C (Bobo and sketchbook). Replace freely; keep the props.
// Contract (docs/BUILD.md): <Sketchbook guess={guess} visualId={visualId} />.
// Always show the guess as text; draw art when visualId is known.

import type { ReactNode } from 'react'

const ART: Record<string, string> = {
  fan: '🌀', plane: '✈️', helicopter: '🚁', umbrella: '☂️', toothbrush: '🪥',
  library: '🏛️', volcano: '🌋', mountain: '⛰️', penguin: '🐧', candle: '🕯️',
}

export function Sketchbook({ guess, visualId, children }: { guess: string | null; visualId: string | null; children?: ReactNode }) {
  const art = visualId ? ART[visualId] : undefined
  return (
    <figure className="sketchbook" aria-live="polite">
      <div className="sketchbook__rings" aria-hidden />
      <div className="sketchbook__page">
        {guess === null ? (
          <p className="sketchbook__empty">Bobo's page is blank. Give him a clue!</p>
        ) : (
          <>
            {art && <div className="sketchbook__art" aria-hidden>{art}</div>}
            <figcaption className={`sketchbook__guess ${art ? '' : 'sketchbook__guess--solo'}`}>{guess}?</figcaption>
          </>
        )}
        {children}
      </div>
    </figure>
  )
}
