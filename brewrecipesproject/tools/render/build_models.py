"""
نماذج قَطرة ثلاثية الأبعاد — مصدر واحد لصور البطاقات (Cycles) وللمشهد التفاعلي (GLB).

  uv venv -p 3.13 .venv && uv pip install -p .venv/bin/python bpy pillow
  .venv/bin/python build_models.py --out OUT [--only v60,chemex] [--samples 160] [--width 1100] [--glb] [--no-render]

1 unit = 10 cm, z up. The outputs are committed under public/images/brewers and public/models.
"""
import argparse, math, os, sys
import bpy
from mathutils import Vector

ap = argparse.ArgumentParser()
ap.add_argument('--out', required=True)
ap.add_argument('--only', default='')
ap.add_argument('--samples', type=int, default=160)
ap.add_argument('--width', type=int, default=1100)
ap.add_argument('--glb', action='store_true')
ap.add_argument('--no-render', action='store_true')
A = ap.parse_args()
SEG = 128
LITE = False  # GLB geometry budget

# ── materials ─────────────────────────────────────────────
def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in c) + (1,)

def mat(name, color, rough=.4, metal=0., trans=0., ior=1.45, coat=0., sss=0., bump=0., bump_scale=30., spec=.5):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = srgb(color)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Transmission Weight'].default_value = trans
    b.inputs['IOR'].default_value = ior
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = .06
    b.inputs['Subsurface Weight'].default_value = sss
    b.inputs['Subsurface Radius'].default_value = (.1, .06, .04)
    b.inputs['Specular IOR Level'].default_value = spec
    if bump:
        n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = bump_scale; n.inputs['Detail'].default_value = 6
        k = nt.nodes.new('ShaderNodeBump'); k.inputs['Strength'].default_value = bump; k.inputs['Distance'].default_value = .02
        nt.links.new(n.outputs['Fac'], k.inputs['Height']); nt.links.new(k.outputs['Normal'], b.inputs['Normal'])
    return m

def mottled(name, dark, light, scale, lo, hi, rough=.35, bump=.5):
    m = mat(name, dark, rough=rough, bump=bump, bump_scale=scale)
    nt = m.node_tree; n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale * .6; n.inputs['Detail'].default_value = 8
    r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = lo; r.color_ramp.elements[1].position = hi
    r.color_ramp.elements[0].color = srgb(dark); r.color_ramp.elements[1].color = srgb(light)
    nt.links.new(n.outputs['Fac'], r.inputs['Fac']); nt.links.new(r.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])
    return m

def wood(name, dark, light):
    m = mat(name, dark, rough=.42, coat=.25); nt = m.node_tree
    c = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.2, 1.2, 9)
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 3; n.inputs['Detail'].default_value = 9; n.inputs['Distortion'].default_value = 1.2
    r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .68
    r.color_ramp.elements[0].color = srgb(dark); r.color_ramp.elements[1].color = srgb(light)
    nt.links.new(c.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], n.inputs['Vector'])
    nt.links.new(n.outputs['Fac'], r.inputs['Fac']); nt.links.new(r.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])
    return m

