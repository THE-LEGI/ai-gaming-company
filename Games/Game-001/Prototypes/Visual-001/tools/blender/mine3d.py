# Proof of method: a mine headframe built from code in Blender, rendered as registered isometric sprite layers.
# Run: python mine3d.py <out dir> [samples]
# All positions are game tiles local to the building plot: x = screen lower right, y = screen lower left, z = up.
import bpy, bmesh, sys, json, math, time
from mathutils import Vector
out = sys.argv[1]; SAMPLES = int(sys.argv[2]) if len(sys.argv) > 2 else 48
CANVAS, TILE, ANCHOR = 1024, 120, (512, 300)
ZPX = TILE / math.sqrt(2) * math.cos(math.radians(30))            # screen pixels per tile of height (73.48)
def G(x, y, z): return Vector((y, x, z))                           # game -> Blender
def px(x, y, z): return [round(ANCHOR[0] + (x - y) * TILE / 2, 1), round(ANCHOR[1] + (x + y) * TILE / 4 - z * ZPX, 1)]
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = SAMPLES; S.cycles.use_denoising = True
S.render.resolution_x = S.render.resolution_y = CANVAS; S.render.film_transparent = True; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'
S.view_settings.view_transform = 'Standard'; S.render.threads_mode = 'AUTO'
# Camera: orthographic, 45 degrees round, 30 degrees above the horizon = exact 2:1 tiles.
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); S.collection.objects.link(cam); S.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = CANVAS / TILE * math.sqrt(2)
t = (CANVAS / 2 - ANCHOR[1]) / (TILE / 2)                          # ground point seen at the picture centre
target = G(t, t, 0); d = Vector((1, 1, math.tan(math.radians(30)) * math.sqrt(2))).normalized()
cam.location = target + d * 60; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); cam.data.clip_end = 200
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); S.collection.objects.link(sun)
sun.data.energy = 4.2; sun.data.angle = math.radians(3); sun.rotation_euler = Vector((1.0, -0.25, 1.15)).to_track_quat('Z', 'Y').to_euler()
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (0.62, 0.72, 0.95, 1); W.node_tree.nodes['Background'].inputs[1].default_value = 0.75
def mat(name, rgb, rough=0.6, metal=0.0, bump=0.0, scale=14.0, emit=None, kind='noise'):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = 3.0
    if bump:
        co = nt.nodes.new('ShaderNodeTexCoord')
        if kind == 'brick':
            tx = nt.nodes.new('ShaderNodeTexBrick'); tx.inputs['Scale'].default_value = scale; tx.inputs['Color1'].default_value = (*rgb, 1); tx.inputs['Color2'].default_value = (rgb[0] * 0.8, rgb[1] * 0.75, rgb[2] * 0.75, 1); tx.inputs['Mortar'].default_value = (0.55, 0.5, 0.45, 1); tx.inputs['Mortar Size'].default_value = 0.012
            nt.links.new(co.outputs['Object'], tx.inputs['Vector']); nt.links.new(tx.outputs['Color'], b.inputs['Base Color']); src = tx.outputs['Fac']
        else:
            tx = nt.nodes.new('ShaderNodeTexNoise'); tx.inputs['Scale'].default_value = scale; tx.inputs['Detail'].default_value = 6
            mix = nt.nodes.new('ShaderNodeMixRGB'); mix.blend_type = 'MULTIPLY'; mix.inputs['Fac'].default_value = 0.55; mix.inputs['Color1'].default_value = (*rgb, 1)
            ramp = nt.nodes.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].position = 0.3; ramp.color_ramp.elements[0].color = (0.55, 0.5, 0.5, 1); ramp.color_ramp.elements[1].position = 0.7
            nt.links.new(co.outputs['Object'], tx.inputs['Vector']); nt.links.new(tx.outputs['Fac'], ramp.inputs['Fac']); nt.links.new(ramp.outputs['Color'], mix.inputs['Color2']); nt.links.new(mix.outputs['Color'], b.inputs['Base Color']); src = tx.outputs['Fac']
        bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; nt.links.new(src, bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m
M = dict(steel=mat('steel', (0.13, 0.27, 0.45), 0.5, 0.3, 0.25, 9), rail=mat('rail', (0.95, 0.62, 0.05), 0.45), brick=mat('brick', (0.62, 0.2, 0.1), 0.8, 0, 0.5, 9, kind='brick'),
         roof=mat('roof', (0.2, 0.26, 0.36), 0.55, 0.2, 0.3, 30), stone=mat('stone', (0.5, 0.47, 0.42), 0.9, 0, 0.8, 5), dark=mat('dark', (0.03, 0.03, 0.035), 1.0), rust=mat('rust', (0.35, 0.2, 0.13), 0.8, 0.2, 0.5, 12),
         wheel=mat('wheel', (0.9, 0.6, 0.06), 0.4, 0.4), glass=mat('glass', (0.05, 0.07, 0.1), 0.2, emit=(1.0, 0.72, 0.3)), wood=mat('wood', (0.45, 0.28, 0.13), 0.8, 0, 0.4, 20), cage=mat('cage', (0.6, 0.12, 0.08), 0.5, 0.3))
cols = {}
def col(name):
    if name not in cols: c = bpy.data.collections.new(name); S.collection.children.link(c); cols[name] = c
    return cols[name]
def add(obj, m, layer): obj.data.materials.append(M[m]); col(layer).objects.link(obj); return obj
def mesh_obj(name, bm): me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return bpy.data.objects.new(name, me)
def box(c, size, m, layer, name='box'):                              # centre and size in game axes
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); o = mesh_obj(name, bm); o.location = G(*c); o.scale = (size[1], size[0], size[2]); return add(o, m, layer)
def beam(a, b, th, m, layer, round_=False, name='beam'):
    A, B = G(*a), G(*b); v = B - A; bm = bmesh.new()
    if round_: bmesh.ops.create_cone(bm, cap_ends=True, segments=20, radius1=th / 2, radius2=th / 2, depth=1)
    else: bmesh.ops.create_cube(bm, size=1)
    o = mesh_obj(name, bm); o.location = (A + B) / 2; o.rotation_euler = v.to_track_quat('Z', 'Y').to_euler(); o.scale = (1, 1, v.length) if round_ else (th, th, v.length); return add(o, m, layer)
