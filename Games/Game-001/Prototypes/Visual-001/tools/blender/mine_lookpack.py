# Picture pack of one more look of the mine (ALPHA 08A): only what the look changes. The moving parts, the recipe and every number of
# the mechanism stay in handover/3d/mine_s3/runtime (look 40); the game lays this pack over that one (tools/handover/world/mine3d.js).
# Run:  python mine_lookpack.py <design.json> <look: 1|20|60|80> <work dir> <out dir> [samples] [--reuse] [--quality 84]
# Writes into <out dir>:  static.webp (2x), fronts.webp (2x, one occluder layer per moving group, and 'open': the building without roofs
#   and guards for the inspection view), masks.webp (1x: R snow, G gloss, B lights), ground.webp (shadow, half size), look.json
# Stops with an error when a keep-open limit of GEOMETRY.json or a group of the recipe is missed.
import sys, os, json, math, time
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
args = [a for i, a in enumerate(sys.argv[1:]) if not a.startswith('--') and sys.argv[i] != '--quality']
opt = lambda k, d: type(d)(sys.argv[sys.argv.index(k) + 1]) if k in sys.argv else d
design, look, work, out = args[0], int(args[1]), args[2], args[3]; SAMPLES = int(args[4]) if len(args) > 4 else 64
os.environ['EF_MINE_LOOK'] = str(look)
import mine_runtime, mine_s3, mine_looks
from mine_runtime import SC, hull2
from mine_model import CANVAS

# what the inspection view takes away: roofs and guards over the winding engine (names begin with ...)
OPEN = ('engine house shingles', 'engine house slates', 'engine house roof', 'engine house rafter', 'engine house gutter', 'motor roof', 'roof ventilator', 'motor guard', 'motor housing', 'cooling unit', 'cable entry box')
QS, QF, QG = opt('--quality', 84), opt('--quality', 84), 60


