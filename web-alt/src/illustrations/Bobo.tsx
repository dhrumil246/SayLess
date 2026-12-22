// PLACEHOLDER owned by C (Bobo and sketchbook). Replace freely; keep the props.
// Contract (docs/BUILD.md): <Bobo reaction={reaction} />, reading mute and
// reduced motion from useSettings().

import type { Reaction } from '../api/types'

const FACE: Record<Reaction, { eyes: string; mouth: string; label: string }> = {
  idle: { eyes: '• •', mouth: '‿', label: 'Bobo is waiting' },
  listening: { eyes: '◉ ◉', mouth: 'o', label: 'Bobo is listening' },
  puzzled: { eyes: '• ◦', mouth: '~', label: 'Bobo is puzzled' },
  panicking: { eyes: '⊙ ⊙', mouth: '□', label: 'Bobo is panicking' },
  celebrating: { eyes: '^ ^', mouth: '▽', label: 'Bobo is celebrating' },
}

export function Bobo({ reaction, size = 160 }: { reaction: Reaction; size?: number }) {
  const f = FACE[reaction]
  return (
    <div className={`bobo bobo--${reaction}`} style={{ width: size, height: size }} role="img" aria-label={f.label}>
      <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden>
        <path d="M50 4 c-8 0 -10 10 -2 12 c6 1 6 -6 1 -6" fill="none" stroke="#222" strokeWidth="2.5" strokeLinecap="round" />
        <ellipse cx="50" cy="60" rx="34" ry="36" fill="#79C7FF" stroke="#222" strokeWidth="3" />
        <text x="50" y="56" textAnchor="middle" fontSize="16" fontFamily="Space Mono, monospace">{f.eyes}</text>
        <text x="50" y="74" textAnchor="middle" fontSize="14" fontFamily="Space Mono, monospace">{f.mouth}</text>
        <rect x="78" y="50" width="6" height="34" rx="2" transform="rotate(25 81 67)" fill="#FFD84D" stroke="#222" strokeWidth="2" />
      </svg>
    </div>
  )
}