P = {}                                                               # connection points, exported exactly
SH = (1.5, 2.1)                                                      # shaft centre
# --- headframe: four tapered legs, the two rear ones (towards the winding house, -x) are the layer behind the cage
HB, HT, ZT = 0.85, 0.42, 4.3
legs = {(-1, -1): 'back', (-1, 1): 'back', (1, -1): 'front', (1, 1): 'front'}
for (sx, sy), layer in legs.items():
    beam((SH[0] + sx * HB, SH[1] + sy * HB, 0.12), (SH[0] + sx * HT, SH[1] + sy * HT, ZT), 0.14, 'steel', layer)
    box((SH[0] + sx * HB, SH[1] + sy * HB, 0.06), (0.34, 0.34, 0.12), 'stone', layer)
def at(sx, sy, z): k = HB + (HT - HB) * (z - 0.12) / (ZT - 0.12); return (SH[0] + sx * k, SH[1] + sy * k, z)
for z0, z1 in [(0.9, 2.0), (2.0, 3.0), (3.0, 3.9)]:
    for a, b, layer in [((-1, -1), (-1, 1), 'back'), ((-1, -1), (1, -1), 'back'), ((1, -1), (1, 1), 'front'), ((-1, 1), (1, 1), 'front')]:
        beam(at(*a, z0), at(*b, z0), 0.08, 'steel', layer); beam(at(*a, z0), at(*b, z1), 0.06, 'steel', layer); beam(at(*b, z0), at(*a, z1), 0.06, 'steel', layer)
for a, b, layer in [((-1, -1), (-1, 1), 'back'), ((-1, -1), (1, -1), 'back'), ((1, -1), (1, 1), 'front'), ((-1, 1), (1, 1), 'front')]: beam(at(*a, 3.9), at(*b, 3.9), 0.08, 'steel', layer)
# backstays to the winding house side carry the rope pull
for sy in (-1, 1): beam((SH[0] - 1.45, SH[1] + sy * 0.5, 0.1), (SH[0] - 0.25, SH[1] + sy * 0.3, ZT), 0.12, 'steel', 'back'); box((SH[0] - 1.45, SH[1] + sy * 0.5, 0.06), (0.3, 0.3, 0.12), 'stone', 'back')
# sheave deck with an opening over the shaft, railing
D = 0.62
for sx in (-1, 1): box((SH[0] + sx * (D - 0.11), SH[1], ZT + 0.04), (0.22, 2 * D, 0.08), 'steel', 'front' if sx > 0 else 'back')
for sy in (-1, 1): box((SH[0], SH[1] + sy * (D - 0.11), ZT + 0.04), (2 * D, 0.22, 0.08), 'steel', 'front' if sy > 0 else 'back')
for (ax, ay), (bx, by), layer in [((-1, -1), (-1, 1), 'back'), ((-1, -1), (1, -1), 'back'), ((1, -1), (1, 1), 'front'), ((-1, 1), (1, 1), 'front')]:
    for h in (0.2, 0.38): beam((SH[0] + ax * D, SH[1] + ay * D, ZT + h), (SH[0] + bx * D, SH[1] + by * D, ZT + h), 0.035, 'rail', layer, True)
