# Pipeline B: geometric 3D foundation of the level-40 mine (stage 3), generated from the mechanical design.
# Run:  python mine_s3.py <design.json> <out dir> [samples]      (python with the "bpy" module, or blender -b -P mine_s3.py -- ...)
# Positions are game tiles local to the building plot: x = screen lower right, y = screen lower left, z = up. 1 tile = 2 m.
# Output: transparent renders on the 1024 x 1024 building canvas (plot corner at pixel 512, 440): neutral clay with the
# reference light, back and front layer, every movable component alone, object-ID, depth, normal, ambient-occlusion,
# snow / gloss / lights masks, swept volumes of the moving parts, a face-on wheel, and the .blend file.
# Prototype 005 (review decision 2): the clay registration geometry of 004 is kept (same ports, same places of every moving part);
# the structure round it is rebuilt: I-section legs and girders, base plates with anchor bolts on concrete footings, gussets,
# cap plates, splice plates with bolt groups, guarded stair with landing and gangway to the sheave deck, fenced shaft collar,
# swinging bank gate, split gear casing with inspection cover, power feed with conduit and gland, hydraulic power pack with
# pipes; the tipping cylinder is a barrel of fixed length plus a separate rod. A second render uses named materials.
# After the renders the script moves every part through its travel and tests mesh intersections against the fixed structure.
import bpy, bmesh, sys, json, math, time, os
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
VERSION = '005.1'
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
DSG = json.load(open(argv[0])); out = argv[1]; SAMPLES = int(argv[2]) if len(argv) > 2 else 64
CANVAS, TILE, ANCHOR = 1024, 120, (512, 440)
ZPX = TILE / math.sqrt(2) * math.cos(math.radians(30))
PL = DSG['plots']['mine']; H = DSG['hoist']; TP = DSG['tip']; HM = DSG['hopM']; SEG = DSG['planes']['A']['segs']; YA = DSG['YA'] - PL[1]
def lx(x): return x - PL[0]
def ly(y): return y - PL[1]
def G(x, y, z): return Vector((y, x, z))                           # game -> Blender
def px(x, y, z): return [round(ANCHOR[0] + (x - y) * TILE / 2, 2), round(ANCHOR[1] + (x + y) * TILE / 4 - z * ZPX, 2)]
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = SAMPLES; S.cycles.use_denoising = True
S.render.resolution_x = S.render.resolution_y = CANVAS; S.render.film_transparent = True; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'
S.view_settings.view_transform = 'Standard'
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); S.collection.objects.link(cam); S.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = CANVAS / TILE * math.sqrt(2)
t = (CANVAS / 2 - ANCHOR[1]) / (TILE / 2); target = G(t, t, 0); d = Vector((1, 1, math.tan(math.radians(30)) * math.sqrt(2))).normalized()
CAMDIST = 60; cam.location = target + d * CAMDIST; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); cam.data.clip_end = 200
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); S.collection.objects.link(sun)
SUN = Vector((-0.55, 0.45, 0.70)).normalized()                       # game direction towards the sun (style guide)
sun.data.energy = 3.4; sun.data.angle = math.radians(3); sun.rotation_euler = G(SUN[0], SUN[1], SUN[2]).to_track_quat('Z', 'Y').to_euler()
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (0.75, 0.8, 0.9, 1); W.node_tree.nodes['Background'].inputs[1].default_value = 0.8
def clay(name, v, rough=0.7):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (v, v, v, 1); b.inputs['Roughness'].default_value = rough; return m
M = dict(clay=clay('clay', 0.42), dark=clay('dark', 0.02, 1.0), part=clay('part', 0.5, 0.55))
def pbr(name, c, rough, metal=0.0, emit=0.0):
    m = bpy.data.materials.new('m_' + name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = emit
    m.use_fake_user = True; return m
MATS = {   # named materials of the second render: linear colour, roughness, metallic
    'blue steel': pbr('blue steel', (0.045, 0.13, 0.25), 0.55, 0.25), 'bare steel': pbr('bare steel', (0.48, 0.49, 0.5), 0.32, 0.9), 'brass': pbr('brass', (0.62, 0.40, 0.10), 0.38, 0.9),
    'concrete': pbr('concrete', (0.42, 0.40, 0.37), 0.95), 'timber': pbr('timber', (0.20, 0.10, 0.045), 0.85), 'slate': pbr('slate', (0.035, 0.045, 0.085), 0.6), 'safety yellow': pbr('safety yellow', (0.80, 0.47, 0.02), 0.6),
    'cast iron': pbr('cast iron', (0.035, 0.04, 0.045), 0.6, 0.5), 'rubber': pbr('rubber', (0.01, 0.01, 0.01), 0.8), 'glass': pbr('glass', (0.9, 0.62, 0.22), 0.3, 0, 0.6), 'void': M['dark'], 'grating': pbr('grating', (0.16, 0.18, 0.2), 0.7, 0.6) }
RULES = [('shaft opening', 'void'), ('gland', 'brass'), ('window', 'glass'), ('floodlight', 'glass'), ('fence', 'safety yellow'), ('footing', 'concrete'), ('foundation', 'concrete'), ('collar', 'concrete'), ('anchor bolt', 'bare steel'), ('bolt', 'bare steel'),
    ('wall', 'timber'), ('roof', 'slate'), ('railing', 'safety yellow'), ('handrail', 'safety yellow'), ('fence', 'safety yellow'), ('bank gate', 'safety yellow'), ('tread', 'grating'), ('grating', 'grating'), ('deck', 'grating'), ('floor', 'grating'),
    ('hose', 'rubber'), ('gland', 'brass'), ('bearing cap', 'brass'), ('inspection cover', 'brass'), ('manifold', 'brass'), ('insulator', 'brass'), ('rod', 'bare steel'), ('rail', 'bare steel'), ('shaft', 'bare steel'), ('axle', 'bare steel'), ('disc', 'bare steel'), ('gate plate', 'bare steel'), ('wear', 'bare steel'),
    ('motor', 'cast iron'), ('gear', 'cast iron'), ('counterweight', 'cast iron'), ('caliper', 'cast iron'), ('pump', 'cast iron'), ('conduit', 'cast iron'), ('tub', 'cast iron'), ('mast', 'timber'), ('crossarm', 'timber')]
def kind_of(comp, flags):
    for k, m in RULES:
        if k in comp: return m
    return 'bare steel' if 'gloss' in flags else 'blue steel'
cols = {}; OBJ = []                                                  # OBJ: (object, component name, flags)
def col(name):
    if name not in cols: c = bpy.data.collections.new(name); S.collection.children.link(c); cols[name] = c
    return cols[name]
PARENT = {}
def add(o, layer, comp, flags='', mat=None):
    o.data.materials.append(M[mat or ('part' if layer.startswith('p_') else 'clay')]); col(layer).objects.link(o); OBJ.append((o, comp, flags)); o['clay'] = o.data.materials[0].name; o['kind'] = kind_of(comp, flags); o['layer'] = layer; return o
def mesh_obj(name, bm): me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return bpy.data.objects.new(name, me)
def box(a, b, layer, comp, flags='', mat=None):                      # two opposite corners
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); o = mesh_obj(comp, bm); o.location = G((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); o.scale = (abs(b[1] - a[1]), abs(b[0] - a[0]), abs(b[2] - a[2])); return add(o, layer, comp, flags, mat)
def beam(a, b, th, layer, comp, flags='', rnd=False):
    A, B = G(*a), G(*b); v = B - A; bm = bmesh.new()
    if rnd: bmesh.ops.create_cone(bm, cap_ends=True, segments=24, radius1=th / 2, radius2=th / 2, depth=1)
    else: bmesh.ops.create_cube(bm, size=1)
    o = mesh_obj(comp, bm); o.location = (A + B) / 2; o.rotation_euler = v.to_track_quat('Z', 'Y').to_euler(); o.scale = (1, 1, v.length) if rnd else (th, th, v.length); return add(o, layer, comp, flags)
def ibeam(a, b, d, w, layer, comp, flags=''):                      # I-section: two flanges and a web; d = depth (web direction), w = flange width
    A, B = G(*a), G(*b); v = B - A; bm = bmesh.new(); tf = max(0.2 * d, 0.014); tw = max(0.24 * w, 0.014)
    for sx_, sy_, oy in ((tw, d - 2 * tf, 0), (w, tf, (d - tf) / 2), (w, tf, -(d - tf) / 2)): bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation((0, oy, 0)) @ Matrix.Diagonal((sx_, sy_, 1, 1)))
    o = mesh_obj(comp, bm); o.location = (A + B) / 2; o.rotation_euler = v.to_track_quat('Z', 'Y').to_euler(); o.scale = (1, 1, v.length); return add(o, layer, comp, flags)