def liquid(name, core, rim):
    """Opaque body, dark in the middle and amber at grazing angles: reads as backlit filter coffee
    and keeps a solid alpha when the PNG is composited over a coloured card."""
    m = mat(name, core, rough=.08, spec=.12); nt = m.node_tree; b = nt.nodes['Principled BSDF']
    lw = nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = .42
    r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = srgb(core); r.color_ramp.elements[1].color = srgb(rim)
    r.color_ramp.elements[0].position = .12; r.color_ramp.elements[1].position = .95
    nt.links.new(lw.outputs['Facing'], r.inputs['Fac']); nt.links.new(r.outputs[0], b.inputs['Base Color'])
    nt.links.new(r.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = .30
    return m

def clear(name, tint, base, edge, rough=0.):
    """Thin glass as transparent + fresnel gloss. No refraction, but the PNG keeps a true alpha,
    so whatever colour the card has shows through the glass."""
    m = mat(name, tint, rough=rough); nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Coat Weight'].default_value = 1
    lw = nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = .30
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = base; mr.inputs['To Max'].default_value = edge
    g = nt.nodes.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = max(rough, .02); t = nt.nodes.new('ShaderNodeBsdfTransparent')
    fr = nt.nodes.new('ShaderNodeFresnel'); fr.inputs['IOR'].default_value = 1.5
    a = nt.nodes.new('ShaderNodeMixShader'); c = nt.nodes.new('ShaderNodeMixShader')
    pw = nt.nodes.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 2.2
    nt.links.new(lw.outputs['Facing'], pw.inputs[0]); nt.links.new(pw.outputs[0], mr.inputs['Value']); nt.links.new(mr.outputs[0], a.inputs[0])
    nt.links.new(t.outputs[0], a.inputs[1]); nt.links.new(b.outputs[0], a.inputs[2])
    nt.links.new(fr.outputs[0], c.inputs[0]); nt.links.new(a.outputs[0], c.inputs[1]); nt.links.new(g.outputs[0], c.inputs[2])
    # exit faces: fully clear, otherwise the fresnel node reports total internal reflection there
    ge = nt.nodes.new('ShaderNodeNewGeometry'); d = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(ge.outputs['Backfacing'], d.inputs[0]); nt.links.new(c.outputs[0], d.inputs[1]); nt.links.new(t.outputs[0], d.inputs[2])
    nt.links.new(d.outputs[0], nt.nodes['Material Output'].inputs['Surface']); return m

def stained(name, z0, z1):
    """filter paper soaked with coffee below z1"""
    m = mat(name, '#fbf6ea', rough=.85, sss=.2, bump=.12, bump_scale=60, spec=.2); nt = m.node_tree
    g = nt.nodes.new('ShaderNodeNewGeometry'); x = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = z0; mr.inputs['From Max'].default_value = z1
    r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = srgb('#5a2c14'); r.color_ramp.elements[1].color = srgb('#fbf6ea')
    r.color_ramp.elements[1].position = 1.; e = r.color_ramp.elements.new(.86); e.color = srgb('#a8683a')
    nt.links.new(g.outputs['Position'], x.inputs[0]); nt.links.new(x.outputs['Z'], mr.inputs['Value'])
    nt.links.new(mr.outputs[0], r.inputs['Fac']); nt.links.new(r.outputs[0], nt.nodes['Principled BSDF'].inputs['Base Color']); return m

M = {}
def make_mats():
    M.clear(); M.update(
        glass=clear('glass', '#eef6f2', .015, .75),
        ice=clear('ice', '#eef8fd', .30, .95, .05),
        coffee=liquid('coffee', '#3a0f05', '#c2571b'),
        cold=liquid('cold', '#34110a', '#a24a1c'), stained=stained('stained', 1.25, 2.0),
        water=mat('water', '#ffffff', rough=0., trans=1., ior=1.33),
        ceramic=mat('ceramic', '#f7f4ee', rough=.18, coat=.7, sss=.12),
        coral=mat('coral', '#f0634a', rough=.3, coat=.35, sss=.08),
        ink=mat('ink', '#14201c', rough=.32, coat=.3),
        steel=mat('steel', '#d9dcdd', rough=.2, metal=1.),
        paper=mat('paper', '#fbf6ea', rough=.85, sss=.25, bump=.12, bump_scale=60, spec=.2),
        bloom=mottled('bloom', '#2a130a', '#a86b3c', 26, .40, .72),
        crema=mottled('crema', '#8a4a1e', '#d79a58', 14, .30, .75, rough=.28, bump=.12),
        wood=wood('wood', '#6d3d1e', '#c08a52'),
        cord=mat('cord', '#7c4a28', rough=.75),
        bean=mat('bean', '#4a2512', rough=.38, coat=.25, bump=.25, bump_scale=22),
        enamel=mat('enamel', '#f0634a', rough=.22, coat=.8),
        peel=mat('peel', '#f28a1c', rough=.45, coat=.3, bump=.4, bump_scale=40), pith=mat('pith', '#ffe7bd', rough=.6), pulp=mat('pulp', '#ff8a12', rough=.16, coat=.8, sss=.5, bump=.25, bump_scale=9),
        berry=mat('berry', '#d81e4a', rough=.18, coat=.7, sss=.5), currant=mat('currant', '#2b1145', rough=.16, coat=.8, sss=.2),
        choc=mat('choc', '#4a2213', rough=.3, coat=.35), honey=mat('honey', '#f0a012', rough=.04, coat=1., sss=.6),
        nut=mat('nut', '#a9632f', rough=.6, bump=.6, bump_scale=9), petal=mat('petal', '#fffdf6', rough=.5, sss=.5), stamen=mat('stamen', '#f2c230', rough=.6),
        leaf=mat('leaf', '#4f8a34', rough=.42, coat=.3), cinn=mat('cinn', '#9a4f24', rough=.7, bump=.6, bump_scale=16),
        cherry=mat('cherry', '#a30f22', rough=.12, coat=1., sss=.2), apple=mat('apple', '#b9c832', rough=.2, coat=.7, sss=.25), peach=mat('peach', '#ff9a62', rough=.6, sss=.5),
        jet=mat('jet', '#5a2208', rough=.08, coat=.6),
    )

# ── geometry ──────────────────────────────────────────────
def link(o, m, smooth=True):
    bpy.context.collection.objects.link(o)
    if m: o.data.materials.append(M[m])
    if smooth and o.type == 'MESH':
        for p in o.data.polygons: p.use_smooth = True
    return o

def spline(pts, n):
    """Catmull-Rom through (r,z) points."""
    if n <= 1: return pts
    P = [pts[0]] + pts + [pts[-1]]; out = []
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i-1], P[i], P[i+1], P[i+2]
        for k in range(n):
            t = k / n
            out.append(tuple(.5 * ((2*b[j]) + (-a[j]+c[j])*t + (2*a[j]-5*b[j]+4*c[j]-d[j])*t*t + (-a[j]+3*b[j]-3*c[j]+d[j])*t**3) for j in (0, 1)))
    return out + [pts[-1]]

