# Reference compositor for the runtime pack of the mine, and its check against true renders.
#   Part 1 (class Compositor; numpy and Pillow only): builds the picture of the mine for a simulation state from NOTHING BUT the pack
#   (mine_s3_runtime.json and the picture files beside it), following the manifest's recipe. A renderer for the game can be written from it.
#   Part 2 (needs bpy and the model): renders the same state with the true 3D model and compares.
# Run:  python compose_check.py <pack dir> <design.json> <work dir> [samples] [--quick]
# Writes <pack dir>/compose_check.json and compose_check.jpg; exit code 1 when a pose fails or a planted fault is not detected.
# Two comparisons per pose, both on the pack scale:
#   class map  - every sprite painted in one flat colour of its own, the fixed building grey; compared with an emission render painted the
#                same way. Tests place, order, clipping and occlusion of every layer, free of light. THIS IS THE PASS / FAIL TEST.
#   picture    - the composed picture against the true render (light included). Reported; the baked light of a moving part cannot follow
#                its place, and moving parts cast no shadow in the pack, so this difference is not zero by construction.
import sys, os, json, math, colorsys
import numpy as np
from PIL import Image, ImageDraw

ZPX = 73.4847
CLASS_T = 64          # class map: a pixel differs when a channel differs by more than this (of 255)
PICT_T = 40           # picture: the same, on the pictures laid over mid grey
SOLID_LIMIT = 64      # pass: the largest solid region (3x3 core of differing pixels, 8-connected, then counted) of the class map, pack pixels
STATIC_GREY = (96, 96, 96)


def class_names(man):
    return sorted(set(k for k, e in man['sprites'].items() if 'class' not in e) | set(man['framesets']) | set(k for k, e in man['texture_instances'].items() if 'alternative_to' not in e) | {'coupling'})

def class_colours(man):
    n = class_names(man); out = {'static': STATIC_GREY}
    for i, k in enumerate(n): r, g, b = colorsys.hsv_to_rgb(i / len(n), 0.95 if i % 2 else 0.6, 1.0 if i % 3 else 0.7); out[k] = (int(r * 255), int(g * 255), int(b * 255))
    return out


