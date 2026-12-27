#!/bin/bash
# All 3D shots of one episode, one Blender at a time (7 GB laptop). Finished frames are kept, so rerun to resume.
# bash blender/render.sh g02game     (delete blender/frames/<ep>/<shot>_* first to redo a shot)
cd "$(dirname "$0")/.." || exit 1
export EP=$1
F=blender/frames/$EP; O=public/game/$EP/shots; mkdir -p "$F" "$O"
python3 - > /tmp/shots.$$ <<'PY'
import json, os, re
have = {p: set(re.findall(r'shot == "(\w+)"', open(f"blender/{p}.py").read())) for p in ("anim", "build_scenes")}
have["anim"].add("side"); have["build_scenes"] |= {"under", "lift"}  # the else branches
for l in json.load(open(f"src/reel/data/{os.environ['EP']}.json")):
    for p, s in have.items():
        if l["shot"] in s:
            print(p, l["shot"], l["frames"])  # other shots are game clips or Remotion graphics
PY
# Blender opens $XDG_RUNTIME_DIR/gvfs at startup and hangs there while a USB phone is busy: give it an empty one
RUN=$(mktemp -d)
while read -r py x n; do
  # Short chunks under the laptop-wide "one Godot or Blender at a time" lock, so other sessions get turns.
  # A chunk that hangs at startup is killed by the timeout; the next pass fills its gap.
  for try in 1 2 3 4; do
    for ((i = 0; i < n; i += 15)); do
      j=$((i + 14 < n - 1 ? i + 14 : n - 1)); miss=0
      for ((k = i; k <= j; k++)); do [ -s "$(printf '%s/%s_%04d.jpg' $F $x $k)" ] || miss=1; done
      [ $miss = 0 ] && continue
      flock /tmp/godot.lock timeout -k 5 100 nice -n 10 env XDG_RUNTIME_DIR=$RUN blender -b --python-exit-code 1 --python blender/$py.py -- $x $i $j $F < /dev/null 2>&1 | grep -E 'Error|line [0-9]'
      sleep 1
    done
    [ "$(ls $F/${x}_*.jpg 2>/dev/null | wc -l)" -ge "$n" ] && break
    echo "retry $x"
  done
  echo "DONE $x"
  [ "$(ls $F/${x}_*.jpg | wc -l)" -ge "$n" ] || { echo "MISSING FRAMES $x"; exit 1; }
  ffmpeg -v error -nostdin -y -threads 2 -framerate 30 -i $F/${x}_%04d.jpg -vf "scale=1080:1920:flags=lanczos,format=yuv420p" -c:v libx264 -crf 17 -g 15 $O/$x.mp4
done < /tmp/shots.$$
rm -f /tmp/shots.$$
echo ALL_OK
