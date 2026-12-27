"""3D Fahad + Cloudy studio, matched to public/char.jpeg, so shots can come from any side.
Front of the set is -Y, Fahad's left hand side is +X, desk top is z=0."""
import bpy, math, random
from mathutils import Vector, Matrix, noise

R = {}  # named parts the animation drives


def mat(name, col, rough=0.6, emit=0.0, metal=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    c = tuple(((v / 255) / 12.92 if v <= 10 else ((v / 255 + 0.055) / 1.055) ** 2.4) for v in col) + (1,)
    b.inputs["Base Color"].default_value = c
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emit:
        b.inputs["Emission Color"].default_value = c
        b.inputs["Emission Strength"].default_value = emit
    return m


def link(name, me, m, parent=None, smooth=True):
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    if m:
        me.materials.append(m)
    me.polygons.foreach_set("use_smooth", [smooth] * len(me.polygons))
    o.parent = parent
    return o


def empty(name, loc=(0, 0, 0), parent=None):
    o = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(o)
    o.location, o.parent = loc, parent
    return o


def ball(name, loc, size, m, parent=None, rot=(0, 0, 0), smooth=True, seg=32, power=1.0):
    """Ellipsoid; power < 1 squares it off."""
    import bmesh
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=1)
    for v in bm.verts:
        v.co = Vector([math.copysign(abs(c) ** power, c) * s for c, s in zip(v.co, size)])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = link(name, me, m, parent, smooth)
    o.location, o.rotation_euler = loc, rot
    return o


def box(name, loc, size, m, parent=None, bevel=0.02, rot=(0, 0, 0)):
    import bmesh
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector([c * s for c, s in zip(v.co, size)])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = link(name, me, m, parent, False)
    o.location, o.rotation_euler = loc, rot
    if bevel:
        b = o.modifiers.new("b", "BEVEL")
        b.width, b.segments = bevel, 3
    return o


def tube(name, pts, r, m, parent=None, cyclic=False):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = "3D", r, 4, True
    sp = cu.splines.new("NURBS" if not cyclic else "POLY")
    sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts):
        p.co = (*q, 1)
    sp.use_cyclic_u = cyclic
    if not cyclic:
        sp.use_endpoint_u, sp.order_u = True, 3
    cu.materials.append(m)
    o = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(o)
    o.parent = parent
    return o


def head_r(d):
    """Head surface radius along unit direction d: egg with a firm jaw and flat-ish face."""
    x, y, z = d
    a, b, c = 0.365, 0.40, 0.47
    if z < 0:
        a, b = 0.365 - 0.05 * z * z, 0.40 + 0.02 * -z
    return 1 / ((abs(x) / a) ** 2.3 + (abs(y) / b) ** 2.3 + (abs(z) / c) ** 2.3) ** (1 / 2.3)


def on_head(x, z, off=0.0):
    """Point on the face (front, -Y) at x, z."""
    lo, hi = 0.0, 0.6
    for _ in range(30):
        y = (lo + hi) / 2
        v = Vector((x, -y, z))
        if v.length < head_r(v.normalized()):
            lo = y
        else:
            hi = y
    return Vector((x, -lo - off, z))


