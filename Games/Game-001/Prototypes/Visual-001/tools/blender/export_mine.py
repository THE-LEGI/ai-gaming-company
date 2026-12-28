# One export step for the level-40 mine (review decision 5 of Prototype 005).
# Reads the masters written by mine_s3.py + post_mine.py (full-canvas layers, cropped parts with their exact offsets) and writes
# the files the game and the artist work with, on the canvases and anchors of ASSET_MANIFEST.json:
#
#   export/neutral/...   export/material/...   buildings/mine/mine_s3_{back,front,mask_*}.png, mine_s3_ports.json, parts/*.png
#   export/data/         object-ID, depth, normal, ambient occlusion, swept volumes  (byte copies: nothing is re-encoded)
#   export/extra/        parts that have no manifest entry yet (tipping cylinder barrel + rod, bank gate, isometric sheaves)
#   export/mine_s3_pivots.json, mine_s3_components.json, mine_s3_visibility.json, EXPORT_REPORT.json
#
# Rules that are enforced (the script ends with exit code 1 if one is broken):
#   * pixels are only moved by whole pixels, never resampled; the remaining sub-pixel part of every anchor is written down
#   * layers that belong together share one rectangle: the two looks of a part, and the barrel + rod of the tipping cylinder
#   * colour files are 8-bit RGBA with straight alpha; depth and normal stay 16-bit, the ID pass keeps its exact colours
#   * every component carries version, origin, scale, material and parent
#   * drift: a connection place or a silhouette edge may lie at most 3 source pixels from where design.json puts it;
#     a layer may be shifted at most 3 pixels against the object-ID pass
#
# Run:   python3 export_mine.py <masters dir> <ASSET_MANIFEST.json> <GEOMETRY.json> [--out <dir>]
#        python3 export_mine.py <masters dir> <ASSET_MANIFEST.json> <GEOMETRY.json> --selftest
# Needs numpy and Pillow.
import sys, os, json, math, shutil, struct, hashlib, tempfile
import numpy as np
from PIL import Image, ImageDraw

LIMIT = 3.0                                                          # source pixels
TILE, ANCHOR = 120, (512, 440); ZPX = TILE / math.sqrt(2) * math.cos(math.radians(30))


def ihdr(path):                                                      # (width, height, bit depth, colour type) straight from the file
    with open(path, 'rb') as f: b = f.read(33)
    assert b[:8] == b'\x89PNG\r\n\x1a\n', path + ' is not a PNG'
    w, h, depth, ctype = struct.unpack('>IIBB', b[16:26]); return w, h, depth, ctype


def sha(path): return hashlib.sha256(open(path, 'rb').read()).hexdigest()[:16]
def rgba(path): return np.asarray(Image.open(path).convert('RGBA')).astype(np.int32)
def bbox(mask): ys, xs = np.nonzero(mask); return [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1]     # left, top, right, bottom (exclusive)


