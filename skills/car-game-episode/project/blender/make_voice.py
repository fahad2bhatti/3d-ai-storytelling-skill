"""Voices + lip-sync data: python3 blender/make_voice.py g02game (from the project root)."""
import asyncio, json, math, os, sys
sys.path.insert(0, ".")
from make_voice import FPS, GAP_SEC, VOICES, amplitudes, duration, tts_save

EP = sys.argv[1]
LINES = json.load(open(f"blender/episodes/{EP}.json"))  # [speaker, text, shot]


async def main():
    os.makedirs(f"public/voice/{EP}", exist_ok=True)
    out, start = [], 0
    for i, (who, text, shot) in enumerate(LINES):
        path = f"public/voice/{EP}/line_{i:02d}.mp3"
        await tts_save(text, VOICES[who], path)
        n = math.ceil((duration(path) + GAP_SEC) * FPS)
        amp = amplitudes(path, n)
        n = min(n, max(k for k, v in enumerate(amp) if v) + 8)  # drop the voice's trailing silence
        out.append(dict(speaker=who, text=text, shot=shot, start=start, frames=n, amp=amp[:n]))
        start += n
    json.dump(out, open(f"src/reel/data/{EP}.json", "w"))
    print([(l["shot"], l["start"], l["frames"]) for l in out], start / FPS)


asyncio.run(main())
