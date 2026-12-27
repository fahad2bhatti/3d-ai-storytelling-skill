"""Own 3D explainer images for G01: car assembly, road build, centre-of-mass bug.
blender -b --python blender/build_scenes.py -- <car|road|under|lift> <first> <last> <outdir> [step]"""
import json, math, os, random, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "blender"))
import bpy, studio
from mathutils import Matrix, Vector, noise

args = sys.argv[sys.argv.index("--") + 1:]
shot, a, b, out = args[:4]
step = int(args[4]) if len(args) > 4 else 1
N = next(l for l in json.load(open(f"{ROOT}/src/reel/data/{os.environ['EP']}.json")) if l["shot"] == shot)["frames"]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
ease = lambda x: (lambda c: c * c * (3 - 2 * c))(max(0, min(1, x)))
back = lambda x: (lambda c: 1 + 2.2 * (c - 1) ** 3 + 1.2 * (c - 1) ** 2)(max(0, min(1, x)))
mat = studio.mat


def light(loc, target, size, power, col):
    l = bpy.data.lights.new("l", "AREA")
    l.size, l.energy, l.color = size, power, col
    o = bpy.data.objects.new("l", l)
    sc.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()


def setup(bg, strength):
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    n = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")
    n.inputs[0].default_value, n.inputs[1].default_value = (*bg, 1), strength
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.data.clip_end = 1000
    sc.render.engine = "BLENDER_EEVEE"
    sc.view_settings.view_transform = "Standard"
    sc.eevee.taa_render_samples = 8
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1080, 1920, 67
    sc.render.image_settings.file_format, sc.render.image_settings.quality = "JPEG", 94


def load_car():
    old = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f"{ROOT}/blender/assets/day1_car.glb")
    root = studio.empty("car")
    parts = {}
    for o in [o for o in bpy.data.objects if o.type == "MESH" and o not in old]:
        m = o.matrix_world.copy()
        o.parent, o.matrix_world = root, m
        parts[o.name] = o
    bpy.context.view_layer.update()
    return root, parts


def draw(f, cam, tgt, lens, roll=0, fstop=16):
    studio.aim(cam, tgt, lens, roll, fstop)
    sc.camera.data.dof.use_dof = False
    sc.render.filepath = f"{out}/{shot}_{f:04d}.jpg"
    bpy.ops.render.render(write_still=True)


def grow(e, q, full=1.0):
    e.scale = (max(.02, q) * full,) * 3
    for c in e.children_recursive:
        c.hide_render = q <= .02


def frames():
    return [f for f in range(int(a), int(b) + 1, step) if not os.path.exists(f"{out}/{shot}_{f:04d}.jpg")]


if shot == "car":
    setup((.004, .0045, .007), 1.0)
    root, P = load_car()
    clay = mat("clay", (176, 180, 188), .55)
    grid, edge = mat("grid", (58, 62, 74), .9), mat("edge", (255, 200, 61), .5, 2.5)
    studio.box("floor", (0, 0, -.03), (400, 400, .04), mat("floor", (30, 32, 40), .9), None, 0)
    for i in range(-14, 15):
        studio.box("g", (i, 0, -.008), (.012, 28, .004), grid, None, 0)
        studio.box("g", (0, i, -.008), (28, .012, .004), grid, None, 0)
    light((4, -5, 6), (0, 0, .5), 4, 700, (1, .93, .85))
    light((-5, 3, 4), (0, 0, .5), 4, 420, (.55, .65, 1))
    light((0, 6, 2.5), (0, 0, .6), 3, 260, (1, .5, .4))
    # part -> (start, direction it flies in from)
    order = [("Car_CarbonAero", 0, (0, 0, 2.2)), ("Car_InteriorCockpit", .07, (0, 0, 2.6)), ("Car_EngineBayV8", .11, (0, 2.5, 1.5)),
             ("Car_QuadExhaust", .14, (0, 3, .5)), ("Wheel_FL", .18, (-2.4, 0, 0)), ("Wheel_FR", .20, (2.4, 0, 0)), ("Wheel_RL", .22, (-2.4, 0, 0)),
             ("Wheel_RR", .24, (2.4, 0, 0)), ("Car_Body", .31, (0, 0, 2.6)), ("Car_UpperExhaustVents", .39, (0, 1, 2)), ("Car_RoofCap", .41, (0, 0, 2.4)),
             ("Car_CanopyGlass", .44, (0, -1, 2)), ("Car_Headlights", .47, (0, -2.6, 0)), ("Car_Taillights", .47, (0, 2.6, 0)), ("Car_RearWingBlade", .51, (0, 1.2, 2))]
    T = {n: (t, Vector(d)) for n, t, d in order}
    for w in ("FL", "FR", "RL", "RR"):
        T["Caliper_" + w] = T["Wheel_" + w]
    home = {n: o.location.copy() for n, o in P.items()}
    real = {n: list(o.data.materials) for n, o in P.items()}
    scan = studio.box("scan", (0, 0, .012), (3.4, .05, .02), edge, None, 0)
    for f in frames():
        p = f / N
        y = -2.8 + 5.8 * ease((p - .62) / .22)  # paint sweeps nose to tail
        scan.location.y, scan.hide_render = y, not .62 < p < .84
        for n, o in P.items():
            t0, d = T[n]
            q = back((p - t0) / .14)
            o.hide_render = p < t0
            o.location = home[n] + d * (1 - q)
            cy = sum((Vector(c).y for c in o.bound_box)) / 8 + home[n].y
            painted = p > .62 and y > cy + (1.2 if n in ("Car_Body", "Car_CarbonAero") else 0)
            for i, m in enumerate(real[n]):
                o.data.materials[i] = m if painted else clay
        g = ease(p)
        ang = math.radians(150 - 190 * g)
        draw(f, (10.8 * math.sin(ang), -10.8 * math.cos(ang), 4.2 - 2.9 * g), (0, 0, .75 + .15 * g), 40, .05 * (1 - g))

