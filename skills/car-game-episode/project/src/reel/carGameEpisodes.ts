import g01 from "./data/g01game.json";
import g02 from "./data/g02game.json";

export type Line = { speaker: string; text: string; shot: string; start: number; frames: number; amp: number[] };
export type Step = { build?: number; title: string; sub: string };
export type Visual = {
  src: string; pan?: [number, number]; zoom?: [number, number];
  hot: string[]; // words of the line shown in the accent colour, punctuation included
  step?: Step; before?: string;
  overlay?: "gas" | "code" | "fixed";
  graphic?: "speed" | "chart" | "grip";
};
export type CarEpisode = { num: number; id: string; hook: [string, string, string]; lines: Line[]; visuals: Visual[] };

// visuals: one entry per line of the episode's json, same order
export const CAR_EPISODES: CarEpisode[] = [
  {
    num: 1,
    id: "g01game",
    hook: ["I MADE A", "CAR GAME", "THE CAR DISAGREED"],
    lines: g01,
    visuals: [
  { src: "tip", pan: [60, -40], zoom: [1.0, 1.14], hot: ["THIS", "wrong!"] },
  { src: "shots/low", hot: ["Junoon", "Road."] },
  { src: "shots/car", hot: ["car", "Blender,"], step: { title: "Build the car", sub: "19 parts, clay first, then paint" } },
  { src: "shots/road", hot: ["road,", "hills,", "gas"], overlay: "gas" },
  { src: "shots/cloudy", hot: ["drives,"] },
  { src: "rail", pan: [0, 40], zoom: [1.12, 1.0], hot: ["Nope.", "through", "guardrail!"], step: { build: 1, title: "Night 1 · 2:43 AM", sub: "my very first recording" } },
  { src: "shots/side", hot: ["one", "wrong", "number."] },
  { src: "shots/under", hot: ["under", "road!"], overlay: "code" },
  { src: "shots/lift", hot: ["lifted", "inside"], overlay: "fixed" },
  { src: "drift", before: "rail", zoom: [1.0, 1.08], hot: ["drifting!"], step: { build: 2, title: "Night 1 · 3:22 AM", sub: "39 minutes later" } },
  { src: "shots/two", hot: ["broke", "next?"] },
  { src: "shots/end", hot: ["Speed.", "three", "hundred!"], step: { title: "Episode 2: 300 km/h", sub: "Follow so you don't miss it" } },
],
  },
  {
    num: 2,
    id: "g02game",
    hook: ["300 KM/H", "NO GRIP", "WHAT COULD GO WRONG?"],
    lines: g02,
    visuals: [
      { src: "crash", zoom: [1.0, 1.12], hot: ["Three", "hundred!", "wall."] },
      { src: "shots/swing", hot: ["explain."] },
      { src: "speed", zoom: [1.0, 1.1], hot: ["Three", "forty", "seven!"], graphic: "speed" },
      { src: "shots/cloudy2", hot: ["turn?"] },
      { src: "spin", zoom: [1.1, 1.0], hot: ["Not", "chance."], graphic: "grip" },
      { src: "shots/side", hot: ["trick.", "Air!"] },
      { src: "shots/air", hot: ["downforce.", "down."], step: { title: "Downforce", sub: "fast air presses the car onto the road" } },
      { src: "", hot: ["faster", "harder"], graphic: "chart" },
      { src: "stick", before: "spin", zoom: [1.06, 1.14], hot: ["race", "car", "sticks!"], step: { build: 5, title: "Flat out at 279 km/h", sub: "97 minutes later, still on the road" } },
      { src: "shots/two", hot: ["where"] },
      { src: "shots/end2", hot: ["open", "world!"], step: { title: "Episode 3: Open World", sub: "Follow so you don't miss it" } },
    ],
  },
];
