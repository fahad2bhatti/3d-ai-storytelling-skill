# Podcast Multi-Angle Cuts & Motion-Graphics B-Roll

Upgrade a character dialogue reel from static zoom/pan into an edited two-host tech podcast with 3D camera turns, directional whip cuts, sound design, and dark-grid motion-graphics cutaways.

## 1. Podcast Multi-Angle Camera System

Define camera presets (`SHOTS`), named camera moves (`NAMED_MOVES`), and per-shot 3D perspective angles (`SHOT_ANGLES`) inside `Reel.tsx`:

- **Shots**: `open` (two-shot `fx: 0.50, fy: 0.56, z: 1.10`), `wide`, `medium`, `face`, `buddy`.
- **Named moves**: `push`, `pull`, `driftR`, `driftL`, `hold`.
- **3D turns (`perspective(1400px)`)**:
  - Apply subtle `rotateY`, `rotateX` (voice-envelope nod), and `rotateZ` to the shared character container so `<img>`, blinking eyes (`Alive`), and lip-sync `<Mouth>` stay locked together.
  - Multiply zoom by `1.03` overscan when 3D rotation is active so frame corners never expose edges.
- **Speaker indicator pill**: Mount a compact `FAHAD` / `CLOUDY` pill with live audio-reactive bars on top of the subtitle card.

## 2. Directional Whip Transitions & SFX

When cutting into or out of a `scene` B-roll (or switching speakers):
- **4-frame whip**: Interpolate `translateX` (`220px -> 0px` or `-180px -> 0px`), subtle `scaleX`, and `blur(8px -> 0px)` over frames `0..5`.
- **Audio layering (`public/sfx/`)**:
  - `whoosh.wav` (`volume={0.24}`) on speaker or scene angle switches.
  - `pop.wav` (`volume={0.22}`) at frame `5` when `InfoCard` or emote bubbles appear.
  - `type.wav` (`volume={0.18}`, `0.16`) on animated B-roll data steps.
  - `chime.wav` (`volume={0.26}`) on `idea` / `happy` beats and final episode teasers.

## 3. Dark-Grid Motion-Graphics B-Roll (`BrollScenes.tsx`)

All B-roll scenes render inside the Instagram-safe middle canvas (`left: 48`, `right: 130`, `top: 455`, `bottom: 455`) over a `#06070d` drifting `64px` grid with radial accent glows (`DarkGridBackdrop`).

Reusable visual archetypes:
1. **Event Funnel + Marker Circle (`analytics-funnel`)**: Spring-filled horizontal bars, bottleneck pill (`-80% DROP-OFF`), and an animated SVG `<ellipse>` hand-drawn red marker circle (`strokeDasharray` / `strokeDashoffset`) around the key action.
2. **2×2 Glowing Tool Grid (`crash-grid`)**: Four sequential glass tiles (`01`–`04`) with white icon tiles, glowing borders, green `✓` activation badges, and a live animated metric bar.
3. **Animated SVG Spline Curve (`retention-chart`)**: Smooth cubic Bézier curve drawn via `strokeDashoffset` with multi-stop gradient and milestone nodes (`Day 1`, `Day 7`, `Day 30`).
4. **Device Preview + Sliding Push Banner (`fitgenie-streak`)**: Dark phone frame with notch, top sliding smart notification banner, streak dots, and animated audio waveform bars.
5. **Connected Checklist Loop (`growth-loop`)**: Numbered pipeline rows (`01` → `02` → `03`) with left color accent, icon badge, and green `✓` badges.

### Contrast Rule for `simple-icons`
Dark-hex brand icons (such as `Posthog`) vanish on dark glass pills. Pass `onDark` to `SiIcon` to auto-brighten icons whose luminance is `< 90` to `#f8fafc`.

## 4. Live Podcast Host PiP (`PodcastPipCam`)

Keep the speaker visible during full-screen B-roll scenes using a circular `186×186` Picture-in-Picture bubble anchored safely above Instagram's bottom UI (`right: IG_RIGHT + 18`, `bottom: IG_BOTTOM + 22`) with active speaker border accent (`#FFC83D` or `#38bdf8`), blinking eyes, and live lip-sync.

## 5. Static Safe-Zone Verification

Before generating TTS or rendering, run:
```bash
node scripts/framing-check.mjs src/reel/epXX.script.ts
```
This verifies subtitle length (`<= 70` chars), eye/mouth clearance against Instagram safe zones (`SAFE_TOP`, `IG_BOTTOM`, `IG_RIGHT`), card/emote clearance, and `epXX.script.ts` TypeScript transpilation.
