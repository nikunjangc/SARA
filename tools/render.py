"""Renders the site's 3D artwork with Blender (Cycles).

  pip install bpy pillow
  python tools/render.py bottles OUT_DIR [id ...]
  python tools/render.py hero|hero-tall OUT_DIR

Bottles are generic shapes with Dhaka-weave labels. They are deliberately not
copies of any brand's packaging.
"""
import bpy, math, random, sys, os
from mathutils import Vector
from PIL import Image, ImageDraw

GREEN = "#0F5F4A"

def lin(h):
    h = h.lstrip("#"); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)

def reset(w, h, samples, transparent):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"; s.cycles.device = "CPU"
    s.cycles.samples = samples; s.cycles.use_denoising = True
    s.cycles.max_bounces = 16; s.cycles.transmission_bounces = 16; s.cycles.transparent_max_bounces = 16
    s.cycles.caustics_reflective = False; s.cycles.caustics_refractive = False
    s.cycles.sample_clamp_indirect = 6
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.film_transparent = transparent; s.cycles.film_transparent_glass = transparent
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA" if transparent else "RGB"
    s.view_settings.view_transform = "Standard"
    s.world = bpy.data.worlds.new("w"); s.world.use_nodes = True
    return s

def world(color, strength):
    bg = bpy.context.scene.world.node_tree.nodes.get("Background")
    bg.inputs[0].default_value = color; bg.inputs[1].default_value = strength

def mat(name, color, rough=.4, metal=0, trans=0, ior=1.45, coat=0, sheen=0, image=None, emit=0, bump=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes["Principled BSDF"]; i = b.inputs
    i["Base Color"].default_value = lin(color) if isinstance(color, str) else color
    i["Roughness"].default_value = rough; i["Metallic"].default_value = metal
    i["Transmission Weight"].default_value = trans; i["IOR"].default_value = ior
    i["Coat Weight"].default_value = coat; i["Sheen Weight"].default_value = sheen
    if emit: i["Emission Color"].default_value = i["Base Color"].default_value; i["Emission Strength"].default_value = emit
    if image:
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(image)
        nt.links.new(t.outputs[0], i["Base Color"])
    if bump:
        n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = bump[0]; n.inputs["Detail"].default_value = 4
        bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump[1]; bp.inputs["Distance"].default_value = .05
        nt.links.new(n.outputs[0], bp.inputs["Height"]); nt.links.new(bp.outputs[0], i["Normal"])
    return m

def smooth_profile(pts, step=6):
    """Catmull-Rom through (r, z, sharp?) points."""
    out = []
    for k in range(len(pts) - 1):
        p1, p2 = pts[k], pts[k + 1]
        p0 = pts[k - 1] if k and len(p1) < 3 else p1
        p3 = pts[k + 2] if k + 2 < len(pts) and len(p2) < 3 else p2
        for j in range(step):
            t = j / step
            f = lambda a: .5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t ** 3)
            out.append((max(f(0), 0), f(1)))
    out.append(pts[-1][:2]); return out

def lathe(name, prof, m, seg=96, square=0, uv=False):
    """square>0 pushes the section towards a rounded square."""
    v, f = [], []
    def rad(a):
        if not square: return 1
        n = 2 + square * 6
        return (abs(math.cos(a)) ** n + abs(math.sin(a)) ** n) ** (-1 / n)
    for r, z in prof:
        for s in range(seg):
            a = 2 * math.pi * s / seg; k = r * rad(a)
            v.append((k * math.cos(a), k * math.sin(a), z))
    for i in range(len(prof) - 1):
        for s in range(seg):
            n = (s + 1) % seg
            f.append((i * seg + s, i * seg + n, (i + 1) * seg + n, (i + 1) * seg + s))
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f)
    if uv:
        z0, z1 = prof[0][1], prof[-1][1]; u = me.uv_layers.new()
        for p in me.polygons:
            s = p.index % seg; i = p.index // seg
            for li, (ds, di) in zip(p.loop_indices, ((0, 0), (1, 0), (1, 1), (0, 1))):
                u.data[li].uv = ((s + ds) / seg + .125, (prof[i + di][1] - z0) / (z1 - z0))
    me.validate(); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    o = bpy.data.objects.new(name, me); o.data.materials.append(m)
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT"); o.select_set(False)
    return o