elif shot == "road":
    setup((.36, .56, .86), .75)
    random.seed(7)
    s = bpy.data.lights.new("sun", "SUN")
    s.energy, s.angle, s.color = 3.2, .02, (1, .93, .82)
    so = bpy.data.objects.new("sun", s)
    sc.collection.objects.link(so)
    so.rotation_euler = (.75, .25, .6)
    path = lambda u: Vector((7.5 * math.cos(u) + .7 * math.cos(3 * u), 9.5 * math.sin(u) + .5 * math.sin(2 * u), 0))
    pts = [path(i * math.tau / 240) for i in range(240)]
    n = 90
    vs, base = [], []
    for j in range(n + 1):
        for i in range(n + 1):
            x, y = (i / n - .5) * 44, (j / n - .5) * 44
            d = min((q.x - x) ** 2 + (q.y - y) ** 2 for q in pts) ** .5
            h = max(0, noise.noise(Vector((x * .13, y * .13, 2))) * 3 + 1.2 + (max(abs(x), abs(y)) / 22) ** 3 * 4) * ease((d - 1.1) / 3) * (.25 if y < -10 else 1)
            vs.append((x, y, 0)); base.append(h)
    me = bpy.data.meshes.new("land")
    me.from_pydata(vs, [], [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)])
    land = studio.link("land", me, mat("grass", (74, 146, 58), .95), None, False)
    asphalt, red, white, line = mat("asph", (44, 45, 52), .85), mat("red", (214, 44, 44), .6), mat("wh", (240, 240, 240), .6), mat("ln", (245, 245, 245), .6)
    K = 110
    seg = []
    for k in range(K):
        u = k * math.tau / K
        c, d = path(u), (path(u + .01) - path(u - .01)).normalized()
        L = (path(u + math.tau / K) - c).length * 1.12
        e = studio.empty("seg", c)
        e.rotation_euler[2] = math.atan2(d.y, d.x)
        studio.box("r", (0, 0, .03), (L, 1.7, .03), asphalt, e, 0)
        for sd in (-1, 1):
            studio.box("k", (0, sd * .92, .045), (L, .16, .05), (red, white)[k % 2], e, 0)
        if k % 2:
            studio.box("m", (0, 0, .05), (L * .8, .05, .006), line, e, 0)
        seg.append(e)
    trunk, leaf = mat("trunk", (96, 64, 42), .9), mat("leaf2", (38, 104, 48), .9)
    trees = []
    while len(trees) < 80:
        x, y = random.uniform(-17, 17), random.uniform(-17, 17)
        if min((q.x - x) ** 2 + (q.y - y) ** 2 for q in pts) < 4 or y < -5:
            continue
        i, j = round((x / 44 + .5) * n), round((y / 44 + .5) * n)
        e = studio.empty("tree", (x, y, base[j * (n + 1) + i]))
        studio.ball("tr", (0, 0, .25), (.07, .07, .3), trunk, e, seg=6)
        studio.ball("lf", (0, 0, .95), (.45, .45, .6), leaf, e, smooth=False, seg=8)
        trees.append((e, random.uniform(.42, .62), e.location.z))
    root, P = load_car()
    root.scale = (.42,) * 3
    for f in frames():
        p = f / N
        hill = back((p - .30) / .24)
        for v, h in zip(me.vertices, base):
            v.co.z = h * hill
        me.update()
        for k, e in enumerate(seg):
            q = back((p - .30 * ((k + K * .75) % K) / K) / .06)
            grow(e, q)
        for e, t0, h in trees:
            grow(e, back((p - t0) / .10))
        u = -math.pi / 2 - .5 + 1.5 * max(0, p - .55) ** 1.5 * 3
        d = path(u + .01) - path(u - .01)
        root.location = path(u) + Vector((0, 0, .05))
        root.rotation_euler[2] = math.atan2(d.y, d.x) + math.pi / 2
        grow(root, back((p - .5) / .1), .42)
        g = ease(p)
        far = Vector((6 - 5 * g, -24 + 5 * g, 20 - 12.5 * g))
        near = root.location + Vector((2.2, -5.2, 3.0))
        z = ease((p - .55) / .45)
        draw(f, far.lerp(near, z), Vector((0, 0, 0)).lerp(root.location + Vector((0, 0, .5)), z), 36)

