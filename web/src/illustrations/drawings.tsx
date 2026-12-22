// Sketchbook drawings keyed by visual ID. The API maps Bobo's guess to one of
// these IDs (api/app/visuals.py); keep both lists in step when adding art.
import type { ComponentType, ReactNode, SVGProps } from "react";
import {
  Anchor, Apple, Armchair, ArrowUpDown, Backpack, Banana, Bath, Battery, Bed, Bell, Bike, Bird, Book,
  BookOpen, Bot, Box, Brush, Building, Bus, Cake, Calendar, Camera, Car, Carrot, Castle, Cat, Clock,
  Cloud, Coffee, Compass, Cookie, Crown, Dog, Drum, Egg, Fan, Fish, Flame, Flashlight, Flower, Gift,
  Glasses, Globe, Guitar, Hammer, Headphones, Hourglass, House, IceCreamCone, Key, Lamp, Laptop, Leaf,
  Library, Lightbulb, Lighthouse, Magnet, Mail, Map, Microwave, Milk, Moon, Mountain, MountainSnow,
  Pencil, Piano, Pizza, Plane, Rainbow, Refrigerator, Rocket, Sailboat, Sandwich, Scissors, Shirt,
  ShowerHead, Smartphone, Snowflake, Sofa, Soup, Star, Sun, Table, Telescope, Tent, Ticket, Toilet,
  Train, TreePine, Trophy, Tv, Umbrella, Volcano, Volleyball, Wallet, Watch, Wrench, Headset,
} from "lucide-react";

type Drawing = ComponentType<{ size?: number; strokeWidth?: number }>;

/** Hand-drawn additions in the same 24px line style as the icon set. */
function custom(paths: ReactNode, viewBox = "0 0 24 24", strokeScale = 1): Drawing {
  return function CustomDrawing({ size = 24, strokeWidth = 2 }: { size?: number; strokeWidth?: number }) {
    const props: SVGProps<SVGSVGElement> = {
      width: size, height: size, viewBox, fill: "none", stroke: "currentColor",
      strokeWidth: strokeWidth * strokeScale, strokeLinecap: "round", strokeLinejoin: "round",
    };
    return <svg {...props}>{paths}</svg>;
  };
}

const Candle = custom(<>
  <rect x="9" y="10" width="6" height="11" rx="1" />
  <path d="M12 10V8" />
  <path d="M12 2.5c-1.6 2-1.6 3.6 0 5 1.6-1.4 1.6-3 0-5z" fill="#ffd84d" />
  <path d="M6 21h12" />
</>);

const Penguin = custom(<>
  <ellipse cx="12" cy="13" rx="6" ry="8" />
  <ellipse cx="12" cy="14.5" rx="3.4" ry="5.2" />
  <circle cx="10.4" cy="8.6" r=".5" fill="currentColor" />
  <circle cx="13.6" cy="8.6" r=".5" fill="currentColor" />
  <path d="M11 10.4l1 1 1-1" />
  <path d="M8.5 21h2.5M13 21h2.5" />
</>);

const Passport = custom(<>
  <rect x="5" y="2" width="14" height="20" rx="2" />
  <circle cx="12" cy="10" r="3.5" />
  <path d="M8.5 10h7M12 6.5c-1.4 1.9-1.4 5.1 0 7M12 6.5c1.4 1.9 1.4 5.1 0 7" />
  <path d="M9 17.5h6" />
</>);

const Ladder = custom(<>
  <path d="M8 2v20M16 2v20M8 6h8M8 10h8M8 14h8M8 18h8" />
</>);

const Snowman = custom(<>
  <circle cx="12" cy="6.5" r="3.5" />
  <circle cx="12" cy="16" r="5.5" />
  <circle cx="10.8" cy="5.8" r=".4" fill="currentColor" />
  <circle cx="13.2" cy="5.8" r=".4" fill="currentColor" />
  <path d="M12 7.2l2.6.6-2.6.5" stroke="#ff8a3d" />
  <path d="M12 13.5v.1M12 16v.1M12 18.5v.1" />
  <path d="M6.6 13 3.5 11M17.4 13l3.1-2" />
</>);

const Pillow = custom(<>
  <path d="M4 7c0-2 1-3 3-3 3 1 7 1 10 0 2 0 3 1 3 3-1 3-1 7 0 10 0 2-1 3-3 3-3-1-7-1-10 0-2 0-3-1-3-3 1-3 1-7 0-10z" />
  <path d="M8 9c1 .6 2 .6 3 0" />
</>);

const Toothbrush = custom(<>
  <path d="M4 20 14.5 9.5" />
  <path d="M13 8l3-3 3 3-3 3z" />
  <path d="M15 4.5l-1-1M17 3.5l-.5-1.3M19 5l1.2-.6M20 7l1.3.2" />
</>);

const Helicopter = custom(<>
  <path d="M58 42V22M14 20H105M39 84V99M76 85V99M14 96Q16 101 23 101H100M153 56L166 29M151 57L171 76" />
  <path d="M98 75Q91 91 46 87C-19 87 24 35 62 37Q92 37 99 55L155 52V63Z" fill="#7be2b1" />
  <path d="M53 46V69H23Q27 52 53 46Z" fill="#fff" />
</>, "0 0 180 120", 3.4);

export const DRAWINGS: Record<string, Drawing> = {
  // The 25 targets
  helicopter: Helicopter, umbrella: Umbrella, headphones: Headphones, refrigerator: Refrigerator,
  elevator: ArrowUpDown, toothbrush: Toothbrush, library: Library, volcano: Volcano, penguin: Penguin,
  candle: Candle, bicycle: Bike, passport: Passport, piano: Piano, lighthouse: Lighthouse,
  calendar: Calendar, scissors: Scissors, telescope: Telescope, pillow: Pillow, wallet: Wallet,
  rainbow: Rainbow, microwave: Microwave, ladder: Ladder, compass: Compass, snowman: Snowman,
  hourglass: Hourglass,
  // Common guesses along the way
  fan: Fan, plane: Plane, ball: Volleyball, bottle: Milk, box: Box, headset: Headset, lamp: Lamp,
  car: Car, bus: Bus, train: Train, boat: Sailboat, ship: Anchor, rocket: Rocket, cloud: Cloud,
  sun: Sun, moon: Moon, star: Star, key: Key, phone: Smartphone, laptop: Laptop, tv: Tv,
  camera: Camera, watch: Watch, clock: Clock, glasses: Glasses, shirt: Shirt, fish: Fish, cat: Cat,
  dog: Dog, bird: Bird, tree: TreePine, flower: Flower, leaf: Leaf, house: House, building: Building,
  castle: Castle, bell: Bell, gift: Gift, guitar: Guitar, drum: Drum, pencil: Pencil, book: Book,
  notebook: BookOpen, backpack: Backpack, toilet: Toilet, bathtub: Bath, shower: ShowerHead,
  sofa: Sofa, chair: Armchair, table: Table, coffee: Coffee, pizza: Pizza, apple: Apple,
  banana: Banana, carrot: Carrot, egg: Egg, "ice cream": IceCreamCone, cookie: Cookie,
  sandwich: Sandwich, soup: Soup, hammer: Hammer, wrench: Wrench, lightbulb: Lightbulb,
  battery: Battery, magnet: Magnet, map: Map, globe: Globe, mountain: Mountain,
  "snowy mountain": MountainSnow, fire: Flame, flashlight: Flashlight, tent: Tent, trophy: Trophy,
  ticket: Ticket, letter: Mail, robot: Bot, cake: Cake, bed: Bed, snowflake: Snowflake, brush: Brush,
  crown: Crown,
};