def lathe(name, pts, m, smooth=8, solid=0., mod=None, cap_top=False, cap_bot=False, seg=None, bevel=True):
    if LITE: smooth = max(1, round(smooth * .55)); seg = min(seg, 240) if seg else None; bevel = False
    s = seg or SEG; pr = [(max(r, 0), z) for r, z in spline(pts, smooth)]
    v, f = [], []
    for i, (r, z) in enumerate(pr):
        for k in range(s):
            a = 2 * math.pi * k / s; rr = mod(r, z, a, i / (len(pr) - 1)) if mod else r
            v.append((rr * math.cos(a), rr * math.sin(a), z))
    for i in range(len(pr) - 1):
        for k in range(s):
            q = (k + 1) % s; f.append((i*s+k, i*s+q, (i+1)*s+q, (i+1)*s+k))
    if cap_bot: v.append((0, 0, pr[0][1])); c = len(v)-1; f += [(c, (k+1) % s, k) for k in range(s)]
    if cap_top: v.append((0, 0, pr[-1][1])); c = len(v)-1; b = (len(pr)-1)*s; f += [(c, b+k, b+(k+1) % s) for k in range(s)]
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.validate(); me.update()
    o = link(bpy.data.objects.new(name, me), m)
    if solid:
        d = o.modifiers.new('solid', 'SOLIDIFY'); d.thickness = solid; d.offset = -1
        if bevel:
            w = o.modifiers.new('bevel', 'BEVEL'); w.width = solid * .35; w.segments = 2; w.limit_method = 'ANGLE'; w.angle_limit = math.radians(50)
    return o

def tube(name, pts, r, m, taper=None, res=10):
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 2 if LITE else 5; c.resolution_u = 5 if LITE else res; c.use_fill_caps = True
    s = c.splines.new('NURBS'); s.points.add(len(pts) - 1); s.use_endpoint_u = True; s.order_u = 4
    for i, p in enumerate(pts): s.points[i].co = (*p, 1); s.points[i].radius = taper[i] if taper else 1
    o = bpy.data.objects.new(name, c); bpy.context.collection.objects.link(o)
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    bpy.data.objects.remove(o); return link(bpy.data.objects.new(name, me), m)

def ball(name, loc, r, m, sc=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, radius=r, location=loc); o = bpy.context.object
    o.name = name; o.scale = sc; o.data.materials.append(M[m])
    for p in o.data.polygons: p.use_smooth = True
    return o

def cube(name, loc, size, rot, m, bev=.05):
    bpy.ops.mesh.primitive_cube_add(size=size, location=loc, rotation=rot); o = bpy.context.object; o.name = name
    b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 2 if LITE else 5; o.data.materials.append(M[m])
    for p in o.data.polygons: p.use_smooth = True
    return o

def bean(loc, rot, s=1.):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=32, radius=1); o = bpy.context.object; o.name = 'bean'
    for v in o.data.vertices:
        x, y, z = v.co
        if z > 0: z *= .55; z -= .42 * math.exp(-((y - .10 * math.sin(x * 2.6)) / .10) ** 2) * (1 - x * x * .55)
        v.co = (x * .125, y * .088, z * .088)
    for p in o.data.polygons: p.use_smooth = True
    o.scale = (s, s, s); o.location = loc; o.rotation_euler = rot; o.data.materials.append(M['bean']); return o

def drops(x, zs, r=.028, m='jet', y=0):
    for i, z in enumerate(zs): ball('drop', (x, y, z), r * (1 - .12 * i), m, (1, 1, 1.35))

def server(coffee_z=.52, neck=.36, h=1.12):
    outer = [(.0, .02), (.36, .02), (.47, .06), (.555, .22), (.56, .38), (.47, .68), (neck+.01, h-.16), (neck, h-.08), (neck+.05, h)]
    lathe('server', outer, 'glass', solid=.028)
    inner = [(r - .024 if r else 0, z + .024) for r, z in outer]
    pr = [p for p in spline(inner, 8) if p[1] <= coffee_z]
    lathe('coffee', pr, 'coffee', smooth=1, cap_top=True)
    tube('handle', [(neck+.0, 0, h-.15), (neck+.22, 0, h-.10), (.93, 0, .86), (.92, 0, .50), (.70, 0, .33), (.545, 0, .34)], .036, 'glass')

