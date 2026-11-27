# 3D AI Storytelling Skill

A complete, reusable AI agent skill and starter pipeline for creating **short-form vertical (9:16) 3D animated storytelling & explainer reels** with consistent characters, automated multi-speaker neural voiceovers, audio-driven lip-sync, smooth camera framing, animated word-by-word captions, and interactive UI info cards.

## What This Skill Builds

- **Consistent 3D Character Duo:** Shot-reverse-shot framing (`wide`, `face`, `buddy`) using a single reference image so lighting, clothing, and proportions never drift.
- **Automated Voice & Lip-Sync (`Python` + `edge-tts` + `FFmpeg`):** Generates per-line neural voiceovers, measures exact frame durations via `ffprobe`, and extracts per-frame RMS audio loudness (`16kHz mono PCM`) to drive character mouth animations.
- **Deterministic React Video Engine (`Remotion`):** Renders `1080x1920` MP4 videos with spring-animated captions, floating `simple-icons` brand badges, sequential green-tick checklists, and dynamic camera framing that automatically zooms out when bottom cards appear.
- **Social Safe-Zone Compliance:** Keeps all subtitles, title chips, and info cards clear of Instagram Reels / TikTok / YouTube Shorts UI buttons.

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

## Repository Structure

```text
3d-ai-storytelling-skill/
├── SKILL.md                              # Core AI workflow, safe zones & rules
├── README.md                             # Setup & usage documentation
├── references/
│   ├── character-consistency.md          # Reference-image & continuity rules
│   ├── voice-and-lip-sync.md             # TTS, FFmpeg RMS amplitude & audio sync
│   ├── remotion-animation.md             # Remotion components, springs & rendering
│   └── camera-and-storytelling.md        # Shot framing, pacing & safe zones
├── templates/
│   ├── video-script.md                   # Episode script planning template
│   ├── storyboard.md                     # Shot & safe-zone storyboard template
│   └── starter/                          # Ready-to-use working code templates
│       ├── make_voice.py                 # Multi-episode TTS + lip-sync generator
│       ├── ep01.py                       # Sample episode script definition
│       ├── Reel.tsx                      # Main Remotion composition + UI cards
│       ├── index.tsx                     # Remotion root composition registry
│       └── render.sh                     # CLI render helper script
└── examples/
    └── example-workflow.md               # End-to-end production walkthrough
```

## How to Use With Any AI Coding Assistant

1. **Clone this skill** into your AI agent's skills folder or workspace:
   ```bash
   git clone [https://github.com/fahad2bhatti/3d-ai-storytelling-skill.git](https://github.com/fahad2bhatti/3d-ai-storytelling-skill.git)
   ```
2. **Initialize a Remotion project** in your video directory:
   ```bash
   npx create-video@latest my-story-reel --blank
   cd my-story-reel
   npm install simple-icons
   ```
3. **Prompt your AI assistant** (Claude, Gemini, Cursor, etc.) with this skill loaded:
   > *"Use the `3d-ai-storytelling` skill and its `templates/starter/` files to set up a two-character 9:16 animated series in this project, design our character reference image, and generate Episode 1."*

## License

MIT License — see [LICENSE](LICENSE) for details.