class Compositor:
    def __init__(self, pack):
        self.dir = pack; self.man = m = json.load(open(os.path.join(pack, 'mine_s3_runtime.json'))); self.SC = m['scale']; self.N = m['canvas'][0] * self.SC
        self.page = {k: np.asarray(Image.open(os.path.join(pack, f['file'])).convert('RGBA')) for k, f in m['files'].items() if k in ('static', 'fronts', 'parts')}
        self.num = m['numbers']; self.colours = class_colours(m)

    # ---- projection and kinematics, from the manifest's numbers
    def px(self, p):
        a = self.man['anchor_px']; return ((a[0] + 60 * (p[0] - p[1])) * self.SC, (a[1] + 30 * (p[0] + p[1]) - ZPX * p[2]) * self.SC)
    def tub_pivot(self, st): n = self.num; return (st['tubX'] + n['tubL'] / 2 + n['tub_pivot_dx'], n['cage_y'], st['tubZ'])
    def rod_eye(self, th): n = self.num; p = n['tippler_pivot']; ex, ez = n['rod_eye']; return (p[0] + ex * math.cos(th) + ez * math.sin(th), p[1], p[2] - ex * math.sin(th) + ez * math.cos(th))
    def cyl_angle(self, th): e = self.rod_eye(th); c = self.num['cyl_base']; return math.atan2(e[2] - c[2], e[0] - c[0])
    @staticmethod
    def when(st, w):
        if isinstance(w, list): return all(Compositor.when(st, q) for q in w)
        v = st[w['var']]; return ('ge' not in w or v >= w['ge']) and ('lt' not in w or v < w['lt']) and ('inside' not in w or w['inside'][0] <= v <= w['inside'][1]) and ('outside' not in w or not (w['outside'][0] <= v <= w['outside'][1]))
    def value(self, st, var):
        if var == 'counterZ' and 'counterZ' not in st: c = self.num['counterZ']; return c['k'] * st[c['var']] + c['add']
        return st[var]

    # ---- drawing: straight-alpha RGBA uint8 pictures onto a premultiplied float canvas
    def cut(self, e): x, y, w, h = e['rect']; return self.page[e['page']][y:y + h, x:x + w]

    def over(self, img, A, clip=None, colour=None, gain=None):
        """Lay a picture over the canvas; A = (a, b, c, d, e, f) maps picture pixels to canvas pixels: X = a x + b y + c, Y = d x + e y + f."""
        a, b, c, d, e, f = A; h, w = img.shape[:2]; N = self.N
        src = img.astype(np.float32) / 255
        if colour is not None: src[:, :, 0], src[:, :, 1], src[:, :, 2] = [v / 255 for v in colour]
        elif gain is not None: src[:, :, :3] = np.clip(src[:, :, :3] * np.asarray(gain, np.float32), 0, 1)
        src[:, :, :3] *= src[:, :, 3:4]
        plain = abs(a - 1) < 1e-9 and abs(e - 1) < 1e-9 and abs(b) < 1e-9 and abs(d) < 1e-9 and abs(c - round(c)) < 1e-6 and abs(f - round(f)) < 1e-6
        if plain: x0, y0 = int(round(c)), int(round(f)); out = src
        else:
            cs = [(a * x + b * y + c, d * x + e * y + f) for x, y in ((0, 0), (w, 0), (0, h), (w, h))]
            x0 = int(math.floor(min(p[0] for p in cs))) - 1; y0 = int(math.floor(min(p[1] for p in cs))) - 1; x1 = int(math.ceil(max(p[0] for p in cs))) + 1; y1 = int(math.ceil(max(p[1] for p in cs))) + 1
            det = a * e - b * d; ia, ib, id_, ie = e / det, -b / det, -d / det, a / det                      # inverse: picture = I (canvas - (c, f))
            co = (ia, ib, ia * (x0 - c) + ib * (y0 - f), id_, ie, id_ * (x0 - c) + ie * (y0 - f))
            ch = [Image.fromarray(src[:, :, i], 'F').transform((x1 - x0, y1 - y0), Image.AFFINE, co, Image.BILINEAR) for i in range(4)]
            out = np.dstack([np.asarray(q) for q in ch])
        hh, ww = out.shape[:2]; sx0, sy0 = max(0, -x0), max(0, -y0); sx1, sy1 = min(ww, N - x0), min(hh, N - y0)
        if sx1 <= sx0 or sy1 <= sy0: return
        out = out[sy0:sy1, sx0:sx1]; region = (slice(y0 + sy0, y0 + sy1), slice(x0 + sx0, x0 + sx1))
        if clip is not None: out = out * clip[region][:, :, None]
        self.canvas[region] = out + self.canvas[region] * (1 - out[:, :, 3:4])

    def clip_mask(self, name):
        if name not in self._clips:
            im = Image.new('L', (self.N, self.N), 0); ImageDraw.Draw(im).polygon([(p[0] * self.SC, p[1] * self.SC) for p in self.man['clips'][name]['polygon_px']], fill=255)
            self._clips[name] = np.asarray(im, np.float32) / 255
        return self._clips[name]

    def shift(self, e, d=(0, 0, 0)):
        """Placement of a pack picture drawn where it was rendered, moved by a displacement in tiles."""
        o = e['offset_px']; return (1, 0, (o[0] + 60 * (d[0] - d[1])) * self.SC, 0, 1, (o[1] + 30 * (d[0] + d[1]) - ZPX * d[2]) * self.SC)

    def compose(self, st, classes=False, recipe=None, man=None):
        """The picture of the mine for state st. classes: paint every layer in its class colour instead of its picture."""
        m = man or self.man; SC = self.SC; self.canvas = np.zeros((self.N, self.N, 4), np.float32); self._clips = {}
        col = (lambda k: self.colours[k]) if classes else (lambda k: None)
        tilt = st['tilt']; tdeg = math.degrees(tilt)
        for step in (recipe or m['recipe']):
            if 'call' in step: continue                                  # ropes, hoses, ore, belt: drawn by the game, not part of the pack
            w = step.get('when')
            if w and not self.when(st, w): continue
            clip = self.clip_mask(step['clip']) if step.get('clip') else None
            if 'front' in step:
                e = m['fronts'][step['front']]; self.over(self.cut(e), self.shift(e), None, col('static')); continue
            k = step['draw']
            if k == 'static':
                f = m['files']['static']; self.over(self.page['static'], (1, 0, f['offset_px'][0] * SC, 0, 1, f['offset_px'][1] * SC), None, col('static'))
            elif k == 'coupling':
                c = m['coupling']; fr = c['frames']; ph = (st[c['angle']] % c['period']) / c['period'] * len(fr); r = fr[int(round(ph)) % len(fr)]['rect'] if not st.get('couplingBlur') else c['blurred']['rect']
                self.over(self.cut(dict(page=c['page'], rect=r)), self.shift(c), clip, col('coupling'))
            elif k in m['sprites']:
                e = m['sprites'][k]; mo = e['motion']; d = (0, 0, 0)
                if mo['type'] == 'slide':
                    v = self.value(st, mo['var']) - mo['ref']
                    if 'max' in mo: v = min(v, mo['max'])
                    d = [a * mo['k'] * v for a in mo['axis']]
                self.over(self.cut(e), self.shift(e, d), clip, col(e.get('class', k)))
            elif k in m['framesets']:
                fs = m['framesets'][k]
                if fs['by'] != 'tilt': fr = min(fs['frames'], key=lambda f: abs(f['value'] - st[fs['by']])); self.over(self.cut(fr), self.shift(fr), clip, col(k)); continue
                fr = min(fs['frames'], key=lambda f: abs(f['tilt_deg'] - tdeg))
                if fs['anchor'] == 'tub_pivot': now, rot = self.tub_pivot(st), -tilt
                elif fs['anchor'] == 'tippler_pivot': now, rot = self.num['tippler_pivot'], -tilt
                elif fs['anchor'] == 'cyl_base': now, rot = self.num['cyl_base'], self.cyl_angle(tilt) - self.cyl_angle(0)
                else: now, rot = self.rod_eye(tilt), self.cyl_angle(tilt) - self.cyl_angle(0)
                P = self.px(now); ax, ay = fr['anchor_px_in_sprite'][0] * SC, fr['anchor_px_in_sprite'][1] * SC; dl = rot - fr['rot']; c_, s_ = math.cos(dl), math.sin(dl)
                # residual turn about the anchor in the x-z plane: (U, V) -> (dx, dz) -> turned -> (U', V')
                T1 = np.array([[1 / 60, 0], [30 / 60 / ZPX, -1 / ZPX]]); R = np.array([[c_, -s_], [s_, c_]]); T2 = np.array([[60, 0], [30, -ZPX]]); L = T2 @ R @ T1
                self.over(self.cut(fr), (L[0, 0], L[0, 1], P[0] - L[0, 0] * ax - L[0, 1] * ay, L[1, 0], L[1, 1], P[1] - L[1, 0] * ax - L[1, 1] * ay), clip, col(k))
            elif k in m['texture_instances']:
                ti = m['texture_instances'][k]; tx = m['textures'][ti['texture']]; t = tx['tiles_per_texel'] * SC; img = self.cut(tx)
                if 'angle' in ti:                                           # wheel face: turns about its centre, axle along y
                    a = st[ti['angle']]; ca, sa = math.cos(a), math.sin(a); cu, cv = tx['centre_texel']; L = (60 * t * ca, 60 * t * sa, t * (30 * ca - ZPX * sa), t * (30 * sa + ZPX * ca))
                    for y, g in [(yy, ti['also_gain']) for yy in ti.get('also_at_y', [])] + [(ti['centre_tiles'][1], ti['gain'])]:
                        P = self.px((ti['centre_tiles'][0], y, ti['centre_tiles'][2])); self.over(img, (L[0], L[1], P[0] - L[0] * cu - L[1] * cv, L[2], L[3], P[1] - L[2] * cu - L[3] * cv), clip, col(k), g)
                else:
                    table = lambda tb, x: [float(np.interp(x, [r[0] for r in tb], [r[1][i] for r in tb])) for i in range(3)]
                    hu, hv = ti['hinge_texel']
                    if k == 'bankgate_flat':                                # leaf on a hinge along z; its two faces are drawn, half its thickness either side
                        a = st['bankGate'] * math.pi / 2; L = (60 * t * (math.sin(a) - math.cos(a)), 0.0, 30 * t * (math.sin(a) + math.cos(a)), ZPX * t); g = table(ti['gain_by_open'], st['bankGate']); h = ti['hinge_tiles']; e = ti['thickness'] / 2
                        for sgn in ((-1, 1) if math.cos(a) > math.sin(a) else (1, -1)):
                            P = self.px((h[0] + sgn * e * math.cos(a), h[1] - sgn * e * math.sin(a), h[2])); self.over(img, (L[0], L[1], P[0] - L[0] * hu - L[1] * hv, L[2], L[3], P[1] - L[2] * hu - L[3] * hv), clip, col(k), g)
                        continue
                    else:                                                   # end door of the tub: hangs from a hinge along y on the tub
                        pv = self.tub_pivot(st); lx, lz = self.num['door_hinge']; hinge = (pv[0] + lx * math.cos(tilt) + lz * math.sin(tilt), pv[1], pv[2] - lx * math.sin(tilt) + lz * math.cos(tilt))
                        w_ = st['door'] - tilt; P = self.px(hinge); L = (-60 * t, 60 * t * math.sin(w_), 30 * t, t * (30 * math.sin(w_) + ZPX * math.cos(w_))); g = table(ti['gain_by_world_angle'], w_)
                    self.over(img, (L[0], L[1], P[0] - L[0] * hu - L[1] * hv, L[2], L[3], P[1] - L[2] * hu - L[3] * hv), clip, col(k), g)
            else: raise KeyError('recipe names an unknown layer: ' + k)
        c = self.canvas; a = np.maximum(c[:, :, 3:4], 1e-6); out = np.dstack([c[:, :, :3] / a, c[:, :, 3:4]]); return np.clip(out * 255 + 0.5, 0, 255).astype(np.uint8)


