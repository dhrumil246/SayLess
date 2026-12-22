import type { Reaction } from "../api";
import idle from "./bobo-idle.webp";
import listening from "./bobo-listening.webp";
import puzzled from "./bobo-puzzled.webp";
import panicking from "./bobo-panicking.webp";
import celebrating from "./bobo-celebrating.webp";
import "./illustrations.css";

// Poses cropped from docs/design/00-Bobo.png: [image, width, height].
const poses: Record<Reaction, [string, number, number]> = {
  idle: [idle, 662, 755],
  listening: [listening, 398, 404],
  puzzled: [puzzled, 438, 409],
  panicking: [panicking, 395, 370],
  celebrating: [celebrating, 440, 409],
};

export function Bobo({ reaction }: { reaction: Reaction }) {
  const [href, w, h] = poses[reaction] ?? poses.idle;
  return (
    <svg
      aria-hidden="true"
      className={"bobo bobo--" + (poses[reaction] ? reaction : "idle")}
      viewBox={`0 0 ${w} ${h}`}
    >
      <image width={w} height={h} href={href} />
    </svg>
  );
}