def shell(name, keep, off, m, parent, smooth=True, seg=128, solid=0.0):
    """Piece of the head surface pushed out by off(d) where keep(point) is true."""
    import bmesh
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=1)
    for v in bm.verts:
        d = v.co.normalized()
        v.co = d * (head_r(d) + off(d))
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if not keep(f.calc_center_median())], context="FACES")
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = link(name, me, m, parent, smooth)
    if solid:
        s = o.modifiers.new("s", "SOLIDIFY")
        s.thickness, s.offset = solid, -1
    return o


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(4)
    M = dict(
        skin=mat("skin", (226, 156, 114), 0.55), beard=mat("beard", (112, 64, 42), 0.9),
        hair=mat("hair", (34, 27, 28), 0.5), dark=mat("dark", (20, 16, 18), 0.35),
        jacket=mat("jacket", (240, 158, 34), 0.5), tee=mat("tee", (30, 32, 54), 0.85),
        cloud=mat("cloud", (52, 146, 226), 0.55), wood=mat("wood", (178, 112, 66), 0.45),
        mouth=mat("mouth", (48, 14, 16), 0.5), tongue=mat("tongue", (206, 84, 84), 0.5),
        white=mat("white", (240, 236, 228), 0.4), metal=mat("metal", (30, 28, 32), 0.4, metal=0.5),
        chair=mat("chair", (44, 50, 82), 0.8), wall=mat("wall", (34, 25, 50), 0.9),
        phone=mat("phone", (70, 84, 120), 0.3, metal=0.6), leaf=mat("leaf", (40, 96, 62), 0.6),
        floor=mat("floor", (92, 56, 46), 0.6),
    )

    # ---- Fahad
    F = R["fahad"] = empty("fahad", (0, 0.55, -0.35))
    T = R["torso"] = empty("torso", (0, 0, 0), F)
    for i, (z, w, d, h) in enumerate([(0.05, .47, .33, .17), (.25, .49, .345, .17), (.45, .50, .345, .17), (.64, .47, .31, .15), (.77, .36, .24, .12)]):
        ball(f"puff{i}", (0, 0, z), (w, d, h), M["jacket"], T, power=0.86)
    ball("tee", (0, -0.12, 0.42), (.15, .265, .52), M["tee"], T, power=0.85)
    for s in (-1, 1):  # collar flaps and open zip edge
        tube(f"zip{s}", [(s * .10, -.30, .80), (s * .155, -.365, .60), (s * .165, -.375, .35), (s * .17, -.36, -.05)], .028, M["jacket"], T)
        box(f"collar{s}", (s * .175, -.15, .905), (.05, .27, .20), M["jacket"], T, .022, (0, s * .28, s * .55))
    box("collarB", (0, .125, .92), (.34, .05, .20), M["jacket"], T, .022, (-.2, 0, 0))
    ball("neck", (0, -.01, .92), (.135, .135, .2), M["skin"], T)
    for s, nm in ((-1, "R"), (1, "L")):
        A = R["arm" + nm] = empty("arm" + nm, (s * .46, 0, .66), T)
        sh, el, wr = Vector((0, 0, 0)), Vector((s * .15, -.06, -.36)), Vector((-s * .12, -.46, -.27))
        for k in range(8):
            t = k / 7
            p = sh.lerp(el, t * 2) if t < .5 else el.lerp(wr, t * 2 - 1)
            q = (el - sh) if t < .5 else (wr - el)
            o = ball(f"sl{nm}{k}", p, (.165 - .05 * t, .165 - .05 * t, .088), M["jacket"], A, power=0.9)
            o.rotation_euler = q.to_track_quat("Z", "Y").to_euler()
        H = R["hand" + nm] = empty("hand" + nm, wr + Vector((-s * .03, -.09, -.01)), A)
        ball("palm" + nm, (0, 0, 0), (.075, .095, .04), M["skin"], H)
        for f in range(4):
            x = (f - 1.5) * .036
            tube(f"fing{nm}{f}", [(x, -.05, .01), (x * 1.15, -.12, .025), (x * 1.2, -.165, -.02)], .021, M["skin"], H)
        tube("thumb" + nm, [(-s * .05, 0, 0), (-s * .095, -.05, 0), (-s * .09, -.10, -.015)], .022, M["skin"], H)

    H = R["head"] = empty("head", (0, -.02, 1.38), T)
    def beard(c):
        """0..1 stubble density, soft at the edges."""
        ss = lambda a, b, v: max(0, min(1, (v - a) / (b - a)))
        x = abs(c.x)
        side = max(0, 1 - ((x - .02) / .30) ** 2) if x > .02 else 1
        top = -.03 - .17 * side
        d = ss(top + .012, top - .012, c.z) * ss(.10, .05, c.y)
        tash = ss(.150, .135, x) * ss(-.150, -.165, c.z) * ss(-.222, -.210, c.z) * ss(0, -.1, c.y)
        hole = ss(.112, .098, x) * ss(-.200, -.212, c.z) * ss(-.325, -.310, c.z)
        patch = ss(.040, .028, x) * ss(-.285, -.297, c.z)
        return max(d * (1 - hole), tash, patch * d)
    skull = shell("skull", lambda c: True, lambda d: 0, M["skin"], H, seg=260)
    at = skull.data.attributes.new("beard", "FLOAT", "POINT")
    at.data.foreach_set("value", [beard(v.co) for v in skull.data.vertices])
    nt = M["skin"].node_tree
    bs = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    an, mx = nt.nodes.new("ShaderNodeAttribute"), nt.nodes.new("ShaderNodeMixRGB")
    an.attribute_name = "beard"
    mx.inputs[1].default_value = bs.inputs["Base Color"].default_value
    mx.inputs[2].default_value = next(n for n in M["beard"].node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs["Base Color"].default_value
    nt.links.new(an.outputs["Fac"], mx.inputs[0])
    nt.links.new(mx.outputs[0], bs.inputs["Base Color"])

    def hairline(c):
        front = .245 + .04 * (1 - (c.x / .36) ** 2)
        if c.y < -.12:
            return c.z > front
        if c.y < .07:
            return c.z > (.02 if abs(c.x) > .25 else front)
        return c.z > -.24
    shell("cap", hairline, lambda d: .035 + .05 * max(0, d.z) + .012 * noise.noise(d * 5), M["hair"], H, False, 34, .05)
    for k in range(7):
        u = k / 6
        x = -.27 + .50 * u
        lift = .10 * math.sin(math.pi * min(1, u + .12))
        path = [Vector((x - .02, -.27 + .10 * abs(u - .5), .27)), Vector((x + .03, -.44 + .16 * abs(u - .5), .40 + lift)),
                Vector((x + .10, -.24, .50 + lift)), Vector((x + .13, .05, .50 + lift * .6)), Vector((x * .8 + .08, .28, .33))]
        lock = tube(f"lock{k}", path, .088, M["hair"], H)
        lock.data.bevel_resolution, lock.data.resolution_u = 1, 3
        for p, r in zip(lock.data.splines[0].points, (.45, 1, 1.05, .9, .3)):
            p.radius = r
        lock.data.splines[0].use_smooth = False
    for s in (-1, 1):
        ball(f"ear{s}", (s * .372, .02, -.02), (.05, .075, .105), M["skin"], H, (0, 0, s * .3))
    ball("nose", on_head(0, -.085, .008), (.042, .055, .062), M["skin"], H)
    ring = []
    for s, nm in ((-1, "R"), (1, "L")):
        c = on_head(s * .15, .02, .055)
        tube("lens" + nm, [(c.x + .094 * math.cos(a), c.y + abs(.094 * math.cos(a) * .12) + s * .094 * math.cos(a) * .3, c.z + .094 * math.sin(a)) for a in [i * math.tau / 40 for i in range(40)]], .0095, M["dark"], H, True)
        tube("temple" + nm, [(s * .244, c.y + .034, .035), (s * .35, -.2, .045), (s * .392, 0, .03)], .009, M["dark"], H)
        e = R["eye" + nm] = ball("eye" + nm, on_head(s * .135, .0, -.004), (.027, .018, .044), M["dark"], H)
        a = R["arc" + nm] = tube("arc" + nm, [(-.042, .01, -.016), (0, -.01, .044), (.042, .01, -.016)], .011, M["dark"], H)
        a.location = on_head(s * .145, .005, .004)
        b = R["brow" + nm] = tube("brow" + nm, [(-.068, .018, -.008), (0, 0, .018), (.068, .018, -.008)], .021, M["hair"], H)
        b.location = on_head(s * .145, .155, .010)
        b.rotation_euler[2] = s * .28
    tube("bridge", [(-.058, -.445, .03), (0, -.462, .045), (.058, -.445, .03)], .009, M["dark"], H)
    mo = R["mouth"] = ball("mouth", on_head(0, -.245, .001), (.068, .016, .045), M["mouth"], H)
    ball("tongueF", (0, -.006, -.018), (.042, .013, .02), M["tongue"], mo)

    # ---- Cloudy: faceted low-poly cloud
    C = R["cloudy"] = empty("cloudy", (-.66, -.66, .0))
    C.rotation_euler[2] = -.12
    mb = bpy.data.metaballs.new("cl")
    mb.resolution = mb.render_resolution = .055
    for x, y, z, r in [(-.05, 0, .25, .37), (-.07, 0, .36, .27), (.19, 0, .20, .30), (-.27, 0, .13, .27), (.33, 0, .11, .22), (0, 0, .10, .34)]:
        e = mb.elements.new()
        e.co, e.radius = (x, y, z), r
    t = bpy.data.objects.new("cl", mb)
    bpy.context.scene.collection.objects.link(t)
    dg = bpy.context.evaluated_depsgraph_get()
    dg.update()
    me = bpy.data.meshes.new_from_object(t.evaluated_get(dg))
    bpy.data.objects.remove(t)
    cl = link("cloudbody", me, M["cloud"], C, False)
    d = cl.modifiers.new("d", "DECIMATE")
    d.ratio = 260 / max(1, len(me.polygons))
    dg.update()
    me2 = bpy.data.meshes.new_from_object(cl.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    cl.modifiers.clear()
    zmin = min(v.co.z for v in me2.vertices)
    for v in me2.vertices:
        v.co.z = max(v.co.z - zmin - .07, 0)
        v.co *= 1.15
    cl.data = me2
    me2.polygons.foreach_set("use_smooth", [False] * len(me2.polygons))

    def front(x, z):
        ok, p, *_ = cl.ray_cast(Vector((x, -3, z)), Vector((0, 1, 0)))
        return p if ok else Vector((x, -.3, z))
    FC = R["cface"] = empty("cface", (0, 0, 0), C)
    for s, nm in ((-1, "R"), (1, "L")):
        p = front(s * .078, .29)
        R["ceye" + nm] = ball("ceye" + nm, (p.x, p.y - .002, .29), (.031, .024, .088), M["dark"], FC, power=.72)
        a = R["carc" + nm] = tube("carc" + nm, [(-.045, 0, -.02), (0, -.012, .05), (.045, 0, -.02)], .012, M["dark"], FC)
        a.location = (p.x, p.y - .012, .28)
        b = R["cbrow" + nm] = tube("cbrow" + nm, [(-.036, 0, 0), (0, -.005, .006), (.036, 0, 0)], .009, M["dark"], FC)
        b.location = (p.x, front(s * .078, .455).y - .008, .455)
    p = front(0, .135)
    mo = R["cmouth"] = ball("cmouth", (0, p.y - .002, .135), (.036, .016, .032), M["mouth"], FC)
    ball("ctongue", (0, -.007, -.014), (.026, .012, .016), M["tongue"], mo)

    # ---- set
    box("desk", (.15, -.62, -.05), (3.0, 1.25, .1), M["wood"], None, .02)
    for x in (-1.2, 1.5):
        box("leg", (x, -.6, -.75), (.08, .9, 1.35), M["metal"])
    box("chair", (0, 1.02, .25), (.85, .14, 1.15), M["chair"], None, .06)
    box("floorp", (0, 0, -1.45), (12, 12, .05), M["floor"], None, 0)
    # monitor sits at the side, turned to Fahad
    mon = empty("mon", (1.12, -.45, 0), None)
    mon.rotation_euler[2] = math.radians(-128)
    box("bez", (0, 0, .52), (.95, .05, .60), M["metal"], mon, .02)
    box("stand", (0, .05, .12), (.1, .05, .26), M["metal"], mon, .01)
    box("foot", (0, .03, .012), (.36, .24, .024), M["metal"], mon, .01)
    scr = mat("scr", (26, 24, 48), .4, .6)
    box("scr", (0, -.028, .52), (.90, .004, .55), scr, mon, 0)
    cols = [mat(f"code{i}", c, .5, 2.2) for i, c in enumerate([(255, 92, 92), (255, 190, 70), (96, 224, 120), (80, 170, 255), (180, 110, 255)])]
    for r in range(13):
        x = -.40 + .05 * random.choice([0, 1, 1, 2])
        for _ in range(random.randint(1, 4)):
            w = random.uniform(.05, .17)
            box("code", (x + w / 2, -.032, .75 - r * .037), (w, .003, .018), random.choice(cols), mon, 0)
            x += w + .016
            if x > .3:
                break
    box("kb", (.12, -.42, .02), (.62, .22, .035), M["metal"], None, .01)
    for r in range(4):
        for c in range(12):
            box("key", (-.15 + c * .049, -.345 - r * .048, .045), (.042, .042, .02), M["white"], None, .006)
    ph = empty("ph", (-.05, -.86, 0))
    ph.rotation_euler[2] = .25
    box("phone", (0, 0, .19), (.17, .016, .33), M["phone"], ph, .008, (-.2, 0, 0))
    box("pst", (0, .02, .015), (.2, .16, .03), M["wood"], ph, .01)
    import bmesh
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, segments=40, radius1=.085, radius2=.09, depth=.2, cap_ends=True)
    me = bpy.data.meshes.new("mug")
    bm.to_mesh(me)
    bm.free()
    mg = link("mug", me, M["white"])
    mg.location = (.42, -.92, .1)
    tube("mugh", [(.50, -.92, .15), (.58, -.92, .14), (.58, -.92, .06), (.50, -.92, .05)], .014, M["white"])
    # room
    for x in (-3.6, 3.6):
        box("side", (x, 0, 1.3), (.1, 7, 5.6), M["wall"], None, 0)
    box("frontwall", (0, -4.6, 1.3), (7.3, .1, 5.6), M["wall"], None, 0)
    for x in (-2.7, -1.35, 0, 1.35, 2.7):
        box("mv", (x, 2.6, 1.6), (.09, .09, 5), M["metal"], None, 0)
    for z in (-.1, 1.15, 2.5):
        box("mh", (0, 2.6, z), (7.2, .09, .09), M["metal"], None, 0)
    sky = bpy.data.materials.new("sky")
    sky.use_nodes = True
    nt = sky.node_tree
    nt.nodes.clear()
    out, em, ramp, tc, sep = (nt.nodes.new(n) for n in ("ShaderNodeOutputMaterial", "ShaderNodeEmission", "ShaderNodeValToRGB", "ShaderNodeTexCoord", "ShaderNodeSeparateXYZ"))
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    nt.links.new(sep.outputs["Z"], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], em.inputs[0])
    nt.links.new(em.outputs[0], out.inputs[0])
    em.inputs[1].default_value = 1.0
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = .28, (.95, .30, .14, 1)
    el[1].position, el[1].color = .80, (.022, .012, .13, 1)
    e = el.new(.42); e.color = (.42, .07, .25, 1)
    e = el.new(.58); e.color = (.10, .025, .26, 1)
    box("skyp", (0, 9, 2), (26, .1, 12), sky, None, 0)
    bld, win = mat("bld", (52, 26, 86), 1, .35), mat("win", (255, 178, 112), 1, 3)
    for i in range(16):
        x, h = -9 + i * 1.2, random.uniform(1.6, 5.2)
        box("b", (x, 7.8, -2 + h / 2), (1.05, .5, h), bld, None, 0)
        for _ in range(7):
            ball("w", (x + random.uniform(-.4, .4), 7.5, -2 + random.uniform(.4, 1) * h), (.05, .02, .07), win, None, seg=8)
    tube("stem", [(-1.5, .6, -.1), (-1.5, .7, .5), (-1.6, .7, .9)], .02, M["leaf"])
    for i in range(9):
        a = i * 2.4
        ball("leaf", (-1.65 + .3 * math.cos(a), .9 + .3 * math.sin(a), .3 + i * .1), (.24, .08, .015), M["leaf"], None, (0, -.6, a), seg=16)

    # lights: warm lamp key, purple window rim, soft fill
    def area(name, loc, target, size, power, col):
        l = bpy.data.lights.new(name, "AREA")
        l.size, l.energy, l.color = size, power, col
        o = bpy.data.objects.new(name, l)
        bpy.context.scene.collection.objects.link(o)
        o.location = loc
        o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        return o
    area("key", (2.0, -2.2, 2.4), (0, .2, .6), .9, 95, (1, .76, .52))
    area("fill", (-2.6, -2.4, 1.5), (0, .3, .5), 2.4, 38, (.62, .58, 1))
    area("rim", (-1.3, 2.3, 2.3), (0, .4, .9), 1.2, 110, (.78, .36, 1))
    area("rim2", (1.8, 2.3, 1.8), (0, .4, .9), 1.0, 60, (1, .46, .36))
    w = bpy.data.worlds.new("w")
    bpy.context.scene.world = w
    w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs[0].default_value, bg.inputs[1].default_value = (.12, .07, .25, 1), .5
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    bpy.context.scene.collection.objects.link(cam)
    bpy.context.scene.camera = cam
    sc = bpy.context.scene
    for eng in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
        try:
            sc.render.engine = eng
            break
        except TypeError:
            pass
    sc.eevee.taa_render_samples = 16
    sc.render.resolution_x, sc.render.resolution_y, sc.render.fps = 1080, 1920, 30
    try:
        sc.view_settings.view_transform = "AgX"
        sc.view_settings.look = "AgX - Medium High Contrast"
    except TypeError:
        pass
    sc.view_settings.exposure = .35
    return R


