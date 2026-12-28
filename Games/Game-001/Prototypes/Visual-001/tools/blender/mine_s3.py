# Pipeline B: geometric 3D foundation of the level-40 mine (stage 3), generated from the mechanical design.
# Run:  python mine_s3.py <design.json> <out dir> [samples]      (python with the "bpy" module, or blender -b -P mine_s3.py -- ...)
# Positions are game tiles local to the building plot: x = screen lower right, y = screen lower left, z = up. 1 tile = 2 m.
# Output: transparent renders on the 1024 x 1024 building canvas (plot corner at pixel 512, 440): neutral clay with the
# reference light, back and front layer, every movable component alone, object-ID, depth, normal, ambient-occlusion,
# snow / gloss / lights masks, swept volumes of the moving parts, a face-on wheel, and the .blend file.
import bpy, bmesh, sys, json, math, time
from mathutils import Vector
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
cols = {}; OBJ = []                                                  # OBJ: (object, component name, flags)
def col(name):
    if name not in cols: c = bpy.data.collections.new(name); S.collection.children.link(c); cols[name] = c
    return cols[name]
def add(o, layer, comp, flags='', mat=None):
    o.data.materials.append(M[mat or ('part' if layer.startswith('p_') else 'clay')]); col(layer).objects.link(o); OBJ.append((o, comp, flags)); return o
