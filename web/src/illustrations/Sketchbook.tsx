import { useId, useLayoutEffect, useRef, type CSSProperties } from "react";
import { DRAWINGS } from "./drawings";
import { doodleFor, pencil, scribble, type Stroke } from "./doodles";

const SHAPES = "path,circle,ellipse,rect,line,polyline,polygon";

function key(text: string) {
  return text.toLowerCase().replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim()
    .replace(/^(a|an|the|some) /, "");
}

/** Line drawing for a guess: server visual ID first, then the guess itself (practice mode). */
export function drawingFor(guess: string, visualId?: string | null) {
  if (visualId && DRAWINGS[visualId]) return DRAWINGS[visualId];
  const k = key(guess);
  const singular = k.replace(/(?<!s)s$/, "");
  return DRAWINGS[k] ?? DRAWINGS[singular] ?? DRAWINGS[singular.split(" ").at(-1) ?? ""];
}

/** A coloured doodle, drawn on stroke by stroke in a 200 × 140 box. */
function Doodle({ strokes, label }: { strokes: Stroke[]; label: string }) {
  const wobble = "wobble" + useId().replace(/[^\w-]/g, "");
  return (
    <svg className="doodle" width="220" height="154" viewBox="0 0 200 140" role="img" aria-label={label}
      fill="none" stroke="#222" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      <filter id={wobble}>
        <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" />
        <feDisplacementMap in="SourceGraphic" scale="2.5" />
      </filter>
      <g filter={`url(#${wobble})`}>
        {strokes.map(([d, fill, stroke], i) => (
          <path key={i} d={d} fill={fill} stroke={stroke} pathLength={1} style={{ "--i": i } as CSSProperties} />
        ))}
      </g>
    </svg>
  );
}

/**
 * Bobo's sketch of what he heard. The colour doodles cover the most common
 * guesses; line drawings cover the other targets and guesses the API can send;
 * anything else gets a scribble so the handwritten guess carries it.
 * Contract (docs/BUILD.md): <Sketchbook guess={guess} visualId={visualId} />.
 */
export function Sketchbook({ guess, visualId, size = 154 }: { guess: string; visualId?: string | null; size?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const doodle = !guess ? pencil : doodleFor(guess, visualId);
  const Art = guess && !doodle ? drawingFor(guess, visualId) : undefined;

  // Normalise every stroke to length 1 so CSS can draw it in, pen-style.
  useLayoutEffect(() => {
    ref.current?.querySelectorAll(SHAPES).forEach((el, i) => {
      el.setAttribute("pathLength", "1");
      (el as SVGElement).style.setProperty("--i", String(i));
    });
  }, [Art, guess]);

  const label = guess ? `Bobo’s drawing of ${guess}` : "Bobo’s pencil";
  return (
    <span ref={ref} className={guess ? "sketch" : "sketch sketch--idle"} key={guess + (visualId ?? "")}>
      {Art ? (
        <span role="img" aria-label={label}><Art size={size} strokeWidth={1.45} /></span>
      ) : (
        <Doodle strokes={doodle ?? scribble} label={label} />
      )}
    </span>
  );
}

/** Mount once: the slightly wobbly pencil-line filter the line drawings use. */
export function SketchDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
      <filter id="sketchy" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" />
        <feDisplacementMap in="SourceGraphic" scale="2.2" />
      </filter>
    </svg>
  );
}