for sx in (-1, 0, 1):
    for sy in (-1, 0, 1):
        if sx or sy: beam((SH[0] + sx * D, SH[1] + sy * D, ZT + 0.08), (SH[0] + sx * D, SH[1] + sy * D, ZT + 0.38), 0.035, 'rail', 'front' if sx > 0 or sy > 0 else 'back', True)
# two sheaves side by side on one axle line (axis along y), each in bearing blocks standing on the deck beams
R, ZA = 0.4, ZT + 0.08 + 0.5
axles = [(SH[0], SH[1] - 0.22, ZA), (SH[0], SH[1] + 0.22, ZA)]
for i, a in enumerate(axles):
    for sy in (-0.1, 0.1):
        for sx in (-1, 1): beam((a[0] + sx * 0.3, a[1] + sy, ZT + 0.08), (a[0], a[1] + sy, ZA), 0.06, 'steel', 'front' if sx > 0 else 'back')
    P['sheave%d' % (i + 1)] = {'axle': px(*a), 'radius_tiles': R}
beam((SH[0], SH[1] - 0.4, ZA), (SH[0], SH[1] + 0.4, ZA), 0.07, 'rust', 'front', True)
def sheave(c, layer, turn=0.0):
    objs = []
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=False, segments=48, radius1=R, radius2=R, depth=0.07); bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=0.05)
    o = mesh_obj('rim', bm); o.location = G(*c); o.rotation_euler = (0, math.pi / 2, 0); objs.append(add(o, 'wheel', layer))        # cone axis Z -> Blender X = game y
    for k in range(6):
        a = turn + k * math.pi / 3; objs.append(beam(c, (c[0] + math.cos(a) * (R - 0.03), c[1], c[2] + math.sin(a) * (R - 0.03)), 0.035, 'wheel', layer, True))
    objs.append(beam((c[0], c[1] - 0.05, c[2]), (c[0], c[1] + 0.05, c[2]), 0.12, 'wheel', layer, True)); return objs
for a in axles: sheave(a, 'wheels')
# --- winding house (hoist) behind the tower: the ropes run from the sheaves down to its drum opening
HX = SH[0] - 1.45; box((0.55, 2.1, 0.55), (1.0, 1.7, 1.1), 'brick', 'back'); box((0.55, 2.1, 0.05), (1.1, 1.8, 0.1), 'stone', 'back')
bm = bmesh.new(); v = [bm.verts.new(G(*p)) for p in [(0.0, 1.2, 1.1), (1.1, 1.2, 1.1), (1.1, 3.0, 1.1), (0.0, 3.0, 1.1), (0.55, 1.2, 1.55), (0.55, 3.0, 1.55)]]
for f in [(0, 1, 4), (3, 5, 2), (0, 4, 5, 3), (1, 2, 5, 4), (0, 3, 2, 1)]: bm.faces.new([v[i] for i in f])
bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); add(mesh_obj('roof', bm), 'roof', 'back')
for y in (1.75, 2.45): box((0.55, 2.955, 0.62) if False else (0.3 + (y - 1.75) * 0.7, 2.955, 0.62), (0.28, 0.02, 0.36), 'glass', 'lights')
box((1.06, 2.1, 0.75), (0.02, 0.5, 0.35), 'dark', 'back'); P['drum_opening'] = px(1.07, 2.1, 0.75)
# --- shaft collar and cage (own layer; it travels along z between the legs)
box((SH[0], SH[1], 0.05), (1.0, 1.0, 0.1), 'stone', 'back'); box((SH[0], SH[1], 0.101), (0.7, 0.7, 0.01), 'dark', 'back')
P['shaft_collar'] = px(SH[0], SH[1], 0.1); P['cage_travel'] = {'bottom': px(SH[0], SH[1], 0.1), 'top': px(SH[0], SH[1], 2.6), 'pixels_per_tile_of_height': round(ZPX, 2)}
CZ = 1.2
box((SH[0], SH[1], CZ + 0.02), (0.56, 0.56, 0.04), 'cage', 'cage'); box((SH[0], SH[1], CZ + 0.72), (0.56, 0.56, 0.04), 'cage', 'cage')
for sx in (-1, 1):
    for sy in (-1, 1): beam((SH[0] + sx * 0.26, SH[1] + sy * 0.26, CZ), (SH[0] + sx * 0.26, SH[1] + sy * 0.26, CZ + 0.72), 0.04, 'cage', 'cage')
