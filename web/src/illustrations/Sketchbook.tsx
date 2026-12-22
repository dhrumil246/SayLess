import { useEffect, useId, useRef, type CSSProperties } from "react";
import { doodleFor, pencil, scribble } from "./doodles";
import "./illustrations.css";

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

// Draws Bobo's guess. The caller shows the guess as text next to it; an
// unknown guess gets a scribble so the handwritten text carries it.
// Pass muted={false} to hear Bobo draw and speak; omit it to stay silent.
export function Sketchbook({
  guess,
  visualId,
  muted,
}: {
  guess: string;
  visualId?: string | null;
  muted?: boolean;
}) {
  const wobble = "wobble" + useId().replace(/[^\w-]/g, "");
  const strokes = !guess ? pencil : doodleFor(guess, visualId) || scribble;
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
        {strokes.map(([d, fill, stroke, width], i) => (
          <path
            key={i}
            d={d}
            fill={fill}
            stroke={stroke}
            strokeWidth={width}
            pathLength={1}
            style={{ "--i": i } as CSSProperties}
          />
        ))}
      </g>
    </svg>
  );
}
