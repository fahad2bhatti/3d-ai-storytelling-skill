#!/usr/bin/env bash
# Usage: bash <skill_dir>/scripts/bootstrap.sh <project_dir>
# Creates the project layout and copies the generic starter files. Never overwrites existing files.
set -e
SKILL_DIR="$(cd "$(dirname "$0")/.." && pwd)"
DEST="${1:-.}"
S="$SKILL_DIR/templates/starter"

mkdir -p "$DEST"/episodes "$DEST"/public/voice "$DEST"/public/sfx "$DEST"/src/reel "$DEST"/out "$DEST"/backups "$DEST"/_example

cpn() { if [ -e "$2" ]; then echo "skip (exists): $2"; else cp "$1" "$2" && echo "created: $2"; fi; }
cpn "$S/make_voice.py"  "$DEST/make_voice.py"
cpn "$S/find_coords.py" "$DEST/find_coords.py"
cpn "$S/render.sh"      "$DEST/render.sh"
cpn "$S/Reel.tsx"       "$DEST/src/reel/Reel.tsx"
cpn "$S/index.tsx"      "$DEST/src/reel/index.tsx"
cpn "$S/ep01.py"        "$DEST/_example/ep_schema_example.py"

if [ ! -e "$DEST/series.json" ]; then
cat > "$DEST/series.json" << 'JSON'
{
  "name": "TODO",
  "topic": "TODO",
  "audience": "TODO",
  "language": "TODO",
  "platform": "Instagram Reels",
  "episode_target": 0,
  "characters": {
    "main":  { "name": "TODO", "persona": "TODO", "voice": "TODO", "mouth": null },
    "buddy": { "name": "TODO", "persona": "TODO", "voice": "TODO", "mouth": null }
  },
  "image": { "file": "public/char.jpeg", "w": null, "h": null },
  "format": {
    "canvas": [1080, 1920],
    "fps": 30,
    "shots": ["wide", "face", "buddy"],
    "safe_zones": { "top": 240, "bottom": 420, "right": 130, "card_bottom": 560 }
  },
  "episodes": []
}
JSON
echo "created: series.json"
fi

if [ ! -e "$DEST/SERIES.md" ]; then
cat > "$DEST/SERIES.md" << 'MD'
# Series state (agent: read this + series.json at the start of every session)

## Story
TODO: one paragraph, what the series is about and who it is for.

## Characters
TODO: names, look, personality, how they talk.

## Decisions & style rules
TODO: tone, card style, things the user asked to always/never do.

## Episode log
(one line per episode: number, title, status draft/voiced/rendered, teaser for the next one)
MD
echo "created: SERIES.md"
fi
echo "Bootstrap done in: $DEST"