def aim(loc, target, lens=50, roll=0.0, fstop=2.2):
    cam = bpy.context.scene.camera
    loc, target = Vector(loc), Vector(target)
    cam.matrix_world = Matrix.Translation(loc) @ (target - loc).to_track_quat("-Z", "Y").to_matrix().to_4x4() @ Matrix.Rotation(roll, 4, "Z")
    cam.data.lens = lens
    cam.data.dof.use_dof = True
    cam.data.dof.focus_distance = (target - loc).length
    cam.data.dof.aperture_fstop = fstop


# expression: browLift, browTilt (+ = angry), eyeScale, mouth (w, h), laugh
EXPR = {
    "neutral": (0, 0, 1, 1, .15, 0), "happy": (.015, -.1, .95, 1.25, .5, 0), "excited": (.035, -.12, 1.15, 1.25, .9, 0),
    "surprise": (.05, -.1, 1.2, .7, 1.1, 0), "mindblown": (.065, -.15, 1.3, .8, 1.4, 0), "think": (.01, .12, .85, .6, .15, 0),
    "question": (.03, -.15, 1.05, .7, .3, 0), "idea": (.04, -.1, 1.15, 1.1, .6, 0), "serious": (-.02, .25, .85, .9, .12, 0),
    "proud": (.02, -.05, .85, 1.3, .3, 0), "laugh": (.03, -.15, 1, 1.4, 1.2, 1), "determined": (-.025, .32, .8, 1, .15, 0),
}


def face(who, expr, talk=0.0, blink=0.0, look=(0, 0)):
    """talk 0..1 opens the mouth, blink 0..1 closes the eyes."""
    lift, tilt, es, mw, mh, laugh = EXPR[expr]
    p = "c" if who == "cloudy" else ""
    k = .55 if p else 1.0
    for s, nm in ((-1, "R"), (1, "L")):
        e, a, b = R[p + "eye" + nm], R[p + "arc" + nm], R[p + "brow" + nm]
        for o in (e, b):
            if "home" not in o:
                o["home"] = list(o.location)
        e.hide_render, a.hide_render = bool(laugh), not laugh
        for ch in e.children:
            ch.hide_render = bool(laugh)
        e.scale = (es ** .5, 1, es * max(.08, 1 - blink))
        e.location = Vector(e["home"]) + Vector((look[0] * .016 * k, 0, look[1] * .016 * k))
        b.location = Vector(b["home"]) + Vector((0, 0, lift * k + talk * .008))
        b.rotation_euler[1] = s * tilt * -1
    R[p + "mouth"].scale = (mw * (1 - .15 * talk), 1, max(.12, min(1.5, mh * .35 + talk * .95)))