class Run:
    def __init__(self, d, manifest, geometry):
        self.d = d; J = lambda n: json.load(open(os.path.join(d, n)))
        self.design, self.ports, self.meta, self.parts, self.passes, self.comps, self.motion = J('design.json'), J('mine_s3_ports.json'), J('mine_s3_meta.json'), J('mine_s3_parts.json')['parts'], J('mine_s3_passes.json'), J('mine_s3_components.json'), J('mine_s3_motion.json')
        self.manifest = json.load(open(manifest)); self.stage = json.load(open(geometry))['buildings']['mine']['stages']['3']
        self.rows = []; self.points = dict(self.ports); self.points.update(self.meta['extra_points_px'])

    def add(self, check, ok, detail, value=None): self.rows.append({'check': check, 'result': 'PASS' if ok else 'FAIL', 'detail': detail, 'value': value}); return ok
    def failed(self): return [r for r in self.rows if r['result'] == 'FAIL']
    def p(self, n): return os.path.join(self.d, n)

    # ------------------------------------------------------------ where design.json puts things (independent of mine_s3.py)
    def expected(self):
        D = self.design; PL = D['plots']['mine']; H = D['hoist']; TP = D['tip']; HM = D['hopM']
        lx = lambda x: x - PL[0]; ly = lambda y: y - PL[1]; px = lambda x, y, z: (ANCHOR[0] + (x - y) * TILE / 2, ANCHOR[1] + (x + y) * TILE / 4 - z * ZPX)
        cx, cy, bank = lx(H['cage']['x']), D['YA'] - PL[1], H['cage']['zBank']; cwy = ly(H['counter']['y']); hw = H['cage']['w'] / 2; sx, axle = lx(H['sheave1'][0]), H['sheave1'][2]
        hc = (lx(HM['c'][0]), ly(HM['c'][1])); pvx = lx(TP['pivot'][0]); dmid = (ly(H['drumY'][0]) + ly(H['drumY'][1])) / 2; tx = cx + 1.6; tl, tw, th = TP['tubL'], TP['tubW'], TP['tubH']
        pts = {'sheave1': px(sx, cy, axle), 'sheave2': px(sx, cwy, axle), 'drum': px(lx(H['drum'][0]), dmid, H['drum'][2]), 'tippler': px(pvx, cy, bank), 'bank': px(cx, cy, bank), 'shaft': px(cx, cy, 0.1), 'gate': px(hc[0], hc[1], HM['z0']), 'hopperTop': px(hc[0], hc[1], HM['z1']),
               'cage_anchor': px(cx, cy, bank), 'counter_anchor': px(cx, cwy, 0.2), 'tub_anchor': px(tx, cy, 0)}
        edges = {   # silhouette edges of simple bodies: part -> {edge: pixel coordinate on the building canvas}
            'cage': {'left': px(cx - hw, cy + hw, 0)[0], 'right': px(cx + hw, cy - hw, 0)[0], 'bottom': px(cx + hw, cy + hw, bank)[1]},
            'counter': {'left': px(cx - 0.12, cwy + 0.12, 0)[0], 'right': px(cx + 0.12, cwy - 0.12, 0)[0], 'bottom': px(cx + 0.12, cwy + 0.12, 0.2)[1], 'top': px(cx - 0.12, cwy - 0.12, 0.2 + H['counter']['h'])[1]},
            'gate': {'left': px(hc[0] - 0.17, hc[1] + 0.17, 0)[0], 'right': px(hc[0] + 0.17, hc[1] - 0.17, 0)[0], 'top': px(hc[0] - 0.17, hc[1] - 0.17, HM['z0'] - 0.005)[1], 'bottom': px(hc[0] + 0.17, hc[1] + 0.17, HM['z0'] - 0.035)[1]},
            'tub': {'left': px(tx - tl / 2, cy + tw / 2, 0)[0], 'right': px(tx + tl / 2, cy - tw / 2, 0)[0], 'top': px(tx - tl / 2, cy - tw / 2, th)[1]}}
        return pts, edges

    # ------------------------------------------------------------ checks on the masters
    def check_masters(self):
        pts, edges = self.expected(); worst = 0.0; rows = {}
        for k, e in pts.items():                                      # 1. the written connection places against the design
            g = self.points[k]; dd = math.hypot(g[0] - e[0], g[1] - e[1]); rows[k] = round(dd, 3); worst = max(worst, dd)
        self.add('connection places against design.json', worst <= LIMIT, 'largest difference %.3f px over %d places (limit %.0f)' % (worst, len(pts), LIMIT), rows)
        drift = {}                                                     # 2. silhouettes of the part masters against the design
        for n in ('sheave1', 'sheave2'):
            P = self.parts[n]; b = bbox(rgba(self.p(P['file']))[:, :, 3] > 128); c = (P['offset_on_building_canvas'][0] + (b[0] + b[2]) / 2, P['offset_on_building_canvas'][1] + (b[1] + b[3]) / 2)
            drift[n + ' centre'] = round(math.hypot(c[0] - pts[n][0], c[1] - pts[n][1]), 2)
        for n, ed in edges.items():
            P = self.parts[n]; b = bbox(rgba(self.p(P['file']))[:, :, 3] > 128); o = P['offset_on_building_canvas']; got = {'left': o[0] + b[0], 'top': o[1] + b[1], 'right': o[0] + b[2], 'bottom': o[1] + b[3]}
            for k, v in ed.items(): drift['%s %s edge' % (n, k)] = round(abs(got[k] - v), 2)
        w = max(drift.values()); self.add('silhouette drift of the part masters', w <= LIMIT, 'largest drift %.2f px (%s), limit %.0f' % (w, max(drift, key=drift.get), LIMIT), drift)
        idm = rgba(self.p('mine_s3_id.png')); opaque = idm[:, :, 3] > 200; key = idm[:, :, 0] * 65536 + idm[:, :, 1] * 256 + idm[:, :, 2]     # 3. every layer against the object-ID pass
        ids = {c: v[0] * 65536 + v[1] * 256 + v[2] for c, v in self.passes['object_ids'].items()}
        unknown = int((opaque & ~np.isin(key, list(ids.values()))).sum()); self.add('object-ID pass keeps exact colours', unknown == 0, '%d opaque pixels carry a colour that is not a declared ID (%d IDs declared)' % (unknown, len(ids)), unknown)
        shifts = {}
        for layer in ('back', 'front'):
            want = opaque & np.isin(key, [ids[c] for c, v in self.comps['components'].items() if v['layer'] == layer and c in ids]); a = rgba(self.p('mine_s3_%s.png' % layer))[:, :, 3] > 128; best = (-1, 0, 0)
            for dy in range(-8, 9):
                for dx in range(-8, 9):
                    s = int((np.roll(np.roll(a, -dy, 0), -dx, 1) & want).sum())
                    if s > best[0] or (s == best[0] and abs(dx) + abs(dy) < abs(best[1]) + abs(best[2])): best = (s, dx, dy)
            shifts[layer] = {'shift_px': [best[1], best[2]], 'id_pixels': int(want.sum()), 'covered_at_best_shift': best[0]}
        w = max(math.hypot(*v['shift_px']) for v in shifts.values()); self.add('layers registered on the object-ID pass', w <= LIMIT, 'back %s px, front %s px (limit %.0f)' % (shifts['back']['shift_px'], shifts['front']['shift_px'], LIMIT), shifts)
        diff = {}                                                      # 4. the two looks of a part share one rectangle and one outline
        for n, P in self.parts.items():
            a, b = rgba(self.p(P['file'])), rgba(self.p(P['file_material']))
            if a.shape != b.shape: diff[n] = 'sizes differ %s / %s' % (a.shape[:2], b.shape[:2]); continue
            diff[n] = round(float(((a[:, :, 3] > 128) != (b[:, :, 3] > 128)).mean()), 4)
        bad = [n for n, v in diff.items() if isinstance(v, str) or v > 0.01]; self.add('both looks of every part share one crop', not bad, 'share of pixels whose coverage differs between the neutral and the material look: at most %.2f %%%s' % (100 * max([v for v in diff.values() if not isinstance(v, str)] or [0]), '; BAD: ' + ', '.join(bad) if bad else ''), diff)
        for n in ('mine_s3_depth.png', 'mine_s3_normal.png'): w_, h_, dp, ct = ihdr(self.p(n)); self.add('%s keeps 16 bit' % n, dp == 16 and (w_, h_) == (1024, 1024), 'bit depth %d, %d x %d' % (dp, w_, h_))
        for n in ('mine_s3_back.png', 'mine_s3_front.png', 'mine_s3_material_back.png', 'mine_s3_material_front.png'):
            w_, h_, dp, ct = ihdr(self.p(n)); a = rgba(self.p(n)); soft = (a[:, :, 3] > 8) & (a[:, :, 3] < 200); above = int((soft & (a[:, :, :3].max(axis=2) > a[:, :, 3] + 8)).sum())
            self.add('%s is 8-bit RGBA with straight alpha' % n, dp == 8 and ct == 6 and (int(soft.sum()) == 0 or above > 0), 'bit depth %d, colour type %d; %d of %d half-transparent pixels have a colour brighter than their alpha (impossible with premultiplied colour)' % (dp, ct, above, int(soft.sum())))
        need = ('version', 'origin_px', 'scale_px_per_tile', 'material', 'parent'); miss = [c for c, v in self.comps['components'].items() if any(k not in v or v[k] in (None, '') for k in need)]
        self.add('every component carries version, origin, scale, material, parent', not miss, '%d components; incomplete: %s' % (len(self.comps['components']), ', '.join(miss) or 'none'))
        un = self.motion.get('unintended', ['motion test missing']); self.add('motion test: no unintended intersection', not un, ', '.join(un) or 'none in 5 poses and %d extremes' % len(self.motion['extremes']))

    def visibility(self):
        a_b = rgba(self.p('mine_s3_back.png'))[:, :, 3] > 128; a_f = rgba(self.p('mine_s3_front.png'))[:, :, 3] > 128; out = {}
        for z in self.stage['keepOpen']:
            m = Image.new('L', (1024, 1024)); ImageDraw.Draw(m).polygon([tuple(q) for q in z['polygonPx']], fill=255); m = np.asarray(m) > 0; n = int(m.sum())
            v = {'front': round(float((a_f & m).sum()) / n, 4), 'back': round(float((a_b & m).sum()) / n, 4), 'combined': round(float(((a_f | a_b) & m).sum()) / n, 4), 'limit': z['maxCover'], 'limit_applies_to': z['layer'], 'pixels': n}
            judged = v['front'] if z['layer'] == 'front' else v['combined']; v['judged'] = judged; out[z['id']] = v
            self.add('keep open: ' + z['id'], judged <= z['maxCover'], 'front %.1f %%, back %.1f %%, combined %.1f %%; the limit of %.0f %% applies to: %s' % (100 * v['front'], 100 * v['back'], 100 * v['combined'], 100 * z['maxCover'], z['layer']), v)
        return out

    # ------------------------------------------------------------ export
    def export(self, out):
        if os.path.isdir(out): shutil.rmtree(out)
        files = []; mk = lambda *a: os.makedirs(os.path.join(out, *a), exist_ok=True) or os.path.join(out, *a)
        def copy(src, *dst):
            mk(*dst[:-1]); t = os.path.join(out, *dst); shutil.copyfile(self.p(src), t); files.append({'file': '/'.join(dst), 'from': src, 'how': 'byte copy', 'sha256_16': sha(t), 'identical_to_master': sha(t) == sha(self.p(src))})
        looks = {'neutral': ('mine_s3_%s.png', 'file'), 'material': ('mine_s3_material_%s.png', 'file_material')}
        man = {os.path.basename(f['file']): f for f in self.manifest['files'] if f.get('base3d') and '3d/mine_s3/' in f['base3d']}
        pivots = {'version': self.comps['version'], 'units': self.comps['units'], 'building': {'canvas': [1024, 1024], 'anchor': list(ANCHOR), 'anchor_is': 'plot corner, tile (0, 0, 0)'}, 'ports_px': self.ports, 'parts': {}}
        for look, (pat, key) in looks.items():
            for layer in ('back', 'front'): copy(pat % layer, look, 'buildings', 'mine', 'mine_s3_%s.png' % layer)
            for m in ('snow', 'gloss', 'lights'): copy('mine_s3_mask_%s.png' % m, look, 'buildings', 'mine', 'mine_s3_mask_%s.png' % m)
            copy('mine_s3_ports.json', look, 'buildings', 'mine', 'mine_s3_ports.json')
            for fname, f in sorted(man.items()):
                if f['kind'] != 'part': continue
                src = os.path.basename(f['base3d'])
                if src == 'wheel_face.png': copy(src, look, 'parts', fname); continue
                n = src[5:-4]; P = self.parts[n]; im = Image.open(self.p(P[key])).convert('RGBA'); cw, ch = f['canvas']; ax, ay = f['anchor']
                sx_, sy_ = int(round(ax - P['anchor_in_file'][0])), int(round(ay - P['anchor_in_file'][1])); fits = sx_ >= 0 and sy_ >= 0 and sx_ + im.width <= cw and sy_ + im.height <= ch
                self.add('%s/%s fits its manifest canvas' % (look, fname), fits, 'master %d x %d placed at (%d, %d) on %d x %d' % (im.width, im.height, sx_, sy_, cw, ch))
                if not fits: continue
                cv = Image.new('RGBA', (cw, ch), (0, 0, 0, 0)); cv.paste(im, (sx_, sy_)); t = os.path.join(mk(look, 'parts'), fname); cv.save(t)
                back = np.asarray(Image.open(t))[sy_:sy_ + im.height, sx_:sx_ + im.width]; same = bool((back == np.asarray(im)).all())
                files.append({'file': '%s/parts/%s' % (look, fname), 'from': P[key], 'how': 'pasted unscaled at a whole-pixel offset', 'pixels_identical_to_master': same})
                true_anchor = [round(P['anchor_in_file'][0] + sx_, 2), round(P['anchor_in_file'][1] + sy_, 2)]; piv = self.comps['pivots'][n]
                pivots['parts'][fname] = {'master': P['file'], 'canvas': [cw, ch], 'manifest_anchor': [ax, ay], 'exact_anchor_in_file': true_anchor, 'sub_pixel_rest': [round(true_anchor[0] - ax, 2), round(true_anchor[1] - ay, 2)], 'pivot': piv['port'], 'pivot_on_building_canvas': piv['pixel'],
                                           'draw_at_rest': [round(piv['pixel'][0] - true_anchor[0], 2), round(piv['pixel'][1] - true_anchor[1], 2)], 'motion': piv['motion'], 'group': n}
            # parts without a manifest entry: grouped rectangles, cut out of the building canvas position unchanged
            for group, members in (('tipping_cylinder', ['cylinder', 'rod']), ('bank_gate', ['bankgate']), ('sheaves_isometric', ['sheave1', 'sheave2'])):
                r = [min(self.parts[m]['offset_on_building_canvas'][0] for m in members) - 4, min(self.parts[m]['offset_on_building_canvas'][1] for m in members) - 4, max(self.parts[m]['offset_on_building_canvas'][0] + self.parts[m]['size'][0] for m in members) + 4, max(self.parts[m]['offset_on_building_canvas'][1] + self.parts[m]['size'][1] for m in members) + 4]
                for m in members:
                    P = self.parts[m]; im = Image.open(self.p(P[key])).convert('RGBA'); cv = Image.new('RGBA', (r[2] - r[0], r[3] - r[1]), (0, 0, 0, 0)); o = (P['offset_on_building_canvas'][0] - r[0], P['offset_on_building_canvas'][1] - r[1]); cv.paste(im, o)
                    fname = '%s__%s.png' % (group, m); cv.save(os.path.join(mk('extra', look), fname)); files.append({'file': 'extra/%s/%s' % (look, fname), 'from': P[key], 'how': 'pasted unscaled into the shared rectangle of its group'})
                    piv = self.comps['pivots'][m]; pivots['parts']['extra/' + fname] = {'master': P['file'], 'group': group, 'group_rectangle_on_building_canvas': r, 'canvas': [r[2] - r[0], r[3] - r[1]], 'exact_anchor_in_file': [round(piv['pixel'][0] - r[0], 2), round(piv['pixel'][1] - r[1], 2)], 'pivot': piv['port'],
                                                                       'pivot_on_building_canvas': piv['pixel'], 'draw_at_rest': [r[0], r[1]], 'motion': piv['motion'], 'in_manifest': False}
        for n in ('mine_s3_id.png', 'mine_s3_depth.png', 'mine_s3_normal.png', 'mine_s3_ao.png', 'mine_s3_sweep.png', 'mine_s3_passes.json'): copy(n, 'data', n)
        same = all(f.get('identical_to_master', True) and f.get('pixels_identical_to_master', True) for f in files); self.add('exported pixels identical to the masters', same, '%d files written; depth, ID, normal copied byte for byte' % len(files))
        groups_ok = all(len({tuple(v['group_rectangle_on_building_canvas']) for k, v in pivots['parts'].items() if v.get('group') == g and 'group_rectangle_on_building_canvas' in v}) == 1 for g in ('tipping_cylinder', 'bank_gate', 'sheaves_isometric'))
        self.add('moving layers of one group share one rectangle', groups_ok, 'tipping cylinder barrel + rod, the two sheaves, the bank gate; the two looks of every part use the same placement')
        json.dump(pivots, open(os.path.join(out, 'mine_s3_pivots.json'), 'w'), indent=1); json.dump(self.comps, open(os.path.join(out, 'mine_s3_components.json'), 'w'), indent=1)
        return files


