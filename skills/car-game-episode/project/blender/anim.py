"""blender -b --python blender/anim.py -- <shot> <first> <last> <outdir> [step]"""
import json, math, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "blender"))
import bpy, studio
from mathutils import Vector

shot, a, b, out = sys.argv[sys.argv.index("--") + 1:][:4]
step = int(sys.argv[-1]) if len(sys.argv[sys.argv.index("--") + 1:]) > 4 else 1
line = next(l for l in json.load(open(f"{ROOT}/src/reel/data/{os.environ['EP']}.json")) if l["shot"] == shot)
N, amp = line["frames"], line["amp"]
R = studio.build()
sc = bpy.context.scene
sc.render.resolution_percentage = 67
sc.eevee.taa_render_samples = 8
sc.render.image_settings.file_format = "JPEG"
sc.render.image_settings.quality = 94


def ease(x):
    x = max(0, min(1, x))
    return x * x * (3 - 2 * x)


def env(f, r=5):
    return sum(amp[max(0, min(N - 1, f + k))] for k in range(-r, r + 1)) / (2 * r + 1)


def blink(f, seed):
    t = (f + seed) % 83
    return [.5, 1, 1, .6, .25][t] if t < 5 else 0


def mix(p, *keys):
    """keys: (time, vector) with smooth moves between them."""
    for (t0, v0), (t1, v1) in zip(keys, keys[1:]):
        if p <= t1:
            return Vector(v0).lerp(Vector(v1), ease((p - t0) / (t1 - t0)))
    return Vector(keys[-1][1])


