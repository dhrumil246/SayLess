import type { Reaction } from "../api";
import idle from "./bobo-idle.webp";
import listening from "./bobo-listening.webp";
import puzzled from "./bobo-puzzled.webp";
import panicking from "./bobo-panicking.webp";
import celebrating from "./bobo-celebrating.webp";

export type { Reaction };

// Poses cropped from docs/design/00-Bobo.png: [image, width, height].
const POSES: Record<Reaction, [string, number, number]> = {
  idle: [idle, 662, 755],
  listening: [listening, 398, 404],
  puzzled: [puzzled, 438, 409],
  panicking: [panicking, 395, 370],
  celebrating: [celebrating, 440, 409],
};

const LABELS: Record<Reaction, string> = {
  idle: "Bobo is waiting",
  listening: "Bobo is listening",
  puzzled: "Bobo is puzzled",
  panicking: "Bobo is panicking",
  celebrating: "Bobo is celebrating",
};

/**
 * Bobo, keeping the character sheet's blue silhouette, curl and yellow pencil.
 * Each reaction has its own motion; all motion stops under reduced motion.
 * Contract (docs/BUILD.md): <Bobo reaction={reaction} />.
 */
export function Bobo({ reaction }: { reaction: Reaction }) {
  const pose = POSES[reaction] ? reaction : "idle";
  const [href, w, h] = POSES[pose];
  return (
    <svg className={`bobo bobo--${pose}`} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={LABELS[pose]}>
      {/* key restarts the entrance animation whenever the pose changes */}
      <g key={pose} className="bobo__pose">
        <image width={w} height={h} href={href} />
      </g>
    </svg>
  );
}