def run(d, manifest, geometry, out, quiet=False):
    R = Run(d, manifest, geometry); R.check_masters(); vis = R.visibility(); files = R.export(out) if out else []
    if out:
        json.dump(vis, open(os.path.join(out, 'mine_s3_visibility.json'), 'w'), indent=1)
        json.dump({'failed': len(R.failed()), 'drift_limit_px': LIMIT, 'checks': R.rows, 'files': files}, open(os.path.join(out, 'EXPORT_REPORT.json'), 'w'), indent=1)
    if not quiet:
        for r in R.rows: print('%-5s %-62s %s' % (r['result'], r['check'], r['detail']))
        print('\n%d checks, %d failed%s' % (len(R.rows), len(R.failed()), ('. Written to ' + out) if out else ''))
    return R


def selftest(d, manifest, geometry):
    """The export must refuse masters whose layers drifted. Three copies: untouched (must pass), front layer moved by 5 px (must fail on the
    registration check), cage master recorded 5 px from its place (must fail on the silhouette check)."""
    tmp = tempfile.mkdtemp(prefix='export_selftest_'); res = {}
    try:
        for case in ('good', 'front layer shifted 5 px', 'cage offset wrong by 5 px'):
            c = os.path.join(tmp, case.replace(' ', '_')); os.makedirs(c)
            for n in os.listdir(d):
                if os.path.isfile(os.path.join(d, n)) and not n.endswith('.blend'): shutil.copyfile(os.path.join(d, n), os.path.join(c, n))
            if case.startswith('front'):
                for n in ('mine_s3_front.png', 'mine_s3_material_front.png'): a = np.asarray(Image.open(os.path.join(c, n))); Image.fromarray(np.roll(a, 5, axis=1)).save(os.path.join(c, n))
            if case.startswith('cage'):
                j = json.load(open(os.path.join(c, 'mine_s3_parts.json'))); j['parts']['cage']['offset_on_building_canvas'][0] += 5; json.dump(j, open(os.path.join(c, 'mine_s3_parts.json'), 'w'))
            R = run(c, manifest, geometry, None, quiet=True); res[case] = sorted(r['check'] for r in R.failed())
            print('%-28s fails: %s' % (case, ', '.join(res[case]) or 'nothing'))
    finally: shutil.rmtree(tmp)
    ok = res['good'] == [] and 'layers registered on the object-ID pass' in res['front layer shifted 5 px'] and 'silhouette drift of the part masters' in res['cage offset wrong by 5 px']
    print('\nSELF-TEST %s' % ('PASSED' if ok else 'FAILED')); return ok


if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]; d, manifest, geometry = a[0], a[1], a[2]
    if '--selftest' in sys.argv: sys.exit(0 if selftest(d, manifest, geometry) else 1)
    out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else os.path.join(d, 'export')
    if '--out' in sys.argv: a.remove(out) if out in a else None
    sys.exit(1 if run(d, manifest, geometry, out).failed() else 0)