class LookPack(mine_runtime.Pack):
    def clean(self, a):
        """The soft outline left where a swept volume was cut out: a pixel stays only within two pixels of a solid one (what mine3d.js does to the pack of look 40)."""
        solid = a[:, :, 3] >= 200; near = solid.copy()
        for ax in (0, 1):
            src = near.copy()
            for d in (1, 2):
                for s in (d, -d):
                    m = np.roll(src, s, ax); edge = [slice(None)] * 2; edge[ax] = slice(0, s) if s > 0 else slice(s, None); m[tuple(edge)] = False; near |= m
        a = a.copy(); a[~near] = 0; return a

    def bleed(self, a):
        """Colour under the transparent pixels, spread outwards from the picture: where a layer is cut through solid structure the compression would
        otherwise pull the black behind the cut into the last pixels, seen in the game as thin dark lines."""
        rgb, w = a[:, :, :3].astype(np.float32), (a[:, :, 3:4] > 0).astype(np.float32); pyr = [(rgb * w, w)]
        while max(pyr[-1][0].shape[:2]) > 1: c, v = pyr[-1]; c, v = (np.pad(q, ((0, q.shape[0] % 2), (0, q.shape[1] % 2), (0, 0))) for q in (c, v)); pyr.append(tuple(q[::2, ::2] + q[1::2, ::2] + q[::2, 1::2] + q[1::2, 1::2] for q in (c, v)))
        fill = pyr[-1][0] / np.maximum(pyr[-1][1], 1)
        for c, v in pyr[-2::-1]: up = fill.repeat(2, 0).repeat(2, 1)[:c.shape[0], :c.shape[1]]; fill = np.where(v > 0, c / np.maximum(v, 1e-6), up)
        a = a.copy(); a[:, :, :3] = np.clip(fill + 0.5, 0, 255); return a

    def masks(self):
        """Snow, gloss and lights of the fixed building at 1x (data passes: no light, no denoiser)."""
        M = self.M; out = []
        with mine_s3.Data(M) as Dp:
            for flag in ('snow', 'gloss', 'light'):
                for r in M.OBJ: v = 0.0 if flag not in r['flags'].split() else 0.45 if r['comp'].startswith('LED strip') else 1.0; r['o'].color = (v, v, v, 1)
                M.show(self.static, holdout=self.ground, size=CANVAS); p = os.path.join(self.work, 'm_%s.png' % flag)
                if not (self.reuse and os.path.exists(p)): Dp.render(p, mine_s3.emat(flag, mine_s3.m_snow if flag == 'snow' else mine_s3.m_obj), 4)
                a = np.asarray(Image.open(p).convert('RGBA')).astype(int); out.append((a[:, :, 0] * a[:, :, 3] // 255).astype(np.uint8))
        return np.dstack(out + [np.full(out[0].shape, 255, np.uint8)])

    def opened(self):
        """The building without roofs and guards: the rectangle in which that makes a difference."""
        gone = [r for r in self.static if r['comp'].startswith(OPEN)]
        if not gone: return
        b = self.bbox(gone, 4); rest = [r for r in self.static if r not in gone]
        a = self.render('open', rest, holdout=self.ground, shadow_only=self.turning, box=b); self.images['open'] = dict(img=a[b[1]:b[3], b[0]:b[2]].copy(), off=[b[0], b[1]], kind='front')       # the whole rectangle: it replaces the static layer there

    def ground_shadow(self):
        """As in the pack of look 40, but at 1x and only where the shadow falls: it is stored at half size."""
        M = self.M; M.set_pose(self.rest); M.iso_camera(); p = os.path.join(self.work, 'ground.png')
        for r in self.ground: r['o'].is_shadow_catcher = True
        M.show(self.ground, shadow_only=self.static, border=[150, 380, CANVAS, 800], size=CANVAS)
        if not (self.reuse and os.path.exists(p)): M.render(p, quiet=True); self.count += 1
        for r in self.ground: r['o'].is_shadow_catcher = False
        self.keep('ground', np.array(Image.open(p).convert('RGBA').resize((CANVAS, CANVAS), Image.LANCZOS)), kind='ground')

    def shade(self):
        """Ground shadow without the faint veil the shadow catcher leaves far away."""
        e = self.images['ground']; full = np.zeros((CANVAS, CANVAS, 4), np.uint8); h, w = e['img'].shape[:2]; full[e['off'][1]:e['off'][1] + h, e['off'][0]:e['off'][0] + w] = e['img']; full[full[:, :, 3] < 12] = 0; return self.keep('ground', full, kind='ground')

    def hulls(self):
        """Outline for selection: hulls of three parts of the silhouette (engine house, headframe, what stands before it), as mine3d.js makes them for look 40."""
        e = self.images['static']; a = np.asarray(Image.fromarray(e['img']).resize((-(-e['img'].shape[1] // SC), -(-e['img'].shape[0] // SC)), Image.BOX))[:, :, 3] > 128; ox, oy = e['off'][0] / SC, e['off'][1] / SC; parts = [[], [], []]
        for y in range(0, a.shape[0], 2):
            for i, xs in enumerate((np.nonzero(a[y, :max(0, int(392 - ox))])[0], np.nonzero(a[y, max(0, int(392 - ox)):])[0] + max(0, int(392 - ox)))):
                if len(xs): parts[0 if i == 0 else 1 if y < 430 - oy else 2].extend([[xs[0] + ox, y + oy], [xs[-1] + 1 + ox, y + oy]])
        return [[[round(c, 1) for c in q] for q in hull2(p)] if len(p) > 2 else [] for p in parts]

    def write(self, geometry, secs):
        I, out = self.images, self.out; fronts = [k for k in I if I[k]['kind'] == 'front']
        for k in fronts:
            if k != 'open': e = I[k]; full = np.zeros((self.N, self.N, 4), np.uint8); h, w = e['img'].shape[:2]; full[e['off'][1]:e['off'][1] + h, e['off'][0]:e['off'][0] + w] = e['img']; f = {q: e[q] for q in ('group', 'footprint_px', 'bbox_px')}; self.keep(k, self.clean(full), kind='front', **f)
        w = min((512, 640, 768, 896, 1024, 1280, 1536, 2048), key=lambda w: math.prod(self.atlas(fronts, w)[0].shape[:2]) if all(I[k]['img'].shape[1] + 4 <= w for k in fronts) else 1e12); page, rect = self.atlas(fronts, w); st = I['static']; so, sh = st['off'], st['img'].shape
        mb = [so[0] // SC, so[1] // SC, -(-(so[0] + sh[1]) // SC), -(-(so[1] + sh[0]) // SC)]; mk = self.masks()[mb[1]:mb[3], mb[0]:mb[2]]
        g = self.shade(); gi = Image.fromarray(g['img']); go = g['off']; pad = Image.new('RGBA', (-(-gi.width // 2) * 2, -(-gi.height // 2) * 2)); pad.paste(gi); gi = pad.resize((pad.width // 2, pad.height // 2), Image.BOX); ga = np.array(gi); ga[:, :, :3] = 0
        files = {}
        def save(name, a, size, scale, q, aq, **kw): p = os.path.join(out, name + '.webp'); a = self.bleed(a) if q and name != 'ground' else a; Image.fromarray(a).save(p, 'WEBP', **(dict(quality=q, method=6, alpha_quality=aq, exact=True) if q else dict(lossless=True, quality=100, method=6))); files[name] = dict(file=name + '.webp', bytes=os.path.getsize(p), size=[a.shape[1], a.shape[0]], scale=scale, **kw)
        save('static', st['img'], None, SC, QS, 90, offset_px=[so[0] / SC, so[1] / SC]); save('fronts', page, None, SC, QF, 90)
        mk = np.round(mk[:, :, :3] / 255 * 7) / 7 * 255; mk[mk < 40] = 0       # eight steps, stored without loss: with loss the edges of the snow would shine as lamps at night
        save('masks', mk.astype(np.uint8), None, 1, None, 100, offset_px=mb[:2]); save('ground', ga, None, 0.5, QG, 100, offset_px=go)
        ent = lambda k: dict(rect=rect[k], offset_px=[I[k]['off'][0] / SC, I[k]['off'][1] / SC])
        man = dict(look=look, stage=mine_looks.LOOKS.index(look), version=self.M.D and mine_s3.VERSION, scale=SC, files=files, fronts={I[k]['group']: ent(k) for k in sorted(fronts) if k != 'open'}, open=ent('open') if 'open' in I else None, hulls=self.hulls(),
                   lamps=[dict(name=l['name'], tiles=[round(c, 4) for c in l['at']], r=l['r'], a=l['a'], c=l['c']) for l in self.M.LAMPS], tone=mine_looks.TONES.get(look), lightColour=mine_looks.LIGHT.get(look), keep_open=mine_runtime.obstruction(self, geometry),
                   components=sorted(set(r['comp'].split(' (')[0] for r in self.static)), render=dict(samples=SAMPLES, seconds=secs, engine='Cycles, CPU', quality=dict(static=QS, fronts=QF, masks='lossless, 8 steps', ground=QG)))
        json.dump(man, open(os.path.join(out, 'look.json'), 'w'), indent=1, default=lambda o: o.item() if hasattr(o, 'item') else str(o)); return man


if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__)); t0 = time.time()
    P = LookPack(design, None, work, out, SAMPLES, material=True, reuse='--reuse' in sys.argv); mt = P.M.check_motion(verbose=False); P.M.look(True)
    if mt['hits'] or mt['sweep_hits'] or mt['outside']: print('MACHINE IN THE WAY', json.dumps(mt)[:1500]); sys.exit(1)
    P.fixed_layers(); P.opened(); P.ground_shadow(); P.M.set_pose(P.rest)
    man = P.write(os.path.join(here, '../../handover/GEOMETRY.json'), round(time.time() - t0, 1)); base = json.load(open(os.path.join(here, '../../handover/3d/mine_s3/runtime/mine_s3_runtime.json')))
    need = set(s['front'] for s in base['recipe'] if 'front' in s); miss = sorted(need - set(man['fronts'])); bad = {k: v for k, v in man['keep_open'].items() if not v['ok']}
    print('look', look, {k: v['bytes'] for k, v in man['files'].items()}, 'sum', sum(v['bytes'] for v in man['files'].values()), 's', man['render']['seconds'], 'keep open', {k: (v['cover'], v['limit']) for k, v in man['keep_open'].items()})
    if miss or bad: print('FAULT: missing layers', miss, 'covered too much', bad); sys.exit(1)