def area(loc, target, size, power, color="#FFFFFF", size_y=None):
    l = bpy.data.lights.new("a", "AREA"); l.energy = power; l.color = lin(color)[:3]
    l.size = size
    if size_y: l.shape = "RECTANGLE"; l.size_y = size_y
    o = bpy.data.objects.new("a", l); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(o); return o

def camera(loc, target, lens=85, ortho=None, shift=(0, 0)):
    c = bpy.data.cameras.new("c"); c.lens = lens; c.shift_x, c.shift_y = shift
    if ortho: c.type = "ORTHO"; c.ortho_scale = ortho
    o = bpy.data.objects.new("c", c); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(o); bpy.context.scene.camera = o; return o

# ---------------------------------------------------------------- labels
def dhaka(path, ground, a, b, c, seed, w=1536, h=640):
    ground, a, b, c = (tuple(int(q[i:i+2], 16) for i in (1, 3, 5)) for q in (ground, a, b, c))
    """A woven label: mirrored stepped motifs like Dhaka topi cloth."""
    rnd = random.Random(seed); px = 16
    im = Image.new("RGB", (w // px, h // px), ground); W, H = im.size; p = im.load()
    rep = 24
    def diamond(cx, cy, r, cols):
        for y in range(H):
            for x in range(W):
                dx = min(abs(x - cx), W - abs(x - cx)); d = dx + abs(y - cy)
                if d <= r: p[x, y] = cols[(r - d) // 2 % len(cols)]
    for x in range(W):                                   # borders
        for y in (0, H - 1): p[x, y] = a
        for y in (1, H - 2): p[x, y] = b if x % 2 else a
        t = abs(x % 8 - 4)
        for y in range(3, 3 + t + 1): p[x, y] = c
        for y in range(H - 4 - t, H - 3): p[x, y] = c
    for k in range(W // rep):                            # main motifs
        cx = k * rep + rep // 2
        diamond(cx, H // 2, 11, [a, ground, b, a, c, ground] if seed % 2 else [b, a, ground, c, a, b])
        x0 = k * rep
        diamond(x0, H // 2, 3, [c, b])
        for dy in (-8, 8): diamond(x0, H // 2 + dy, 2, [a, c])
    im = im.resize((w, h), Image.NEAREST); d = ImageDraw.Draw(im, "RGBA")
    for y in range(0, h, 4): d.line((0, y, w, y), fill=(0, 0, 0, 16))
    for x in range(0, w, 4): d.line((x, 0, x, h), fill=(255, 255, 255, 14))
    im.save(path)

# ---------------------------------------------------------------- bottles
R = lambda *p: list(p)
SHAPES = {
  "beer":   dict(body=R((0,.06),(.30,.0),(.36,.05,1),(.37,.12),(.37,1.62),(.355,1.76),(.25,2.02),(.165,2.24),(.14,2.55),(.14,2.68,1),(.165,2.70),(.165,2.78),(.14,2.80,1)), label=(.42,1.36), neck=(2.1,2.42), fill=2.25, top="crown", h=2.88),
  "whisky": dict(body=R((0,.12),(.36,.0),(.43,.05,1),(.44,.12),(.45,1.55),(.42,1.72),(.25,1.84),(.15,1.93),(.14,2.05),(.14,2.25,1),(.17,2.27),(.17,2.32,1)), label=(.35,1.25), fill=1.62, top="cork", h=2.72, square=.55),
  "rum":    dict(body=R((0,.12),(.40,.0),(.47,.06,1),(.48,.14),(.48,1.18),(.45,1.42),(.30,1.66),(.17,1.84),(.145,2.0),(.14,2.3,1),(.17,2.32),(.17,2.38,1)), label=(.30,1.05), fill=1.5, top="screw", h=2.72),
  "vodka":  dict(body=R((0,.14),(.34,.0),(.385,.05,1),(.39,.12),(.39,1.92),(.375,2.02),(.28,2.12),(.17,2.2),(.15,2.3),(.15,2.48,1)), label=(.55,1.45), fill=1.95, top="screw", h=2.86),
  "wine":   dict(body=R((0,.2),(.30,.0),(.365,.04,1),(.37,.12),(.37,1.72),(.35,1.9),(.22,2.12),(.15,2.28),(.14,2.5),(.14,2.86,1),(.16,2.88),(.16,2.95,1)), label=(.5,1.3), fill=2.2, top="foil", h=3.02),
}
C = dict(marigold="#F7A80D", pink="#D81E5B", green="#0B4A3A", white="#F5F3EC", ink="#23101F", sky="#2B7FC3", brick="#B3331E", plum="#5A1846", leaf="#3E9B4F", lemon="#FFD84A")
# id: shape, glass, liquid, cap, label (ground, a, b, c), seed
BOTTLES = {
  "barahsinghe": ("beer", "#B8651C", "#C8701A", "marigold", ("ink","marigold","white","pink"), 1),
  "tuborg":      ("beer", "#4FB06C", "#6FBF5A", "marigold", ("leaf","lemon","white","green"), 2),
  "gorkha":      ("beer", "#B8651C", "#C8701A", "brick", ("brick","marigold","white","ink"), 3),
  "nepal-ice":   ("beer", "#B8651C", "#C8701A", "sky", ("sky","white","lemon","ink"), 4),
  "arna":        ("beer", "#B8651C", "#C8701A", "leaf", ("white","leaf","marigold","brick"), 5),
  "mustang":     ("beer", "#B8651C", "#C8701A", "ink", ("plum","pink","lemon","white"), 6),
  "carlsberg":   ("beer", "#4FB06C", "#6FBF5A", "white", ("green","white","leaf","lemon"), 7),
  "old-durbar":  ("whisky", "#FFFFFF", "#D9780F", "ink", ("ink","marigold","brick","white"), 8),
  "black-chimney": ("whisky", "#FFFFFF", "#A8480C", "plum", ("brick","ink","lemon","white"), 9),
  "khukri-xxx":  ("rum", "#FFFFFF", "#6A2408", "marigold", ("marigold","brick","ink","white"), 10),
  "khukri-spiced": ("rum", "#FFFFFF", "#A8430F", "pink", ("pink","lemon","white","plum"), 11),
  "8848":        ("vodka", "#FFFFFF", None, "sky", ("white","sky","pink","ink"), 12),
  "ruslan":      ("vodka", "#FFFFFF", None, "brick", ("sky","white","brick","lemon"), 13),
  "big-master":  ("wine", "#5C8A44", "#7A1030", "pink", ("white","plum","pink","marigold"), 14),
}

def bottle(bid, tmp, at=(0, 0, 0)):
    shape, glass, liquid, cap, lab, seed = BOTTLES[bid]; S = SHAPES[shape]
    sq = S.get("square", 0); before = set(bpy.data.objects)
    outer = smooth_profile(S["body"]); top = outer[-1][1]
    t = .035
    inner = [(max(r - t, .0), max(z, .14) if r < .32 and z < .3 else z + (t if z < .3 else 0)) for r, z in outer]
    inner = [(r, z) for r, z in inner if z >= .1]
    lathe("glass", outer + inner[::-1] + [(0, inner[0][1])], mat("glass", glass, .02, trans=1, ior=1.5), square=sq)
    lq = [(r + .004, z) for r, z in inner if z <= S["fill"]]
    lathe("liquid", [(0, lq[0][1])] + lq + [(0, lq[-1][1])], mat("liq", liquid or "#FFFFFF", .05, trans=0 if liquid else 1, ior=1.33, emit=.42 if liquid else 0), square=sq)
    png = os.path.join(tmp, f"label-{bid}.png"); dhaka(png, *[C[x] for x in lab], seed)
    lm = mat("label", "#FFFFFF", .55, image=png, coat=.15)
    def rat(z): return min(outer, key=lambda p: abs(p[1] - z) if p[0] > .1 else 9)[0]
    z0, z1 = S["label"]
    lathe("label", [(rat(z) + .006, z) for z in [z0 + (z1 - z0) * k / 12 for k in range(13)]], lm, square=sq, uv=True, seg=192)
    if "neck" in S:
        a, b = S["neck"]
        nk = [(r + .005, z) for r, z in outer if a <= z <= b]
        lathe("neck", nk, mat("neckl", C[lab[1]], .5, coat=.15))
    cm = mat("cap", C[cap], .28, metal=.75, coat=.5)
    if S["top"] == "crown":
        o = lathe("crown", smooth_profile([(0, top+.075), (.13, top+.07), (.175, top+.035), (.19, top-.06, 1), (.17, top-.06, 1)]), cm, seg=126)
        for v in o.data.vertices:
            if v.co.z < top + .02:
                k = 1 + .045 * math.cos(21 * math.atan2(v.co.y, v.co.x)); v.co.x *= k; v.co.y *= k
    elif S["top"] == "cork":
        lathe("ring", [(.0, top), (.18, top), (.18, top+.05), (0, top+.05)], mat("gold", C["marigold"], .25, metal=1))
        lathe("stop", smooth_profile([(0, top+.05), (.2, top+.05, 1), (.215, top+.08), (.215, top+.32), (.19, top+.36, 1), (0, top+.36, 1)]), mat("wood", C[cap], .35, coat=.6), square=.3)
    elif S["top"] == "screw":
        o = lathe("screw", smooth_profile([(.175, top-.12, 1), (.18, top-.1), (.18, top+.26), (.16, top+.29, 1), (0, top+.29, 1)]), cm, seg=160)
        for v in o.data.vertices:
            if top - .05 < v.co.z < top + .24:
                k = 1 + .012 * math.cos(40 * math.atan2(v.co.y, v.co.x)); v.co.x *= k; v.co.y *= k
    else:
        lathe("foil", [(r + .008, z) for r, z in outer if z > 2.35] + [(.15, top+.02), (0, top+.025)], cm)
    grp = bpy.data.objects.new(bid, None); bpy.context.collection.objects.link(grp)
    for o in set(bpy.data.objects) - before - {grp}: o.parent = grp
    grp.location = at; grp.rotation_euler.z = math.radians(-90)
    return grp

def render_bottles(out, ids):
    for bid in ids or BOTTLES:
        s = reset(420, 1200, 56, True); world((1, 1, 1, 1), .75)
        bottle(bid, out)
        area((-2.6, -2.2, 2.2), (0, 0, 1.4), .7, 130, size_y=4)
        area((2.8, -1.4, 1.8), (0, 0, 1.4), .5, 90, size_y=4)
        area((0, 3, 2.5), (0, 0, 1.3), 2.5, 120, size_y=3)
        camera((0, -14, 1.75), (0, 0, 1.52), ortho=3.12)
        s.render.filepath = os.path.join(out, bid + ".png"); bpy.ops.render.render(write_still=True)

# ---------------------------------------------------------------- hero
def tube(name, pts, radii, m, res=24):
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = 1; cu.bevel_resolution = 10
    cu.resolution_u = res; cu.use_fill_caps = True
    sp = cu.splines.new("BEZIER"); sp.bezier_points.add(len(pts) - 1)
    for b, p, r in zip(sp.bezier_points, pts, radii):
        b.co = p; b.radius = r; b.handle_left_type = b.handle_right_type = "AUTO"
    o = bpy.data.objects.new(name, cu); cu.materials.append(m); bpy.context.collection.objects.link(o); return o

def marigold_mesh(m, seed):
    rnd = random.Random(seed); v, f = [], []
    for ring in range(15):
        t = ring / 14; n = int(30 - 20 * t); tilt = math.radians(-14 + 100 * t); L = .36 - .16 * t; z = .10 + .17 * t; r0 = .12 * (1 - t) + .01
        for k in range(n):
            a = 2 * math.pi * (k + rnd.random() * .7) / n; ti = tilt + rnd.uniform(-.14, .14); l = L * rnd.uniform(.85, 1.1); wd = .085 * rnd.uniform(.9, 1.2)
            base = len(v); nu, nv = 5, 5
            for i in range(nu):
                s = i / (nu - 1); w = wd * (.45 + .75 * s) * (1 if s < .9 else 1.05)
                for j in range(nv):
                    q = j / (nv - 1) * 2 - 1
                    ruf = .026 * s * s * math.sin(q * 8 + k); e = ti + s * .75
                    rr = r0 + l * s * math.cos(e); zz = z + l * s * math.sin(e) + ruf + .02 * q * q
                    x, y = rr, q * w
                    v.append((x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a), zz))
            for i in range(nu - 1):
                for j in range(nv - 1):
                    b = base + i * nv + j; f.append((b, b + 1, b + nv + 1, b + nv))
    me = bpy.data.meshes.new("marigold"); me.from_pydata(v, [], f); me.materials.append(m)
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); return me

def render_hero(out, tall):
    s = reset(1200 if tall else 2400, 1500 if tall else 1350, 80, False)
    world(lin("#4FA98C"), .55)
    gm = mat("ground", GREEN, .75)
    bpy.ops.mesh.primitive_plane_add(size=80); bpy.context.object.data.materials.append(gm)
    prof = [(-3 + 0, 0)]                                       # curved backdrop
    v = [(x, y, z) for y, z in [(5, 0)] + [(5 + 4 * math.sin(a), 4 - 4 * math.cos(a)) for a in [math.pi / 2 * k / 24 for k in range(1, 25)]] + [(9, 40)] for x in (-60, 60)]
    me = bpy.data.meshes.new("cyc"); me.from_pydata(v, [], [(2*i, 2*i+1, 2*i+3, 2*i+2) for i in range(len(v)//2-1)])
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); me.materials.append(gm)
    bpy.context.collection.objects.link(bpy.data.objects.new("cyc", me))

    brass = mat("brass", "#E8A93A", .2, metal=1, bump=(5, .10))
    P = bpy.data.objects.new("anti", None); bpy.context.collection.objects.link(P)
    parts = [
      lathe("belly", smooth_profile([(0,0),(.42,0),(.46,.04,1),(.36,.12),(.33,.2),(.62,.38),(.86,.72),(.84,1.05),(.6,1.36),(.32,1.56),(.235,1.72,1),(.29,1.75),(.29,1.8),(.235,1.83,1),(.22,2.05),(.25,2.32),(.36,2.52),(.50,2.62),(.52,2.65,1),(.48,2.65,1),(.33,2.5),(.2,2.3),(.0,2.2)], 8), brass, 128),
      lathe("ringA", smooth_profile([(.86,.80),(.905,.83),(.905,.88),(.86,.91)]), brass, 128),
      tube("spout", [(.62,0,.72),(1.12,0,.92),(1.38,0,1.5),(1.62,0,2.12),(2.02,0,2.32)], [.2,.15,.10,.075,.085], brass),
      tube("handle", [(-.30,0,2.36),(-.78,0,2.42),(-1.14,0,1.9),(-1.12,0,1.2),(-.80,0,.86)], [.05,.065,.07,.065,.05], brass),
    ]
    for k in range(40):
        a = 2 * math.pi * k / 40
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.034, location=(.735*math.cos(a), .735*math.sin(a), 1.2), segments=16, ring_count=10)
        o = bpy.context.object; o.data.materials.append(brass); parts.append(o)
        for p in o.data.polygons: p.use_smooth = True
    for o in parts: o.parent = P
    tilt = math.radians(36); P.rotation_euler = (0, tilt, math.pi)           # pours to the left
    P.location = (3.75, 0, 3.05); bpy.context.view_layer.update()
    lip = P.matrix_world @ Vector((2.06, 0, 2.33))
    cup = Vector((lip.x - .62, 0, 0)); surf = .30
    water = mat("water", "#FFFFFF", 0, trans=1, ior=1.33)
    flow = mat("flow", "#FFFDF4", .02, trans=.86, ior=1.33, coat=1)
    pts, rad = [], []
    for k in range(15):
        t = k / 14; drop = lip.z - surf
        pts.append((lip.x + .05 - .67 * t, 0, lip.z + .02 - drop * (.12 * t + .88 * t * t))); rad.append(.066 - .032 * t ** .5 + .004 * math.sin(k * 2.1))
    tube("stream", pts, rad, flow)
    clay = mat("clay", "#B8492A", .8, bump=(30, .25))
    o = lathe("pala", smooth_profile([(0,.0),(.24,0),(.27,.03,1),(.40,.16),(.52,.36),(.55,.40,1),(.51,.40,1),(.37,.19),(.22,.09),(0,.07)]), clay); o.location = cup
    o = lathe("raksi", smooth_profile([(0,.08),(.22,.10),(.36,.19),(.458,surf,1),(.12,surf),(.075,surf+.022),(.04,surf-.01),(0,surf)]), water); o.location = cup
    rnd = random.Random(4)
    for k in range(9):
        a = rnd.uniform(0, 6.28); q = rnd.uniform(.08, .3)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=rnd.uniform(.010, .024), location=cup + Vector((q*math.cos(a), q*math.sin(a), surf + rnd.uniform(.06, .3))), segments=16, ring_count=10)
        bpy.context.object.data.materials.append(water)
    petals = [mat("m1", "#FF9A00", .6, sheen=.4), mat("m2", "#F26A00", .6, sheen=.4), mat("m3", "#FFC21A", .6, sheen=.4)]
    meshes = [marigold_mesh(m, i) for i, m in enumerate(petals)]
    c = cup.x
    spots = [(c+1.0,.5,1.25),(c+1.75,.15,1.05),(c+1.45,-.75,.8),(c+2.5,.6,1.3),(c+2.5,-.5,.95),(c+3.4,.05,1.1),(c-1.05,.75,.95),(c+3.4,-.95,.75),(c+4.3,.6,1.2),(c+4.4,-.5,.9),(c+.95,-1.25,.55)]
    for i, (x, y, k) in enumerate(spots):
        o = bpy.data.objects.new("mg", meshes[i % 3]); o.location = (x, y, -.07 * k); o.scale = (k*1.15,)*3
        o.rotation_euler = (rnd.uniform(-.25,.25), rnd.uniform(-.25,.25), rnd.uniform(0, 6)); bpy.context.collection.objects.link(o)
    pm = bpy.data.meshes.new("petal")                                    # loose petals
    pm.from_pydata([((i/4-.5)*.24, (j/4-.5)*.17*(.5+.5*i/4), .05*(i/4-.5)**2*4+.03*(j/4-.5)**2*4) for i in range(5) for j in range(5)], [], [(i*5+j, i*5+j+1, i*5+j+6, i*5+j+5) for i in range(4) for j in range(4)])
    pm.polygons.foreach_set("use_smooth", [True]*16); pm.materials.append(petals[0])
    for k in range(16):
        o = bpy.data.objects.new("pt", pm); o.location = (c + rnd.uniform(-1.8, 3.8), rnd.uniform(-1.9, -.5), .02); o.rotation_euler = (rnd.uniform(-.3,.3), rnd.uniform(-.3,.3), rnd.uniform(0,6)); bpy.context.collection.objects.link(o)

    area((-3, -5, 8), (2.5, 0, 2), 3, 1200, "#FFF1D8")
    area((8, -3, 5), (3, 0, 2.5), 2, 650, "#FFE0B0", size_y=5)
    area((-7, -4, 4), (3, 0, 3), 2.5, 500, "#FFF6E4", size_y=6)
    area((4, 4, 8), (3, 0, 2.5), 3, 620, "#DFFFF0")
    if tall: camera((c+1.5, -17, 3.4), (c+1.5, 0, 2.75), lens=70)
    else:    camera((-1.2, -17, 3.6), (-1.2, 0, 2.75), lens=52)
    s.render.filepath = os.path.join(out, "hero-tall.png" if tall else "hero.png"); bpy.ops.render.render(write_still=True)

if __name__ == "__main__":
    what, out, *ids = sys.argv[1:]; os.makedirs(out, exist_ok=True); out = os.path.abspath(out)
    if os.environ.get("FAST"):
        _r = reset
        def reset(w, h, n, t): s = _r(w, h, 24, t); s.render.resolution_percentage = 40; return s
    render_bottles(out, ids) if what == "bottles" else render_hero(out, what == "hero-tall")