def cyl(a, b, r, layer, comp, flags=''): return beam(a, b, 2 * r, layer, comp, flags, True)
def plate3(p, q, r, layer, comp, th=0.022): return poly([p, q, r], [(0, 1, 2)], layer, comp, '', th)
def lerp(a, b, f): return tuple(a[i] + (b[i] - a[i]) * f for i in range(3))
def towards(a, b, dist): d_ = math.dist(a, b); return lerp(a, b, dist / d_)
def poly(verts, faces, layer, comp, flags='', thick=0.0):
    bm = bmesh.new(); v = [bm.verts.new(G(*p)) for p in verts]
    for f in faces: bm.faces.new([v[i] for i in f])
    if thick: bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=thick)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); return add(mesh_obj(comp, bm), layer, comp, flags)
def wheel(c, r, width, layer, comp, spokes=6, rim=0.05):            # wheel in the x-z plane, axle along y
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=False, segments=64, radius1=r, radius2=r, depth=width); bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=rim)
    o = mesh_obj(comp, bm); o.location = G(*c); o.rotation_euler = (0, math.pi / 2, 0); add(o, layer, comp, 'gloss')
    for k in range(spokes): a = k * 2 * math.pi / spokes; beam(c, (c[0] + math.cos(a) * (r - rim * 0.6), c[1], c[2] + math.sin(a) * (r - rim * 0.6)), 0.04, layer, comp, '', True)
    beam((c[0], c[1] - width * 0.8, c[2]), (c[0], c[1] + width * 0.8, c[2]), 0.13, layer, comp, '', True)
P = {}
# ---------------------------------------------------------------- geometry from the design
cx, cy, bank, deck, R = lx(H['cage']['x']), YA, H['cage']['zBank'], H['deckZ'], H['sheaveR']
cwy, sx, axle = ly(H['counter']['y']), lx(H['sheave1'][0]), H['sheave1'][2]; C_HW = H['cage']['w'] / 2
tc = (cx, cy + 0.25)                                               # centre of the headframe
# shaft collar: curb round both compartments, dark openings
for a, b in [((cx - 0.45, cy - 0.45), (cx + 0.45, cy - 0.37)), ((cx - 0.45, cwy + 0.17), (cx + 0.45, cwy + 0.25)), ((cx - 0.45, cy - 0.45), (cx - 0.37, cwy + 0.25)), ((cx + 0.37, cy - 0.45), (cx + 0.45, cwy + 0.25))]:
    box((a[0], a[1], 0), (b[0], b[1], 0.12), 'back', 'collar', 'snow')
box((cx - 0.37, cy - 0.37, 0.0), (cx + 0.37, cwy + 0.17, 0.02), 'back', 'shaft opening', '', 'dark'); box((cx - 0.37, cy + 0.34, 0), (cx + 0.37, cy + 0.38, 0.1), 'back', 'collar')
# collar fence on the two far sides (the near sides stay open for the picture: there the game may draw a chain or a gate later)
FX, FY0, FY1 = cx - 0.56, cy - 0.56, cwy + 0.3
for a, b in (((FX, FY0), (cx + 0.5, FY0)), ((FX, FY0), (FX, FY1))):
    for h in (0.28, 0.5): cyl((a[0], a[1], h), (b[0], b[1], h), 0.016, 'back', 'collar fence', 'gloss')
    n = 4
    for k in range(n + 1): q = (a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n); cyl((q[0], q[1], 0), (q[0], q[1], 0.5), 0.018, 'back', 'collar fence')
# headframe: four tapered legs, ring beams, diagonal bracing on every face; the two faces towards the viewer are the front layer
HB, HT = 0.95, 0.6
def at(sx_, sy_, z): k = HB + (HT - HB) * z / deck; return (tc[0] + sx_ * k, tc[1] + sy_ * k, z)
for s in [(-1, -1), (1, -1), (-1, 1), (1, 1)]:
    layer = 'front' if s == (1, 1) else 'back'; f0 = at(*s, 0)
    ibeam(at(*s, 0.145), at(*s, deck - 0.03), 0.15 if layer == 'front' else 0.17, 0.15 if layer == 'front' else 0.17, layer, 'headframe leg'); box((f0[0] - 0.21, f0[1] - 0.21, 0), (f0[0] + 0.21, f0[1] + 0.21, 0.12), layer, 'leg footing', 'snow')
    b0 = at(*s, 0.13); box((b0[0] - 0.16, b0[1] - 0.16, 0.12), (b0[0] + 0.16, b0[1] + 0.16, 0.145), layer, 'leg base plate')
    for u in (-1, 1):
        for v_ in (-1, 1): cyl((b0[0] + u * 0.12, b0[1] + v_ * 0.12, 0.12), (b0[0] + u * 0.12, b0[1] + v_ * 0.12, 0.2), 0.022, layer, 'anchor bolt', 'gloss')
    c0 = at(*s, deck); box((c0[0] - 0.13, c0[1] - 0.13, deck - 0.03), (c0[0] + 0.13, c0[1] + 0.13, deck), layer, 'leg cap plate')
    if layer == 'back':                                              # bolted splice half way up (kept off the front leg: it stands in the cage window)
        m = at(*s, 1.76); box((m[0] - 0.1, m[1] - 0.1, 1.62), (m[0] + 0.1, m[1] + 0.1, 1.9), layer, 'leg splice plate')
        for zz in (1.68, 1.84):
            for u in (-0.055, 0.055): cyl((m[0] + 0.1, m[1] + u, zz), (m[0] + 0.125, m[1] + u, zz), 0.02, layer, 'splice bolt', 'gloss'); cyl((m[0] + u, m[1] + 0.1, zz), (m[0] + u, m[1] + 0.125, zz), 0.02, layer, 'splice bolt', 'gloss')
FACES = [((-1, -1), (1, -1), 'back'), ((-1, -1), (-1, 1), 'back'), ((1, -1), (1, 1), 'front'), ((-1, 1), (1, 1), 'front')]
levels = [0.9, 1.75, 2.6, 3.3, deck - 0.05]
for a, b, layer in FACES:
    for i, z0 in enumerate(levels):
        portal = (a, b) == ((1, -1), (1, 1))                         # the +x face is a portal: the tub track and the tipping cylinder pass through it
        if portal and z0 == 1.75: continue                           # 004 had a ring beam here that ran straight through the tipping cylinder
        if layer == 'back': ibeam(at(*a, z0), at(*b, z0), 0.1, 0.08, layer, 'ring beam')
        elif portal and z0 == 0.9:                                   # interrupted at the cylinder stand and welded to its two cheeks
            pa, pb = at(*a, z0), at(*b, z0); beam(pa, (pa[0], cy - 0.13, z0), 0.06, layer, 'ring beam'); beam((pb[0], cy + 0.13, z0), pb, 0.06, layer, 'ring beam')
        else: beam(at(*a, z0), at(*b, z0), 0.08 if portal and z0 == 2.6 else 0.06, layer, 'portal beam' if portal and z0 == 2.6 else 'ring beam')
        if layer == 'back' or z0 > 3.0:                              # gusset plates in the face plane at both ends of every ring beam (front: only above the cage window)
            for p, q in ((a, b), (b, a)):
                c_ = at(*p, z0); g1 = towards(c_, at(*q, z0), 0.3); g2 = towards(c_, at(*p, min(deck, z0 + 1)), 0.3) if z0 < deck - 0.2 else towards(c_, at(*p, z0 - 1), 0.3); plate3(c_, g1, g2, layer, 'gusset plate')
        if i + 1 < len(levels) and not (layer == 'front' and z0 < 2.5 and a == (1, -1)):     # the lower +x face stays open: the tub leaves the cage there
            beam(at(*a, z0), at(*b, levels[i + 1]), 0.055 if layer == 'back' else 0.045, layer, 'bracing')
            if layer == 'back': beam(at(*b, z0), at(*a, levels[i + 1]), 0.055, layer, 'bracing')