elif shot == "air":  # downforce: air over the car, arrows pressing it down
    setup((.006, .010, .022), 1.0)
    root, P = load_car()
    studio.box("floor", (0, 0, -.03), (400, 400, .04), mat("floor", (24, 30, 46), .8), None, 0)
    grid = mat("grid", (52, 70, 104), .9)
    for i in range(-14, 15):
        studio.box("g", (i, 0, -.008), (.014, 28, .004), grid, None, 0)
        studio.box("g", (0, i, -.008), (28, .014, .004), grid, None, 0)
    light((-5, -5, 6), (0, 0, .5), 4, 800, (1, .95, .9))
    light((-5, 4, 3), (0, 0, .5), 4, 420, (.45, .65, 1))
    light((5, 1, 3), (0, 0, .6), 3, 300, (.6, .5, 1))
    flow, gold = mat("flow", (90, 205, 255), .4, 1.0), mat("gold", (255, 200, 61), .4, .8)
    lines = []
    for k in range(9):
        x = -1.0 + k * .25
        pts = []
        for i in range(40):
            y = -5.5 + i * 11 / 39
            z = .45 + 1.05 * math.exp(-((y - .3) / 1.55) ** 2) * (1 - .25 * abs(x)) + 1.5 * ease((y - 2.0) / 3.5) + .012 * k
            pts.append((x * (1 + .10 * ease((y - 1) / 3)), y, z))
        lines.append(studio.tube("flow", pts, .018, flow))
    arrows = []
    for y, z in ((-1.7, 1.15), (0, 1.75), (2.15, 1.65)):
        for x in (-.55, .55):
            e = studio.empty("arrow", (x, y, z))
            studio.box("shaft", (0, 0, .62), (.09, .09, .62), gold, e, 0)
            import bmesh
            bm = bmesh.new()
            bmesh.ops.create_cone(bm, segments=20, radius1=0, radius2=.2, depth=.34, cap_ends=True)
            me = bpy.data.meshes.new("tip")
            bm.to_mesh(me)
            bm.free()
            studio.link("tip", me, gold, e, False).location = (0, 0, .17)
            arrows.append((e, z))
    for f in frames():
        p, t = f / N, f / 30
        for k, o in enumerate(lines):
            c = (t * 1.1 + k * .37) % 1.5 - .4
            o.data.bevel_factor_start, o.data.bevel_factor_end = max(0, c), max(0, min(1, c + .4))
            o.hide_render = c + .4 <= .01 or c >= .99
        press = ease((p - .48) / .2)
        for i, (e, z) in enumerate(arrows):
            grow(e, back((p - .40 - .03 * (i // 2)) / .14))
            e.location.z = z + .35 * (1 - press) + .05 * math.sin(t * 12 + i)
        for n, o in P.items():  # body squats on its wheels
            if not n.startswith(("Wheel", "Caliper")):
                o.location.z = -.055 * press
        for n, o in P.items():
            if n.startswith("Wheel"):
                o.rotation_mode, o.rotation_euler = "XYZ", (t * 22, 0, 0)
        g = ease(p)
        draw(f, (-7.6 - 1.4 * g, -7.4 + 5.8 * g, 3.0 - 1.4 * g), (0, 0, .95), 38, .04 * (1 - g))

else:  # under / lift: the real numbers from car.gd, -0.45 then 0.22
    setup((.035, .03, .075), 1.0)
    root, P = load_car()
    light((3, -6, 5), (0, 0, .4), 4, 620, (1, .9, .8))
    light((-5, -2, 3), (0, 0, .4), 3, 380, (.5, .6, 1))
    light((0, 5, 3), (0, 0, .6), 3, 500, (.75, .4, 1))
    light((0, -5, -1.6), (0, 0, -.4), 3, 160, (.9, .4, .4))
    asphalt, wh = mat("asph", (50, 51, 60), .8), mat("wh", (235, 235, 235), .5)
    studio.box("slab", (0, .7, -.06), (5.2, 7.4, .10), asphalt, None, 0)
    studio.box("edgeL", (-2.3, .7, -.006), (.10, 7.4, .01), wh, None, 0)
    studio.box("edgeR", (2.3, .7, -.006), (.10, 7.4, .01), wh, None, 0)
    red, green = mat("comR", (255, 40, 40), .4, .9), mat("comG", (40, 225, 100), .4, .9)
    # x-ray shell so the weight inside the car stays visible
    for m in bpy.data.materials:
        if m.name.startswith(("Mat_Sapphire", "Mat_Canopy", "Mat_Exposed", "Mat_Alcantara")):
            bs = next(x for x in m.node_tree.nodes if x.type == "BSDF_PRINCIPLED")
            for lk in list(bs.inputs["Alpha"].links):
                m.node_tree.links.remove(lk)
            bs.inputs["Alpha"].default_value = .34
            m.surface_render_method = "BLENDED"
    com = studio.ball("com", (0, 0, 0), (.2, .2, .2), red)
    ring = studio.tube("ring", [(.32 * math.cos(i * math.tau / 40), 0, .32 * math.sin(i * math.tau / 40)) for i in range(40)], .014, red, com, True)
    dots = [studio.ball("dot", (0, 0, 0), (.028,) * 3, red, seg=10) for _ in range(6)]
    for f in frames():
        p, t = f / N, f / 30
        if shot == "under":
            z = .55 - 1.0 * ease((p - .22) / .2)  # drops out of the car, through the road
            wob = ease((p - .40) / .15)
            roll = wob * (.20 * math.sin(t * 5.2) + .34 * ease((p - .55) / .3))
            cam = Vector((3.6 - 3.4 * ease(p * 1.6), -9.4, 1.5 - 1.5 * ease(p * 1.6)))
            tgt, bad = Vector((0, 0, .35 - .15 * ease(p))), True
        else:
            q = back((p - .18) / .3)
            z = -.45 + .67 * q
            roll = .34 * (1 - ease((p - .22) / .28)) + .05 * math.sin(t * 9) * (1 - ease((p - .45) / .2))
            cam = Vector((.2 - 3.6 * ease(p), -9.4 + 1.0 * ease(p), 1.4 * ease(p)))
            tgt, bad = Vector((0, 0, .25 + .2 * ease(p))), p < .42
        # tip about the outer tyres
        sd = 1 if roll >= 0 else -1
        root.matrix_world = Matrix.Translation((sd * .92, 0, 0)) @ Matrix.Rotation(roll, 4, "Y") @ Matrix.Translation((-sd * .92, 0, 0))
        com.location = (0, 0, z)
        com.location.y = -3.1 * ease((.15 - z) / .3)  # slide to the cut face of the road so it reads
        s_ = 1 + .10 * math.sin(t * 9)
        com.scale = (s_,) * 3
        for o in [com, ring] + dots:
            o.active_material = red if bad else green
        for i, o in enumerate(dots):
            o.location = (0, com.location.y, z + (.75 - z) * (i + 1) / 7)
            o.hide_render = z > 0
        draw(f, cam, tgt, 40, 0)
print("DONE", shot, flush=True)
