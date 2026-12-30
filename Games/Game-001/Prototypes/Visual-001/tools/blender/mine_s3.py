# Level-40 mine (stage index 2), model 006: the 1024 masters and data passes (the deliverables kept from 005).
#   model and kinematics: mine_model.py      geometry: mine_geometry.py      runtime picture pack: mine_runtime.py
# Run:  python mine_s3.py <design.json> <output dir> [samples]        (python with bpy, numpy and Pillow)
# Then: python post_mine.py <output dir>;  python export_mine.py <output dir> <ASSET_MANIFEST.json> <GEOMETRY.json>
# Writes: mine_s3_{complete,back,front}.png, mine_s3_material{,_back,_front}.png, part_*.png / partm_*.png (full canvas, cropped by
# post_mine.py), wheel_face.png / wheelm_face.png, the data passes, the masks, ports / meta / components / passes / motion JSON, mine_s3.blend.
import sys, os, json, math, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
import mine_model, mine_geometry
from mine_model import G, px, CANVAS, TILE, ANCHOR, ZPX, CAMDIST, SUN, VERSION

# the part masters of the 1024 set: name -> sprites of the runtime pack that make it up, the point it is placed by, how it moves
PARTS = {'cage': (['cage_back', 'cage_front'], 'cage_anchor', 'slides along z'), 'tub': (['tub_back', 'tub_front', 'tub_door'], 'tub_anchor', 'rolls along x; tips with the cradle about its discharge end'),
         'counter': (['counter'], 'counter_anchor', 'slides along z, opposite to the cage'), 'drum': (['drum_f0', 'drum_face0', 'drum_b1', 'drum_f1', 'drum_face1', 'drum_b2', 'drum_f2', 'drum_face2', 'brake_disc', 'brake_face'], 'drum', 'turns about y'),
         'sheave1': (['sheave1_far', 'sheave1_spokes', 'sheave1_near'], 'sheave1', 'turns about y'), 'sheave2': (['sheave2_far', 'sheave2_spokes', 'sheave2_near'], 'sheave2', 'turns about y'),
         'tippler': (['cradle'], 'tippler', 'turns about y, 0 .. 50 deg'), 'gate': (['gate_plate'], 'gate', 'slides along -y by hopM.gate.stroke'), 'gaterod': (['gate_rod'], 'gate', 'tail of the plate, clevis and piston rod: slide with the plate'),
         'cylinder': (['cyl_barrel'], 'cyl_base', 'turns about y on its trunnion; length fixed'), 'rod': (['cyl_rod'], 'rod_eye', 'eye follows the cradle; slides in the barrel'),
         'bankgate': (['bankgate'], 'bankgate_hinge', 'turns about z by 90 deg'), 'ram': (['ram_rod', 'ram_tube', 'ram_head', 'ram_pawl'], 'ram_rest', 'two stages slide along x; pawl turns about y on the head'),
         'keps': (['keps_n', 'keps_p'], 'bank', 'two bolts slide along x by keps.stroke, towards each other'), 'coupling': (['coupling'], 'coupling', 'turns about y at motor speed'),
         'brakeshoes': (['shoe_n', 'shoe_p'], 'brake', 'slide along x by brakeDisc.gap, away from the disc')}


def id_colour(k):
    return [(k * 37) % 251 + 2, (k * 91 + 60) % 241 + 7, (k * 151 + 120) % 239 + 9]


def build(design, samples, scale=1, variant=None):
    M = mine_model.Mine(design, samples=samples, scale=scale, variant=variant); mine_geometry.build(M)
    K = M.K; M.P['coupling'] = (K['dx'], (K['coupling']['y0'] + K['coupling']['y1']) / 2, K['dz']); M.P['brake'] = (K['dx'], (K['brake']['y'][0] + K['brake']['y'][1]) / 2, K['dz'])
    return M