def paper_cone(z0, r0, z1, r1, waves=0, amp=0., m='paper'):
    f = (lambda r, z, a, t: r + amp * math.sin(a * waves) * (.35 + .65 * t)) if waves else (lambda r, z, a, t: r + .004 * math.sin(a * 3 + 1) * t)
    lathe('paper', [(r0, z0), ((r0+r1)/2, (z0+z1)/2), (r1, z1)], m, smooth=10, solid=.012, mod=f, seg=240 if waves else None, bevel=False)

def bed(z0, r0, z1, r1, top='bloom'):
    """coffee slurry: closed cone with a slightly domed, bubbly surface."""
    lathe('bed', [(r0, z0), (r1, z1), (r1*.86, z1+.012), (r1*.5, z1-.012), (.0, z1-.03)], top, smooth=1, cap_bot=True)

# ── the six brewers ───────────────────────────────────────
def v60():
    server(.50)
    lathe('dripper-base', [(.20, 1.06), (.20, 1.15), (.62, 1.15), (.645, 1.175), (.62, 1.20), (.17, 1.215)], 'ceramic', smooth=1, solid=.03)
    lathe('dripper', [(.17, 1.19), (.23, 1.27), (.42, 1.62), (.635, 2.00)], 'ceramic', solid=.045)
    tube('grip', [(.40, 0, 1.70), (.62, 0, 1.76), (.95, 0, 1.70), (.93, 0, 1.44), (.70, 0, 1.33), (.27, 0, 1.40)], .052, 'ceramic', taper=[1.2, 1, .95, .95, 1, 1.2])
    paper_cone(1.27, .15, 2.07, .628)
    bed(1.30, .12, 1.93, .515)
    drops(0, [.98, .78, .63])
    bean((-.72, -.55, .06), (.1, .2, .5)); bean((-.95, -.25, .06), (.0, -.1, 2.1)); bean((.42, -.68, .06), (.2, .1, 1.2))
    return dict(center=1.03, height=2.16)

def chemex():
    outer = [(.0, .02), (.44, .02), (.60, .08), (.66, .22), (.58, .50), (.36, .88), (.215, 1.12), (.215, 1.22), (.33, 1.48), (.585, 2.05)]
    lathe('server', outer, 'glass', solid=.032)
    inner = [(r - .028 if r else 0, z + .026) for r, z in outer]
    lathe('coffee', [p for p in spline(inner, 8) if p[1] <= .56], 'coffee', smooth=1, cap_top=True)
    for s in (0, 1):
        o = lathe('collar', [(.30, .98), (.262, 1.08), (.25, 1.17), (.275, 1.27), (.335, 1.38)], 'wood', solid=.05)
    lathe('cord', [(.262, 1.150), (.292, 1.156), (.300, 1.17), (.292, 1.184), (.262, 1.190)], 'cord', smooth=3)
    tube('cord', [(.0, -.295, 1.17), (-.05, -.33, 1.10), (-.10, -.36, .98), (-.09, -.40, .86)], .013, 'cord')
    tube('cord', [(.0, -.295, 1.17), (.06, -.33, 1.09), (.09, -.38, .96), (.13, -.41, .84)], .013, 'cord')
    ball('bead', (.0, -.32, 1.165), .055, 'wood')
    paper_cone(1.25, .15, 2.15, .575, m='stained')
    bed(1.30, .08, 1.98, .455)
    drops(0, [1.00, .80, .67])
    bean((.80, -.50, .06), (.1, .2, .5)); bean((-.86, -.42, .06), (.0, -.1, 2.1)); bean((.50, -.74, .06), (.2, .1, 2.8))
    return dict(center=1.04, height=2.2)

def kalita():
    server(.58, neck=.38, h=1.05)
    lathe('dripper-base', [(.29, .99), (.29, 1.07), (.60, 1.07), (.62, 1.085), (.60, 1.10), (.28, 1.11)], 'steel', smooth=1, solid=.018)
    lathe('dripper', [(.0, 1.13), (.27, 1.13), (.31, 1.16), (.43, 1.42), (.575, 1.70), (.60, 1.705)], 'steel', solid=.02)
    tube('grip', [(.44, 0, 1.55), (.66, 0, 1.60), (.94, 0, 1.55), (.93, 0, 1.28), (.72, 0, 1.18), (.33, 0, 1.22)], .034, 'ink')
    paper_cone(1.16, .255, 1.84, .585, waves=20, amp=.028)
    bed(1.18, .20, 1.72, .49)
    for a in (0, 2.09, 4.18): drops(.07*math.cos(a), [.94 - .05*a/2, .78], .022, y=.07*math.sin(a))
    bean((-.74, -.52, .06), (.1, .2, .9)); bean((.42, -.58, .06), (.0, -.1, 2.4)); bean((-.98, -.1, .06), (.2, .1, .2))
    return dict(center=.90, height=1.92)