box((SH[0], SH[1], CZ + 0.2), (0.44, 0.44, 0.3), 'rust', 'cage'); P['cage_sprite_origin'] = px(SH[0], SH[1], CZ)
# --- tipping floor at z 2.3, chute down to the hopper, hopper outlet exactly on the planned belt start
box((SH[0] + 0.62, SH[1], 2.3), (0.5, 0.7, 0.06), 'steel', 'front')
beam((SH[0] + 0.8, SH[1], 2.25), (3.15, 2.1, 1.55), 0.34, 'rust', 'front'); P['tip'] = px(SH[0] + 0.8, SH[1], 2.3); P['chute_end'] = px(3.15, 2.1, 1.55)
HC = (3.3, 2.1)
bm = bmesh.new(); top = [(-0.6, -0.6, 1.5), (0.6, -0.6, 1.5), (0.6, 0.6, 1.5), (-0.6, 0.6, 1.5)]; bot = [(-0.15, -0.15, 0.75), (0.15, -0.15, 0.75), (0.15, 0.15, 0.75), (-0.15, 0.15, 0.75)]
tv = [bm.verts.new(G(HC[0] + p[0], HC[1] + p[1], p[2])) for p in top]; bv = [bm.verts.new(G(HC[0] + p[0], HC[1] + p[1], p[2])) for p in bot]
for i in range(4): bm.faces.new([tv[i], tv[(i + 1) % 4], bv[(i + 1) % 4], bv[i]])
bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=0.05); add(mesh_obj('hopper', bm), 'steel', 'front')
for sx in (-1, 1):
    for sy in (-1, 1): beam((HC[0] + sx * 0.55, HC[1] + sy * 0.55, 0.0), (HC[0] + sx * 0.55, HC[1] + sy * 0.55, 1.5), 0.09, 'steel', 'front')
beam((HC[0], HC[1], 0.78), (3.9, 2.1, 0.55), 0.26, 'rust', 'front'); P['hopper_interior'] = px(HC[0], HC[1], 1.25); P['outlet'] = px(3.9, 2.1, 0.55); P['outlet_tiles'] = [3.9, 2.1, 0.55]
P['rope_points'] = {'sheave1_top': px(axles[0][0], axles[0][1], ZA + R), 'sheave2_top': px(axles[1][0], axles[1][1], ZA + R), 'cage_side_tangent': px(SH[0] + R, SH[1], ZA), 'house_side_tangent': px(SH[0] - R, SH[1], ZA)}
P['_meta'] = {'canvas': CANVAS, 'anchor': ANCHOR, 'tile_px': [TILE, TILE // 2], 'height_px_per_tile': round(ZPX, 2), 'projection': 'orthographic, 45 deg azimuth, 30 deg elevation', 'plot_tiles': [4, 4]}
json.dump(P, open(out + '/ports.json', 'w'), indent=1)
# --- render passes. A layer that is not wanted but would cover the wanted one is rendered as "holdout" so it cuts the right hole.
vl = bpy.context.view_layer
def lc(name): return vl.layer_collection.children[name]
def render(name, show, cut=(), region=None):
    for n in cols: lc(n).exclude = n not in show and n not in cut; 
    for n in cols:
        if not lc(n).exclude: lc(n).holdout = n in cut
    S.render.use_border = bool(region); S.render.use_crop_to_border = False
    if region: S.render.border_min_x, S.render.border_max_x, S.render.border_min_y, S.render.border_max_y = region[0] / CANVAS, region[2] / CANVAS, 1 - region[3] / CANVAS, 1 - region[1] / CANVAS
    S.render.filepath = f'{out}/{name}.png'; t0 = time.time(); bpy.ops.render.render(write_still=True); print('rendered', name, round(time.time() - t0, 1), 's', flush=True)
ALL = ['back', 'front', 'wheels', 'cage', 'lights']
render('mine_full', ALL)
render('mine_back', ['back', 'lights'])                              # drawn first
render('mine_cage', ['cage'])                                        # moved by the game along cage_travel
render('mine_front', ['front'])                                      # drawn over the cage
render('mine_lights', ['lights'], cut=['back', 'front'])            # window panes only, hidden parts cut away
# wheel animation: 6 spokes repeat every 60 degrees -> 8 frames of 7.5 degrees
a = axles[1]; c = px(*a); reg = (c[0] - 60, c[1] - 60, c[0] + 60, c[1] + 60)
for o in list(cols['wheels'].objects): bpy.data.objects.remove(o)
for k in range(8):
    objs = sheave(a, 'wheels', turn=k * math.pi / 3 / 8); render('wheel_%d' % k, ['wheels'], region=reg)
    for o in objs: bpy.data.objects.remove(o)
