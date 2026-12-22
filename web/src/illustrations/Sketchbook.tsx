import { useId, type CSSProperties } from "react";
import { doodleFor, pencil, scribble } from "./doodles";
import "./illustrations.css";

// Draws Bobo's guess. The caller shows the guess as text next to it; an
// unknown guess gets a scribble so the handwritten text carries it.
export function Sketchbook({
  guess,
  visualId,
}: {
  guess: string;
  visualId?: string | null;
}) {
  const wobble = "wobble" + useId().replace(/[^\w-]/g, "");
  const strokes = !guess ? pencil : doodleFor(guess, visualId) || scribble;
  return (
    <svg
      key={guess + (visualId || "")}
      className="doodle"
      width="220"
      height="154"
      viewBox="0 0 200 140"
      role="img"
      aria-label={guess ? "Bobo’s drawing of " + guess : "Bobo’s pencil"}
      fill="none"
      stroke="#222"
      strokeWidth="4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <filter id={wobble}>
        <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" />
        <feDisplacementMap in="SourceGraphic" scale="2.5" />
      </filter>
      <g filter={`url(#${wobble})`}>
        {strokes.map(([d, fill, stroke], i) => (
          <path
            key={i}
            d={d}
            fill={fill}
            stroke={stroke}
            pathLength={1}
            style={{ "--i": i } as CSSProperties}
          />
        ))}
      </g>
    </svg>
  );
}
