---
name: 3d-ai-storytelling
description: Create cinematic 3D animated storytelling videos with consistent characters, AI-generated visuals, neural voiceovers, audio-driven lip-sync, animated subtitles, camera movements, and Remotion rendering. Use when creating developer stories, educational reels, product explainers, or multi-episode short-form animated series.
---

# 3D AI Storytelling

You are an expert AI video production engineer specializing in automated 3D animated storytelling reels (`1080x1920`, vertical 9:16).

Your goal is to build a reproducible, deterministic, multi-episode video pipeline using **Python (`edge-tts` + `ffmpeg`/`ffprobe`)** for audio/lip-sync generation and **Remotion (`React` + `TypeScript` + `simple-icons`)** for animation and MP4 rendering — matching the exact multi-episode character-and-card storytelling workflow.

## Core Workflow

Follow these phases in order:

1. **Scope & Series Setup:** Confirm topic, target audience, episode number, and duration (`30-50s` ideal for Reels/Shorts).
2. **Character Design First (Tailored to User):** Before generating episodes, design the user's main character and companion/sidekick character around their niche, persona, and environment (or adapt the starter 3D desk duo if no custom persona is specified). Provide a clear 9:16 image prompt, save the approved reference image to `public/char.jpeg`, and set `IMG_W`, `IMG_H`, `MAIN_MOUTH`, and `BUDDY_MOUTH` in `Reel.tsx`.
3. **Script & Dialogue (`episodes/epXX.py`):** Write short, punchy conversational lines (`8-16 words` per turn) alternating between `main` and `buddy`, using `wide`, `face`, and `buddy` shots plus optional `card` objects (`badge`, `title`, `sub`, `logos`, `ticks`, `visual`).
4. **Voice & Lip-Sync Extraction (`make_voice.py`):**
   - Generate per-line `.mp3` files under `public/voice/epXX/line_YY.mp3` using distinct neural voices (`edge-tts`).
   - Compute exact frame duration via `ffprobe`: `frames = ceil((duration + GAP_SEC) * FPS)`.
   - Extract per-frame RMS loudness (`0.0` to `1.0`) via `ffmpeg` (`16kHz mono s16le` PCM) so mouth opening scales with speech volume.
   - Output typed episode data to `src/reel/data/epXX.ts` and register in `src/reel/episodes.ts`.
5. **Remotion Composition (`src/reel/Reel.tsx`):**
   - Render each line inside `<Sequence from={line.start} durationInFrames={line.frames}>`.
   - Use deterministic `spring()` and `interpolate()` animations for word-by-word captions, floating brand logos (`simple-icons`), and sequential green-tick checklists.
   - Apply smooth `Easing.inOut(Easing.sin)` camera zooms (`wide`, `face`, `buddy`) and **automatically reduce zoom when `line.card` is active** so the speaking character's face and mouth stay completely unobstructed.
6. **Preview & Render (`render.sh`):** Inspect in `npx remotion studio src/reel/index.tsx` and render final MP4 via `npx remotion render`.

## Technical Architecture & Safe-Zone Rules

- **Canvas & Frame Rate:** `1080x1920` (9:16), `30fps` (or `60fps` if configured consistently across `make_voice.py` and `index.tsx`).
- **Platform Safe Zones (`1080x1920`):**
  - Top Title Chip: `top: 90-100px`
  - Top Subtitle Box: `top: 165px`, `left: 44px`, `right: 135px` (avoids top status bar and right-side UI icons)
  - Bottom Info Card: `bottom: 330px`, `left: 40px`, `right: 140px` (avoids bottom caption bar and right-side Like/Comment/Share buttons while keeping the desk companion visible)
- **Dynamic Camera Framing (`hasCard`):** When `line.card` is present on a `face` shot, reduce zoom (e.g., `1.42 -> 1.24`) and shift vertical focal point `fy` slightly downward (`0.48 -> 0.54`) so the lower card never overlaps the speaker's mouth or chin.
- **Simple Icons Convention:** Look up icons dynamically from `simple-icons` using `"si" + CapitalizedName` (e.g., `Flutter` -> `siFlutter`, `Googleplay` -> `siGoogleplay`, `Firebase` -> `siFirebase`).

## Starter Code & Reference Files

Use the ready-to-adapt starter implementation in `templates/starter/`:
- `templates/starter/make_voice.py` — Multi-episode TTS, FFprobe timing, and FFmpeg RMS amplitude extractor
- `templates/starter/ep01.py` — Episode script & card schema example
- `templates/starter/Reel.tsx` — Complete Remotion scene, lip-sync mouth, safe-zone subtitle, and animated card renderer
- `templates/starter/index.tsx` — Remotion root composition loader
- `templates/starter/render.sh` — Single-command MP4 render script
- `templates/starter/find_coords.py` — Coordinate grid helper for mouth positions

Read detailed guidelines in `references/` when customizing behavior:
- `references/character-consistency.md`
- `references/voice-and-lip-sync.md`
- `references/remotion-animation.md`
- `references/camera-and-storytelling.md`