def origami():
    server(.46, neck=.34, h=1.0)
    lathe('collar', [(.33, 1.0), (.50, 1.0), (.53, 1.03), (.53, 1.09), (.50, 1.12), (.33, 1.12), (.31, 1.06), (.33, 1.0)], 'wood', smooth=1)
    N = 20
    def pleat(r, z, a, t):
        tri = 2 / math.pi * math.asin(math.sin(a * N))
        return r + tri * (.012 + .072 * t)
    lathe('dripper', [(.15, .93), (.20, 1.02), (.40, 1.38), (.64, 1.82)], 'coral', solid=.03, mod=pleat, seg=400, bevel=False)
    paper_cone(1.08, .16, 1.86, .565)
    bed(1.12, .12, 1.74, .475)
    drops(0, [.86, .70, .57])
    bean((-.70, -.56, .06), (.1, .2, .3)); bean((.72, -.55, .06), (.0, -.1, 1.9)); bean((.34, -.62, .06), (.2, .1, .9))
    return dict(center=.92, height=1.96)

def espresso():
    lathe('saucer', [(.0, .03), (.30, .03), (.42, .05), (.74, .15), (.80, .165)], 'ink', solid=.035)
    cup = [(.0, .075), (.20, .075), (.24, .10), (.36, .22), (.44, .42), (.465, .66)]
    lathe('cup', cup, 'ceramic', solid=.045)
    inner = [(r - .04 if r else 0, z + .04) for r, z in cup]
    lathe('bed', [p for p in spline(inner, 8) if p[1] <= .56] + [(.2, .562), (.0, .562)], 'crema', smooth=1)
    tube('grip', [(.40, 0, .56), (.56, 0, .62), (.76, 0, .56), (.72, 0, .34), (.55, 0, .26), (.36, 0, .27)], .042, 'ceramic')
    # portafilter
    lathe('basket', [(.0, 1.36), (.30, 1.36), (.37, 1.40), (.385, 1.46), (.385, 1.62), (.43, 1.63), (.43, 1.70), (.385, 1.71)], 'steel', smooth=1, solid=.03)
    lathe('bed', [(.35, 1.60), (.35, 1.685), (.0, 1.70)], 'bloom', smooth=1)
    tube('steel-neck', [(.38, 0, 1.56), (.55, 0, 1.56), (.72, 0, 1.555), (.80, 0, 1.55)], .06, 'steel')
    tube('wood-grip', [(.78, 0, 1.55), (.95, 0, 1.55), (1.2, 0, 1.53), (1.46, 0, 1.50), (1.52, 0, 1.495)], .095, 'wood', taper=[.8, 1.05, 1.0, 1.1, .7])
    lathe('steel-spout', [(.06, 1.24), (.075, 1.30), (.085, 1.37)], 'steel', cap_bot=True)
    for s in (-1, 1):
        tube('steel-spout', [(0, 0, 1.29), (s*.07, 0, 1.28), (s*.14, 0, 1.25), (s*.15, 0, 1.17)], .042, 'steel')
        tube('jet', [(s*.15, 0, 1.19), (s*.148, 0, 1.0), (s*.13, 0, .8), (s*.12, 0, .56)], .019, 'jet', taper=[1.5, 1, .75, .8])
    bean((-.80, -.62, .06), (.1, .2, .5)); bean((.92, -.45, .06), (.0, -.1, 2.1)); bean((-1.0, -.25, .06), (.2, .1, 1.5))
    return dict(center=.88, height=1.80, cx=.16, wide=1.1, el=24, az=52)