def emat(name, fn):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); e = nt.nodes.new('ShaderNodeEmission'); nt.links.new(e.outputs[0], o.inputs[0]); fn(nt, e); return m
def m_obj(nt, e): n = nt.nodes.new('ShaderNodeObjectInfo'); nt.links.new(n.outputs['Color'], e.inputs['Color'])
def m_normal(nt, e):
    n = nt.nodes.new('ShaderNodeNewGeometry'); a = nt.nodes.new('ShaderNodeVectorMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = (0.5, 0.5, 0.5); a.inputs[2].default_value = (0.5, 0.5, 0.5); nt.links.new(n.outputs['Normal'], a.inputs[0]); nt.links.new(a.outputs[0], e.inputs['Color'])
def m_depth(nt, e):
    n = nt.nodes.new('ShaderNodeCameraData'); r = nt.nodes.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = CAMDIST - 8; r.inputs['From Max'].default_value = CAMDIST + 8; r.inputs['To Min'].default_value = 1; r.inputs['To Max'].default_value = 0; nt.links.new(n.outputs['View Z Depth'], r.inputs['Value']); nt.links.new(r.outputs[0], e.inputs['Color'])
def m_ao(nt, e): n = nt.nodes.new('ShaderNodeAmbientOcclusion'); n.inputs['Distance'].default_value = 0.6; n.samples = 16; nt.links.new(n.outputs['AO'], e.inputs['Color'])
def m_snow(nt, e):
    n = nt.nodes.new('ShaderNodeNewGeometry'); s = nt.nodes.new('ShaderNodeSeparateXYZ'); r = nt.nodes.new('ShaderNodeMath'); r.operation = 'GREATER_THAN'; r.inputs[1].default_value = 0.5; nt.links.new(n.outputs['Normal'], s.inputs[0]); nt.links.new(s.outputs['Z'], r.inputs[0]); nt.links.new(r.outputs[0], e.inputs['Color'])


class Data:
    """Data passes: one emission material shows either the object colour or a geometric quantity; no light, no dither, no denoiser."""
    def __init__(self, M): self.M = M; self.keep = None
    def __enter__(self):
        S = self.M.S; self.keep = (S.view_settings.view_transform, S.cycles.use_denoising, S.render.dither_intensity, S.cycles.samples, S.cycles.filter_width)
        S.view_settings.view_transform = 'Raw'; S.cycles.use_denoising = False; S.render.dither_intensity = 0; return self
    def __exit__(self, *a):
        S = self.M.S; S.view_settings.view_transform, S.cycles.use_denoising, S.render.dither_intensity, S.cycles.samples, S.cycles.filter_width = self.keep
        self.M.vl.material_override = None; S.render.image_settings.color_depth = '8'
    def render(self, path, mat, samples, filt=1.5, depth='8'):
        S = self.M.S; self.M.vl.material_override = mat; S.cycles.samples = samples; S.cycles.filter_width = filt; S.render.image_settings.color_depth = depth; self.M.render(path, quiet=True)


def id_table(M):
    """One ID colour per (component, target): a component that has objects in two layers gets two colours."""
    keys = sorted(set((r['comp'], r['to']) for r in M.OBJ if r['to'] != 'ground')); ids = {}
    for i, k in enumerate(keys): ids['%s @ %s' % k] = id_colour(i + 1)
    assert len(set(map(tuple, ids.values()))) == len(ids), 'two components share an ID colour'
    for r in M.OBJ:
        if r['to'] != 'ground': c = ids['%s @ %s' % (r['comp'], r['to'])]; r['o'].color = (c[0] / 255, c[1] / 255, c[2] / 255, 1)
    return ids


def face_camera(M, centre, radius, size, margin=1.04):
    """Face-on camera for a wheel whose axle lies along y: seen from +y (the side the game camera sees), picture right = +x, up = +z."""
    cam = M.cam; cam.data.ortho_scale = 2 * radius * margin; cam.location = G(centre[0], centre[1] + 30, centre[2])
    cam.rotation_euler = Vector((-1, 0, 0)).to_track_quat('-Z', 'Y').to_euler(); cam.data.shift_x = cam.data.shift_y = 0
    return 2 * radius * margin / size                                # tiles per texel


if __name__ == '__main__':
    design, out = sys.argv[1], sys.argv[2]; SAMPLES = int(sys.argv[3]) if len(sys.argv) > 3 else 64
    os.makedirs(out, exist_ok=True); T0 = time.time()
    M = build(design, SAMPLES); P, K = M.P, M.K
    of = lambda sprites: (lambda r, s=set(sprites): r['to'] in s)
    static = lambda r: r['static']; back = lambda r: r['to'] == 'back'; front = lambda r: r['to'] == 'front'; ground = lambda r: r['to'] == 'ground'; mover = lambda r: r['body'] is not None
    # ---- points
    ports = {k: [round(c, 3) for c in px(*v)] for k, v in P.items()}
    json.dump({'_meta': {'version': VERSION, 'canvas': CANVAS, 'anchor': ANCHOR, 'tile_px': [TILE, TILE // 2], 'height_px_per_tile': round(ZPX, 3), 'projection': 'orthographic, azimuth 45 deg, elevation 30 deg; px = 512 + 60 (x - y), py = 440 + 30 (x + y) - 73.485 z for local tiles',
                         'plot_tiles': [4, 4], 'camera_distance_to_ground_target': CAMDIST, 'sun_towards': list(SUN)},
               'extra_points_px': {k: v for k, v in ports.items() if '_' in k or k in ('coupling', 'brake')}, 'points_local_tiles': {k: [round(c, 5) for c in v] for k, v in P.items()}}, open(out + '/mine_s3_meta.json', 'w'), indent=1)
    json.dump({k: v for k, v in ports.items() if '_' not in k and k not in ('coupling', 'brake')}, open(out + '/mine_s3_ports.json', 'w'), indent=1)
    # ---- mesh tests over the working cycle
    mt = M.check_motion(); CY = M.D['tip']['cylinder']; l0 = math.dist(K['CB'], M.eye_point(0)); l1 = math.dist(K['CB'], M.eye_point(K['MT']))
    motion = {'version': VERSION, 'states': mt['states'], 'state_labels': [s[0] for s in M.cycle_states()], 'tests': {'1 movable part against fixed parts and against parts of other bodies': 'mesh intersection or containment, every state',
              '2 fixed parts inside swept volumes': 'mesh intersection or containment', '3 movable parts inside the swept volume of their group': 'every vertex, every state'},
              'intersections': mt['hits'], 'fixed_parts_in_swept_volumes': mt['sweep_hits'], 'parts_outside_their_swept_volume': mt['outside'],
              'unintended': sorted(mt['hits']) + ['in sweep: %s <- %s' % tuple(h) for h in mt['sweep_hits']] + ['outside sweep: ' + k for k in sorted(mt['outside'])],
              'cylinder_length': {'barrel': CY['barrel'], 'rod': CY['rodLen'], 'eye_to_trunnion_flat': round(l0, 4), 'eye_to_trunnion_full_tilt': round(l1, 4), 'rod_left_in_barrel_at_full_tilt': round(CY['barrel'] + CY['rodLen'] - l1, 4), 'rod_end_above_trunnion_flat': round(l0 - CY['rodLen'], 4)}}
    json.dump(motion, open(out + '/mine_s3_motion.json', 'w'), indent=1)
    # ---- colour renders: neutral, then the named materials
    M.set_pose(M.rest_state())
    for material, tag, ptag in ((False, '', 'part_'), (True, '_material', 'partm_')):
        M.look(material)
        M.show(lambda r: static(r) or mover(r), holdout=ground); M.render(out + '/mine_s3%s.png' % (tag or '_complete'))
        M.show(back, holdout=ground, shadow_only=front); M.render(out + '/mine_s3%s_back.png' % tag)
        M.show(front, holdout=ground, shadow_only=back); M.render(out + '/mine_s3%s_front.png' % tag)
        M.set_pose(M.model_state())                                 # part masters: free-standing, in the pose they are modelled in (the placing points refer to it)
        for name, (sprites, anchor, how) in PARTS.items(): M.show(of(sprites)); M.render(out + '/%s%s.png' % (ptag, name), quiet=True)
        M.set_pose(M.rest_state())
    # ---- motion pictures: five states of the cycle
    os.makedirs(out + '/motion', exist_ok=True); M.S.cycles.samples = max(8, SAMPLES // 4); cyc = dict(M.cycle_states())
    pick = [k for k in cyc if k.startswith('hoist z')][3:4] + [k for k in cyc if k.startswith('ram to tub')][-1:] + [k for k in cyc if k.startswith('ram out')][6:7] + [k for k in cyc if k.startswith('tip 25.0')][:1] + [k for k in cyc if k.startswith('tip 50.0')][:1]
    for i, k in enumerate(pick): M.set_pose(cyc[k]); M.show(lambda r: static(r) or mover(r), holdout=ground); M.render(out + '/motion/pose_%d.png' % i, quiet=True)
    json.dump(pick, open(out + '/motion/labels.json', 'w')); M.S.cycles.samples = SAMPLES; M.set_pose(M.rest_state()); M.look(False)
    # ---- components: every component with the layers its objects really lie in
    comps = {}
    for r in M.OBJ:
        if r['to'] == 'ground' or ':' in r['to']: continue
        part = next((n for n, v in PARTS.items() if r['to'] in v[0]), None)
        e = comps.setdefault(r['comp'], {'version': VERSION, 'layers': {}, 'material': r['o']['kind'], 'parent': 'mine_s3 building origin' if r['static'] else part, 'origin_px': list(ANCHOR) if r['static'] else ports[PARTS[part][1]],
                                         'origin_is': 'plot corner (0, 0, 0)' if r['static'] else PARTS[part][1], 'scale_px_per_tile': [TILE / 2, TILE / 4, round(ZPX, 3)], 'objects': 0, 'flags': []})
        e['layers'][r['to']] = e['layers'].get(r['to'], 0) + 1; e['objects'] += 1; e['flags'] = sorted(set(e['flags']) | set(r['flags'].split()))
    for e in comps.values(): e['layer'] = next(iter(e['layers'])) if len(e['layers']) == 1 else 'several: see layers'
    json.dump({'version': VERSION, 'units': 'game tiles, 1 tile = 2 m; pixel = 512 + (x - y) * 60, 440 + (x + y) * 30 - z * %.3f' % ZPX, 'layer_note': 'layers = number of objects per layer (back / front of the fixed building, or the sprite of a movable part); the old single field layer is kept only where it is unambiguous',
               'pivots': {n: {'port': v[1], 'pixel': ports[v[1]], 'motion': v[2], 'sprites': v[0]} for n, v in PARTS.items()}, 'components': comps}, open(out + '/mine_s3_components.json', 'w'), indent=1)
    bpy.context.preferences.filepaths.save_version = 0                  # no .blend1 backup beside the scene
    bpy.ops.wm.save_as_mainfile(filepath=out + '/mine_s3.blend', compress=True)
    # ---- data passes
    ids = id_table(M)
    with Data(M) as Dp:
        M.show(lambda r: static(r) or mover(r), holdout=ground); Dp.render(out + '/mine_s3_id.png', emat('id', m_obj), 1, 0.01)
        M.show(lambda r: r['to'].startswith('sweep:')); Dp.render(out + '/mine_s3_sweep.png', emat('id2', m_obj), 1, 0.01)
        for flag in ('gloss', 'light'):
            for r in M.OBJ: v = 1.0 if flag in r['flags'].split() else 0.0; r['o'].color = (v, v, v, 1)
            M.show(static, holdout=ground); Dp.render(out + '/mine_s3_mask_%s.png' % ('gloss' if flag == 'gloss' else 'lights'), emat(flag, m_obj), 4)
        M.show(static, holdout=ground)
        Dp.render(out + '/mine_s3_mask_snow.png', emat('snow', m_snow), 4); Dp.render(out + '/mine_s3_normal.png', emat('normal', m_normal), 4, 1.5, '16'); Dp.render(out + '/mine_s3_depth.png', emat('depth', m_depth), 4, 1.5, '16'); Dp.render(out + '/mine_s3_ao.png', emat('ao', m_ao), 24)
    flags = {}
    for r in M.OBJ:
        if r['to'] != 'ground' and r['flags']: k = '%s @ %s' % (r['comp'], r['to']); flags[k] = sorted(set(flags.get(k, [])) | set(r['flags'].split()))
    json.dump({'version': VERSION, 'object_ids': ids, 'id_key': 'component @ layer; layer is back or front for the fixed building, a sprite name for a movable part, sweep:<group> for a swept volume',
               'flags': flags, 'depth': 'grey 1.0 = 8 tiles nearer than the ground target, 0.0 = 8 tiles farther; linear, along the view axis', 'normal': 'rgb = Blender world normal * 0.5 + 0.5; Blender x = game y, Blender y = game x, z = up',
               'lamps_px': [{'name': l['name'], 'at_px': [round(c, 2) for c in px(*l['at'])], 'at_local_tiles': l['at']} for l in M.LAMPS]}, open(out + '/mine_s3_passes.json', 'w'), indent=1)
    # ---- face-on head sheave (both looks): right = +x, up = +z, first spoke (yellow mark) at angle 0
    R = K['R'] + 0.025
    for material, name in ((False, 'wheel_face'), (True, 'wheelm_face')):
        M.look(material); face_camera(M, P['sheave1'], R, 256, 256 / 248); M.show(of(PARTS['sheave1'][0]), size=256); M.render(out + '/%s.png' % name, quiet=True)
    M.iso_camera(); M.look(False)
    print('done: %d objects, %d components, %d IDs, %.0f s' % (len(M.OBJ), len(comps), len(ids), time.time() - T0))