def mesh_obj(name, bm): me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return bpy.data.objects.new(name, me)
def box(a, b, layer, comp, flags='', mat=None):                      # two opposite corners
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); o = mesh_obj(comp, bm); o.location = G((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); o.scale = (abs(b[1] - a[1]), abs(b[0] - a[0]), abs(b[2] - a[2])); return add(o, layer, comp, flags, mat)
def beam(a, b, th, layer, comp, flags='', rnd=False):
    A, B = G(*a), G(*b); v = B - A; bm = bmesh.new()
    if rnd: bmesh.ops.create_cone(bm, cap_ends=True, segments=24, radius1=th / 2, radius2=th / 2, depth=1)
    else: bmesh.ops.create_cube(bm, size=1)
    o = mesh_obj(comp, bm); o.location = (A + B) / 2; o.rotation_euler = v.to_track_quat('Z', 'Y').to_euler(); o.scale = (1, 1, v.length) if rnd else (th, th, v.length); return add(o, layer, comp, flags)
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
cwy, sx, axle = ly(H['counter']['y']), lx(H['sheave1'][0]), H['sheave1'][2]
tc = (cx, cy + 0.25)                                               # centre of the headframe
# shaft collar: curb round both compartments, dark openings
for a, b in [((cx - 0.45, cy - 0.45), (cx + 0.45, cy - 0.37)), ((cx - 0.45, cwy + 0.17), (cx + 0.45, cwy + 0.25)), ((cx - 0.45, cy - 0.45), (cx - 0.37, cwy + 0.25)), ((cx + 0.37, cy - 0.45), (cx + 0.45, cwy + 0.25))]:
    box((a[0], a[1], 0), (b[0], b[1], 0.12), 'back', 'collar', 'snow')
box((cx - 0.37, cy - 0.37, 0.0), (cx + 0.37, cwy + 0.17, 0.02), 'back', 'shaft opening', '', 'dark'); box((cx - 0.37, cy + 0.34, 0), (cx + 0.37, cy + 0.38, 0.1), 'back', 'collar')
# headframe: four tapered legs, ring beams, diagonal bracing on every face; the two faces towards the viewer are the front layer
HB, HT = 0.95, 0.6
def at(sx_, sy_, z): k = HB + (HT - HB) * z / deck; return (tc[0] + sx_ * k, tc[1] + sy_ * k, z)
for s in [(-1, -1), (1, -1), (-1, 1), (1, 1)]:
    layer = 'front' if s == (1, 1) else 'back'; beam(at(*s, 0.1), at(*s, deck), 0.15, layer, 'headframe leg'); box((at(*s, 0)[0] - 0.19, at(*s, 0)[1] - 0.19, 0), (at(*s, 0)[0] + 0.19, at(*s, 0)[1] + 0.19, 0.12), layer, 'leg footing', 'snow')
FACES = [((-1, -1), (1, -1), 'back'), ((-1, -1), (-1, 1), 'back'), ((1, -1), (1, 1), 'front'), ((-1, 1), (1, 1), 'front')]
levels = [0.9, 1.75, 2.6, 3.3, deck - 0.05]
for a, b, layer in FACES:
    for i, z0 in enumerate(levels):
        beam(at(*a, z0), at(*b, z0), 0.08 if layer == 'back' else 0.06, layer, 'ring beam')
        if i + 1 < len(levels) and not (layer == 'front' and z0 < 2.5 and a == (1, -1)):     # the lower +x face stays open: the tub leaves the cage there
            beam(at(*a, z0), at(*b, levels[i + 1]), 0.055 if layer == 'back' else 0.045, layer, 'bracing')
            if layer == 'back': beam(at(*b, z0), at(*a, levels[i + 1]), 0.055, layer, 'bracing')
for s in (-1, 1): beam((lx(PL[0] + 1.0), tc[1] + s * 0.55, 0.1), (tc[0] - 0.45, tc[1] + s * 0.42, deck), 0.12, 'back', 'backstay'); box((0.82, tc[1] + s * 0.55 - 0.16, 0), (1.14, tc[1] + s * 0.55 + 0.16, 0.12), 'back', 'backstay footing', 'snow')
# sheave deck: a frame with an open slot for the ropes, railing, bearing pedestals, common axle
D = 0.75
box((tc[0] - D, tc[1] - D, deck), (tc[0] + D, tc[1] - D + 0.24, deck + 0.08), 'back', 'deck', 'snow'); box((tc[0] - D, tc[1] + D - 0.24, deck), (tc[0] + D, tc[1] + D, deck + 0.08), 'front', 'deck', 'snow')
box((tc[0] + D - 0.3, tc[1] - D + 0.24, deck), (tc[0] + D, tc[1] + D - 0.24, deck + 0.08), 'front', 'deck', 'snow'); box((tc[0] - D, tc[1] - D + 0.24, deck), (tc[0] - D + 0.16, tc[1] + D - 0.24, deck + 0.08), 'back', 'deck', 'snow')
for (a, b, layer) in [((-1, -1), (1, -1), 'back'), ((-1, -1), (-1, 1), 'back'), ((1, -1), (1, 1), 'front'), ((-1, 1), (1, 1), 'front')]:
    for h in (0.3, 0.55): beam((tc[0] + a[0] * D, tc[1] + a[1] * D, deck + h), (tc[0] + b[0] * D, tc[1] + b[1] * D, deck + h), 0.035, layer, 'railing', 'gloss', True)
    for k in range(4): f = k / 3; beam((tc[0] + a[0] * D + (b[0] - a[0]) * D * f, tc[1] + a[1] * D + (b[1] - a[1]) * D * f, deck + 0.08), (tc[0] + a[0] * D + (b[0] - a[0]) * D * f, tc[1] + a[1] * D + (b[1] - a[1]) * D * f, deck + 0.55), 0.035, layer, 'railing', '', True)
for yy, layer in ((cy - 0.16, 'back'), (cwy + 0.16, 'front')):      # two bearing girders (along x, just under the axle) on end posts outside the wheel circle;
    beam((sx - 0.56, yy, axle - 0.07), (sx + 0.56, yy, axle - 0.07), 0.06, layer, 'sheave bearing girder')   # the far one is drawn behind both wheels, the near one in front of both
    for s in (-1, 1): beam((sx + s * 0.56, yy, deck + 0.08), (sx + s * 0.56, yy, axle - 0.04), 0.06, layer, 'sheave bearing girder')
beam((sx, cy - 0.2, axle), (sx, cwy + 0.2, axle), 0.08, 'back', 'sheave axle (fixed; both wheels run loose on it, they turn in opposite directions)', 'gloss', True)
wheel((sx, cy, axle), R, 0.07, 'p_sheave1', 'sheave 1'); wheel((sx, cwy, axle), R, 0.07, 'p_sheave2', 'sheave 2')
P['sheave1'] = px(sx, cy, axle); P['sheave2'] = px(sx, cwy, axle)
for i, lamp in enumerate([(tc[0] + D, tc[1] + D, deck + 0.75), (tc[0] + D, tc[1] - D, deck + 0.75)]): beam((lamp[0], lamp[1], deck + 0.08), lamp, 0.04, 'front' if i == 0 else 'back', 'lamp post', '', True); box((lamp[0] - 0.1, lamp[1] - 0.06, lamp[2] - 0.05), (lamp[0] + 0.1, lamp[1] + 0.06, lamp[2] + 0.07), 'front' if i == 0 else 'back', 'floodlight', 'light')
# cage guides and keps (landing catches) at the bank
for gd in H['guides']: beam((lx(gd[0]), ly(gd[1]), 0.02), (lx(gd[0]), ly(gd[1]), deck), 0.05, 'back', 'cage guide rail', 'gloss')
for s in (-1, 1): box((cx + s * 0.44 - 0.07, cy - 0.26, bank - 0.1), (cx + s * 0.44 + 0.07, cy - 0.14, bank - 0.02), 'back', 'keps housing')
# winding engine on its foundation: motor - shaft - gearbox - drum (two rope sections) - brake; open shed behind it
dx_, dz = lx(H['drum'][0]), H['drum'][2]; hy0, hy1 = ly(H['house']['min'][1]), ly(H['house']['max'][1]); hz = H['house']['max'][2]
box((0.1, hy0, 0), (0.92, hy1, 0.1), 'back', 'engine foundation', 'snow'); box((0.1, hy0, 0.1), (0.16, hy1, hz), 'back', 'engine house wall'); box((0.1, hy0, 0.1), (0.92, hy0 + 0.06, hz), 'back', 'engine house wall')
poly([(0.06, hy0 - 0.05, hz + 0.22), (0.34, hy0 - 0.05, hz + 0.08), (0.34, hy1 + 0.05, hz + 0.08), (0.06, hy1 + 0.05, hz + 0.22)], [(0, 1, 2, 3)], 'back', 'engine house roof', 'snow', 0.05)
box((0.16, ly(H['house']['max'][1]) - 0.5, 0.7), (0.165, ly(H['house']['max'][1]) - 0.2, 1.05), 'back', 'engine house window', 'light')
my, gy, by_ = ly(H['motor'][1]), ly(H['gearbox'][1]), ly(H['brake'][1]); dy0, dy1 = ly(H['drumY'][0]), ly(H['drumY'][1])
beam((dx_, my - 0.16, dz), (dx_, my + 0.1, dz), 0.3, 'back', 'winding motor', '', True); box((dx_ - 0.17, my - 0.14, 0.1), (dx_ + 0.17, my + 0.08, dz - 0.1), 'back', 'motor base')
box((dx_ - 0.2, gy - 0.07, 0.1), (dx_ + 0.2, gy + 0.11, dz + 0.22), 'back', 'gearbox'); beam((dx_, my, dz), (dx_, by_ + 0.12, dz), 0.07, 'back', 'drive shaft', 'gloss', True)
for yy in (dy0 - 0.07, dy1 + 0.07): box((dx_ - 0.1, yy - 0.04, 0.1), (dx_ + 0.1, yy + 0.04, dz + 0.05), 'back', 'drum bearing pedestal')
bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=48, radius1=H['drumR'], radius2=H['drumR'], depth=dy1 - dy0); o = mesh_obj('drum', bm); o.location = G(dx_, (dy0 + dy1) / 2, dz); o.rotation_euler = (0, math.pi / 2, 0); add(o, 'p_drum', 'winding drum')
for yy in (dy0, (dy0 + dy1) / 2, dy1):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=48, radius1=H['drumR'] + 0.06, radius2=H['drumR'] + 0.06, depth=0.03); o = mesh_obj('flange', bm); o.location = G(dx_, yy, dz); o.rotation_euler = (0, math.pi / 2, 0); add(o, 'p_drum', 'winding drum')
bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=48, radius1=0.24, radius2=0.24, depth=0.04); o = mesh_obj('brake disc', bm); o.location = G(dx_, by_, dz); o.rotation_euler = (0, math.pi / 2, 0); add(o, 'p_drum', 'brake disc', 'gloss')
for s in (-1, 1): box((dx_ + s * 0.25 - 0.04, by_ - 0.06, dz - 0.16), (dx_ + s * 0.25 + 0.04, by_ + 0.06, dz + 0.16), 'back', 'brake caliper'); box((dx_ + s * 0.25 - 0.05, by_ - 0.07, 0.1), (dx_ + s * 0.25 + 0.05, by_ + 0.07, dz - 0.16), 'back', 'brake stand')
P['drum'] = px(dx_, (dy0 + dy1) / 2, dz); P['rope1Drum'] = px(lx(H['rope1'][0][0]), cy, H['rope1'][0][1]); P['rope1Sheave'] = px(lx(H['rope1'][1][0]), cy, H['rope1'][1][1]); P['rope2Drum'] = px(lx(H['rope2'][0][0]), cwy, H['rope2'][0][1]); P['rope2Sheave'] = px(lx(H['rope2'][1][0]), cwy, H['rope2'][1][1])
# bank (tipping floor) with rails, ram, tippler pivot stand and hydraulic cylinder
pvx = lx(TP['pivot'][0]); x0b = cx + 0.36; x1b = pvx - TP['tubL'] - 0.03
box((x0b, cy - 0.4, bank - 0.07), (x1b, cy + 0.4, bank - 0.01), 'back', 'bank floor', 'snow')
for s in (-1, 1):
    beam((x0b, cy + s * 0.11, bank), (x1b, cy + s * 0.11, bank), 0.025, 'back', 'bank rail', 'gloss'); beam((x0b + 0.05, cy + s * 0.36, 0), (x0b + 0.05, cy + s * 0.36, bank - 0.07), 0.09, 'back' if s < 0 else 'front', 'bank column')
    beam((pvx, cy + s * 0.62, 0), (pvx, cy + s * 0.62, bank), 0.1, 'back' if s < 0 else 'front', 'tippler pivot post'); box((pvx - 0.12, cy + s * 0.62 - 0.12, 0), (pvx + 0.12, cy + s * 0.62 + 0.12, 0.1), 'back' if s < 0 else 'front', 'footing', 'snow')
