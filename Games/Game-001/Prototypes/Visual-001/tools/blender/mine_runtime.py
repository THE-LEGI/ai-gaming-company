# Runtime picture pack of the level-40 mine, model 006: everything a Canvas-2D renderer needs to composite the mine exactly.
#   static layer, one depth-correct occluder layer per moving group, every movable part as its own sprite, frames for the tilting
#   parts, face-on textures for the turning and swinging parts, masks, ground shadow, and the manifest mine_s3_runtime.json.
# Run:  python mine_runtime.py <design.json> <masters dir (mine_s3.py + post_mine.py)> <work dir> <pack dir> [samples] [--neutral] [--reuse]
#   work dir: intermediate PNG renders at pack scale (scratch; never part of the delivery).  --reuse: do not render again what is there.
# Coordinates in the manifest: "tiles" = game tiles local to the mine plot; "px" = pixels of the 1024 building canvas (1x), whatever the
# pack scale; rectangles of atlas pages are in pixels of the page file.
import sys, os, json, math, time
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
import mine_model, mine_s3
from mine_model import G, px, CANVAS, TILE, ANCHOR, ZPX, VERSION

SC = 2                      # pack scale against the 1024 canvas
TPT = 170                   # texels per tile of the face-on textures
QUALITY = 90
FRAME_STEP = 5              # degrees of cradle tilt between two frames
GATE_FRAMES = 31            # frames of the bank gate over its quarter turn (every 3 degrees)
r3 = lambda v: [round(float(c), 3) for c in v]


def hull2(points):
    pts = sorted(set((round(p[0], 3), round(p[1], 3)) for p in points))
    def half(ps):
        h = []
        for p in ps:
            while len(h) >= 2 and (h[-1][0] - h[-2][0]) * (p[1] - h[-2][1]) - (h[-1][1] - h[-2][1]) * (p[0] - h[-2][0]) <= 0: h.pop()
            h.append(p)
        return h
    lo, up = half(pts), half(pts[::-1]); return [list(p) for p in lo[:-1] + up[:-1]]