def cold():
    outer = [(.0, .02), (.36, .02), (.395, .05), (.41, .2), (.46, 1.0), (.49, 1.62)]
    lathe('server', outer, 'glass', solid=.034)
    inner = [(r - .03 if r else 0, z + .07) for r, z in outer]
    lathe('coffee', [p for p in spline(inner, 8) if p[1] <= 1.30], 'cold', smooth=1, cap_top=True)
    for i, (l, r) in enumerate([((.12, -.10, 1.28), (.3, .2, .4)), ((-.17, .06, 1.33), (.1, .5, 1.1)), ((.05, .18, 1.40), (.6, .1, .2)), ((-.12, -.16, 1.06), (.4, .9, .3)), ((.17, .02, .98), (.2, .3, 1.3)), ((-.02, .05, .74), (.8, .3, .7))]):
        cube('ice', l, .30, r, 'ice')
    tube('steel-straw', [(-.12, .10, .15), (.02, .06, .8), (.20, .02, 1.6), (.34, -.02, 2.2)], .032, 'steel')
    # carafe behind
    b = [(.0, .02), (.34, .02), (.42, .07), (.44, .2), (.44, .95), (.36, 1.18), (.175, 1.38), (.165, 1.60), (.19, 1.66)]
    o = lathe('server', b, 'glass', solid=.03); o.location = (-.78, .55, 0)
    inn = [(r - .026 if r else 0, z + .026) for r, z in b]
    o = lathe('coffee', [p for p in spline(inn, 8) if p[1] <= .98], 'cold', smooth=1, cap_top=True); o.location = (-.78, .55, 0)
    o = lathe('cork', [(.0, 1.52), (.145, 1.52), (.165, 1.76), (.155, 1.79), (.0, 1.79)], 'wood', smooth=1); o.location = (-.78, .55, 0)
    bean((.62, -.55, .06), (.1, .2, .5)); bean((.28, -.70, .06), (.0, -.1, 2.1)); bean((-.72, -.42, .06), (.2, .1, 2.9))
    return dict(center=1.06, height=2.24, cx=-.20, wide=.98, el=18)

# ── flavour props: small floating objects used around the brewers ──
def orange():
    lathe('p', [(.0, -.05), (.47, -.05), (.52, -.075), (.56, -.045), (.565, .0), (.56, .045), (.52, .075), (.47, .05)], 'peel', smooth=1)
    lathe('p', [(.0, .045), (.49, .05)], 'pith', smooth=1)
    for k in range(9):
        a = 2*math.pi*k/9; bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, radius=1); o = bpy.context.object
        for v in o.data.vertices:
            x, y, z = v.co; t = (x + 1) / 2; v.co = (.06 + t*.42, y * .168 * t**.75, z * .10)
        for p in o.data.polygons: p.use_smooth = True
        o.rotation_euler = (0, 0, a); o.data.materials.append(M['pulp'])
    return dict(rot=(math.radians(62), .25, .3))
def raspberry():
    import random; random.seed(3)
    for i in range(9):
        t = i/8; z = -.42 + .8*t; r = .40*math.sin(math.pi*(.16+.70*t))**.8 * (1.05-.25*(1-t)); n = max(1, int(r*2*math.pi/.17))
        for k in range(n):
            a = 2*math.pi*(k + .5*(i % 2))/n; ball('p', (r*math.cos(a), r*math.sin(a), z), .105, 'berry')
    ball('p', (0, 0, -.42), .1, 'berry')
    for k in range(5):
        a = 2*math.pi*k/5; ball('p', (.17*math.cos(a), .17*math.sin(a), .47), .13, 'leaf', (1.5 if abs(math.cos(a)) > .7 else .9, .9, .28))
    return dict(rot=(.5, .55, 0))
def currant():
    for l, r in [((-.24, 0, .05), .27), ((.24, .05, -.08), .28), ((.02, -.12, -.36), .25), ((.06, .1, .32), .22)]:
        ball('p', l, r, 'currant'); ball('p', (l[0], l[1]-r*.8, l[2]-r*.55), .045, 'cord')
    tube('p', [(.02, .1, .30), (.05, .05, .5), (.18, 0, .66)], .016, 'leaf')
    return dict(rot=(0, 0, 0))
def chocolate():
    cube('p', (0, 0, -.06), 1, (0, 0, 0), 'choc', .02).scale = (.98, .66, .10)
    for x in (-.24, .24):
        for y in (-.16, .16): o = cube('p', (x, y, .035), 1, (0, 0, 0), 'choc', .12); o.scale = (.42, .27, .13)
    return dict(rot=(.75, .25, .45))
def honey():
    tube('p', [(0, 0, .0), (0, 0, .5), (0, 0, .85)], .045, 'wood')
    for i in range(6):
        r = [.17, .23, .26, .26, .22, .15][i]; z = .0 - i*.095
        lathe('p', [(.05, z+.03), (r, z+.028), (r+.012, z), (r, z-.028), (.05, z-.03)], 'wood', smooth=3)
    lathe('p', [(.0, .06), (.12, .05), (.21, -.05), (.262, -.2), (.272, -.32), (.225, -.46), (.15, -.56), (.05, -.70), (.028, -.85), (.045, -.93), (.0, -.97)], 'honey')
    return dict(rot=(.12, .5, 0))
