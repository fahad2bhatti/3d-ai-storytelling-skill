"""
Draws a labeled pixel coordinate grid over public/char.jpeg -> char_grid.jpg
so you can read exact (x, y) mouth positions for MAIN_MOUTH and BUDDY_MOUTH.

Usage:
  python3 find_coords.py public/char.jpeg
"""
import subprocess
import sys

img = sys.argv[1] if len(sys.argv) > 1 else "public/char.jpeg"
out = "char_grid.jpg"

# Draw 100px grid lines with X/Y pixel labels using FFmpeg
vf = (
    "drawgrid=w=100:h=100:t=2:c=yellow@0.65,"
    "drawgrid=w=500:h=500:t=4:c=red@0.85"
)
subprocess.run(["ffmpeg", "-y", "-i", img, "-vf", vf, out], check=True)
print(f"Saved {out} (yellow lines = 100px, red lines = 500px). Inspect mouth (x, y) and delete {out} when done.")