for s in (-1, 1):
    ibeam((lx(PL[0] + 1.0), tc[1] + s * 0.55, 0.145), (tc[0] - 0.45, tc[1] + s * 0.42, deck), 0.14, 0.12, 'back', 'backstay'); box((0.8, tc[1] + s * 0.55 - 0.18, 0), (1.16, tc[1] + s * 0.55 + 0.18, 0.12), 'back', 'backstay footing', 'snow')
    box((0.86, tc[1] + s * 0.55 - 0.13, 0.12), (1.12, tc[1] + s * 0.55 + 0.13, 0.145), 'back', 'backstay base plate')
    for u in (-1, 1):
        for v_ in (-1, 1): cyl((0.99 + u * 0.1, tc[1] + s * 0.55 + v_ * 0.1, 0.12), (0.99 + u * 0.1, tc[1] + s * 0.55 + v_ * 0.1, 0.2), 0.022, 'back', 'anchor bolt', 'gloss')
ibeam((1.0 + 0.45 * 0.45, tc[1] - 0.55 + 0.13 * 0.45, 0.45 * deck), (1.0 + 0.45 * 0.45, tc[1] + 0.55 - 0.13 * 0.45, 0.45 * deck), 0.08, 0.07, 'back', 'backstay tie')
# sheave deck: a frame with an open slot for the ropes, railing, bearing pedestals, common axle
D = 0.75; GX0, GX1 = tc[0] - D, tc[0] - D + 0.3                # gangway opening in the far railing
box((tc[0] - D, tc[1] - D, deck), (tc[0] + D, tc[1] - D + 0.24, deck + 0.08), 'back', 'deck', 'snow'); box((tc[0] - D, tc[1] + D - 0.24, deck), (tc[0] + D, tc[1] + D, deck + 0.08), 'front', 'deck', 'snow')
box((tc[0] + D - 0.3, tc[1] - D + 0.24, deck), (tc[0] + D, tc[1] + D - 0.24, deck + 0.08), 'front', 'deck', 'snow'); box((tc[0] - D, tc[1] - D + 0.24, deck), (tc[0] - D + 0.16, tc[1] + D - 0.24, deck + 0.08), 'back', 'deck', 'snow')
for (a, b, layer) in [((-1, -1), (1, -1), 'back'), ((-1, -1), (-1, 1), 'back'), ((1, -1), (1, 1), 'front'), ((-1, 1), (1, 1), 'front')]:
    ra = (tc[0] + a[0] * D, tc[1] + a[1] * D); rb = (tc[0] + b[0] * D, tc[1] + b[1] * D)
    if (a, b) == ((-1, -1), (1, -1)): ra = (GX1, ra[1])            # the gangway from the stair arrives here
    for h in (0.3, 0.55): beam((ra[0], ra[1], deck + h), (rb[0], rb[1], deck + h), 0.035, layer, 'railing', '', True)
    for k in range(4): f = k / 3; q = (ra[0] + (rb[0] - ra[0]) * f, ra[1] + (rb[1] - ra[1]) * f); beam((q[0], q[1], deck + 0.08), (q[0], q[1], deck + 0.55), 0.035, layer, 'railing', '', True)
    if layer == 'back': box((min(ra[0], rb[0]) - 0.01, min(ra[1], rb[1]) - 0.01, deck + 0.08), (max(ra[0], rb[0]) + 0.01, max(ra[1], rb[1]) + 0.01, deck + 0.16), layer, 'railing kick plate')
SY = (0.28, 0.56, 0.66, 0.94); ZM = deck / 2; SX0 = GX1; SX1 = SX0 + ZM / 1.385   # two flights side by side, landing at half height at the +x end
# slope 1.385 (54 deg, a steep service stair): with it both flights run on the screen within 1 deg of two directions the picture already
# uses (129.3 and 64.7 deg); any flatter stair along x would add a new, slightly different edge direction next to the tower legs
def flight(xa, za, xb, zb, y0, y1, n=9):
    for yy in (y0, y1):
        beam((xa, yy, za), (xb, yy, zb), 0.05, 'back', 'stair stringer'); cyl((xa, yy, za + 0.5), (xb, yy, zb + 0.5), 0.016, 'back', 'stair handrail'); cyl((xa, yy, za + 0.27), (xb, yy, zb + 0.27), 0.012, 'back', 'stair handrail')
        for f in (0.0, 0.33, 0.67, 1.0): q = lerp((xa, yy, za), (xb, yy, zb), f); cyl(q, (q[0], q[1], q[2] + 0.5), 0.016, 'back', 'stair handrail')
    for k in range(n): q = lerp((xa, 0, za), (xb, 0, zb), (k + 0.5) / n); box((q[0] - 0.065, y0 + 0.025, q[2] - 0.012), (q[0] + 0.065, y1 - 0.025, q[2] + 0.012), 'back', 'stair tread', 'snow')
def platform(x0, x1, y0, y1, z, comp, rails):
    box((x0, y0, z - 0.04), (x1, y1, z), 'back', comp, 'snow')
    for a, b in rails:
        for h in (0.27, 0.5): cyl((a[0], a[1], z + h), (b[0], b[1], z + h), 0.016 if h > 0.4 else 0.012, 'back', 'stair handrail')
        for f in (0.0, 0.5, 1.0): cyl((a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, z), (a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, z + 0.5), 0.016, 'back', 'stair handrail')
flight(SX0, 0.0, SX1, ZM, SY[0], SY[1]); flight(SX1, ZM, SX0, deck, SY[2], SY[3])
box((SX0 - 0.25, SY[0] - 0.04, 0), (SX0 + 0.02, SY[1] + 0.04, 0.05), 'back', 'stair footing', 'snow')
LX1 = SX1 + 0.32
platform(SX1, LX1, SY[0], SY[3], ZM, 'stair landing grating', [((SX1, SY[0]), (LX1, SY[0])), ((LX1, SY[0]), (LX1, SY[3])), ((LX1, SY[3]), (SX1 + 0.02, SY[3]))])
for q in ((SX1 + 0.06, SY[0] + 0.05), (LX1 - 0.05, SY[0] + 0.05), (SX1 + 0.06, SY[3] - 0.05), (LX1 - 0.05, SY[3] - 0.05)):
    ibeam((q[0], q[1], 0.05), (q[0], q[1], ZM - 0.04), 0.07, 0.07, 'back', 'stair column'); box((q[0] - 0.08, q[1] - 0.08, 0), (q[0] + 0.08, q[1] + 0.08, 0.05), 'back', 'stair footing', 'snow')
GY1 = tc[1] - D                                                    # the gangway reaches the far edge of the sheave deck
platform(GX0, GX1, SY[2], GY1, deck, 'gangway grating', [((GX0, SY[2]), (GX0, GY1)), ((GX1, SY[3]), (GX1, GY1)), ((GX0, SY[2]), (GX1 - 0.02, SY[2]))])
for xx in (GX0 + 0.04, GX1 - 0.04):
    ibeam((xx, 1.25, 0.05), (xx, 1.25, deck - 0.04), 0.08, 0.08, 'back', 'gangway column'); box((xx - 0.09, 1.16, 0), (xx + 0.09, 1.34, 0.05), 'back', 'stair footing', 'snow')
    beam((xx, 1.25, deck - 0.55), (xx, SY[2] + 0.04, deck - 0.05), 0.045, 'back', 'gangway knee brace')
