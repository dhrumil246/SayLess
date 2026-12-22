import {
  Headphones,
  Refrigerator,
  Umbrella,
  Fan,
  Plane,
  Box,
  ArrowUpDown,
  Volleyball,
  Milk,
  Pencil,
} from "lucide-react";
import type { Reaction } from "./api";
import sheet from "../../docs/design/00-Bobo.png";
const icons: Record<string, typeof Fan> = {
  umbrella: Umbrella,
  headphones: Headphones,
  refrigerator: Refrigerator,
  fan: Fan,
  "ceiling fan": Fan,
  plane: Plane,
  airplane: Plane,
  box: Box,
  elevator: ArrowUpDown,
  ball: Volleyball,
  bottle: Milk,
};
export function Bobo({ reaction }: { reaction: Reaction }) {
  const [x, y, w, h] = {
    idle: [0, 206, 662, 755],
    listening: [670, 0, 398, 404],
    puzzled: [1075, 0, 438, 409],
    panicking: [680, 517, 395, 370],
    celebrating: [1088, 480, 440, 409],
  }[reaction] ?? [0, 206, 662, 755];
  return (
    <svg aria-hidden="true" className="bobo" viewBox={[x, y, w, h].join(" ")}>
      <image width="1536" height="1024" href={sheet} />
    </svg>
  );
}
export function Sketchbook({
  guess,
  visualId,
}: {
  guess: string;
  visualId?: string;
}) {
  const Icon = icons[visualId || ""] || icons[guess.toLowerCase()];
  if (!guess) return <Pencil size={94} strokeWidth={1.4} />;
  if (guess.toLowerCase() === "helicopter")
    return (
      <svg
        width="185"
        viewBox="0 0 180 120"
        fill="#7be2b1"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
      >
        <path d="M58 42V22M14 20H105M39 84V99M76 85V99M14 96Q16 101 23 101H100M153 56L166 29M151 57L171 76" />
        <path d="M98 75Q91 91 46 87C-19 87 24 35 62 37Q92 37 99 55L155 52V63Z" />
        <path fill="#fff" d="M53 46V69H23Q27 52 53 46Z" />
      </svg>
    );
  return Icon ? <Icon size={154} strokeWidth={1.45} /> : null;
}
