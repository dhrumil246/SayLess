import { useLayoutEffect, useRef } from "react";
import { Pencil } from "lucide-react";
import { DRAWINGS } from "./drawings";

const SHAPES = "path,circle,ellipse,rect,line,polyline,polygon";

function key(text: string) {
  return text.toLowerCase().replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim()
    .replace(/^(a|an|the|some) /, "");
}

/** Server visual ID first; in practice mode there is none, so try the guess itself. */
export function drawingFor(guess: string, visualId?: string) {
  if (visualId && DRAWINGS[visualId]) return DRAWINGS[visualId];
  const k = key(guess);
  const singular = k.replace(/(?<!s)s$/, "");
  return DRAWINGS[k] ?? DRAWINGS[singular] ?? DRAWINGS[singular.split(" ").at(-1) ?? ""];
}

/**
 * Bobo's sketch of what he heard. Draws the guess with animated strokes when a
 * drawing exists; otherwise the caller's handwritten guess stands alone.
 * Contract (docs/BUILD.md): <Sketchbook guess={guess} visualId={visualId} />.
 */
export function Sketchbook({ guess, visualId, size = 154 }: { guess: string; visualId?: string; size?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const Art = guess ? drawingFor(guess, visualId) : Pencil;

  // Normalise every stroke to length 1 so CSS can draw it in, pen-style.
  useLayoutEffect(() => {
    ref.current?.querySelectorAll(SHAPES).forEach((el, i) => {
      el.setAttribute("pathLength", "1");
      (el as SVGElement).style.setProperty("--i", String(i));
    });
  }, [Art, guess]);

  if (!Art) return null;
  return (
    <span ref={ref} className={guess ? "sketch" : "sketch sketch--idle"} aria-hidden="true" key={guess + visualId}>
      <Art size={size} strokeWidth={1.45} />
    </span>
  );
}

/** Mount once: the slightly wobbly pencil-line filter the drawings use. */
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