ibeam((GX0 + 0.04, 1.25, 1.9), (GX1 - 0.04, 1.25, 1.9), 0.06, 0.05, 'back', 'gangway column tie')
for yy, layer in ((cy - 0.16, 'back'), (cwy + 0.16, 'front')):      # two bearing girders (along x, just under the axle) on end posts outside the wheel circle;
    beam((sx - 0.56, yy, axle - 0.07), (sx + 0.56, yy, axle - 0.07), 0.06, layer, 'sheave bearing girder')   # the far one is drawn behind both wheels, the near one in front of both
    box((sx - 0.07, yy - 0.035, axle - 0.04), (sx + 0.07, yy + 0.035, axle + 0.07), layer, 'sheave bearing cap')
    for s in (-1, 1): beam((sx + s * 0.56, yy, deck + 0.08), (sx + s * 0.56, yy, axle - 0.04), 0.06, layer, 'sheave bearing girder')
beam((sx, cy - 0.2, axle), (sx, cwy + 0.2, axle), 0.08, 'back', 'sheave axle (fixed; both wheels run loose on it, they turn in opposite directions)', 'gloss', True)
wheel((sx, cy, axle), R, 0.07, 'p_sheave1', 'sheave 1'); wheel((sx, cwy, axle), R, 0.07, 'p_sheave2', 'sheave 2')
P['sheave1'] = px(sx, cy, axle); P['sheave2'] = px(sx, cwy, axle)
for i, lamp in enumerate([(tc[0] + D, tc[1] + D, deck + 0.75), (tc[0] + D, tc[1] - D, deck + 0.75)]): beam((lamp[0], lamp[1], deck + 0.08), lamp, 0.04, 'front' if i == 0 else 'back', 'lamp post', '', True); box((lamp[0] - 0.1, lamp[1] - 0.06, lamp[2] - 0.05), (lamp[0] + 0.1, lamp[1] + 0.06, lamp[2] + 0.07), 'front' if i == 0 else 'back', 'floodlight', 'light')
# cage guides and keps (landing catches) at the bank
for gd in H['guides']: beam((lx(gd[0]), ly(gd[1]), 0.02), (lx(gd[0]), ly(gd[1]), deck), 0.05, 'back', 'cage guide rail', 'gloss')
for s in (-1, 1): box((cx + s * 0.44 - 0.07, cy - 0.26, bank - 0.1), (cx + s * 0.44 + 0.07, cy - 0.14, bank - 0.02), 'back', 'keps housing')
# bank gate: one leaf hinged on a post at the far side of the tub track; modelled OPEN (along +x); closed it bars the +x side of the shaft
HGX, HGY, GL = cx + C_HW + 0.1, cy - 0.3, 0.62
ibeam((HGX, HGY, bank - 0.01), (HGX, HGY, bank + 0.62), 0.06, 0.06, 'back', 'bank gate hinge post')
for h in (0.08, 0.3, 0.52): cyl((HGX + 0.045, HGY, bank + h), (HGX + GL, HGY, bank + h), 0.016, 'p_bankgate', 'bank gate')
for f in (0.07, 0.3, 0.53, 0.76, 1.0): cyl((HGX + GL * f, HGY, bank + 0.08), (HGX + GL * f, HGY, bank + 0.52), 0.014 if 0.1 < f < 1 else 0.018, 'p_bankgate', 'bank gate')
P['bankgate_hinge'] = px(HGX, HGY, bank)
# winding engine on its foundation: motor - shaft - gearbox - drum (two rope sections) - brake; open shed behind it
dx_, dz = lx(H['drum'][0]), H['drum'][2]; hy0, hy1 = ly(H['house']['min'][1]), ly(H['house']['max'][1]); hz = H['house']['max'][2]
box((0.1, hy0, 0), (0.92, hy1, 0.1), 'back', 'engine foundation', 'snow'); box((0.1, hy0, 0.1), (0.16, hy1, hz), 'back', 'engine house wall'); box((0.1, hy0, 0.1), (0.92, hy0 + 0.06, hz), 'back', 'engine house wall')
poly([(0.06, hy0 - 0.05, hz + 0.22), (0.34, hy0 - 0.05, hz + 0.08), (0.34, hy1 + 0.05, hz + 0.08), (0.06, hy1 + 0.05, hz + 0.22)], [(0, 1, 2, 3)], 'back', 'engine house roof', 'snow', 0.05)
box((0.16, ly(H['house']['max'][1]) - 0.5, 0.7), (0.165, ly(H['house']['max'][1]) - 0.2, 1.05), 'back', 'engine house window', 'light')
my, gy, by_ = ly(H['motor'][1]), ly(H['gearbox'][1]), ly(H['brake'][1]); dy0, dy1 = ly(H['drumY'][0]), ly(H['drumY'][1])
beam((dx_, my - 0.16, dz), (dx_, my + 0.1, dz), 0.3, 'back', 'winding motor', '', True); box((dx_ - 0.17, my - 0.14, 0.1), (dx_ + 0.17, my + 0.08, dz - 0.1), 'back', 'motor base')
for k in range(5): cyl((dx_, my - 0.13 + k * 0.045, dz), (dx_, my - 0.115 + k * 0.045, dz), 0.165, 'back', 'motor cooling fin')
box((dx_ - 0.2, gy - 0.07, 0.1), (dx_ + 0.2, gy + 0.11, dz + 0.22), 'back', 'gear casing (12 : 1, split at the shaft line)'); box((dx_ - 0.225, gy - 0.095, dz - 0.02), (dx_ + 0.225, gy + 0.135, dz + 0.02), 'back', 'gear casing flange')
box((dx_ - 0.12, gy - 0.04, dz + 0.22), (dx_ + 0.12, gy + 0.08, dz + 0.245), 'back', 'inspection cover'); cyl((dx_ - 0.06, gy + 0.02, dz + 0.245), (dx_ + 0.06, gy + 0.02, dz + 0.245), 0.014, 'back', 'inspection cover')
for u in (-1, 1):
    for v_ in (-1, 1): cyl((dx_ + u * 0.205, gy + 0.02 + v_ * 0.1, dz - 0.03), (dx_ + u * 0.205, gy + 0.02 + v_ * 0.1, dz + 0.05), 0.018, 'back', 'gear casing bolt', 'gloss')