beam((x0b, cy + 0.4, bank + 0.5), (x1b, cy + 0.4, bank + 0.5), 0.035, 'front', 'bank railing', 'gloss', True); beam((x0b, cy + 0.4, bank), (x0b, cy + 0.4, bank + 0.5), 0.035, 'front', 'bank railing', '', True); beam((x1b, cy + 0.4, bank), (x1b, cy + 0.4, bank + 0.5), 0.035, 'front', 'bank railing', '', True)
rx = lx(TP['ramOut']['x0']); beam((rx - 0.35, cy, bank + 0.2), (rx + 0.25, cy, bank + 0.2), 0.12, 'back', 'tub ram cylinder', '', True); beam((rx - 0.3, cy, bank - 1.0), (rx - 0.3, cy, bank + 0.2), 0.08, 'back', 'ram bracket'); beam((rx - 0.3, cy, bank - 1.0), (tc[0] - 0.8, cy, bank - 1.0), 0.08, 'back', 'ram bracket')
cb = TP['cylinder']['base']; beam((lx(cb[0]), cy, cb[1]), (lx(cb[0]) + 0.1, cy, cb[1] + 0.3), 0.11, 'back', 'tipping cylinder', '', True); box((lx(cb[0]) - 0.1, cy - 0.1, 0), (lx(cb[0]) + 0.1, cy + 0.1, cb[1]), 'back', 'cylinder stand')
# tippler cradle (movable, pivots at its +x end)
for s in (-1, 1): beam((pvx - TP['tubL'] - 0.02, cy + s * 0.17, bank - 0.03), (pvx, cy + s * 0.17, bank - 0.03), 0.06, 'p_tippler', 'tippler cradle'); beam((pvx - TP['tubL'] - 0.02, cy + s * 0.11, bank), (pvx, cy + s * 0.11, bank), 0.025, 'p_tippler', 'tippler cradle', 'gloss')
beam((pvx - TP['tubL'] - 0.02, cy - 0.17, bank - 0.03), (pvx - TP['tubL'] - 0.02, cy + 0.17, bank - 0.03), 0.06, 'p_tippler', 'tippler cradle'); beam((pvx, cy - 0.62, bank - 0.03), (pvx, cy + 0.62, bank - 0.03), 0.07, 'back', 'tippler pivot shaft', 'gloss', True)
P['tippler'] = px(pvx, cy, bank); P['bank'] = px(cx, cy, bank); P['shaft'] = px(cx, cy, 0.1)
# chute, hopper on four columns, gate frame, loading spoon
def trough(sg, half, comp, wallh=0.14, fronth=0.06):               # the wall towards the viewer is low so the sliding ore stays visible
    a = (lx(sg[0]), sg[1]); b = (lx(sg[2]), sg[3])
    poly([(a[0], cy - half, a[1]), (b[0], cy - half, b[1]), (b[0], cy + half, b[1]), (a[0], cy + half, a[1])], [(0, 1, 2, 3)], 'back', comp, '', 0.03)
    poly([(a[0], cy - half, a[1]), (b[0], cy - half, b[1]), (b[0], cy - half, b[1] + wallh), (a[0], cy - half, a[1] + wallh)], [(0, 1, 2, 3)], 'back', comp, '', 0.03)
    poly([(a[0], cy + half, a[1]), (b[0], cy + half, b[1]), (b[0], cy + half, b[1] + fronth), (a[0], cy + half, a[1] + fronth)], [(0, 1, 2, 3)], 'front', comp, '', 0.03)