def almond():
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=40, radius=1); o = bpy.context.object
    for v in o.data.vertices:
        x, y, z = v.co; w = (1 - .42*max(x, 0)**1.6); v.co = (x*.56, y*.33*w + .006*math.sin(x*5+y*22), z*.18*w)
    for p in o.data.polygons: p.use_smooth = True
    o.data.materials.append(M['nut']); return dict(rot=(.95, .3, .5))
def jasmine():
    for k in range(5):
        a = 2*math.pi*k/5; bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, radius=1); o = bpy.context.object
        for v in o.data.vertices:
            x, y, z = v.co; t = (x+1)/2; v.co = (.05 + t*.55, y*.185*math.sin(math.pi*min(1, .12+t*.86))**.7, z*.022 + .16*t*t - .10*t + .12*(y*.185)**2*8)
        for p in o.data.polygons: p.use_smooth = True
        o.rotation_euler = (0, 0, a); o.data.materials.append(M['petal'])
    ball('p', (0, 0, .03), .075, 'stamen'); lathe('p', [(.05, -.02), (.035, -.25), (.03, -.5)], 'leaf', cap_bot=True)
    return dict(rot=(.95, .2, .2))
def cinnamon():
    for dx, s in ((-.12, 1), (.13, .92)):
        pts = []; me = bpy.data.meshes.new('p'); v, f = [], []; n = 90
        for i in range(n):
            a = 3.4*math.pi*i/(n-1); r = .035 + .012*a
            for z in (-.6*s, .6*s): v.append((dx + r*math.cos(a), r*math.sin(a), z))
        f = [(2*i, 2*i+2, 2*i+3, 2*i+1) for i in range(n-1)]; me.from_pydata(v, [], f); o = link(bpy.data.objects.new('p', me), 'cinn')
        d = o.modifiers.new('s', 'SOLIDIFY'); d.thickness = .022
    return dict(rot=(.5, .7, .2))
def cherry():
    for x in (-.26, .27): 
        lathe('p', [(.0, -.55), (.14, -.53), (.25, -.40), (.275, -.25), (.21, -.09), (.09, -.045), (.0, -.075)], 'cherry').location = (x, 0, 0 if x < 0 else .07)
        tube('p', [(x, 0, -.07 if x < 0 else 0), (x*.8, 0, .25), (.05, 0, .62)], .016, 'leaf')
    return dict(rot=(.15, .15, 0))
def apple():
    lathe('p', [(.0, -.36), (.10, -.42), (.27, -.40), (.45, -.12), (.47, .12), (.34, .34), (.16, .38), (.05, .28), (.0, .24)], 'apple')
    tube('p', [(0, 0, .24), (.02, 0, .42), (.09, 0, .56)], .02, 'cord'); ball('p', (.24, 0, .52), .17, 'leaf', (1, .5, .12)).rotation_euler = (0, -.4, 0)
    return dict(rot=(.35, .2, 0))
def fruit():
    for m, l, r in (('peach', (0, 0, 0), .46),):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=40, radius=r); o = bpy.context.object
        for v in o.data.vertices:
            x, y, z = v.co; a = math.atan2(y, x); d = math.exp(-((a + math.pi/2.4)/.16)**2) * .05 * (1 - (z/r)**2*.4); k = 1 - d/ r
            v.co = (x*k, y*k, z*.94 - .05*math.exp(-((x*x+y*y)/.012)) * (1 if z > 0 else -1))
        for p in o.data.polygons: p.use_smooth = True
        o.data.materials.append(M[m])
    ball('p', (.17, 0, .47), .18, 'leaf', (1, .5, .12)).rotation_euler = (0, -.3, .3)
    return dict(rot=(.3, .15, 0))
PROPS = dict(orange=orange, raspberry=raspberry, currant=currant, chocolate=chocolate, honey=honey, almond=almond, jasmine=jasmine, cinnamon=cinnamon, cherry=cherry, apple=apple, peach=fruit)

def kettle():
    lathe('body', [(.0, .03), (.56, .03), (.66, .06), (.67, .12), (.58, .62), (.50, .92), (.47, .97)], 'enamel', solid=.03)
    lathe('lid', [(.475, .97), (.44, 1.02), (.25, 1.06), (.0, 1.07)], 'enamel'); ball('knob', (0, 0, 1.15), .085, 'wood'); lathe('k', [(.03, 1.05), (.03, 1.12)], 'steel')
    tube('spout', [(-.56, 0, .24), (-.80, 0, .22), (-.98, 0, .42), (-.90, 0, .78), (-1.02, 0, 1.10), (-1.30, 0, 1.14), (-1.42, 0, 1.03)], .052, 'enamel', taper=[1.7, 1.3, 1, .85, .75, .68, .62], res=24)
    tube('arm', [(.46, 0, .92), (.60, 0, 1.02), (.84, 0, 1.02), (.95, 0, .95)], .035, 'steel'); tube('hold', [(.90, 0, .98), (1.08, 0, .86), (1.06, 0, .5), (.92, 0, .22)], .075, 'wood', taper=[.8, 1.1, 1.1, .75])
    return dict(center=.60, height=1.5, cx=-.16, wide=1.0, el=16, land=1)