class Pack:
    def __init__(self, design, masters, work, out, samples, material=True, reuse=False):
        self.M = M = mine_s3.build(design, samples, SC); self.K, self.P, self.D = M.K, M.P, M.D
        self.masters, self.work, self.out, self.reuse, self.material = masters, work, out, reuse, material
        os.makedirs(work, exist_ok=True); os.makedirs(out, exist_ok=True)
        M.look(material); self.N = CANVAS * SC; self.times = {}; self.count = 0
        self.objs = lambda to: [r for r in M.OBJ if r['to'] == to]
        self.static = [r for r in M.OBJ if r['static']]; self.ground = [r for r in M.OBJ if r['to'] == 'ground']
        self.sweeps = {}
        for r in M.OBJ:
            if r['to'].startswith('sweep:'): self.sweeps.setdefault(r['to'][6:], []).append(r)
        self.rest = M.rest_state(); self.images = {}                  # id -> dict(img, off (pack px), ...)
        # bodies that turn in place keep their shadow on the building; everything else that moves casts none in the pack
        self.turning = [r for r in M.OBJ if r['body'] in ('drum', 'sheave1', 'sheave2', 'coupling') or (r['body'] or '').startswith('sheave')]

    # ------------------------------------------------------------ geometry on the canvas
    def verts(self, recs):
        out = []
        for r in recs:
            mw = r['o'].matrix_world
            for v in r['o'].data.vertices: w = mw @ v.co; out.append(px(w.y, w.x, w.z, SC))
        return np.array(out)

    def bbox(self, recs, pad=4):
        v = self.verts(recs); return [max(0, int(math.floor(v[:, 0].min())) - pad), max(0, int(math.floor(v[:, 1].min())) - pad), min(self.N, int(math.ceil(v[:, 0].max())) + pad), min(self.N, int(math.ceil(v[:, 1].max())) + pad)]

    def coverage(self, recs, box, ss=4):
        """Antialiased silhouette of meshes inside a box of the pack canvas: share of every pixel that the meshes cover (0 .. 1)."""
        w, h = box[2] - box[0], box[3] - box[1]; im = Image.new('L', (w * ss, h * ss), 0); d = ImageDraw.Draw(im)
        for r in recs:
            mw = r['o'].matrix_world; pts = [((q[0] - box[0]) * ss, (q[1] - box[1]) * ss) for q in (px(v.y, v.x, v.z, SC) for v in (mw @ u.co for u in r['o'].data.vertices))]
            for p in r['o'].data.polygons: d.polygon([pts[i] for i in p.vertices], fill=255)
        return np.asarray(im.resize((w, h), Image.BOX), np.float32) / 255

    # ------------------------------------------------------------ rendering
    def render(self, name, visible, holdout=(), shadow_only=(), box=None, samples=None):
        """Render to the work dir and return the RGBA array of the whole pack canvas (zero outside the box)."""
        path = os.path.join(self.work, name + '.png'); M = self.M
        if not (self.reuse and os.path.exists(path)):
            M.show(visible, holdout=holdout, shadow_only=shadow_only, border=box)
            if samples: keep = M.S.cycles.samples; M.S.cycles.samples = samples
            t0 = time.time(); M.render(path, quiet=True); self.times[name] = round(time.time() - t0, 2); self.count += 1
            if samples: M.S.cycles.samples = keep
        a = np.array(Image.open(path).convert('RGBA'))
        if box: m = np.zeros(a.shape[:2], bool); m[box[1]:box[3], box[0]:box[2]] = True; a[~m] = 0
        a[a[:, :, 3] <= 8] = 0                                        # the nearly invisible fringe the renderer leaves
        return a

    def keep(self, key, a, **info):
        """Crop to the painted rectangle (1 px margin) and remember."""
        ys, xs = np.nonzero(a[:, :, 3])
        if len(xs) == 0: b = [0, 0, 2, 2]
        else: b = [max(0, xs.min() - 1), max(0, ys.min() - 1), min(a.shape[1], xs.max() + 2), min(a.shape[0], ys.max() + 2)]
        self.images[key] = dict(img=a[b[1]:b[3], b[0]:b[2]].copy(), off=[int(b[0]), int(b[1])], **info); return self.images[key]

    def casters(self, exclude=()):
        return [r for r in self.static if not any(w in r['comp'] for w in exclude)] + self.ground + self.turning

    def sprite(self, key, to, state=None, exclude=(), holdout=(), extra_casters=(), kind='sprite', pad=4, hold_static=(), **info):
        """holdout: sprites that hide this one in every state it is drawn in; hold_static: fixed components that do (they cut the sprite for good)."""
        M = self.M; st = dict(self.rest); st.update(state or {}); M.set_pose(st)
        vis = self.objs(to); body = vis[0]['body']; hold = [r for h in holdout for r in self.objs(h)] + [r for r in self.static if any(w in r['comp'] for w in hold_static)]
        cast = [r for r in self.casters(exclude) if r['to'] != to and r not in hold] + [r for r in M.OBJ if r['body'] == body and r['to'] != to and r not in hold and r not in self.turning] + [r for e in extra_casters for r in self.objs(e) if r not in hold]
        a = self.render('s_' + key, vis, holdout=hold, shadow_only=cast, box=self.bbox(vis, pad))
        return self.keep(key, a, kind=kind, state=st, body=body, **info)

    # ------------------------------------------------------------ the pictures
    def fixed_layers(self):
        """The fixed building: one static layer and one occluder layer per moving group (also used for the other looks, mine_lookpack.py)."""
        M, rest = self.M, self.rest; M.set_pose(rest)
        S0 = self.render('static', self.static, holdout=self.ground, shadow_only=self.turning); self.keep('static', S0, kind='static')
        pre = lambda a: np.dstack([a[:, :, :3].astype(np.float32) * a[:, :, 3:4] / 255, a[:, :, 3:4].astype(np.float32)]) / 255
        # occluder layers: the fixed building in front of the swept volume of each group
        for g, recs in sorted(self.sweeps.items()):
            # rendered with the swept volume as a holdout the building shows where it is nearer than the volume, and beside the volume;
            # what shows beside it (the static layer weighted with the uncovered share of the pixel) is taken away again: antialiased, no fringe
            M.set_pose(rest); b = self.bbox(recs, 4); cov = self.coverage(recs, b)[:, :, None]; cut = (slice(b[1], b[3]), slice(b[0], b[2]))
            a = self.render('f_' + g, self.static, holdout=self.ground + recs, shadow_only=self.turning, box=b)
            f = np.clip(pre(a[cut]) - (1 - cov) * pre(S0[cut]), 0, 1); al = f[:, :, 3:4]; f[:, :, :3] = np.where(al > 1e-4, f[:, :, :3] / np.maximum(al, 1e-4), 0)
            f = np.clip(f * 255 + 0.5, 0, 255).astype(np.uint8); f[f[:, :, 3] <= 8] = 0; a = np.zeros_like(a); a[cut] = f
            self.keep('front_' + g, a, kind='front', group=g, footprint_px=[[q / SC for q in p] for p in hull2(self.verts(recs).tolist())], bbox_px=[q / SC for q in b])

    def build(self):
        M, K, P, D = self.M, self.K, self.P, self.D; H, TP = D['hoist'], D['tip']; C = H['cage']; rest = self.rest
        t0 = time.time()
        self.fixed_layers()
        # sprites with baked light, each in the place where it is seen most
        zb = C['zBottom']
        for key in ('shoe_n', 'shoe_p', 'drum_f0', 'drum_b1', 'drum_f1', 'drum_b2', 'drum_f2', 'brake_disc', 'sheave1_far', 'sheave1_near', 'sheave2_far', 'sheave2_near', 'cage_back', 'cage_front'): self.sprite(key, key)
        for key in ('keps_n', 'keps_p'): self.sprite(key, key, exclude=('keps housing',))
        self.sprite('counter', 'counter', dict(ropeZ=zb, cageZ=zb, tubZ=zb))
        for key in ('ram_tube', 'ram_rod', 'ram_head', 'ram_pawl'): self.sprite(key, key, exclude=('tub ram barrel',))
        self.sprite('ram_pawl_up', 'ram_pawl', dict(pawl=0.0), exclude=('tub ram barrel',))
        # bank gate: a leaf of flat bars standing edge-on to its face looks different from every side, so it is delivered as frames
        for j in range(GATE_FRAMES): self.sprite('bankgate@%02d' % j, 'bankgate', dict(bankGate=j / (GATE_FRAMES - 1)), kind='gframe', of='bankgate', value=j / (GATE_FRAMES - 1))
        self.sprite('gate_plate', 'gate_plate'); self.sprite('gate_rod', 'gate_rod', exclude=('gate cylinder',))
        # frames of the tilting parts, every FRAME_STEP degrees, in their true pose on the cradle
        xt = K['xTip']; touch = xt - TP['tubL'] / 2 - TP['ram']['gap']; nfr = int(round(math.degrees(K['MT']) / FRAME_STEP)) + 1; FR = ['cyl_barrel', 'cyl_rod', 'cradle', 'tub_back', 'tub_front']
        for k in range(nfr):
            th = math.radians(k * FRAME_STEP); st = dict(tubX=xt, tilt=th, door=th, ram=touch, pawl=0.0, bankGate=1.0)
            cyl_rot = M.cyl_angle(th) - M.cyl_angle(0.0); piv = (K['pvx'], K['cy'], K['bank'])
            for f in FR:
                hold = {'cradle': ['cyl_barrel', 'cyl_rod'], 'cyl_rod': ['cyl_barrel']}.get(f, [])
                anchor, rot = {'cyl_barrel': (K['CB'], cyl_rot), 'cyl_rod': (M.eye_point(th), cyl_rot)}.get(f, (piv, -th))
                self.sprite('%s@%02d' % (f, k * FRAME_STEP), f, st, holdout=hold, extra_casters=[x for x in FR + ['tub_door'] if x != f], hold_static=('cylinder stand',) if f == 'cyl_barrel' else (), kind='frame', of=f, tilt_deg=k * FRAME_STEP, rot=rot, anchor_tiles=list(anchor))
        # coupling: frames over one symmetry period, and their mean (shown when it turns fast)
        nc = 6; per = K['coupling']['period']; cb = self.bbox(self.sweeps['coupling'], 3); acc = None
        for j in range(nc):
            M.set_pose(dict(rest, motorA=j * per / nc)); vis = self.objs('coupling')
            a = self.render('c_%d' % j, vis, shadow_only=[r for r in self.casters() if r['to'] != 'coupling'], box=cb); self.images['coupling@%d' % j] = dict(img=a[cb[1]:cb[3], cb[0]:cb[2]].copy(), off=cb[:2], kind='strip', angle=j * per / nc)
            f = a[cb[1]:cb[3], cb[0]:cb[2]].astype(float); f[:, :, :3] *= f[:, :, 3:4] / 255; acc = f if acc is None else acc + f
        acc /= nc; al = np.maximum(acc[:, :, 3:4], 1e-6); acc[:, :, :3] = acc[:, :, :3] * 255 / al
        self.images['coupling@blur'] = dict(img=np.clip(acc + 0.5, 0, 255).astype(np.uint8), off=cb[:2], kind='strip', angle=None)
        self.textures(); self.ground_shadow()
        M.set_pose(rest); M.iso_camera()
        self.times['_all'] = round(time.time() - t0, 1)

    def flat_light(self, on):
        M = self.M; M.sun.hide_render = on; M.world_bg.inputs[0].default_value = (1, 1, 1, 1) if on else (0.75, 0.8, 0.9, 1); M.world_bg.inputs[1].default_value = 1.0 if on else 0.8

    def mean_colour(self, a):
        w = a[:, :, 3].astype(float); s = w.sum()
        return [float((a[:, :, i] * w).sum() / s) for i in range(3)] if s > 0 else [0, 0, 0]

    def insitu_mean(self, name, to, state):
        M = self.M; M.iso_camera(); M.set_pose(dict(self.rest, **state)); vis = self.objs(to); body = vis[0]['body']
        a = self.render(name, vis, shadow_only=[r for r in self.casters() if r['to'] != to] + [r for r in M.OBJ if r['body'] == body and r['to'] != to and r not in self.turning], box=self.bbox(vis, 3)); return self.mean_colour(a), int((a[:, :, 3] > 128).sum())

    def textures(self):
        M, K, P = self.M, self.K, self.P; TP = self.D['tip']; N = self.N
        def face(key, to, centre, radius):
            size = int(math.ceil(2 * radius * 1.04 * TPT / 2)) * 2; M.set_pose(self.rest); self.flat_light(True)
            tpt = mine_s3.face_camera(M, centre, radius, size); M.show(self.objs(to), size=size); path = os.path.join(self.work, 't_%s.png' % key)
            if not (self.reuse and os.path.exists(path)): M.render(path, quiet=True); self.count += 1
            self.flat_light(False); M.iso_camera(); a = np.array(Image.open(path).convert('RGBA')); a[a[:, :, 3] <= 8] = 0
            self.images['tex_' + key] = dict(img=a, off=[0, 0], kind='texture', tiles_per_texel=tpt, centre_texel=[size / 2, size / 2], radius_tiles=radius, mean=self.mean_colour(a))
        face('drum_face', 'drum_face0', (K['dx'], K['drum']['face_y'][0], K['dz']), K['drum']['flange'])
        face('brake_face', 'brake_face', (K['dx'], K['brake']['face_y'], K['dz']), K['brake']['r'])
        face('sheave_spokes', 'sheave1_spokes', P['sheave1'], 0.415)
        self.inst = {}
        def gain(tex, to): m, n = self.insitu_mean('g_' + to, to, {}); t = self.images['tex_' + tex]['mean']; return [round(m[i] / max(t[i], 1), 3) for i in range(3)], n
        for i, fy in enumerate(K['drum']['face_y']):
            g, n = gain('drum_face', 'drum_face%d' % i); self.inst['drum_face%d' % i] = dict(texture='drum_face', centre_tiles=[K['dx'], fy + 0.005, K['dz']], angle='drumA', gain=g, insitu_pixels=n)
        g, n = gain('brake_face', 'brake_face'); self.inst['brake_face'] = dict(texture='brake_face', centre_tiles=[K['dx'], K['brake']['face_y'] + 0.002, K['dz']], angle='drumA', gain=g, insitu_pixels=n)
        for k in (1, 2):
            g, n = gain('sheave_spokes', 'sheave%d_spokes' % k); c = P['sheave%d' % k]; sh = K['sheave']['spoke_half']
            self.inst['sheave%d_spokes' % k] = dict(texture='sheave_spokes', centre_tiles=[c[0], c[1] + sh, c[2]], also_at_y=[c[1] - sh], also_gain=[round(x * 0.6, 3) for x in g], angle='sheave%dA' % k, gain=g, insitu_pixels=n)
        for v in self.inst.values(): v.update(axle=[0, 1, 0], centre_px=r3(px(*v['centre_tiles'])), radius_tiles=self.images['tex_' + v['texture']]['radius_tiles'])
        # flat leaves, face-on from +x (the picture is mirrored so that right = +y, up = +z)
        def leaf(key, to, centre, half_w, half_h, state):
            ext = 2 * max(half_w, half_h) * 1.08; size = int(math.ceil(ext * TPT / 2)) * 2; M.set_pose(dict(self.rest, **state)); self.flat_light(True)
            cam = M.cam; cam.data.ortho_scale = ext; cam.location = G(centre[0] + 30, centre[1], centre[2]); cam.rotation_euler = Vector((0, -1, 0)).to_track_quat('-Z', 'Y').to_euler(); cam.data.shift_x = cam.data.shift_y = 0
            M.show(self.objs(to), size=size); path = os.path.join(self.work, 't_%s.png' % key)
            if not (self.reuse and os.path.exists(path)): M.render(path, quiet=True); self.count += 1
            self.flat_light(False); M.iso_camera(); a = np.array(ImageOps.mirror(Image.open(path).convert('RGBA'))); a[a[:, :, 3] <= 8] = 0; t = ext / size
            e = self.keep('tex_' + key, a, kind='texture', tiles_per_texel=t); e['mean'] = self.mean_colour(e['img'])
            ox, oy = e['off']; e['texel_of'] = lambda y, z: [size / 2 + (y - centre[1]) / t - ox, size / 2 - (z - centre[2]) / t - oy]; e['off'] = [0, 0]; return e
        bg = K['bg']; hg = K['bg_hinge']
        e = leaf('bankgate', 'bankgate', (hg[0], hg[1] + bg['len'] / 2, (bg['z0'] + bg['z1']) / 2), bg['len'] / 2 + 0.02, (bg['z1'] - bg['z0']) / 2 + 0.02, dict(bankGate=0.0))
        tb = []
        for q in (0, 0.25, 0.5, 0.75, 1.0): m, n = self.insitu_mean('g_bankgate_%d' % int(q * 100), 'bankgate', dict(bankGate=q)); tb.append([q, [round(m[i] / max(e['mean'][i], 1), 3) for i in range(3)]])
        self.inst['bankgate_flat'] = dict(texture='bankgate', alternative_to='bankgate', note='not used by the recipe: the frames of frameset bankgate show the depth of the bars, this flat face does not', thickness=TP['bankGate']['thick'], thickness_note='draw the texture twice, displaced by -thickness/2 and +thickness/2 along the leaf normal (cos a, -sin a, 0)', hinge_tiles=list(hg), hinge_texel=r3(e['texel_of'](hg[1], hg[2])), gain_by_open=tb)
        dh = K['door_hinge']; DL = TP['door']['len']
        e = leaf('tub_door', 'tub_door', (dh[0], dh[1], dh[2] - DL / 2), K['door']['half'] + 0.01, DL / 2 + 0.01, {})
        tb = []; th = math.radians(30)
        for w in (0.0, 0.3, 0.6, 0.9): m, n = self.insitu_mean('g_door_%d' % int(w * 10), 'tub_door', dict(tubX=K['xTip'], tilt=th, door=th + w, bankGate=1.0)); tb.append([w, [round(m[i] / max(e['mean'][i], 1), 3) for i in range(3)]])
        self.inst['tub_door'] = dict(texture='tub_door', hinge_texel=r3(e['texel_of'](dh[1], dh[2])), gain_by_world_angle=tb)

    def ground_shadow(self):
        M = self.M; M.set_pose(self.rest); M.iso_camera()
        for r in self.ground: r['o'].is_shadow_catcher = True
        a = self.render('ground', self.ground, shadow_only=self.static)
        for r in self.ground: r['o'].is_shadow_catcher = False
        im = Image.fromarray(a).resize((CANVAS, CANVAS), Image.LANCZOS); self.keep('ground', np.array(im), kind='ground'); self.images['ground']['scale'] = 1

    def render_stats(self):
        """Samples, number of renders and seconds of the run that rendered the pictures (kept in the work dir, so that a --reuse run reports them too)."""
        f = os.path.join(self.work, 'render_stats.json')
        if self.count or not os.path.exists(f): json.dump(dict(samples=self.M.samples, renders=self.count, seconds=self.times.get('_all'), engine='Cycles, CPU', scale=SC), open(f, 'w'))
        return json.load(open(f))

    # ------------------------------------------------------------ files
    def atlas(self, keys, width=2048, gap=2):
        """Shelf packing; returns (page image, {key: [x, y, w, h]})."""
        order = sorted(keys, key=lambda k: -self.images[k]['img'].shape[0]); x = y = gap; row = 0; rect = {}
        for k in order:
            h, w = self.images[k]['img'].shape[:2]
            if x + w + gap > width: x = gap; y += row + gap; row = 0
            rect[k] = [x, y, w, h]; x += w + gap; row = max(row, h)
        page = np.zeros((y + row + gap, width, 4), np.uint8)
        for k, (x, y, w, h) in rect.items(): page[y:y + h, x:x + w] = self.images[k]['img']
        return page, rect

    @staticmethod
    def save_webp(a, path, q=QUALITY, scale=1.0):
        im = Image.fromarray(a)
        if scale != 1.0:                                              # resampled with premultiplied colour, so that nothing dark bleeds in from transparent pixels
            size = (max(1, int(round(im.width * scale))), max(1, int(round(im.height * scale)))); f = a.astype(np.float32); f[:, :, :3] *= f[:, :, 3:4] / 255
            g = np.dstack([np.asarray(Image.fromarray(f[:, :, i], 'F').resize(size, Image.LANCZOS)) for i in range(4)]); al = np.clip(g[:, :, 3:4], 0, 255); g[:, :, :3] = np.where(al > 0.5, g[:, :, :3] * 255 / np.maximum(al, 0.5), 0)
            im = Image.fromarray(np.clip(g + 0.5, 0, 255).astype(np.uint8))
        im.save(path, 'WEBP', quality=q, method=6, alpha_quality=100); return os.path.getsize(path)

    def write(self):
        M, K, P, D = self.M, self.K, self.P, self.D; H, TP = D['hoist'], D['tip']; C = H['cage']; I = self.images; out = self.out
        pages = {'static': ['static'], 'fronts': [k for k in I if I[k]['kind'] == 'front'], 'parts': [k for k in I if I[k]['kind'] in ('sprite', 'frame', 'gframe', 'strip', 'texture')]}
        files = {}; rects = {}; arrays = {}
        for pg, keys in pages.items():
            if pg == 'static': arrays[pg] = I['static']['img']; rects['static'] = [0, 0, arrays[pg].shape[1], arrays[pg].shape[0]]
            else: arrays[pg], rc = self.atlas(keys); rects.update(rc)
        # masks of the fixed building (1x, cropped like the static layer): R = snow, G = gloss, B = lights
        so = I['static']['off']; sh = I['static']['img'].shape; mb = [so[0] // SC, so[1] // SC, -(-(so[0] + sh[1]) // SC), -(-(so[1] + sh[0]) // SC)]
        mk = [np.asarray(Image.open(os.path.join(self.masters, 'mine_s3_mask_%s.png' % m)).convert('L'))[mb[1]:mb[3], mb[0]:mb[2]] for m in ('snow', 'gloss', 'lights')]
        arrays['masks'] = np.dstack(mk + [np.full(mk[0].shape, 255, np.uint8)]); arrays['ground'] = I['ground']['img']
        sizes = {}
        tmp = os.path.join(self.work, 'sizes'); os.makedirs(tmp, exist_ok=True)
        for sc in (() if '--nosizes' in sys.argv else (1.0, 1.5, 2.0)):
            for q in (80, 90):
                tot = 0
                for pg, a in arrays.items(): tot += self.save_webp(a, os.path.join(tmp, '%s_%s_%d.webp' % (pg, sc, q)), q, 1.0 if pg in ('masks', 'ground') else sc / SC)
                sizes['%.1fx q%d' % (sc, q)] = tot
        for pg, a in arrays.items():
            name = 'mine_s3_%s.webp' % pg; n = self.save_webp(a, os.path.join(out, name)); files[pg] = dict(file=name, bytes=n, size=[a.shape[1], a.shape[0]], scale=1 if pg in ('masks', 'ground') else SC)
        files['static']['offset_px'] = [so[0] / SC, so[1] / SC]; files['masks'].update(offset_px=mb[:2], channels='R snow, G gloss, B lights; black outside the building')
        files['ground'].update(offset_px=I['ground']['off'], note='black with alpha: shadow of the fixed building on the ground (sun and contact shading); draw it on the ground before the static layer')
        ent = lambda k: dict(page='parts' if I[k]['kind'] != 'front' else 'fronts', rect=rects[k], offset_px=[I[k]['off'][0] / SC, I[k]['off'][1] / SC], size_px=[I[k]['img'].shape[1] / SC, I[k]['img'].shape[0] / SC])
        pt = lambda v: dict(tiles=[round(c, 5) for c in v], px=r3(px(*v)))
        bank = K['bank']; rr = TP['ram']; kp = H['keps']
        MOTION = {   # how a sprite moves from the place it was rendered in: displacement = axis * k * (state[var] - ref), clamped where given
            'cage_back': dict(type='slide', axis=[0, 0, 1], var='cageZ', ref=bank, k=1), 'cage_front': dict(type='slide', axis=[0, 0, 1], var='cageZ', ref=bank, k=1),
            'counter': dict(type='slide', axis=[0, 0, 1], var='counterZ', ref=M.counter_z(I['counter']['state']), k=1),
            'keps_n': dict(type='slide', axis=[1, 0, 0], var='keps', ref=1, k=kp['stroke']), 'keps_p': dict(type='slide', axis=[1, 0, 0], var='keps', ref=1, k=-kp['stroke']),
            'shoe_n': dict(type='slide', axis=[1, 0, 0], var='brake', ref=1, k=H['brakeDisc']['gap']), 'shoe_p': dict(type='slide', axis=[1, 0, 0], var='brake', ref=1, k=-H['brakeDisc']['gap']),
            'ram_tube': dict(type='slide', axis=[1, 0, 0], var='ram', ref=K['ram_rest'], k=1, max=rr['tube']), 'ram_rod': dict(type='slide', axis=[1, 0, 0], var='ram', ref=K['ram_rest'], k=1), 'ram_head': dict(type='slide', axis=[1, 0, 0], var='ram', ref=K['ram_rest'], k=1),
            'ram_pawl': dict(type='slide', axis=[1, 0, 0], var='ram', ref=K['ram_rest'], k=1), 'ram_pawl_up': dict(type='slide', axis=[1, 0, 0], var='ram', ref=K['ram_rest'], k=1),
            'gate_plate': dict(type='slide', axis=[0, 1, 0], var='gate', ref=0, k=-K['gate_stroke']), 'gate_rod': dict(type='slide', axis=[0, 1, 0], var='gate', ref=0, k=-K['gate_stroke'])}
        ANCH = {'cage_back': 'cage_anchor', 'cage_front': 'cage_anchor', 'counter': 'counter_anchor', 'keps_n': 'keps_n_tip', 'keps_p': 'keps_p_tip', 'ram_tube': 'ram_rest', 'ram_rod': 'ram_rest', 'ram_head': 'ram_rest', 'ram_pawl': 'pawl_pivot', 'ram_pawl_up': 'pawl_pivot',
                'gate_plate': 'gate', 'gate_rod': 'gate', 'shoe_n': 'brake', 'shoe_p': 'brake', 'brake_disc': 'brake', 'sheave1_far': 'sheave1', 'sheave1_near': 'sheave1', 'sheave2_far': 'sheave2', 'sheave2_near': 'sheave2'}
        sprites = {}
        for k, e in I.items():
            if e['kind'] != 'sprite': continue
            s = ent(k); s['motion'] = MOTION.get(k, dict(type='fixed')); nm = ANCH.get(k, 'drum')
            if k == 'ram_pawl_up': s['class'] = 'ram_pawl'
            a = M.pose(e['state'])[e['body']] @ M.pose(M.model_state())[e['body']].inverted() @ G(*P[nm]); al = (a.y, a.x, a.z)
            s['anchor'] = dict(name=nm, tiles_when_rendered=[round(c, 5) for c in al], px_in_sprite=[round(px(*al)[0] - s['offset_px'][0], 3), round(px(*al)[1] - s['offset_px'][1], 3)]); sprites[k] = s
        frames = {}
        for k, e in I.items():
            if e['kind'] != 'frame': continue
            s = ent(k); a = px(*e['anchor_tiles']); frames.setdefault(e['of'], []).append(dict(tilt_deg=e['tilt_deg'], rot=round(e['rot'], 6), anchor_tiles=[round(c, 5) for c in e['anchor_tiles']], anchor_px_in_sprite=[round(a[0] - s['offset_px'][0], 3), round(a[1] - s['offset_px'][1], 3)], **s))
        for v in frames.values(): v.sort(key=lambda f: f['tilt_deg'])
        FA = {'cradle': ('tippler_pivot', 'rot = -tilt'), 'tub_back': ('tub_pivot', 'rot = -tilt'), 'tub_front': ('tub_pivot', 'rot = -tilt'), 'cyl_barrel': ('cyl_base', 'rot = cyl_angle(tilt) - cyl_angle(0)'), 'cyl_rod': ('rod_eye', 'rot = cyl_angle(tilt) - cyl_angle(0)')}
        framesets = {k: dict(by='tilt', anchor=FA[k][0], rot=FA[k][1], frames=v) for k, v in frames.items()}
        hp = px(*P['bankgate_hinge'])
        framesets['bankgate'] = dict(by='bankGate', anchor='bankgate_hinge', note='nearest frame, drawn where it was rendered; no residual turn', frames=[dict(value=round(I[k]['value'], 5), anchor_px_in_sprite=[round(hp[0] - ent(k)['offset_px'][0], 3), round(hp[1] - ent(k)['offset_px'][1], 3)], **ent(k)) for k in sorted(I) if I[k]['kind'] == 'gframe'])
        textures = {k[4:]: dict(page='parts', rect=rects[k], tiles_per_texel=round(e['tiles_per_texel'], 7), **({'centre_texel': e['centre_texel'], 'radius_tiles': e['radius_tiles']} if 'centre_texel' in e else {})) for k, e in I.items() if e['kind'] == 'texture'}
        strip = dict(period=round(K['coupling']['period'], 6), angle='motorA', offset_px=[I['coupling@0']['off'][0] / SC, I['coupling@0']['off'][1] / SC], frames=[dict(angle=round(I[k]['angle'], 6), rect=rects[k]) for k in sorted(I) if I[k]['kind'] == 'strip' and I[k]['angle'] is not None], blurred=dict(rect=rects['coupling@blur']), page='parts')
        fronts = {I[k]['group']: dict(footprint_px=[r3(p) for p in I[k]['footprint_px']], bbox_px=I[k]['bbox_px'], **ent(k)) for k in I if I[k]['kind'] == 'front'}
        # clip polygons (px)
        AP = K['aperture']; a0, a1, a2 = px(AP[0], AP[3], 0), px(AP[2], AP[3], 0), px(AP[2], AP[1], 0)
        M.set_pose(self.rest); bankhull = [[q / SC for q in p] for p in hull2(self.verts(self.sweeps['bank']).tolist())]
        def ext(recs): a = np.array([(w.y, w.x, w.z) for r in recs for w in (r['o'].matrix_world @ v.co for v in r['o'].data.vertices)]); return a.min(0), a.max(0)
        c0, c1 = ext(self.sweeps['cage']); g0, g1 = ext([r for r in self.sweeps['ram'] if len(r['o'].data.vertices) == 8]); ric = hull2([px(x, y, z) for x in (c0[0] + 0.03, c1[0]) for y in (g0[1] + 0.012, g1[1] - 0.012) for z in (g0[2], g1[2])])
        k0, k1 = ext(self.sweeps['keps_p']); kout = hull2([px(x, y, z) for x in (c1[0] + 0.015, k1[0]) for y in (k0[1], k1[1]) for z in (k0[2], k1[2])])
        clips = {'shaft': dict(polygon_px=[r3(a0), r3(a1), r3(a2), [round(a2[0], 3), -100], [round(a0[0], 3), -100]], note='everything in the shaft is hidden by the ground outside this polygon (collar opening at z = 0, extended upwards)'),
                 'ram_in_cage': dict(polygon_px=[r3(p) for p in ric], note='the tub ram where it is inside the cage (second pass of the ram, over the far side of the cage)'),
                 'keps_p_out': dict(polygon_px=[r3(p) for p in kout], note='the near keps bolt outside the cage column; its second pass (over the cage) is clipped to it, the first pass lies under the cage'),
                 'bank': dict(polygon_px=[r3(p) for p in bankhull], note='outline of the swept volume of tub and ram beyond the cage; the second pass of tub and ram is clipped to it')}
        D2 = lambda s, **kw: dict(draw=s, **kw)
        Fr = lambda g: dict(front=g)
        Cl = lambda name, what, **kw: dict(call=name, what=what, **kw)
        INC = dict(var='ram', ge=round(float(c0[0]), 4))             # the head of the ram has entered the cage
        OUT = [dict(var='tubZ', ge=bank - 0.001), dict(var='tubX', ge=round(K['cx'] + 0.02, 4))]   # the tub stands at bank level and has begun to leave the cage
        def RAM(clip, when):                                        # the ram, far to near: rod, first stage over it, head, pawl
            kw = lambda *more: dict(**({'clip': clip} if clip else {}), **({'when': when + list(more)} if when or more else {}))
            return [D2('ram_rod', **kw()), D2('ram_tube', **kw()), D2('ram_head', **kw()), D2('ram_pawl', **kw(dict(var='pawl', ge=0.5))), D2('ram_pawl_up', **kw(dict(var='pawl', lt=0.5)))]
        recipe = [D2('static'),
                  D2('coupling'), Fr('coupling'), D2('shoe_n'), Fr('shoe_n'),
                  D2('drum_f0'), D2('drum_face0'), D2('drum_b1'), Cl('wraps1', 'rope turns on the far half of the drum barrel'), Cl('rope1_span', 'rope 1 from the drum to sheave 1'), Fr('rope1a'),
                  D2('drum_f1'), D2('drum_face1'), D2('drum_b2'), Cl('wraps2', 'rope turns on the near half of the drum barrel'), Cl('rope2_span', 'rope 2 from the drum to sheave 2'), Fr('rope2a'),
                  D2('drum_f2'), D2('drum_face2'), Fr('drum'), D2('brake_disc'), D2('brake_face'), Fr('brake_disc'), D2('shoe_p'), Fr('shoe_p'),
                  D2('keps_n'), Fr('keps_n'),
                  *RAM(None, []), Fr('ram'), D2('keps_p'),
                  D2('cage_back', clip='shaft'), *RAM('ram_in_cage', [INC]),
                  D2('tub_back', clip='shaft'), Cl('ore_in_tub', 'the load of the tub', clip='shaft'), D2('tub_front', clip='shaft'), D2('tub_door', clip='shaft'), D2('cage_front', clip='shaft'),
                  Cl('rope1_hang', 'rope 1 from sheave 1 down to the cage hanger', clip='shaft'), Fr('cage'), Fr('rope1v'), D2('keps_p', clip='keps_p_out'), Fr('keps_p'),
                  D2('bankgate'), Fr('bankgate'),
                  Cl('hoses', 'the two hoses of the tipping cylinder'), D2('cyl_barrel'), D2('cyl_rod'), Fr('cylinder'), D2('cradle'), Fr('cradle'),
                  *RAM('bank', [INC]),
                  D2('tub_back', clip='bank', when=OUT), Cl('ore_in_tub', 'the load of the tub, second pass', clip='bank', when=OUT), D2('tub_front', clip='bank', when=OUT), D2('tub_door', clip='bank', when=OUT), Fr('bank'),
                  D2('counter', clip='shaft'), Cl('rope2_hang', 'rope 2 from sheave 2 down to the counterweight socket', clip='shaft'), Fr('counter'), Fr('rope2v'),
                  D2('sheave1_far'), D2('sheave1_spokes'), Cl('rope1_arc', 'rope 1 in the groove of sheave 1'), D2('sheave1_near'), Fr('sheave1'),
                  D2('sheave2_far'), D2('sheave2_spokes'), Cl('rope2_arc', 'rope 2 in the groove of sheave 2'), D2('sheave2_near'), Fr('sheave2'),
                  Cl('belt', 'the conveyor inside the plot (tail pulley, belt)'), Fr('belt'), Cl('ore_spoon', 'lump under the gate and on the loading spoon'), Fr('ore_spoon'),
                  D2('gate_rod'), D2('gate_plate'), Fr('gate'), Cl('ore_hopper', 'ore in the hopper'), Fr('ore_hopper'), Cl('ore_flight', 'ore leaving the tub, on the chute, falling into the hopper'), Fr('ore_flight')]
        cyl = TP['cylinder']; r1, r2 = H['rope1'], H['rope2']; sv = K['sheave']
        man = dict(
            version=VERSION, look='provisional materials' if self.material else 'neutral clay', scale=SC, canvas=[CANVAS, CANVAS], anchor_px=list(ANCHOR),
            units=dict(tiles='game tiles local to the mine plot (world tile minus plot origin %s); 1 tile = 2 m' % D['plots']['mine'][:2], px='pixels of the 1024 canvas (1x); multiply by scale for pixels of the page files', rect='x, y, w, h in pixels of the page file'),
            projection=dict(px='512 + 60 * (x - y)', py='440 + 30 * (x + y) - %.4f * z' % ZPX, height_px_per_tile=round(ZPX, 4), depth='at one pixel the nearer surface has the larger x + y'),
            files=files, sprites=sprites, framesets=framesets, frame_step_deg=FRAME_STEP, textures=textures, texture_instances=self.inst, coupling=strip, fronts=fronts, clips=clips, recipe=recipe,
            state=dict(cageZ='z of the cage floor (rail tops)', ropeZ='as cageZ without rope stretch; the reference compositor takes counterZ from it', counterZ='z of the counterweight base = cage.zBank - (ropeZ - cage.zBottom) - counter.drop',
                       tubX='x of the tub centre (tiles, local)', tubZ='z of the rails under the tub', tilt='cradle and tub, rad, 0 .. maxTilt', door='angle of the end door against the tub end, rad', gate='hopper slide gate 0 closed .. 1 open',
                       bankGate='0 closed (leaf along +y) .. 1 open (leaf along +x)', keps='0 drawn back .. 1 under the cage', brake='1 applied .. 0 released', ram='x of the head face of the tub ram (local)', pawl='1 hooked .. 0 lifted',
                       drumA='drawn angle of drum and brake disc', sheave1A='drawn angle', sheave2A='drawn angle', motorA='drawn angle of motor and coupling'),
            state_ranges=dict(cageZ=[C['zBottom'], C['zBank'] + C['overshoot']], ropeZ=[C['zBottom'], C['zBank'] + C['overshoot']], counterZ=H['counter']['stops'], tubX=[round(K['cx'], 4), K['xTip']], tubZ=[C['zBottom'], C['zBank'] + C['overshoot']], tilt=[0, K['MT']],
                              door=['tilt', 'tilt + %.2f' % K['door_max']], gate=[0, 1], bankGate=[0, 1], keps=[0, 1], brake=[0, 1], pawl=[0, 1], ram=[K['ram_rest'], round(K['xTip'] - TP['tubL'] / 2 - rr['gap'], 4)],
                              note='the ranges the pictures and swept volumes were made for; the tub is in the cage (tubZ = cageZ) or at bank level'),
            numbers=dict(tubL=TP['tubL'], tub_pivot_dx=0.005, cage_y=K['cy'], tippler_pivot=[K['pvx'], K['cy'], bank], cyl_base=list(K['CB']), rod_eye=cyl['eye'], door_hinge=TP['door']['hinge'], max_tilt=K['MT'], counterZ=dict(var='ropeZ', k=-1, add=C['zBank'] + C['zBottom'] - H['counter']['drop']),
                         frames_rendered_at=dict(tubX=K['xTip'], tubZ=bank)),
            kinematics=dict(tub_pivot='[tubX + tubL / 2 + 0.005, cage.y, tubZ]', tub_point='x = pivot.x + lx cos(tilt) + lz sin(tilt), z = pivot.z - lx sin(tilt) + lz cos(tilt)  (lx along the tub from its discharge end, lz above the rails)',
                            tippler_pivot=pt((K['pvx'], K['cy'], bank)), cyl_base=pt(K['CB']), rod_eye_in_cradle_frame=cyl['eye'], rod_eye='tippler_pivot + [ex cos(tilt) + ez sin(tilt), 0, -ex sin(tilt) + ez cos(tilt)]',
                            cyl_angle='atan2(rod_eye.z - cyl_base.z, rod_eye.x - cyl_base.x)', rot='angle about the y axis, positive from +x towards +z (EFDesign.wheelPoint)',
                            residual='draw the frame nearest to the tilt; turn it by rot(now) - rot(frame) about its anchor with the affine map of the x-z plane: screen vector (U, V) -> dx = U / 60, dz = (30 dx - V) / %.4f, rotate (dx, dz), U = 60 dx, V = 30 dx - %.4f dz' % (ZPX, ZPX),
                            wheel='a texel (u, v) from centre_texel lies at centre + t (u cos a + v sin a, 0, u sin a - v cos a); t = tiles_per_texel, a = drawn angle; texture right = +x, up = +z at angle 0; axle along y',
                            bankgate='texel (u, v) from the hinge texel: point = hinge + u t (sin a, cos a, 0) + (0, 0, -v t), a = bankGate * pi / 2, t = tiles_per_texel', door='texel (u, v) from the hinge texel: point = door hinge + (0, u t, 0) + v t (sin w, 0, -cos w), w = door - tilt; door hinge = tub_point(%s)' % TP['door']['hinge'],
                            door_hinge_in_tub_frame=TP['door']['hinge'], pawl_lift_rad=K['pawl_lift'], ram=dict(rest=K['ram_rest'], first_stage_travel=rr['tube'], head=rr['head'], axis=pt((K['ram_rest'], K['ram_y'], K['ram_z'])))),
            ports={k: pt(v) for k, v in sorted(P.items())},
            sight_glass=dict(corners=[pt(c) for c in K['sight']['corners']], wheel_centre=pt(K['sight']['wheel_centre']), wheel_radius=K['sight']['r'], teeth=K['sight']['teeth'], note='dark pane in the static layer; draw the passing teeth of the intermediate wheel inside the four corners'),
            ropes=dict(diameter=H['rope']['d'], drum=dict(centre=pt(P['drum']), pitch_radius=H['drumR'], barrel_radius=K['drum']['barrel'], flange_radius=K['drum']['flange'], flanges_y=K['drum']['y'], fleet_half_travel=round(K['fleet_half'], 5)),
                       rope1=dict(plane_y=K['cy'], drum_tangent=pt(P['rope1Drum']), sheave_tangent=pt(P['rope1Sheave']), end=pt(P['cage_rope']), end_moves_with='cage_back'), rope2=dict(plane_y=K['cwy'], drum_tangent=pt(P['rope2Drum']), sheave_tangent=pt(P['rope2Sheave']), end=pt(P['counter_rope']), end_note='at counterZ = 0; add counterZ', end_moves_with='counter'),
                       sheaves=dict(pitch_radius=H['sheaveR'], groove_bottom_radius=sv['groove'], rim_radius=sv['flange'], centre1=pt(P['sheave1']), centre2=pt(P['sheave2']), rope_leaves_at='angle 0 (x = centre.x + pitch radius), straight down'),
                       deck_slot=dict(x=K['slot'][0::2], y=K['slot'][1::2], z=K['deck'])),
            hoses=[dict(fixed_fitting=pt(P['hose%d_from' % i]), barrel_port_flat=pt(P['hose%d_port' % i]), port_along_barrel=h['port'], length=h['len']) for i, h in enumerate(TP['hoses'])],
            hose_note='barrel ports: design tip.hosePort (y offset, radial offset); they turn with the barrel about cyl_base',
            keps=dict(bolt_tip_under_the_cage_n=pt(P['keps_n_tip']), bolt_tip_under_the_cage_p=pt(P['keps_p_tip']), bolt_tip_drawn_back_n=pt((P['keps_n_tip'][0] - kp['stroke'],) + tuple(P['keps_n_tip'][1:])), bolt_tip_drawn_back_p=pt((P['keps_p_tip'][0] + kp['stroke'],) + tuple(P['keps_p_tip'][1:])),
                      stroke=kp['stroke'], rendered_at='keps = 1 (under the cage)', note='n = bolt on the -x side of the shaft, p = on the +x side (bank side)'),
            lamps=[dict(name=l['name'], **pt(l['at'])) for l in M.LAMPS], sizes_bytes=sizes, render=self.render_stats())
        return man


def obstruction(P_, geometry):
    """Share of each keep-open zone that the occluder layers cover (alpha > 128), measured on the pack pictures."""
    st = json.load(open(geometry))['buildings']['mine']['stages']['3']; out = {}; N = P_.N; I = P_.images
    def cover(groups):
        m = np.zeros((N, N), bool)
        for g in groups:
            e = I['front_' + g]; a = e['img'][:, :, 3] > 128; m[e['off'][1]:e['off'][1] + a.shape[0], e['off'][0]:e['off'][0] + a.shape[1]] |= a
        return m
    def zone(poly):
        im = Image.new('L', (N, N)); ImageDraw.Draw(im).polygon([(q[0] * SC, q[1] * SC) for q in poly], fill=255); return np.asarray(im) > 0
    use = {'cage window': ['cage'], 'hopper opening': ['ore_hopper', 'ore_flight'], 'sheaves': ['sheave1']}
    for z in st['keepOpen']:
        zm = zone(z['polygonPx']); c = cover(use[z['id']]); v = float((c & zm).sum()) / zm.sum()
        out[z['id']] = dict(cover=round(v, 4), limit=z['maxCover'], ok=bool(v <= z['maxCover']), occluder_layers=use[z['id']])
    c2 = P_.P['sheave2']; R = P_.D['hoist']['sheaveR']; poly = [px(c2[0] + R * math.cos(i * math.pi / 16), c2[1], c2[2] + R * math.sin(i * math.pi / 16)) for i in range(32)]
    zm = zone(poly); v = float((cover(['sheave2']) & zm).sum()) / zm.sum(); out['sheave 2 (no zone in GEOMETRY.json; same rule as sheave 1)'] = dict(cover=round(v, 4), limit=0.3, ok=bool(v <= 0.3), occluder_layers=['sheave2'])
    return out


if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]; design, masters, work, out = a[:4]; samples = int(a[4]) if len(a) > 4 else 96
    geometry = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../handover/GEOMETRY.json')
    Pk = Pack(design, masters, work, out, samples, material='--neutral' not in sys.argv, reuse='--reuse' in sys.argv); Pk.build(); man = Pk.write()
    man['keep_open'] = obstruction(Pk, geometry)
    json.dump(man, open(os.path.join(out, 'mine_s3_runtime.json'), 'w'), indent=1, default=lambda o: o.item() if hasattr(o, 'item') else str(o))
    print('pack written:', {k: v['bytes'] for k, v in man['files'].items()}, 'sizes', man['sizes_bytes'], 'renders', Pk.count, 'seconds', Pk.times.get('_all'))
    print('keep open:', json.dumps(man['keep_open']))
