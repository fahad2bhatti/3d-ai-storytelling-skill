---
name: car-game-episode
description: Make or edit an episode of the "CAR GAME" Reels series (Junoon Road game dev story with 3D Fahad and Cloudy, real gameplay, motion graphics). Use when the user asks for a car game episode, "episode 2/3/...", the next episode, a change to one of these videos. Not for the app podcast series (the 3d-ai-storytelling skill).
---

# CAR GAME episode

Remotion + Blender 5. Copy `project/` into a Remotion project (`remotion`, `react`, `typescript`) and run every command from its root. Reply in the user's language; the videos are in English (voice and captions).

You must supply: `public/char.jpeg` (the character reference), your own gameplay clips, sound effects in `public/sfx/` (this repo's `assets/sfx/`), and the car model `blender/assets/day1_car.glb`, which `build_scenes.py` loads. Needs `blender`, `ffmpeg` and `pip install edge-tts`. 1080x1920, 30 fps, about 30-35 s.

## What the user wants
- An attractive hook in the first second: action already happening plus a big 3-line title.
- The order: hook, building, the problem that came up, the fix, a tease of the next episode. Short lines, 10-12 of them.
- Real camera changes (behind, side, low, above, close-up), character emotions and hand gestures in every 3D shot. Never the old flat photo tilted.
- Real gameplay footage, own 3D explainer images, and some motion graphics.
- Cloudy and the eyes must stay like `public/char.jpeg` (Cloudy: upright black bars, faceted cloud; Fahad: small black ovals, no glints).
- Little memory: one Blender or Godot at a time on a small laptop. `blender/render.sh` takes `/tmp/godot.lock` for this; wrap your own previews: `flock /tmp/godot.lock timeout -k 5 100 env XDG_RUNTIME_DIR=$(mktemp -d) blender -b ...`.
- When it is ready: check it, send it with SendUserFile, and play it with mpv.

## The story must be true
Take facts from the game, not from memory: `git log --reverse` in the game's repo, the commit bodies, old versions of the code, and the speeds in the HUD. Keep a table of the recordings: what happens at which second, and which episode used it.

Look at every frame range before using it: never show notifications, names or Wi-Fi details. No real car brand names.

## Files
- `blender/episodes/<ep>.json`: script, `[speaker, text, shot]` per line (`fahad` or `buddy`). `<ep>` is `g01game`, `g02game`, ...
- `blender/make_voice.py` (uses the voices in the root `make_voice.py`): voices and lip-sync to `public/voice/<ep>/` and `src/reel/data/<ep>.json`.
- `blender/studio.py`: the 3D Fahad, Cloudy, room, `face()` expressions, `aim()` camera.
- `blender/anim.py`: character shots, chosen by shot name: `low`, `cloudy`, `side`, `two`, `end`, `swing`, `cloudy2`, `end2`. Add new camera moves here so episodes do not look the same.
- `blender/build_scenes.py`: explainer scenes: `car`, `road`, `under`, `lift`, `air`. Uses the car in `blender/assets/`.
- `blender/render.sh <ep>`: renders all 3D shots; resumes. To redo a shot, delete `blender/frames/<ep>/<shot>_*.jpg` first.
- `src/reel/carGameEpisodes.ts`: hook title and one visual per line. `src/reel/GameReel.tsx`: the edit. `src/reel/CarGraphics.tsx`: speedometer, chart, grip meter.

## Steps
1. Facts and footage (above), then the script json. One idea per line, under 60 characters.
2. `python3 blender/make_voice.py <ep>` (needs internet; rerun if it stops).
3. Cut game clips to `public/game/<ep>/<name>.mp4`: `-vf "setpts=K*PTS,fps=30,crop=iw:865:0:215,scale=-2:1920,crop=1500:1920"` (the first crop removes the game HUD, which would sit behind the captions), no audio, at least as long as the line.
4. Preview each new 3D shot with 3-4 frames: `EP=<ep> ... blender/anim.py -- <shot> <first> <last> <outdir> <step>`. Look at them before the full render.
5. `bash blender/render.sh <ep>` in the background (about 2 s per frame, plus waiting for the lock).
6. Add the episode to `carGameEpisodes.ts`, then `npx tsc --noEmit && npx eslint src/reel`.
7. One still per line (`npx remotion still`), fix, then `npx remotion render src/reel/index.tsx CarGame0N out/car-game-ep0N.mp4 --concurrency=3`.
8. Check the result: length, one frame per second, sound level. Then send and play.

## Traps
- Blender hangs at startup (state D, no output) while a phone on USB is busy, because it opens the phone folder. The empty `XDG_RUNTIME_DIR` above avoids it.
- Captions sit at 12-20% of the height: aim the camera so that heads stay below them. Instagram covers the bottom 420 px and the right 130 px.
- Hide objects instead of scaling them to almost 0. In `load_car()` only the imported meshes belong to the car.
- A before/after wipe must start early (frame 6), or the "after" is over before it is seen.
- Graphics with numbers use real numbers; an illustration carries none.