box((dx_ - 0.07, my - 0.09, dz + 0.14), (dx_ + 0.07, my + 0.03, dz + 0.22), 'back', 'motor terminal box'); cyl((dx_ - 0.07, my - 0.03, dz + 0.18), (dx_ - 0.11, my - 0.03, dz + 0.18), 0.03, 'back', 'cable gland')
WX = 0.16                                                          # inner face of the engine house wall
cyl((dx_ - 0.11, my - 0.03, dz + 0.18), (WX + 0.07, my - 0.03, dz + 0.18), 0.018, 'back', 'power conduit')
box((WX, my - 0.16, 0.6), (WX + 0.07, my + 0.1, 1.0), 'back', 'switch cabinet (motor starter)')
MX, MY, MZ = 0.3, hy0 - 0.22, 2.3                                  # feed mast outside the house: three wires arrive here from outside the plot (the game draws the wires)
cyl((MX, MY, 0), (MX, MY, MZ), 0.035, 'back', 'power feed mast'); box((MX - 0.03, MY - 0.28, MZ - 0.2), (MX + 0.03, MY + 0.28, MZ - 0.14), 'back', 'power feed crossarm')
for u in (-0.22, 0, 0.22): cyl((MX, MY + u, MZ - 0.14), (MX, MY + u, MZ - 0.05), 0.022, 'back', 'insulator')
for a, b in (((MX + 0.045, MY, MZ - 0.3), (MX + 0.045, MY, 1.1)), ((MX + 0.045, MY, 1.1), (MX + 0.045, hy0 + 0.1, 1.1)), ((MX + 0.045, hy0 + 0.1, 1.1), (WX + 0.035, hy0 + 0.1, 1.1)), ((WX + 0.035, hy0 + 0.1, 1.1), (WX + 0.035, my - 0.1, 1.1)), ((WX + 0.035, my - 0.1, 1.1), (WX + 0.035, my - 0.1, 1.0))): cyl(a, b, 0.016, 'back', 'power conduit')
cyl((MX + 0.045, hy0 - 0.03, 1.1), (MX + 0.045, hy0 + 0.09, 1.1), 0.03, 'back', 'wall cable gland')
P['power_feed'] = px(MX, MY, MZ - 0.05)
beam((dx_, my, dz), (dx_, by_ + 0.12, dz), 0.07, 'back', 'drive shaft', 'gloss', True)
for yy in (dy0 - 0.07, dy1 + 0.07): box((dx_ - 0.1, yy - 0.04, 0.1), (dx_ + 0.1, yy + 0.04, dz + 0.02), 'back', 'drum bearing pedestal'); box((dx_ - 0.08, yy - 0.045, dz + 0.02), (dx_ + 0.08, yy + 0.045, dz + 0.085), 'back', 'drum bearing cap')
bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=48, radius1=H['drumR'], radius2=H['drumR'], depth=dy1 - dy0); o = mesh_obj('drum', bm); o.location = G(dx_, (dy0 + dy1) / 2, dz); o.rotation_euler = (0, math.pi / 2, 0); add(o, 'p_drum', 'winding drum')
for yy in (dy0, (dy0 + dy1) / 2, dy1):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=48, radius1=H['drumR'] + 0.06, radius2=H['drumR'] + 0.06, depth=0.03); o = mesh_obj('flange', bm); o.location = G(dx_, yy, dz); o.rotation_euler = (0, math.pi / 2, 0); add(o, 'p_drum', 'winding drum')
bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=48, radius1=0.24, radius2=0.24, depth=0.04); o = mesh_obj('brake disc', bm); o.location = G(dx_, by_, dz); o.rotation_euler = (0, math.pi / 2, 0); add(o, 'p_drum', 'brake disc', 'gloss')
for s in (-1, 1): box((dx_ + s * 0.25 - 0.04, by_ - 0.06, dz - 0.16), (dx_ + s * 0.25 + 0.04, by_ + 0.06, dz + 0.16), 'back', 'brake caliper'); box((dx_ + s * 0.25 - 0.05, by_ - 0.07, 0.1), (dx_ + s * 0.25 + 0.05, by_ + 0.07, dz - 0.16), 'back', 'brake stand')
P['drum'] = px(dx_, (dy0 + dy1) / 2, dz); P['rope1Drum'] = px(lx(H['rope1'][0][0]), cy, H['rope1'][0][1]); P['rope1Sheave'] = px(lx(H['rope1'][1][0]), cy, H['rope1'][1][1]); P['rope2Drum'] = px(lx(H['rope2'][0][0]), cwy, H['rope2'][0][1]); P['rope2Sheave'] = px(lx(H['rope2'][1][0]), cwy, H['rope2'][1][1])
# bank (tipping floor) with rails, ram, tippler pivot stand and hydraulic cylinder
pvx = lx(TP['pivot'][0]); x0b = cx + 0.36; x1b = pvx - TP['tubL'] - 0.07    # 0.02 more gap than in 004: the cradle end touched the bank floor
box((x0b, cy - 0.4, bank - 0.07), (x1b, cy + 0.4, bank - 0.01), 'back', 'bank floor', 'snow')
for s in (-1, 1):
    beam((x0b, cy + s * 0.11, bank), (x1b, cy + s * 0.11, bank), 0.025, 'back', 'bank rail', 'gloss'); beam((x0b + 0.05, cy + s * 0.36, 0), (x0b + 0.05, cy + s * 0.36, bank - 0.07), 0.07, 'back' if s < 0 else 'front', 'bank column')   # 0.09 in 004; slimmer to keep the cage window at its limit
    beam((pvx, cy + s * 0.62, 0), (pvx, cy + s * 0.62, bank), 0.1, 'back' if s < 0 else 'front', 'tippler pivot post'); box((pvx - 0.12, cy + s * 0.62 - 0.12, 0), (pvx + 0.12, cy + s * 0.62 + 0.12, 0.1), 'back' if s < 0 else 'front', 'footing', 'snow')
beam((x0b, cy + 0.4, bank + 0.5), (x1b, cy + 0.4, bank + 0.5), 0.035, 'front', 'bank railing', 'gloss', True); beam((x0b, cy + 0.4, bank), (x0b, cy + 0.4, bank + 0.5), 0.035, 'front', 'bank railing', '', True); beam((x1b, cy + 0.4, bank), (x1b, cy + 0.4, bank + 0.5), 0.035, 'front', 'bank railing', '', True)
rx = lx(TP['ramOut']['x0']); beam((rx - 0.35, cy, bank + 0.2), (rx + 0.25, cy, bank + 0.2), 0.12, 'back', 'tub ram cylinder', '', True); beam((rx - 0.3, cy, bank - 1.0), (rx - 0.3, cy, bank + 0.2), 0.08, 'back', 'ram bracket'); beam((rx - 0.3, cy, bank - 1.0), (tc[0] - 0.8, cy, bank - 1.0), 0.08, 'back', 'ram bracket')
cb = TP['cylinder']['base']; CB = (lx(cb[0]), cy, cb[1]); EYE = (pvx - TP['tubL'] * 0.8, cy, bank - 0.075)       # trunnion on the stand; rod eye under the cradle (same place as in the preview)
BARREL, ROD = 0.42, 0.46                                           # fixed lengths: the barrel never changes, the rod slides out of it
def cyl_axis(th):                                                  # rod eye for a cradle angle th (the far end rises)
    ex, ez = EYE[0] - pvx, EYE[2] - bank; return (pvx + ex * math.cos(th) + ez * math.sin(th), cy, bank - ex * math.sin(th) + ez * math.cos(th))
cyl(CB, towards(CB, EYE, BARREL), 0.06, 'p_cylinder', 'tipping cylinder barrel'); cyl(towards(CB, EYE, BARREL - 0.03), towards(CB, EYE, BARREL), 0.07, 'p_cylinder', 'tipping cylinder gland'); cyl((CB[0], cy - 0.09, CB[2]), (CB[0], cy + 0.09, CB[2]), 0.03, 'p_cylinder', 'tipping cylinder trunnion pin', 'gloss')
cyl(EYE, towards(EYE, CB, ROD), 0.028, 'p_rod', 'tipping cylinder rod', 'gloss'); cyl((EYE[0], cy - 0.05, EYE[2]), (EYE[0], cy + 0.05, EYE[2]), 0.04, 'p_rod', 'tipping cylinder rod eye')
box((CB[0] - 0.1, cy - 0.13, 0), (CB[0] + 0.1, cy - 0.08, CB[2] + 0.045), 'back', 'cylinder stand'); box((CB[0] - 0.1, cy + 0.08, 0), (CB[0] + 0.1, cy + 0.13, CB[2] + 0.045), 'back', 'cylinder stand'); box((CB[0] - 0.14, cy - 0.17, 0), (CB[0] + 0.14, cy + 0.17, 0.05), 'back', 'cylinder stand footing', 'snow')
PPX, PPY = CB[0] - 0.12, 1.3                                       # hydraulic power pack: tank, pump motor, two pipes to a manifold on the stand, two hoses to the barrel
box((PPX - 0.2, PPY - 0.15, 0), (PPX + 0.2, PPY + 0.15, 0.3), 'back', 'hydraulic tank'); cyl((PPX - 0.12, PPY, 0.38), (PPX + 0.08, PPY, 0.38), 0.075, 'back', 'hydraulic pump motor'); box((PPX + 0.08, PPY - 0.06, 0.3), (PPX + 0.17, PPY + 0.06, 0.44), 'back', 'hydraulic pump')
MB = (CB[0] - 0.06, cy - 0.13, CB[2] - 0.12)
box((MB[0] - 0.05, MB[1] - 0.03, MB[2] - 0.04), (MB[0] + 0.05, MB[1], MB[2] + 0.04), 'back', 'hydraulic manifold')
for k, u in enumerate((-0.025, 0.025)):
    q0 = (PPX + 0.125 + u, PPY + 0.06, 0.4); q1 = (q0[0], MB[1] - 0.045 + u, q0[2]); q2 = (MB[0] + u, q1[1], q0[2]); q3 = (MB[0] + u, q1[1], MB[2])
    for a, b in ((q0, q1), (q1, q2), (q2, q3), (q3, (MB[0] + u, MB[1] - 0.03, MB[2]))): cyl(a, b, 0.013, 'back', 'hydraulic pipe', 'gloss')
    port = towards(CB, EYE, 0.06 + k * 0.24); mid = (MB[0] + u, cy - 0.16, CB[2] + 0.13 + k * 0.1)
    for a, b in (((MB[0] + u, MB[1] - 0.03, MB[2] + 0.04), (MB[0] + u, cy - 0.16, MB[2] + 0.06)), ((MB[0] + u, cy - 0.16, MB[2] + 0.06), mid), (mid, (port[0], cy - 0.055, port[2] + 0.02))): cyl(a, b, 0.012, 'back', 'hydraulic hose')