trough(SEG[0], 0.2, 'tippler chute'); trough(SEG[1], 0.17, 'loading spoon', 0.1)
hc = (lx(HM['c'][0]), ly(HM['c'][1])); h0, h1, z0, z1 = HM['h0'], HM['h1'], HM['z0'], HM['z1']
def hq(hw, z): return [(hc[0] - hw, hc[1] - hw, z), (hc[0] + hw, hc[1] - hw, z), (hc[0] + hw, hc[1] + hw, z), (hc[0] - hw, hc[1] + hw, z)]
tq, bq = hq(h1, z1), hq(h0, z0)
for i, layer in enumerate(['back', 'front', 'front', 'back']):      # walls -y, +x, +y, -x
    j = (i + 1) % 4; poly([tq[i], tq[j], bq[j], bq[i]], [(0, 1, 2, 3)], layer, 'ore hopper', '', 0.04)
for i, s in enumerate([(-1, -1), (1, -1), (1, 1), (-1, 1)]):
    layer = 'front' if s == (1, 1) else 'back'; beam((hc[0] + s[0] * (h1 - 0.03), hc[1] + s[1] * (h1 - 0.03), 0), (hc[0] + s[0] * (h1 - 0.03), hc[1] + s[1] * (h1 - 0.03), z1 - 0.02), 0.09, layer, 'hopper column')
