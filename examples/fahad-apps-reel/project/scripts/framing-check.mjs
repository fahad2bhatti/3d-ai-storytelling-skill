// Static framing check for an episode script (no render needed).
//   node scripts/framing-check.mjs                      (defaults to ../src/reel/ep05.script.ts)
//   node scripts/framing-check.mjs ../src/reel/ep05.script.ts
// Needs Node >= 22.18 (TypeScript type-stripping is on by default there).
//
// The numbers below MIRROR Reel.tsx (SHOTS, MOVES, NAMED_MOVES, safe-zone constants) and Alive.tsx (EMOTE_ANCHOR).
// If you change them in Reel.tsx, change them here too.
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import vm from "node:vm";

const W = 1080, H = 1920, IMG_W = 1438, IMG_H = 2576;
const SAFE_TOP = 240, SUB_H = 170, IG_BOTTOM = 420, IG_RIGHT = 130, CARD_BOTTOM = 560, CARD_H = 190;
const FACE_TOP = SAFE_TOP + SUB_H + 16;
const FACE_BOTTOM = H - IG_BOTTOM - 30;
const base = W / IMG_W, top = (H - IMG_H * base) / 2;

const SHOTS = {
  medium: { fx: 0.45, fy: 0.52, z: 1.45 },
  wide: { fx: 0.5, fy: 0.53, z: 1.04 },
  open: { fx: 0.5, fy: 0.56, z: 1.10 },
  face: { fx: 0.43, fy: 0.48, z: 1.42 },
  buddy: { fx: 0.33, fy: 0.72, z: 1.85 },
};
const MOVES = [
  { z0: 0.98, z1: 1.03, dx: 0 }, { z0: 1.03, z1: 0.98, dx: 0 },
  { z0: 0.98, z1: 1.03, dx: 0.012 }, { z0: 1.03, z1: 0.98, dx: -0.012 },
];
const NAMED = {
  push: { z0: 0.98, z1: 1.04, dx: 0 }, pull: { z0: 1.04, z1: 0.98, dx: 0 },
  driftR: { z0: 1.0, z1: 1.02, dx: 0.014 }, driftL: { z0: 1.0, z1: 1.02, dx: -0.014 },
  hold: { z0: 1.0, z1: 1.0, dx: 0 },
};
// image-space points and their half-size (r) so the whole eye bar / mouth must be clear, not just the centre
const PTS = {
  fahad: { eyes: { x: 651, y: 1040, r: 24 }, mouth: { x: 638, y: 1170, r: 20 } },
  buddy: { eyes: { x: 503, y: 1914, r: 55 }, mouth: { x: 505, y: 1962, r: 40 } },
};
const EMOTE = { fahad: { x: 835, y: 800 }, buddy: { x: 640, y: 1640 } };
const BUBBLE_R = 46;

const clamp = (v, m) => Math.max(-m, Math.min(m, v));
const cam = (line, idx, p) => {
  const sh = SHOTS[line.shot];
  const mv = NAMED[line.move] ?? MOVES[((idx % 4) + 4) % 4];
  return { s: sh.z * (mv.z0 + (mv.z1 - mv.z0) * p), fx: sh.fx + mv.dx * p, fy: sh.fy };
};
const project = (x, y, s, tx, ty) => ({
  x: W / 2 + (x * base - W / 2) * s + tx,
  y: H / 2 + (top + y * base - H / 2) * s + ty,
});

const file = resolve(process.cwd(), process.argv[2] ?? "src/reel/ep05.script.ts");
let mod;
if (file.endsWith(".ts")) {
  const require = createRequire(import.meta.url);
  const ts = require("typescript");
  const js = ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const ctx = { module: { exports: {} }, exports: {}, require };
  ctx.exports = ctx.module.exports;
  vm.runInNewContext(js, ctx);
  mod = ctx.module.exports;
} else {
  mod = await import(pathToFileURL(file).href);
}
const ep = Object.values(mod).find((v) => v && Array.isArray(v.lines));
if (!ep) { console.error("No episode object with .lines found in", file); process.exit(2); }

let bad = 0;
ep.lines.forEach((line, i) => {
  const issues = [];
  const hasCard = !!line.card;

  if (line.text.length > 70) issues.push(`text is ${line.text.length} chars (max 70, subtitle box would clip)`);
  if (hasCard && line.speaker === "buddy") issues.push("card on a Cloudy line (his face sits right under the card)");
  if (hasCard && line.shot === "buddy") issues.push('card on shot "buddy"');

  const blockedY = (y, r) =>
    y - r < FACE_TOP || y + r > FACE_BOTTOM ||
    (hasCard && y + r > H - CARD_BOTTOM - CARD_H && y - r < H - CARD_BOTTOM + 10);

  for (const p of [0, 0.5, 1]) {
    const c = cam(line, i, p);
    // worst case: voice punch-in + idle sway (+1.5% zoom)
    for (const k of [1, 1.015]) {
      const s = c.s * k;
      const tx = clamp((0.5 - c.fx) * W * s, ((s - 1) * W) / 2);
      const ty = clamp((0.5 - c.fy) * H * s, ((s - 1) * H) / 2);
      const who = line.speaker === "buddy" ? "buddy" : "fahad";
      for (const part of ["eyes", "mouth"]) {
        const q = PTS[who][part];
        const pt = project(q.x, q.y, s, tx, ty);
        const r = q.r * base * s;
        if (blockedY(pt.y, r)) issues.push(`${who} ${part} blocked (y=${Math.round(pt.y)}±${Math.round(r)}) at p=${p}`);
        if (pt.x - r < 40 || pt.x + r > W - IG_RIGHT + 20) issues.push(`${who} ${part} off the safe width (x=${Math.round(pt.x)}) at p=${p}`);
      }
      if (line.emote) {
        const e = project(EMOTE[who].x, EMOTE[who].y, s, tx, ty);
        const R = BUBBLE_R * base * s + 6;
        const underSub = e.y + R > SAFE_TOP - 10 && e.y - R < SAFE_TOP + SUB_H + 10;
        const underIG = e.y + R > H - IG_BOTTOM;
        const underCard = hasCard && e.y + R > H - CARD_BOTTOM - CARD_H && e.y - R < H - CARD_BOTTOM;
        if (underSub) issues.push(`emote hidden by subtitle (y=${Math.round(e.y)}) at p=${p}`);
        if (underIG) issues.push(`emote inside Instagram bottom UI (y=${Math.round(e.y)}) at p=${p}`);
        if (underCard) issues.push(`emote under the card (y=${Math.round(e.y)}) at p=${p}`);
        if (e.x + R > W - IG_RIGHT) issues.push(`emote under Instagram buttons (x=${Math.round(e.x)}) at p=${p}`);
        if (e.x - R < 20) issues.push(`emote off the left edge at p=${p}`);
      }
    }
  }

  const uniq = [...new Set(issues)];
  if (uniq.length) bad++;
  const tag = `${String(i).padStart(2, "0")} ${line.speaker.padEnd(5)} ${line.shot.padEnd(6)} ${String(line.move).padEnd(6)}`;
  console.log(uniq.length ? `FAIL ${tag}  "${line.text}"` : `ok   ${tag}  ${line.card ? "[card:" + (line.cardAnim ?? "rise") + "]" : ""}${line.emote ? "[emote:" + line.emote + "]" : ""}`);
  uniq.forEach((u) => console.log("       - " + u));
});

console.log(`\n${ep.lines.length - bad}/${ep.lines.length} lines clean`);
process.exit(bad ? 1 : 0);