P['cyl_base'] = px(*CB); P['rod_eye'] = px(*EYE)
# tippler cradle (movable, pivots at its +x end)
for s in (-1, 1): beam((pvx - TP['tubL'] - 0.02, cy + s * 0.17, bank - 0.03), (pvx, cy + s * 0.17, bank - 0.03), 0.06, 'p_tippler', 'tippler cradle'); beam((pvx - TP['tubL'] - 0.02, cy + s * 0.11, bank), (pvx, cy + s * 0.11, bank), 0.025, 'p_tippler', 'tippler cradle', 'gloss')
beam((pvx - TP['tubL'] - 0.02, cy - 0.17, bank - 0.03), (pvx - TP['tubL'] - 0.02, cy + 0.17, bank - 0.03), 0.06, 'p_tippler', 'tippler cradle'); beam((pvx, cy - 0.62, bank - 0.03), (pvx, cy + 0.62, bank - 0.03), 0.07, 'back', 'tippler pivot shaft', 'gloss', True)
P['tippler'] = px(pvx, cy, bank); P['bank'] = px(cx, cy, bank); P['shaft'] = px(cx, cy, 0.1)
# chute, hopper on four columns, gate frame, loading spoon
def trough(sg, half, comp, wallh=0.14, fronth=0.06, cap=9.0):               # the wall towards the viewer is low so the sliding ore stays visible
    a = (lx(sg[0]), sg[1]); b = (lx(sg[2]), sg[3])
    poly([(a[0], cy - half, a[1]), (b[0], cy - half, b[1]), (b[0], cy + half, b[1]), (a[0], cy + half, a[1])], [(0, 1, 2, 3)], 'back', comp, '', 0.03)
    poly([(a[0], cy - half, a[1]), (b[0], cy - half, b[1]), (b[0], cy - half, min(cap, b[1] + wallh)), (a[0], cy - half, min(cap, a[1] + wallh))], [(0, 1, 2, 3)], 'back', comp, '', 0.03)
    poly([(a[0], cy + half, a[1]), (b[0], cy + half, b[1]), (b[0], cy + half, b[1] + fronth), (a[0], cy + half, a[1] + fronth)], [(0, 1, 2, 3)], 'front', comp, '', 0.03)
trough(SEG[0], 0.2, 'tippler chute'); trough(SEG[1], 0.215, 'loading spoon', 0.1, 0.06, HM['z0'] - 0.045)   # wider than the gate plate; the far wall stays below the plate, which slides out over it
hc = (lx(HM['c'][0]), ly(HM['c'][1])); h0, h1, z0, z1 = HM['h0'], HM['h1'], HM['z0'], HM['z1']
def hq(hw, z): return [(hc[0] - hw, hc[1] - hw, z), (hc[0] + hw, hc[1] - hw, z), (hc[0] + hw, hc[1] + hw, z), (hc[0] - hw, hc[1] + hw, z)]
tq, bq = hq(h1, z1), hq(h0, z0)
for i, layer in enumerate(['back', 'front', 'front', 'back']):      # walls -y, +x, +y, -x
    j = (i + 1) % 4; poly([tq[i], tq[j], bq[j], bq[i]], [(0, 1, 2, 3)], layer, 'ore hopper', '', 0.04)
for i, s in enumerate([(-1, -1), (1, -1), (1, 1), (-1, 1)]):
    layer = 'front' if s == (1, 1) else 'back'; beam((hc[0] + s[0] * (h1 - 0.03), hc[1] + s[1] * (h1 - 0.03), 0), (hc[0] + s[0] * (h1 - 0.03), hc[1] + s[1] * (h1 - 0.03), z1 - 0.02), 0.09, layer, 'hopper column')
for a, b, layer in FACES: beam((hc[0] + a[0] * (h1 - 0.03), hc[1] + a[1] * (h1 - 0.03), z1 - 0.05), (hc[0] + b[0] * (h1 - 0.03), hc[1] + b[1] * (h1 - 0.03), z1 - 0.05), 0.06, layer, 'hopper rim')
box((hc[0] - 0.2, hc[1] - 0.72, z0 - 0.05), (hc[0] + 0.2, hc[1] - 0.18, z0 - 0.02), 'back', 'gate guide'); beam((hc[0], hc[1] - 1.0, z0 - 0.02), (hc[0], hc[1] - 0.6, z0 - 0.02), 0.08, 'back', 'gate cylinder', '', True)
box((hc[0] - 0.17, hc[1] - 0.17, z0 - 0.035), (hc[0] + 0.17, hc[1] + 0.17, z0 - 0.005), 'p_gate', 'gate plate', 'gloss')
P['hopperTop'] = px(hc[0], hc[1], z1); P['gate'] = px(hc[0], hc[1], z0); P['outlet'] = px(lx(SEG[1][2]), cy, SEG[1][3]); P['beltStart'] = px(3.9, cy, 0.55); P['chute_start'] = px(lx(SEG[0][0]), cy, SEG[0][1]); P['chute_end'] = px(lx(SEG[0][2]), cy, SEG[0][3])
# movable: cage (at the bank), tub (in the cage position on the bank rails), counterweight (at ground level)
C = H['cage']; hw = C['w'] / 2
box((cx - hw, cy - hw, bank), (cx + hw, cy + hw, bank + 0.04), 'p_cage', 'cage'); box((cx - hw, cy - hw, bank + C['h'] - 0.04), (cx + hw, cy + hw, bank + C['h']), 'p_cage', 'cage')
for s in [(-1, -1), (1, -1), (-1, 1), (1, 1)]: beam((cx + s[0] * (hw - 0.02), cy + s[1] * (hw - 0.02), bank), (cx + s[0] * (hw - 0.02), cy + s[1] * (hw - 0.02), bank + C['h']), 0.04, 'p_cage', 'cage')
for s in (-1, 1): beam((cx - hw + 0.02, cy + s * (hw - 0.02), bank + 0.45), (cx + hw - 0.02, cy + s * (hw - 0.02), bank + 0.45), 0.03, 'p_cage', 'cage'); beam((cx - hw, cy + s * 0.11, bank + 0.04), (cx + hw, cy + s * 0.11, bank + 0.04), 0.025, 'p_cage', 'cage', 'gloss')
beam((cx, cy, bank + C['h']), (cx, cy, bank + C['h'] + 0.12), 0.06, 'p_cage', 'cage', '', True); P['cage_anchor'] = px(cx, cy, bank); P['cage_rope_point'] = px(cx, cy, bank + C['h'] + 0.12)
tx = cx + 1.6; tl, tw, th, tf = TP['tubL'], TP['tubW'], TP['tubH'], TP['floor']      # the tub is modelled beside the building, on its own
box((tx - tl / 2, cy - tw / 2, tf), (tx + tl / 2, cy + tw / 2, tf + 0.03), 'p_tub', 'tub'); box((tx - tl / 2, cy - tw / 2, tf), (tx - tl / 2 + 0.025, cy + tw / 2, th), 'p_tub', 'tub')
for s in (-1, 1): box((tx - tl / 2, cy + s * tw / 2 - (0.025 if s > 0 else 0), tf), (tx + tl / 2, cy + s * tw / 2 + (0.025 if s < 0 else 0), th), 'p_tub', 'tub')
box((tx + tl / 2 - 0.02, cy - tw / 2, tf + 0.02), (tx + tl / 2, cy + tw / 2, th), 'p_tub', 'tub end door (hinged at the top)')
for wx in (-0.13, 0.13):
    for s in (-1, 1): beam((tx + wx, cy + s * 0.11 - 0.015, 0.03), (tx + wx, cy + s * 0.11 + 0.015, 0.03), 0.06, 'p_tub', 'tub', 'gloss', True)
