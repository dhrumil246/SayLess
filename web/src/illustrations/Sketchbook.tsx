import { useEffect, useId, useLayoutEffect, useRef, type CSSProperties } from "react";
import { DRAWINGS } from "./drawings";
import { doodleFor, pencil, scribble, type Stroke } from "./doodles";

const SHAPES = "path,circle,ellipse,rect,line,polyline,polygon";

let audio: AudioContext | undefined;
// A short burst of filtered noise that sounds like a pencil on paper.
function scratch() {
  try {
    audio ??= new AudioContext();
    const length = audio.sampleRate * 0.6,
      buffer = audio.createBuffer(1, length, audio.sampleRate),
      data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++)
      data[i] = (Math.random() * 2 - 1) * (0.5 + 0.5 * Math.sin(i / 900));
    const noise = audio.createBufferSource(),
      band = audio.createBiquadFilter(),
      volume = audio.createGain();
    noise.buffer = buffer;
    band.type = "bandpass";
    band.frequency.value = 3200;
    volume.gain.value = 0.05;
    volume.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.6);
    noise.connect(band).connect(volume).connect(audio.destination);
    noise.start();
    return () => noise.stop();
  } catch {
    /* Sound is optional. */
  }
}
// Bobo says his guess out loud in a small, high voice.
function say(guess: string) {
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
  const line = new SpeechSynthesisUtterance(guess + "?");
  line.pitch = 1.9;
  line.rate = 1.05;
  speechSynthesis.cancel();
  speechSynthesis.speak(line);
  return () => {
    if (speechSynthesis.speaking || speechSynthesis.pending)
      speechSynthesis.cancel();
  };
}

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
        {strokes.map(([d, fill, stroke, width], i) => (
          <path key={i} d={d} fill={fill} stroke={stroke} strokeWidth={width} pathLength={1}
            style={{ "--i": i } as CSSProperties} />
        ))}
      </g>
    </svg>
  );
}

/**
 * Bobo's sketch of what he heard. The colour doodles cover the most common
 * guesses; line drawings cover the other targets and guesses the API can send;
 * anything else gets a scribble so the handwritten guess carries it.
 * Pass muted={false} to hear Bobo draw and say his guess; omit it to stay silent (report replay).
 * Contract (docs/BUILD.md): <Sketchbook guess={guess} visualId={visualId} />.
 */
export function Sketchbook({ guess, visualId, size = 154, muted }: {
  guess: string;
  visualId?: string | null;
  size?: number;
  muted?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  // Each accepted clue mounts a new sketch. Silence the old one on mute,
  // microphone use or navigation, without replaying it on unmute.
  const announced = useRef(false);
  useEffect(() => {
    if (!guess || announced.current) return;
    announced.current = true;
    if (muted !== false) return;
    const stopScratch = scratch();
    const stopSpeech = say(guess);
    return () => {
      stopScratch?.();
      stopSpeech?.();
    };
  }, [guess, muted]);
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
