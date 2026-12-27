# 3D AI Storytelling Skill

![Remotion](https://img.shields.io/badge/Remotion-9%3A16%20Vertical-0b84f3?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-React%20Video-3178c6?style=flat-square)
![Python](https://img.shields.io/badge/Python-Edge--TTS%20%2B%20FFmpeg-3776ab?style=flat-square)
![License: MIT](https://img.shields.io/badge/License-MIT-22c55e?style=flat-square)

An AI agent skill and production pipeline for creating **short-form vertical (9:16) 3D podcast & motion-graphics reels** — featuring a consistent 3D character duo, blinking/gaze/hand life, automated neural voiceovers with RMS lip-sync, 3D podcast camera cuts, whip transitions, dark-grid B-roll motion scenes, and Instagram Reels safe-zone compliance.

---

## Visual Showcase

Rendered directly from **Episode 06 (*Analytics & Retention*)** inside [`examples/fahad-apps-reel/`](examples/fahad-apps-reel/):

| Two-Shot Podcast Hook | Host Angle + InfoCard | Dark-Grid Funnel + Marker | 2×2 Crash Grid + PiP | Phone Mockup + Streak |
| :---: | :---: | :---: | :---: | :---: |
| ![Two-shot podcast hook](assets/previews/01-two-shot-podcast.jpg) | ![Host angle with info card](assets/previews/02-infocard-angle.jpg) | ![Event funnel with hand-drawn marker](assets/previews/03-funnel-broll.jpg) | ![2x2 crash monitoring grid](assets/previews/04-crash-grid.jpg) | ![FitGenie streak phone preview](assets/previews/05-streak-phone.jpg) |
| `open` shot, title chip & live speaker pill | `medium` 3D angle & `stamp` card | Animated funnel + red SVG circle + PiP | Glowing tiles, `✓` badges & 99.4% meter | Sliding smart push & waveform bars |

---

## What This Skill Builds

- **Consistent 3D Character Duo + Alive Rig:** Uses one reference image (`char.jpeg` + `char_noeyes.jpeg`) across `open`, `wide`, `medium`, `face`, and `buddy` shots, with natural blinking, saccade gaze tracking, voice-reactive hand motion (`Alive.tsx`), and SVG emote bubbles.
- **Podcast-Style 3D Angles & Whip Cuts:** Applies `perspective(1400px)` camera turns, voice-envelope head nods, 4-frame directional blur whip transitions, and a live `FAHAD` / `CLOUDY` audio-reactive speaker pill.
- **Motion-Graphics B-Roll + Live Host PiP (`BrollScenes.tsx`):** Cuts between character dialogue and dark-grid motion-graphics scenes (funnels with hand-drawn SVG marker circles, 2×2 glowing tool grids, animated spline curves, phone previews, and connected checklists) while keeping the speaker live in a circular `PodcastPipCam`.
- **Automated Voice, Lip-Sync & SFX (`make_voice.py` + `public/sfx/`):** Generates per-line `edge-tts` audio, measures exact frame counts via `ffprobe`, extracts `16kHz` mono RMS loudness for mouth lip-sync, and layers `whoosh`, `pop`, `type`, and `chime` sound effects.
- **Instagram Safe-Zone Guardrails (`framing-check.mjs`):** Statically verifies subtitle length (`≤ 70` chars), face/eye/mouth clearance, and card/emote bounds against Instagram Reels UI overlays before rendering.

---

## Second Skill: CAR GAME Episodes

[`skills/car-game-episode/`](skills/car-game-episode/SKILL.md) makes a game-dev story series: fully 3D characters built in Blender (real camera moves, expressions, lip-sync), gameplay footage, and motion graphics (speedometer, grip meter, chart) edited in Remotion. Copy that folder into your agent's skills directory to use it. Bring your own gameplay clips, character reference and car model.

| 3D host | Explainer scene | Animated chart | Outro |
| :---: | :---: | :---: | :---: |
| ![3D host](skills/car-game-episode/previews/01.jpg) | ![Downforce scene](skills/car-game-episode/previews/02.jpg) | ![Downforce chart](skills/car-game-episode/previews/03.jpg) | ![Outro](skills/car-game-episode/previews/04.jpg) |

---

## Prerequisites

Install these tools on your system before running the pipeline:

1. **Node.js (v18+)** & **npm**
2. **Python (3.9+)**
3. **FFmpeg & FFprobe:**
   ```bash
   sudo apt update && sudo apt install -y ffmpeg
   ```
4. **Edge-TTS (Python CLI & library):**
   ```bash
   pip install edge-tts
   ```

---

## Repository Structure

```text
3d-ai-storytelling-skill/
├── SKILL.md                                 # Core AI workflow, safe zones & rules
├── README.md                                # Setup, showcase & architecture
├── assets/
│   ├── previews/                            # Rendered 9:16 showcase frames
│   └── sfx/                                 # whoosh.wav, pop.wav, type.wav, chime.wav
├── references/
│   ├── character-consistency.md             # Reference-image & continuity rules
│   ├── voice-and-lip-sync.md                # TTS, FFmpeg RMS amplitude & audio sync
│   ├── remotion-animation.md                # Remotion components, springs & rendering
│   ├── camera-and-storytelling.md           # Shot framing, pacing & safe zones
│   └── podcast-broll-and-motion.md          # 3D podcast angles, whip cuts & B-roll patterns
├── scripts/
│   ├── bootstrap.sh                         # Non-interactive project initializer
│   ├── set_character.py                     # Mouth coordinate & metadata updater
│   └── mouth_preview.py                     # 100px grid calibration preview
├── skills/
│   └── car-game-episode/                    # Blender 3D characters + gameplay reels (own SKILL.md)
├── templates/
│   ├── video-script.md                      # Episode script planning template
│   ├── storyboard.md                        # Shot & safe-zone storyboard template
│   └── starter/                             # Ready-to-use Remotion & Python starter files
└── examples/
    ├── example-workflow.md                  # End-to-end production walkthrough
    └── fahad-apps-reel/                     # Complete 6-episode series (Ep01–Ep06 + B-roll)
```

---

## Quick Start

1. Clone this skill into your AI agent's skills directory (or workspace `.agents/skills/`):
   ```bash
   git clone https://github.com/fahad2bhatti/3d-ai-storytelling-skill.git
   ```
2. Tell your AI agent: *"Use the 3d-ai-storytelling skill to make a reel series."*
3. The agent creates your project folder, interviews you for the story and character image, calibrates mouth coordinates, scripts each episode, runs `framing-check.mjs`, generates voiceovers with `make_voice.py`, and renders `out/epXX.mp4` via `render.sh`.

For the full multi-episode production reference (including Episode 6's podcast 3D angles and dark-grid B-roll), explore [`examples/fahad-apps-reel/`](examples/fahad-apps-reel/).

## License

MIT License — see [LICENSE](LICENSE) for details.