# ---------------------------------------------------------------------------------------------------- comparison
def on_grey(a): f = a.astype(np.float32); return f[:, :, :3] * f[:, :, 3:4] / 255 + 128 * (1 - f[:, :, 3:4] / 255)

def erode(m): p = np.pad(m, 1); return p[1:-1, 1:-1] & p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:] & p[:-2, :-2] & p[:-2, 2:] & p[2:, :-2] & p[2:, 2:]
def dilate(m): return ~erode(~m)

def largest(m):
    """Size and bounding box of the largest 8-connected region of a mask."""
    ys, xs = np.nonzero(m); n = len(xs)
    if n == 0: return 0, None
    idx = -np.ones(m.shape, np.int32); idx[ys, xs] = np.arange(n); par = list(range(n)); W = m.shape[1]
    def find(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    for i in range(n):
        y, x = ys[i], xs[i]
        for dy, dx in ((0, -1), (-1, -1), (-1, 0), (-1, 1)):
            yy, xx = y + dy, x + dx
            if yy >= 0 and 0 <= xx < W and idx[yy, xx] >= 0:
                a, b = find(i), find(int(idx[yy, xx]))
                if a != b: par[a] = b
    root = np.array([find(i) for i in range(n)]); vals, cnt = np.unique(root, return_counts=True); r = vals[cnt.argmax()]; sel = root == r
    return int(cnt.max()), [int(xs[sel].min()), int(ys[sel].min()), int(xs[sel].max()) + 1, int(ys[sel].max()) + 1]

def compare(a, b, thr):
    d = np.abs(on_grey(a) - on_grey(b)); mx = d.max(axis=2); bad = mx > thr; cov = (a[:, :, 3] > 0) | (b[:, :, 3] > 0)
    core = erode(bad); solid = dilate(core) & bad; n, box = largest(solid); th = 0; e = bad
    while e.any(): e = erode(e); th += 1
    return dict(differing_pixels=int(bad.sum()), share_of_building=round(float(bad.sum()) / max(1, int(cov.sum())), 5), solid_pixels=int(solid.sum()), largest_solid_region=n, largest_region_box=box,
                band_thickness_px=max(0, 2 * th - 1), mean_abs_difference=round(float(d[cov].mean()), 3)), mx


# ---------------------------------------------------------------------------------------------------- truth and report
def poses(M):
    D, K = M.D, M.K; H, TP = D['hoist'], D['tip']; C = H['cage']; zb, zB = C['zBottom'], C['zBank']; xc, xt = K['cx'], K['xTip']; L = TP['tubL']; rr = TP['ram']; rest = M.rest_state(); bg = TP['bankGate']
    wait = K['bg_hinge'][0] - bg['clear'] - L / 2; d = math.radians; ram_at = lambda x: x - L / 2 - rr['gap']
    P = lambda **kw: dict(rest, **kw)
    return [
        ('cage at pit bottom, loaded tub inside, bank gate closed', P(cageZ=zb, ropeZ=zb, tubZ=zb, keps=0.0, brake=1.0, drumA=0.4, sheave1A=0.9, sheave2A=1.7, motorA=0.2)),
        ('cage in mid shaft going up, brake off', P(cageZ=0.42, ropeZ=0.42, tubZ=0.42, keps=0.0, brake=0.0, drumA=2.1, sheave1A=2.6, sheave2A=0.5, motorA=0.7)),
        ('cage just under the bank, keps drawn back', P(cageZ=zB - 0.35, ropeZ=zB - 0.35, tubZ=zB - 0.35, keps=0.0, brake=0.0, drumA=4.0, sheave1A=4.4, sheave2A=3.1, motorA=0.5)),
        ('cage on the keps, tub in the cage, bank gate half open', P(bankGate=0.5, drumA=5.2, sheave1A=5.0, sheave2A=1.1)),
        ('tub waits at the open bank gate, ram pushing', P(bankGate=1.0, tubX=wait, ram=ram_at(wait), pawl=0.0)),
        ('tub on the bank between cage and cradle, ram pushing', P(bankGate=1.0, tubX=(wait + xt) / 2, ram=ram_at((wait + xt) / 2), pawl=0.0)),
        ('tub on the cradle, flat, ram drawn back, bank gate open', P(bankGate=1.0, tubX=xt, ram=K['ram_rest'] + 0.2, pawl=0.0)),
        ('tilt 17 deg, door hangs, hopper gate open, cage going down', P(bankGate=1.0, tubX=xt, tilt=d(17), door=d(17) + 0.15, gate=1.0, cageZ=0.9, ropeZ=0.9, keps=0.0, brake=0.0, pawl=0.0, drumA=1.0, sheave1A=0.3, sheave2A=2.2)),
        ('tilt 33 deg, door pushed out, hopper gate half open', P(bankGate=1.0, tubX=xt, tilt=d(33), door=d(33) + 0.5, gate=0.5, cageZ=zb, ropeZ=zb, keps=0.0, pawl=0.0)),
        ('tilt 50 deg, door open, bank gate closed', P(bankGate=0.0, tubX=xt, tilt=d(50), door=d(50) + 0.3, cageZ=zb, ropeZ=zb, keps=0.0, pawl=0.0, drumA=3.3, sheave1A=1.9, sheave2A=4.6)),
        ('tub pulled back to the cage, pawl hooked, bank gate closing (0.3)', P(bankGate=0.3, tubX=xc + 0.06, ram=ram_at(xc + 0.06), pawl=1.0)),
        ('residual: tilt 7.5 deg (between frames)', P(bankGate=1.0, tubX=xt, tilt=d(7.5), door=d(7.5), pawl=0.0)),
        ('residual: tilt 22.5 deg (between frames)', P(bankGate=1.0, tubX=xt, tilt=d(22.5), door=d(22.5) + 0.2, pawl=0.0)),
        ('residual: tilt 42.5 deg (between frames)', P(bankGate=1.0, tubX=xt, tilt=d(42.5), door=d(42.5) + 0.4, pawl=0.0))]


def main():
    args = [x for x in sys.argv[1:] if not x.startswith('--')]; pack, design, work = args[:3]; samples = int(args[3]) if len(args) > 3 else 48; quick = '--quick' in sys.argv
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import mine_s3
    os.makedirs(work, exist_ok=True); C = Compositor(pack); man = C.man; SC = C.SC
    M = mine_s3.build(design, samples, SC); M.look(man['look'] != 'neutral clay'); ground = [r for r in M.OBJ if r['to'] == 'ground']; seen = [r for r in M.OBJ if r['static'] or r['body'] is not None]
    cm = mine_s3.emat('classes', mine_s3.m_obj); colours = C.colours
    for r in seen: c = colours['static' if r['static'] else r['to']]; r['o'].color = (c[0] / 255, c[1] / 255, c[2] / 255, 1)
    def truth(i, st):
        M.set_pose(st); M.show(seen, holdout=ground); pa, pb = os.path.join(work, 'truth_%02d.png' % i), os.path.join(work, 'truthc_%02d.png' % i)
        if not ('--reuse' in sys.argv and os.path.exists(pa) and os.path.exists(pb)):
            M.render(pa, quiet=True)
            with mine_s3.Data(M) as Dp: Dp.render(pb, cm, 8, 1.5)
        return np.asarray(Image.open(pa).convert('RGBA')), np.asarray(Image.open(pb).convert('RGBA'))
    rows = []; shots = []; PS = poses(M); PS = PS[:4] if quick else PS; keep = {}
    for i, (label, st) in enumerate(PS):
        tb, tc = truth(i, st); cc = C.compose(st, classes=True); cb = C.compose(st)
        rc, dmap = compare(cc, tc, CLASS_T); rb, bmap = compare(cb, tb, PICT_T); ok = rc['largest_solid_region'] <= SOLID_LIMIT
        rows.append(dict(pose=label, state={k: round(v, 4) for k, v in st.items()}, class_map=rc, picture=rb, passed=bool(ok))); keep[i] = (st, tc)
        print('%-62s class: diff %6d solid %5d largest %5d band %2d | picture: diff %6d (%.2f%%) largest %5d mean %.2f  %s' % (label[:62], rc['differing_pixels'], rc['solid_pixels'], rc['largest_solid_region'], rc['band_thickness_px'], rb['differing_pixels'], 100 * rb['share_of_building'], rb['largest_solid_region'], rb['mean_abs_difference'], 'ok' if ok else 'FAIL'), flush=True)
        Image.fromarray(cb).save(os.path.join(work, 'comp_%02d.png' % i)); Image.fromarray(cc).save(os.path.join(work, 'compc_%02d.png' % i))
        if i in (1, 3, 5, 8): shots.append((label, cb, tb, bmap, dmap))
    # planted faults: each must be detected by the pass rule on the pose where the part is in sight
    def faulty(kind):
        m = json.loads(json.dumps(man)); rec = m['recipe']
        if kind == 'cage sprites shifted by 4 px (1x)':
            for k in ('cage_back', 'cage_front'): m['sprites'][k]['offset_px'][0] += 4
        elif kind == 'layer order swapped (cage_back <-> cage_front)':
            i, j = [n for n, s in enumerate(rec) if s.get('draw') in ('cage_back', 'cage_front')][:2]; rec[i], rec[j] = rec[j], rec[i]
        elif kind == 'front layer of the cage missing': m['recipe'] = [s for s in rec if s.get('front') != 'cage']
        elif kind == 'tub frames anchored 4 px (1x) off':
            for k in ('tub_back', 'tub_front'):
                for f in m['framesets'][k]['frames']: f['anchor_px_in_sprite'][0] += 4
        elif kind == 'shaft clip missing':
            for s in rec: s.pop('clip', None) if s.get('clip') == 'shaft' else None
        return m
    faults = []; fpose = {'cage sprites shifted by 4 px (1x)': 3, 'layer order swapped (cage_back <-> cage_front)': 3, 'front layer of the cage missing': 3, 'tub frames anchored 4 px (1x) off': 2 if quick else 6, 'shaft clip missing': 0}
    for kind, i in fpose.items():
        st, tc = keep[i]; m = faulty(kind); rc, _ = compare(C.compose(st, classes=True, man=m, recipe=m['recipe']), tc, CLASS_T); det = rc['largest_solid_region'] > SOLID_LIMIT
        faults.append(dict(fault=kind, pose=PS[i][0], largest_solid_region=rc['largest_solid_region'], differing_pixels=rc['differing_pixels'], detected=bool(det)))
        print('fault %-48s largest %6d diff %6d  %s' % (kind, rc['largest_solid_region'], rc['differing_pixels'], 'detected' if det else 'NOT DETECTED'), flush=True)
    ok = all(r['passed'] for r in rows) and all(f['detected'] for f in faults)
    rep = dict(version=man['version'], scale=SC, samples=samples, thresholds=dict(class_map_channel_difference=CLASS_T, picture_channel_difference=PICT_T, pass_rule='largest solid region of the class map <= %d pack pixels' % SOLID_LIMIT,
               solid='differing pixels that belong to a 3x3 block of differing pixels (edge lines one or two pixels wide do not count); regions 8-connected', band='upper bound of the width of the widest differing band, pack pixels', pixels='pack pixels (scale %d); canvas %d x %d' % (SC, C.N, C.N)),
               poses=rows, faults=faults, passed=bool(ok))
    json.dump(rep, open(os.path.join(pack, 'compose_check.json'), 'w'), indent=1)
    # picture: composed | true | difference, four poses
    if shots:
        f = man['files']['static']; x0, y0 = int(f['offset_px'][0] * SC) - 40, int(f['offset_px'][1] * SC) - 40; x1, y1 = x0 + f['size'][0] + 80, y0 + f['size'][1] + 80; w, h = (x1 - x0) // 2, (y1 - y0) // 2
        sheet = Image.new('RGB', (4 * w * 3 // 3, len(shots) * (h + 26) + 4), (236, 236, 232)); dr = ImageDraw.Draw(sheet)
        for n, (label, cb, tb, bmap, dmap) in enumerate(shots):
            y = n * (h + 26) + 24; dr.text((8, y - 18), '%s      (composed from the pack | true render | picture difference x4 | class-map difference)' % label, fill=(20, 20, 20))
            for j, a in enumerate((on_grey(cb), on_grey(tb), np.repeat(np.clip(bmap * 4, 0, 255)[:, :, None], 3, 2), np.repeat(np.clip(dmap * 2, 0, 255)[:, :, None], 3, 2))):
                sheet.paste(Image.fromarray(a[y0:y1, x0:x1].astype(np.uint8)).resize((w, h), Image.LANCZOS), (j * w, y))
        sheet.save(os.path.join(pack, 'compose_check.jpg'), quality=82)
    print('compose check:', 'PASS' if ok else 'FAIL', '(%d poses, %d faults)' % (len(rows), len(faults)))
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
