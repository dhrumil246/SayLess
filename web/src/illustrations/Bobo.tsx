import { useId } from "react";
import sheet from "../../../docs/design/00-Bobo.png";

export type Reaction = "idle" | "listening" | "puzzled" | "panicking" | "celebrating";

// Crops of the character sheet (docs/design/00-Bobo.png), one per pose.
const POSES: Record<Reaction, [number, number, number, number]> = {
  idle: [0, 206, 662, 755],
  listening: [670, 0, 398, 404],
  puzzled: [1075, 0, 438, 409],
  panicking: [680, 517, 395, 370],
  celebrating: [1088, 480, 440, 409],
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
  const [x, y, w, h] = POSES[pose];
  const clip = useId();
  return (
    <svg className={`bobo bobo--${pose}`} viewBox={`${x} ${y} ${w} ${h}`} role="img" aria-label={LABELS[pose]}>
      <clipPath id={clip}>
        <rect x={x} y={y} width={w} height={h} />
      </clipPath>
      {/* Clip to this pose so the entrance animation never reveals the rest of the sheet. */}
      <g clipPath={`url(#${CSS.escape(clip)})`}>
        {/* key restarts the entrance animation whenever the pose changes */}
        <g key={pose} className="bobo__pose">
          <image width="1536" height="1024" href={sheet} />
        </g>
      </g>
    </svg>
  );
}