SCENES = {
    'kettle': kettle, **{'note-' + k: v for k, v in PROPS.items()},
    'v60': v60, 'chemex': chemex, 'kalita': kalita, 'origami': origami, 'espresso': espresso, 'cold-brew': cold}

# ── studio ────────────────────────────────────────────────
def area(loc, target, size, power, color=(1, 1, 1), sy=None):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = power; l.color = color; l.size = size
    if sy: l.shape = 'RECTANGLE'; l.size_y = sy
    o = bpy.data.objects.new('a', l); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o); return o

def studio(info):
    if 'rot' in info: info = dict(center=0, height=1.36, el=8, **info)
    sc = bpy.context.scene; r = sc.render
    r.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = A.samples; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
    c.max_bounces = 14; c.transmission_bounces = 12; c.transparent_max_bounces = 24; c.caustics_refractive = False; c.caustics_reflective = False
    r.film_transparent = True; c.sample_clamp_indirect = 6
    r.resolution_x = A.width; r.resolution_y = int(A.width * 1.2); r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.view_settings.exposure = info.get('exp', -.35)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.85, .9, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55
    cz = info['center']; cx = info.get('cx', 0)
    area((-3.4, -2.6, 3.8), (cx, 0, cz), 2.2, 210, (1, .95, .88))
    area((3.6, -.6, 2.2), (cx, 0, cz), .9, 120, (.86, .93, 1), 3.4)
    area((-1.6, 3.4, 2.4), (cx, 0, cz), 2.6, 170, (1, .9, .78))
    area((.6, -4.0, .8), (cx, 0, cz), 1.6, 36)
    prop = 'rot' in info
    if info.get('land'): r.resolution_y = int(A.width * .72); r.resolution_x = A.width
    if not prop: bpy.ops.mesh.primitive_plane_add(size=30); g = bpy.context.object; g.is_shadow_catcher = True; g.visible_glossy = False
    else:
        e = bpy.data.objects.new('e', None); bpy.context.collection.objects.link(e)
        for o in list(bpy.context.scene.objects):
            if o.type == 'MESH' and not o.parent: o.parent = e
        e.rotation_euler = info['rot']; r.resolution_x = r.resolution_y = max(240, int(A.width * .36))
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(co); sc.camera = co
    cam.type = 'PERSP'; cam.lens = 85; cam.sensor_width = 36; cam.sensor_fit = 'VERTICAL'; cam.sensor_height = 36
    span = info['height'] * 1.34 * info.get('wide', 1); dist = span / (36 / 85); el = math.radians(info.get('el', 25)); az = math.radians(-90 + info.get('az', 24))
    t = Vector((cx, 0, cz)); co.location = t + dist * Vector((math.cos(az) * math.cos(el), math.sin(az) * math.cos(el), math.sin(el)))
    co.rotation_euler = (t - co.location).to_track_quat('-Z', 'Y').to_euler()

def export(name):
    """lean GLB: no studio, no beans; decimated by segment count."""
    bpy.ops.object.select_all(action='DESELECT')
    for o in bpy.context.scene.objects:
        if o.type == 'MESH' and o.name.split('.')[0] not in ('bean', 'drop'): o.select_set(True)
    # crisp rims: bake modifiers, then split normals only across real edges
    bpy.context.view_layer.objects.active = bpy.context.selected_objects[0]; bpy.ops.object.convert(target='MESH')
    for o in bpy.context.selected_objects:
        if o.data.materials[0].name.split('.')[0] not in ('paper', 'coral', 'stained'): o.data.set_sharp_from_angle(angle=math.radians(42))
    bpy.ops.export_scene.gltf(filepath=os.path.join(A.out, name + '.glb'), export_format='GLB', use_selection=True, export_apply=True,
        export_texcoords=False, export_normals=True, export_materials='EXPORT', export_image_format='NONE', export_animations=False)

os.makedirs(A.out, exist_ok=True)
for name, fn in SCENES.items():
    if A.only and name not in A.only.split(','): continue
    for glb in ([True] if A.glb else []) + ([] if A.no_render else [False]):
        bpy.ops.wm.read_factory_settings(use_empty=True); SEG = 56 if glb else 160; LITE = glb; make_mats(); info = fn()
        if glb: export(name)
        else:
            studio(info); bpy.context.scene.render.filepath = os.path.join(A.out, name + '.png'); bpy.ops.render.render(write_still=True)
        print('done', name, 'glb' if glb else 'png', flush=True)