for f in range(int(a), int(b) + 1, step):
    if os.path.exists(f"{out}/{shot}_{f:04d}.jpg"):
        continue
    p, e, t = f / N, env(f), f / 30
    talk = min(1, amp[min(f, N - 1)])
    fah = line["speaker"] == "fahad"
    H, T, C = R["head"], R["torso"], R["cloudy"]
    sway = math.sin(t * 1.7)
    T.rotation_euler = (.02 * sway - .04 * e * fah, .015 * math.sin(t * 1.1), .03 * math.sin(t * .9))
    nod = .07 * e * math.sin(t * 9) if fah else 0
    AR, AL = R["armR"], R["armL"]
    AR.rotation_euler = AL.rotation_euler = (0, 0, 0)
    bounce = abs(math.sin(t * 8)) * .05 * e if not fah else .006 * sway
    C.location.z = bounce
    C.scale = (1 - bounce * .5, 1 - bounce * .5, 1 + bounce * 1.2)
    if shot == "low":
        cam = mix(p, (0, (.95, -2.45, .50)), (1, (-.55, -2.75, .62)))
        tgt = mix(p, (0, (0, .3, 1.10)), (1, (-.08, .2, .98)))
        roll, lens = .07 * (1 - 2 * ease(p)), 42
        laugh = p < .3
        studio.face("fahad", "laugh" if laugh else "happy" if p < .7 else "excited", talk, blink(f, 20))
        studio.face("cloudy", "happy" if p < .5 else "excited", 0, blink(f, 50), (.6, .5))
        H.rotation_euler = (-.12 * laugh * ease(p * 8) + nod, .05 * sway, -.05 + .1 * math.sin(p * 5))
        up = ease((p - .28) * 5) * (1 - ease((p - .9) * 8))
        AR.rotation_euler = (-.75 * up - .22 * e * up, .15 * up, .1 * math.sin(t * 5) * up)
        AL.rotation_euler = (-.60 * up - .18 * e * up, -.15 * up, -.1 * math.sin(t * 4.3) * up)
    elif shot == "cloudy":
        cam = mix(p, (0, (-1.0, -2.05, .30)), (.42, (-.92, -1.95, .34)), (1, (-1.75, -2.45, 1.15)))
        tgt = mix(p, (0, (-.66, -.7, .42)), (.42, (-.66, -.7, .42)), (1, (-.28, .1, .86)))
        roll, lens = -.06 * (1 - ease(p)), 46
        studio.face("cloudy", "happy" if p < .55 else "question", talk, blink(f, 40))
        studio.face("fahad", "proud" if p > .6 else "happy", 0, blink(f, 10), (-.8, -.5))
        C.rotation_euler[2] = -.12 + .10 * math.sin(t * 6) * e
        H.rotation_euler = (.12, 0, -.45)
    elif shot == "swing":  # from behind his shoulder, round his right side, to the front
        cam = mix(p, (0, (-1.7, 1.75, 1.45)), (.5, (-2.75, -.5, 1.15)), (1, (-1.0, -2.55, .95)))
        tgt = mix(p, (0, (.1, .1, .75)), (.5, (-.05, .3, .98)), (1, (0, .3, .98)))
        roll, lens = .06 * (1 - ease(p)), 42
        studio.face("fahad", "happy" if p < .6 else "proud", talk, blink(f, 20))
        studio.face("cloudy", "question", 0, blink(f, 50), (.6, .5))
        H.rotation_euler = (nod, .05 * sway, .35 - .75 * ease(p * 1.3))
        up = ease((p - .1) * 5)
        AR.rotation_euler = (-.95 * up - .2 * e * up, .1 * up, .1 * math.sin(t * 6) * up)
        AL.rotation_euler = (-.95 * up - .2 * e * up, -.1 * up, -.1 * math.sin(t * 6) * up)
    elif shot == "cloudy2":  # high right, dropping to Cloudy's eye line
        cam = mix(p, (0, (.35, -2.35, 1.35)), (1, (-.40, -2.05, .46)))
        tgt = mix(p, (0, (-.62, -.5, .46)), (1, (-.70, -.66, .46)))
        roll, lens = .06 * ease(p), 48
        studio.face("cloudy", "excited" if p < .5 else "question", talk, blink(f, 40))
        studio.face("fahad", "proud" if p < .5 else "surprise", 0, blink(f, 10), (-.8, -.5))
        C.rotation_euler[2] = -.12 + .25 * ease(p) + .08 * math.sin(t * 7) * e
        H.rotation_euler = (.12, 0, -.45)
    elif shot == "end2":  # rises from desk level on his right side
        cam = mix(p, (0, (-1.5, -2.5, .30)), (1, (-.25, -2.35, 1.05)))
        tgt = mix(p, (0, (0, .3, 1.02)), (1, (0, .3, 1.06)))
        roll, lens = -.08 * (1 - ease(p)), 46
        studio.face("fahad", "idea" if p < .4 else "excited", talk, blink(f, 25))
        studio.face("cloudy", "excited", 0, blink(f, 70), (.5, .4))
        T.rotation_euler[0] += .08 * ease(p)
        H.rotation_euler = (nod - .05, 0, -.25 * (1 - ease(p)))
        up = ease((p - .25) * 4)  # both arms open wide
        AR.rotation_euler = (-.8 * up - .15 * e * up, 0, -.45 * up)
        AL.rotation_euler = (-.8 * up - .15 * e * up, 0, .45 * up)
    elif shot == "two":  # crane: from above, down to the desk
        cam = mix(p, (0, (.9, -2.5, 2.7)), (1, (-.35, -3.3, 1.0)))
        tgt = mix(p, (0, (-.42, -.2, .45)), (1, (-.36, 0, .72)))
        roll, lens = .05 * (1 - ease(p)), 44
        studio.face("cloudy", "mindblown" if p < .4 else "excited", talk, blink(f, 40), (.4, .4))
        studio.face("fahad", "proud", 0, blink(f, 10), (-.6, -.5))
        H.rotation_euler = (.10, 0, -.35)
        C.location.z = abs(math.sin(t * 7)) * .07 * (1 - p)
        C.rotation_euler[2] = -.12 + .12 * math.sin(t * 6) * (1 - p)
    elif shot == "end":  # push in from Fahad's left, he leans to the lens
        cam = mix(p, (0, (1.0, -2.9, .85)), (1, (.25, -2.15, .98)))
        tgt = mix(p, (0, (-.05, .3, .95)), (1, (0, .3, 1.06)))
        roll, lens = -.05 * ease(p), 48
        studio.face("fahad", "determined" if p < .35 else "excited", talk, blink(f, 25))
        studio.face("cloudy", "excited", 0, blink(f, 70), (.5, .4))
        T.rotation_euler[0] += .10 * ease(p)
        H.rotation_euler = (nod - .05, 0, .12 * math.sin(p * 4))
        up = ease((p - .3) * 5)
        AR.rotation_euler = (-.9 * up - .2 * e * up, .1 * up, 0)
        AL.rotation_euler = (-.35 * up, 0, 0)
    else:
        cam = mix(p, (0, (-2.95, .10, 1.10)), (1, (-1.05, -2.6, .92)))
        tgt = mix(p, (0, (-.05, .35, 1.06)), (1, (0, .3, .98)))
        roll, lens = 0, 50
        studio.face("fahad", "serious" if p < .5 else "proud", talk, blink(f, 60))
        studio.face("cloudy", "idea" if p > .5 else "neutral", 0, blink(f, 30), (.6, .5))
        H.rotation_euler = (.05 + nod, 0, -.55 + .35 * ease(p))
        press = ease(p * 5) * (1 - ease((p - .85) * 7))
        push = math.sin(min(1, max(0, (p - .15) * 3)) * math.pi)  # hands push down on "weight down low"
        AR.rotation_euler = ((-.85 + .55 * push) * press, .1 * press, 0)
        AL.rotation_euler = ((-.85 + .55 * push) * press, -.1 * press, 0)
    drift = Vector((math.sin(t * 1.3), 0, math.sin(t * 1.9))) * .008
    studio.aim(cam + drift, tgt, lens, roll)
    sc.render.filepath = f"{out}/{shot}_{f:04d}.jpg"
    bpy.ops.render.render(write_still=True)
print("DONE", shot, flush=True)