P['tub_anchor'] = px(tx, cy, 0)
box((cx - 0.12, cwy - 0.12, 0.2), (cx + 0.12, cwy + 0.12, 0.2 + H['counter']['h']), 'p_counter', 'counterweight'); P['counter_anchor'] = px(cx, cwy, 0.2)
# swept volumes of the moving parts (clearance reference, never part of the picture)
box((cx - hw - 0.03, cy - hw - 0.03, 0), (cx + hw + 0.03, cy + hw + 0.03, bank + C['h'] + 0.2), 'sweep', 'sweep: cage'); box((cx - 0.15, cwy - 0.15, 0), (cx + 0.15, cwy + 0.15, bank + 0.9), 'sweep', 'sweep: counterweight')
box((cx + hw, cy - 0.2, bank), (pvx, cy + 0.2, bank + 0.4), 'sweep', 'sweep: tub on the bank'); box((pvx - tl - 0.05, cy - 0.2, bank), (pvx + 0.1, cy + 0.2, bank + 0.62), 'sweep', 'sweep: tub tipping')
box((hc[0] - h1, hc[1] - h1, z1), (hc[0] + h1, hc[1] + h1, bank), 'sweep', 'sweep: falling ore'); box((sx - R - 0.03, cy - 0.06, axle - R - 0.03), (sx + R + 0.03, cwy + 0.06, axle + R + 0.03), 'sweep', 'sweep: sheaves')
json.dump({'_meta': {'canvas': CANVAS, 'anchor': ANCHOR, 'tile_px': [TILE, TILE // 2], 'height_px_per_tile': round(ZPX, 3), 'projection': 'orthographic, azimuth 45 deg, elevation 30 deg', 'plot_tiles': [4, 4], 'camera_distance_to_ground_target': CAMDIST, 'sun_towards': list(SUN)}, 'extra_points_px': {k: v for k, v in P.items() if '_' in k}}, open(out + '/mine_s3_meta.json', 'w'), indent=1)
json.dump({k: v for k, v in P.items() if '_' not in k}, open(out + '/mine_s3_ports.json', 'w'), indent=1)
# ---------------------------------------------------------------- render passes
vl = bpy.context.view_layer
def lc(name): return vl.layer_collection.children[name]
def render(name, show, cut=(), size=CANVAS):
    for n in cols: lc(n).exclude = n not in show and n not in cut
    for n in cols:
        if not lc(n).exclude: lc(n).holdout = n in cut
    S.render.resolution_x = S.render.resolution_y = size; S.render.filepath = f'{out}/{name}.png'; t0 = time.time(); bpy.ops.render.render(write_still=True); print('rendered', name, round(time.time() - t0, 1), 's', flush=True)
PARTS = [n for n in cols if n.startswith('p_')]; BUILD = ['back', 'front']
def look(material):
    for o, c, f in OBJ: o.data.materials[0] = MATS[o['kind']] if material else bpy.data.materials[o['clay']]
render('mine_s3_complete', BUILD + [p for p in PARTS if p != 'p_tub'])
render('mine_s3_back', ['back']); render('mine_s3_front', ['front'])
for p in PARTS: render('part_' + p[2:], [p])
look(True)
render('mine_s3_material', BUILD + [p for p in PARTS if p != 'p_tub']); render('mine_s3_material_back', ['back']); render('mine_s3_material_front', ['front'])
for p in PARTS: render('partm_' + p[2:], [p])
# ---- motion test: every part is moved through its travel; mesh-against-mesh intersection with the fixed structure (not a picture test)
def Tr(v): return Matrix.Translation(G(*v))
def rot_xz(pivot, phi): return Tr(pivot) @ Matrix.Rotation(phi, 4, 'X') @ Tr(pivot).inverted()      # turn in the game x-z plane: x' = x cos - z sin
def rot_xy(pivot, phi): return Tr(pivot) @ Matrix.Rotation(phi, 4, 'Z') @ Tr(pivot).inverted()
def pose_cyl(th):
    e = cyl_axis(th); a0 = math.atan2(EYE[2] - CB[2], EYE[0] - CB[0]); a1 = math.atan2(e[2] - CB[2], e[0] - CB[0]); return rot_xz(CB, a1 - a0), Tr(e) @ Matrix.Rotation(a1 - a0, 4, 'X') @ Tr(EYE).inverted()
TRAVEL = H['cage']['zBank'] - H['cage']['zBottom']
def poses(t):                                                      # t = 0 .. 1: cage from the collar to the bank, tippler from flat to full tilt, gates from closed to open
    th = t * TP['maxTilt']; mc, mr = pose_cyl(th)
    return {'p_cage': Tr((0, 0, (t - 1) * bank)), 'p_counter': Tr((0, 0, (1 - t) * bank)), 'p_tippler': rot_xz((pvx, cy, bank), -th), 'p_cylinder': mc, 'p_rod': mr, 'p_gate': Tr((0, -0.34 * t, 0)), 'p_bankgate': rot_xy((HGX, HGY, bank), -(1 - t) * math.pi / 2)}
BASE = {o.name: o.matrix_basis.copy() for o, c, f in OBJ}     # not matrix_world: objects of a collection that was never rendered have no evaluated matrix yet
def set_pose(ps):
    for o, c, f in OBJ: o.matrix_world = (ps[o['layer']] @ BASE[o.name]) if o['layer'] in ps else BASE[o.name]
    vl.update()
def tree(o): me = o.data; M_ = o.matrix_world; return BVHTree.FromPolygons([M_ @ v.co for v in me.vertices], [p.vertices[:] for p in me.polygons]), [M_ @ Vector(c) for c in o.bound_box]
def aabb(pts): return [min(p[i] for p in pts) for i in range(3)], [max(p[i] for p in pts) for i in range(3)]
vl.update(); FIXED = [(o, c) + tree(o) for o, c, f in OBJ if o['layer'] in BUILD and c != 'shaft opening']; FIXBB = [aabb(t[3]) for t in FIXED]
def hits(extra=None):
    found = set()
    for o, c, f in OBJ:
        L_ = o['layer']
        if not L_.startswith('p_') or L_ in ('p_tub', 'p_sheave1', 'p_sheave2', 'p_drum'): continue
        tr, pts = tree(o); lo, hi = aabb(pts)
        for (fo, fc, ft, fp), (flo, fhi) in zip(FIXED, FIXBB):
            if all(lo[i] <= fhi[i] and hi[i] >= flo[i] for i in range(3)) and tr.overlap(ft): found.add((c, fc))
    return found
motion = {'poses': {}, 'intended_contacts': {'tippler cradle | tippler pivot shaft': 'the cradle turns on this shaft', 'gate plate | gate guide': 'the plate slides in its guide', 'tipping cylinder trunnion pin | cylinder stand': 'the pin sits in the two cheeks of the stand', 'bank gate | bank gate hinge post': 'hinge', 'tipping cylinder barrel | hydraulic hose': 'the two hoses end on the barrel ports; the hoses are fixed in the model although the barrel swings by a few degrees', 'gate plate | gate guide': 'the plate slides in its guide'}}
os.makedirs(out + '/motion', exist_ok=True); S.cycles.samples = max(8, SAMPLES // 4)
for i, t in enumerate((0, 0.25, 0.5, 0.75, 1)):
    set_pose(poses(t)); motion['poses']['%d %%' % (t * 100)] = sorted('%s | %s' % h for h in hits()); render('motion/pose_%d' % i, BUILD + [p for p in PARTS if p != 'p_tub'])
ex = {}                                                              # extremes outside the five pictures
for name, ps in (('cage at the overshoot (+%.2f)' % H['cage']['overshoot'], {'p_cage': Tr((0, 0, H['cage']['overshoot']))}), ('cage at the shaft bottom (%.2f below the bank), counterweight at the top' % TRAVEL, {'p_cage': Tr((0, 0, -TRAVEL)), 'p_counter': Tr((0, 0, TRAVEL))}), ('counterweight 0.04 below its lowest place', {'p_counter': Tr((0, 0, -0.04))})):
    set_pose(ps); ex[name] = sorted('%s | %s' % h for h in hits())
motion['extremes'] = ex; allhits = set(h for v in list(motion['poses'].values()) + list(ex.values()) for h in v)
motion['unintended'] = sorted(h for h in allhits if h not in motion['intended_contacts']); motion['cylinder_length'] = {'barrel': BARREL, 'rod': ROD, 'eye_to_trunnion_flat': round(math.dist(CB, EYE), 4), 'eye_to_trunnion_full_tilt': round(math.dist(CB, cyl_axis(TP['maxTilt'])), 4)}
motion['cylinder_length']['rod_left_in_barrel_at_full_tilt'] = round(BARREL + ROD - motion['cylinder_length']['eye_to_trunnion_full_tilt'], 4); motion['cylinder_length']['rod_end_above_trunnion_flat'] = round(motion['cylinder_length']['eye_to_trunnion_flat'] - ROD, 4)
json.dump(motion, open(out + '/mine_s3_motion.json', 'w'), indent=1); print('motion: unintended intersections:', motion['unintended'], flush=True)
set_pose({}); S.cycles.samples = SAMPLES; look(False)
PIV = {'p_cage': ('cage_anchor', 'slides along z'), 'p_counter': ('counter_anchor', 'slides along z, opposite to the cage'), 'p_tub': ('tub_anchor', 'rolls along x; tips with the cradle'), 'p_sheave1': ('sheave1', 'turns about y'), 'p_sheave2': ('sheave2', 'turns about y, opposite to sheave 1'), 'p_drum': ('drum', 'turns about y'),
       'p_tippler': ('tippler', 'turns about y, 0 .. %.1f deg' % math.degrees(TP['maxTilt'])), 'p_gate': ('gate', 'slides along -y by 0.34'), 'p_cylinder': ('cyl_base', 'turns about y on its trunnion; length fixed'), 'p_rod': ('rod_eye', 'eye follows the cradle; slides in the barrel'), 'p_bankgate': ('bankgate_hinge', 'turns about z by 90 deg')}
comps_out = {}
for o, c, f in OBJ:
    L_ = o['layer']
    if L_ == 'sweep': continue
    e = comps_out.setdefault(c, {'version': VERSION, 'layer': L_, 'material': o['kind'], 'parent': 'mine_s3 building origin' if L_ in BUILD else L_[2:], 'origin_px': list(ANCHOR) if L_ in BUILD else P[PIV[L_][0]], 'origin_is': 'plot corner (0, 0, 0)' if L_ in BUILD else PIV[L_][0], 'scale_px_per_tile': [TILE / 2, TILE / 4, round(ZPX, 3)], 'objects': 0, 'flags': []})
    e['objects'] += 1; e['flags'] = sorted(set(e['flags']) | set(f.split()))
json.dump({'version': VERSION, 'units': 'game tiles, 1 tile = 2 m; pixel = 512 + (x - y) * 60, 440 + (x + y) * 30 - z * %.3f' % ZPX, 'pivots': {k[2:]: {'port': v[0], 'pixel': P[v[0]], 'motion': v[1]} for k, v in PIV.items()}, 'components': comps_out}, open(out + '/mine_s3_components.json', 'w'), indent=1)
bpy.ops.wm.save_as_mainfile(filepath=out + '/mine_s3.blend')
# data passes: one emission material reads either the object colour or a geometric quantity; no light, no anti-aliasing for the IDs
def emat(name, build):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); e = nt.nodes.new('ShaderNodeEmission'); nt.links.new(e.outputs[0], o.inputs[0]); build(nt, e); return m
def m_obj(nt, e): n = nt.nodes.new('ShaderNodeObjectInfo'); nt.links.new(n.outputs['Color'], e.inputs['Color'])
def m_normal(nt, e):
    n = nt.nodes.new('ShaderNodeNewGeometry'); a = nt.nodes.new('ShaderNodeVectorMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = (0.5, 0.5, 0.5); a.inputs[2].default_value = (0.5, 0.5, 0.5); nt.links.new(n.outputs['Normal'], a.inputs[0]); nt.links.new(a.outputs[0], e.inputs['Color'])
def m_depth(nt, e):
    n = nt.nodes.new('ShaderNodeCameraData'); r = nt.nodes.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = CAMDIST - 8; r.inputs['From Max'].default_value = CAMDIST + 8; r.inputs['To Min'].default_value = 1; r.inputs['To Max'].default_value = 0; nt.links.new(n.outputs['View Z Depth'], r.inputs['Value']); nt.links.new(r.outputs[0], e.inputs['Color'])
def m_ao(nt, e): n = nt.nodes.new('ShaderNodeAmbientOcclusion'); n.inputs['Distance'].default_value = 0.6; n.samples = 16; nt.links.new(n.outputs['AO'], e.inputs['Color'])
def m_snow(nt, e):
    n = nt.nodes.new('ShaderNodeNewGeometry'); s = nt.nodes.new('ShaderNodeSeparateXYZ'); r = nt.nodes.new('ShaderNodeMath'); r.operation = 'GREATER_THAN'; r.inputs[1].default_value = 0.5; nt.links.new(n.outputs['Normal'], s.inputs[0]); nt.links.new(s.outputs['Z'], r.inputs[0]); nt.links.new(r.outputs[0], e.inputs['Color'])
S.view_settings.view_transform = 'Raw'; S.cycles.use_denoising = False; S.render.dither_intensity = 0     # dither would change ID colours by 1 (it did in 004)
def data(name, mat, samples, show, filt=1.5, depth='8'):
    vl.material_override = mat; S.cycles.samples = samples; S.cycles.filter_width = filt; S.render.image_settings.color_depth = depth; render(name, show)
comps = sorted(set(c for _, c, _ in OBJ)); idc = {}
for i, c in enumerate(comps): k = i + 1; idc[c] = [(k * 37) % 256, (k * 91 + 60) % 256, (k * 151 + 120) % 256]
assert len(set(map(tuple, idc.values()))) == len(comps), 'two components share an ID colour'
for o, c, f in OBJ: o.color = (idc[c][0] / 255, idc[c][1] / 255, idc[c][2] / 255, 1)
data('mine_s3_id', emat('id', m_obj), 1, BUILD + [p for p in PARTS if p != 'p_tub'], 0.01)
data('mine_s3_sweep', emat('id2', m_obj), 1, ['sweep'], 0.01)
for o, c, f in OBJ: v = 1.0 if 'gloss' in f else 0.0; o.color = (v, v, v, 1)
data('mine_s3_mask_gloss', emat('gloss', m_obj), 4, BUILD)
for o, c, f in OBJ: v = 1.0 if 'light' in f else 0.0; o.color = (v, v, v, 1)
data('mine_s3_mask_lights', emat('lights', m_obj), 4, BUILD)
data('mine_s3_mask_snow', emat('snow', m_snow), 4, BUILD); data('mine_s3_normal', emat('normal', m_normal), 4, BUILD, 1.5, '16'); data('mine_s3_depth', emat('depth', m_depth), 4, BUILD, 1.5, '16'); data('mine_s3_ao', emat('ao', m_ao), 24, BUILD)
json.dump({'object_ids': {c: idc[c] for c in comps}, 'flags': {c: sorted(set(f for _, cc, f in OBJ if cc == c and f)) for c in comps}, 'depth': 'grey 1.0 = %d tiles nearer than the ground target, 0.0 = %d tiles farther; linear, along the view axis' % (8, 8), 'normal': 'rgb = Blender world normal * 0.5 + 0.5; Blender x = game y, Blender y = game x, z = up'}, open(out + '/mine_s3_passes.json', 'w'), indent=1)
# face-on wheel for the game (the game lays it into the tower plane itself)
vl.material_override = None; S.render.dither_intensity = 1; S.view_settings.view_transform = 'Standard'; S.cycles.samples = SAMPLES; S.cycles.use_denoising = True; S.cycles.filter_width = 1.5; S.render.image_settings.color_depth = '8'
cam.data.ortho_scale = 2 * R * 256 / 248; cam.location = G(sx, cy + 30, axle); cam.rotation_euler = (G(sx, cy, axle) - cam.location).to_track_quat('-Z', 'Z').to_euler()
render('wheel_face', ['p_sheave1'], size=256)
print('done', len(OBJ), 'objects,', len(comps), 'components')