for a, b, layer in FACES: beam((hc[0] + a[0] * (h1 - 0.03), hc[1] + a[1] * (h1 - 0.03), z1 - 0.05), (hc[0] + b[0] * (h1 - 0.03), hc[1] + b[1] * (h1 - 0.03), z1 - 0.05), 0.06, layer, 'hopper rim')
box((hc[0] - 0.2, hc[1] - 0.72, z0 - 0.05), (hc[0] + 0.2, hc[1] - 0.18, z0 - 0.02), 'back', 'gate guide'); beam((hc[0], hc[1] - 1.0, z0 - 0.02), (hc[0], hc[1] - 0.6, z0 - 0.02), 0.08, 'back', 'gate cylinder', '', True)
box((hc[0] - 0.17, hc[1] - 0.17, z0 - 0.03), (hc[0] + 0.17, hc[1] + 0.17, z0), 'p_gate', 'gate plate', 'gloss')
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
render('mine_s3_complete', BUILD + [p for p in PARTS if p != 'p_tub'])
render('mine_s3_back', ['back']); render('mine_s3_front', ['front'])
for p in PARTS: render('part_' + p[2:], [p])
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
S.view_settings.view_transform = 'Raw'; S.cycles.use_denoising = False
def data(name, mat, samples, show, filt=1.5, depth='8'):
    vl.material_override = mat; S.cycles.samples = samples; S.cycles.filter_width = filt; S.render.image_settings.color_depth = depth; render(name, show)
comps = sorted(set(c for _, c, _ in OBJ)); idc = {}
for i, c in enumerate(comps): k = i + 1; idc[c] = [(k * 37) % 256, (k * 91 + 60) % 256, (k * 151 + 120) % 256]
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
vl.material_override = None; S.view_settings.view_transform = 'Standard'; S.cycles.samples = SAMPLES; S.cycles.use_denoising = True; S.cycles.filter_width = 1.5; S.render.image_settings.color_depth = '8'
cam.data.ortho_scale = 2 * R * 256 / 248; cam.location = G(sx, cy + 30, axle); cam.rotation_euler = (G(sx, cy, axle) - cam.location).to_track_quat('-Z', 'Z').to_euler()
render('wheel_face', ['p_sheave1'], size=256)
print('done', len(OBJ), 'objects,', len(comps), 'components')
