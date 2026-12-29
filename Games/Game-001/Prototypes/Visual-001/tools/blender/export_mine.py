# Check and export step for the level-40 mine, model 006.
# Reads the masters written by mine_s3.py + post_mine.py (full-canvas layers, cropped parts with their exact offsets), checks them
# against design.json, and writes what is NOT already there:
#
#   export/neutral/parts/*.png, export/material/parts/*.png   the parts of ASSET_MANIFEST.json on the manifest's canvases and anchors
#   export/mine_s3_pivots.json                                 placing of every part (manifest parts and the others)
#   export/mine_s3_visibility.json, export/EXPORT_REPORT.json  the measurements and every check with its result
#   export/FILES.json                                          every delivery name with the file that holds it
#
# 006 keeps no byte copies: a delivery file that is identical to a master (layers, masks, data passes, the face-on wheel) is listed in
# FILES.json with the path of that master instead of being copied (005 copied 30 files).
#
# Rules that are enforced (exit code 1 if one is broken):
#   * pixels are only moved by whole pixels, never resampled; the remaining sub-pixel part of every anchor is written down
#   * the two looks of a part share one rectangle
#   * colour files are 8-bit RGBA with straight alpha; depth and normal stay 16-bit, the ID pass keeps its exact colours
#   * every component carries version, origin, scale, material, parent and the list of layers its objects lie in; that list agrees with the ID table
#   * drift: a connection place or a silhouette edge may lie at most 3 source pixels from where design.json puts it;
#     a layer may be shifted at most 3 pixels against the object-ID pass (tested with the IDs of exactly that layer)
#   * the three keep-open zones of GEOMETRY.json stay open (cage window 45 %, hopper opening 20 %, sheaves 30 %; both sheaves are measured)
#   * the motion test found nothing; the material wheel is a render of its own; chute and spoon have no unlit faces
#   * if a runtime pack lies in <masters dir>/runtime: its files are complete and compose_check.json says PASS
#
# Run:   python3 export_mine.py <masters dir> <ASSET_MANIFEST.json> <GEOMETRY.json> [--out <dir>]
#        python3 export_mine.py <masters dir> <ASSET_MANIFEST.json> <GEOMETRY.json> --selftest
# Needs numpy and Pillow.
import sys, os, json, math, shutil, struct, hashlib, tempfile
import numpy as np
from PIL import Image, ImageDraw

LIMIT = 3.0                                                          # source pixels
TILE, ANCHOR = 120, (512, 440); ZPX = TILE / math.sqrt(2) * math.cos(math.radians(30))
SHOE = 0.02                                                          # model constant: a guide shoe of the cage reaches this far beyond the centre line of its guide


def ihdr(path):                                                      # (width, height, bit depth, colour type) straight from the file
    with open(path, 'rb') as f: f.read(16); return struct.unpack('>IIBB', f.read(10))
def sha(path): return hashlib.sha256(open(path, 'rb').read()).hexdigest()[:16]
def rgba(path): return np.asarray(Image.open(path).convert('RGBA')).astype(np.int32)
def bbox(mask): ys, xs = np.nonzero(mask); return [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1]     # left, top, right, bottom
def pxl(x, y, z): return (ANCHOR[0] + (x - y) * TILE / 2, ANCHOR[1] + (x + y) * TILE / 4 - z * ZPX)


class Run:
    def __init__(self, d, manifest, geometry):
        self.d = d; J = lambda n: json.load(open(os.path.join(d, n)))
        self.design, self.ports, self.meta, self.parts, self.passes, self.comps, self.motion = J('design.json'), J('mine_s3_ports.json'), J('mine_s3_meta.json'), J('mine_s3_parts.json')['parts'], J('mine_s3_passes.json'), J('mine_s3_components.json'), J('mine_s3_motion.json')
        self.manifest = json.load(open(manifest)); self.stage = json.load(open(geometry))['buildings']['mine']['stages']['3']
        self.rows = []; self.points = dict(self.ports); self.points.update(self.meta['extra_points_px'])

    def add(self, check, ok, detail, value=None): self.rows.append({'check': check, 'result': 'PASS' if ok else 'FAIL', 'detail': detail, 'value': value}); return ok
    def failed(self): return [r for r in self.rows if r['result'] == 'FAIL']
    def p(self, n): return os.path.join(self.d, n)

    # ------------------------------------------------------------ where design.json puts things (independent of the model scripts)
    def expected(self):
        D = self.design; PL = D['plots']['mine']; H = D['hoist']; TP = D['tip']; HM = D['hopM']; C = H['cage']; CW = H['counter']; CY = TP['cylinder']; RM = TP['ram']; BG = TP['bankGate']; GA = HM['gate']
        lx = lambda x: x - PL[0]; ly = lambda y: y - PL[1]
        cx, cy, bank = lx(C['x']), D['YA'] - PL[1], C['zBank']; cwy = ly(CW['y']); hw = C['w'] / 2; hc = (lx(HM['c'][0]), ly(HM['c'][1])); pvx = lx(TP['pivot'][0]); dx, dz = lx(H['drum'][0]), H['drum'][2]
        tl, tw, th = TP['tubL'], TP['tubW'], TP['tubH']; tpx = cx + tl / 2 - TP['door']['hinge'][0]; hg = (lx(BG['hinge'][0]), ly(BG['hinge'][1]))
        P3 = {'sheave1': (lx(H['sheave1'][0]), ly(H['sheave1'][1]), H['sheave1'][2]), 'sheave2': (lx(H['sheave2'][0]), ly(H['sheave2'][1]), H['sheave2'][2]), 'drum': (dx, (ly(H['drumY'][0]) + ly(H['drumY'][1])) / 2, dz),
              'tippler': (pvx, cy, bank), 'bank': (cx, cy, bank), 'shaft': (cx, cy, 0.1), 'gate': (hc[0], hc[1], HM['z0']), 'hopperTop': (hc[0], hc[1], HM['z1']), 'cage_anchor': (cx, cy, bank), 'counter_anchor': (cx, cwy, 0.0), 'tub_anchor': (tpx, cy, bank),
              'cyl_base': (lx(CY['base'][0]), cy, CY['base'][1]), 'rod_eye': (pvx + CY['eye'][0], cy, bank + CY['eye'][1]), 'bankgate_hinge': (hg[0], hg[1], bank), 'ram_rest': (lx(RM['rest']), ly(RM['y']), RM['z']),
              'cage_rope': (cx, cy, bank + C['h'] + H['rope']['hanger']), 'counter_rope': (cx, cwy, CW['h']), 'hose0_from': (lx(TP['hoses'][0]['from'][0]), ly(TP['hoses'][0]['from'][1]), TP['hoses'][0]['from'][2]), 'hose1_from': (lx(TP['hoses'][1]['from'][0]), ly(TP['hoses'][1]['from'][1]), TP['hoses'][1]['from'][2]),
              'coupling': (dx, ly(H['coupling']['y']), dz), 'brake': (lx(H['brake'][0]), ly(H['brake'][1]), H['brake'][2]), 'rope1Drum': (lx(H['rope1'][0][0]), cy, H['rope1'][0][1]), 'rope1Sheave': (lx(H['rope1'][1][0]), cy, H['rope1'][1][1]),
              'rope2Drum': (lx(H['rope2'][0][0]), cwy, H['rope2'][0][1]), 'rope2Sheave': (lx(H['rope2'][1][0]), cwy, H['rope2'][1][1]), 'keps_n_tip': (cx - H['keps']['tip'], ly(H['keps']['bolt'][0]), H['keps']['bolt'][1]), 'keps_p_tip': (cx + H['keps']['tip'], ly(H['keps']['bolt'][0]), H['keps']['bolt'][1])}
        pts = {k: pxl(*v) for k, v in P3.items()}; gn = max(H['guides'], key=lambda g: g[1]); cr = TP['cradle']
        edges = {   # silhouette edges of simple bodies, free-standing as modelled: part -> {edge: pixel coordinate on the building canvas}
            'cage': {'left (guide shoe)': pxl(lx(gn[0]) - SHOE, ly(gn[1]), 0)[0], 'right': pxl(cx + hw, cy - hw, 0)[0], 'bottom': pxl(cx + hw, cy + hw, bank)[1], 'top (far roof corner)': pxl(cx - hw, cy - hw, bank + C['h'])[1]},
            'counter': {'left': pxl(cx - CW['w'] / 2, cwy + CW['w'] / 2, 0)[0], 'right': pxl(cx + CW['w'] / 2, cwy - CW['w'] / 2, 0)[0], 'bottom': pxl(cx + CW['w'] / 2, cwy + CW['w'] / 2, 0)[1], 'top (rope socket)': pts['counter_rope'][1]},
            'gate': {'left': pxl(hc[0] + GA['x'][0], hc[1] + GA['y'][1], 0)[0], 'right': pxl(hc[0] + GA['x'][1], hc[1] + GA['y'][0], 0)[0], 'top': pxl(hc[0] + GA['x'][0], hc[1] + GA['y'][0], HM['z0'] + GA['z'][1])[1], 'bottom': pxl(hc[0] + GA['x'][1], hc[1] + GA['y'][1], HM['z0'] + GA['z'][0])[1]},
            'tub': {'left': pxl(tpx + TP['door']['hinge'][0] - tl, cy + tw / 2, 0)[0], 'right': pxl(tpx + TP['door']['hinge'][0], cy - tw / 2, 0)[0], 'top': pxl(tpx + TP['door']['hinge'][0] - tl, cy - tw / 2, bank + th)[1]},
            'tippler': {'left': pxl(pvx + cr['end'], cy + cr['y'] + cr['beam'] / 2, 0)[0]},
            'bankgate': {'left (leaf tip, closed)': pxl(hg[0] - BG['thick'] / 2, hg[1] + BG['len'], 0)[0], 'top': pxl(hg[0], hg[1], BG['z'][1])[1]}}
        return pts, edges, P3

    # ------------------------------------------------------------ checks on the masters
    def check_masters(self):
        pts, edges, P3 = self.expected(); worst = 0.0; rows = {}
        for k, e in pts.items():                                      # 1. the written connection places against the design
            g = self.points[k]; dd = math.hypot(g[0] - e[0], g[1] - e[1]); rows[k] = round(dd, 3); worst = max(worst, dd)
        self.add('connection places against design.json', worst <= LIMIT, 'largest difference %.3f px over %d places (limit %.0f)' % (worst, len(pts), LIMIT), rows)
        drift = {}                                                     # 2. silhouettes of the part masters against the design
        for n in ('sheave1', 'sheave2'):
            P = self.parts[n]; b = bbox(rgba(self.p(P['file']))[:, :, 3] > 128); c = (P['offset_on_building_canvas'][0] + (b[0] + b[2]) / 2, P['offset_on_building_canvas'][1] + (b[1] + b[3]) / 2)
            drift[n + ' centre'] = round(math.hypot(c[0] - pts[n][0], c[1] - pts[n][1]), 2)
        for n, ed in edges.items():
            P = self.parts[n]; b = bbox(rgba(self.p(P['file']))[:, :, 3] > 128); o = P['offset_on_building_canvas']; got = {'left': o[0] + b[0], 'top': o[1] + b[1], 'right': o[0] + b[2], 'bottom': o[1] + b[3]}
            for k, v in ed.items(): drift['%s %s edge' % (n, k)] = round(abs(got[k.split(' ')[0]] - v), 2)
        for n, ch in json.load(open(self.p('mine_s3_parts.json')))['registration_check'].items(): drift[n + ' centre in the object-ID pass (assembled)'] = ch['difference_px']
        w = max(drift.values()); self.add('silhouette drift of the part masters', w <= LIMIT, 'largest drift %.2f px (%s), limit %.0f, %d measurements' % (w, max(drift, key=drift.get), LIMIT, len(drift)), drift)
        idm = rgba(self.p('mine_s3_id.png')); opaque = idm[:, :, 3] > 200; key = idm[:, :, 0] * 65536 + idm[:, :, 1] * 256 + idm[:, :, 2]     # 3. every layer against the object-ID pass
        ids = {c: v[0] * 65536 + v[1] * 256 + v[2] for c, v in self.passes['object_ids'].items()}
        unknown = int((opaque & ~np.isin(key, list(ids.values()))).sum()); self.add('object-ID pass keeps exact colours', unknown == 0, '%d opaque pixels carry a colour that is not a declared ID (%d IDs declared)' % (unknown, len(ids)), unknown)
        # the ID table has one entry per (component, layer); the component list must name exactly the same pairs (005 kept one layer per component: the first object won)
        pairs_id = set(k for k in ids if not k.split(' @ ')[1].startswith('sweep:')); pairs_c = set('%s @ %s' % (c, l) for c, v in self.comps['components'].items() for l in v.get('layers', {}))
        odd = sorted(pairs_id ^ pairs_c); nb, nf = sum(k.endswith(' @ back') for k in pairs_id), sum(k.endswith(' @ front') for k in pairs_id)
        self.add('component layer lists agree with the object-ID table', not odd, '%d pairs of component and layer (%d in back, %d in front, %d in sprites of movable parts); differing: %s' % (len(pairs_id), nb, nf, len(pairs_id) - nb - nf, ', '.join(odd[:6]) or 'none'), {'back_ids': nb, 'front_ids': nf})
        shifts = {}
        for layer in ('back', 'front'):
            want = opaque & np.isin(key, [v for k, v in ids.items() if k.endswith(' @ ' + layer) and k in pairs_c]); a = rgba(self.p('mine_s3_%s.png' % layer))[:, :, 3] > 128; best = (-1, 0, 0)
            for dy in range(-8, 9):
                for dx in range(-8, 9):
                    s = int((np.roll(np.roll(a, -dy, 0), -dx, 1) & want).sum())
                    if s > best[0] or (s == best[0] and abs(dx) + abs(dy) < abs(best[1]) + abs(best[2])): best = (s, dx, dy)
            shifts[layer] = {'shift_px': [best[1], best[2]], 'ids_tested': sum(k.endswith(' @ ' + layer) and k in pairs_c for k in ids), 'id_pixels': int(want.sum()), 'covered_at_best_shift': best[0]}
        w = max(math.hypot(*v['shift_px']) for v in shifts.values())
        self.add('layers registered on the object-ID pass', w <= LIMIT and all(v['id_pixels'] > 0 for v in shifts.values()), 'back %s px on %d IDs, front %s px on %d IDs (limit %.0f)' % (shifts['back']['shift_px'], shifts['back']['ids_tested'], shifts['front']['shift_px'], shifts['front']['ids_tested'], LIMIT), shifts)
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
        need = ('version', 'origin_px', 'scale_px_per_tile', 'material', 'parent', 'layers'); miss = [c for c, v in self.comps['components'].items() if any(k not in v or v[k] in (None, '', {}) for k in need)]
        self.add('every component carries version, origin, scale, material, parent, layers', not miss, '%d components; incomplete: %s' % (len(self.comps['components']), ', '.join(miss) or 'none'))
        un = self.motion.get('unintended', ['motion test missing']); st = self.motion.get('states', 0)
        self.add('motion test: no intersection, nothing fixed in a swept volume, nothing outside its swept volume', not un and st >= 80, (', '.join(un) or 'none') + ' in %d states of the working cycle (every part, drum, sheaves and tub included)' % st)
        # 5. defects of 005 that must not come back
        a, b = self.p('wheel_face.png'), self.p('wheelm_face.png'); same = sha(a) == sha(b); dcol = float(np.abs(rgba(a)[:, :, :3] - rgba(b)[:, :, :3])[rgba(a)[:, :, 3] > 128].mean()) if rgba(a).shape == rgba(b).shape else -1
        self.add('the material wheel is a render of its own', not same and dcol > 4, 'wheelm_face.png %s wheel_face.png; mean colour difference %.1f levels inside the wheel' % ('is a byte copy of' if same else 'differs from', dcol), round(dcol, 2))
        mat = rgba(self.p('mine_s3_material.png')); res = {}
        for word in ('tippler chute', 'loading spoon'):
            m = opaque & np.isin(key, [v for k, v in ids.items() if k.startswith(word)]); dark = int((m & (mat[:, :, :3].max(axis=2) < 6)).sum()); res[word] = {'pixels': int(m.sum()), 'black': dark}
        ok = all(v['pixels'] > 0 and v['black'] <= 0.01 * v['pixels'] for v in res.values())
        self.add('chute and spoon have no unlit (black) faces', ok, '; '.join('%s: %d of %d visible pixels are black' % (k, v['black'], v['pixels']) for k, v in res.items()), res)

    def visibility(self):
        a_b = rgba(self.p('mine_s3_back.png'))[:, :, 3] > 128; a_f = rgba(self.p('mine_s3_front.png'))[:, :, 3] > 128; out = {}; pts, edges, P3 = self.expected(); R = self.design['hoist']['sheaveR']
        zones = [dict(z) for z in self.stage['keepOpen']]; c2 = P3['sheave2']
        zones.append({'id': 'sheave 2 (not a zone of GEOMETRY.json; same rule as its zone "sheaves", which holds sheave 1 only)', 'layer': 'front', 'maxCover': [z['maxCover'] for z in zones if z['id'] == 'sheaves'][0],
                      'polygonPx': [pxl(c2[0] + R * math.cos(i * math.pi / 24), c2[1], c2[2] + R * math.sin(i * math.pi / 24)) for i in range(48)]})
        for z in zones:
            m = Image.new('L', (1024, 1024)); ImageDraw.Draw(m).polygon([tuple(q) for q in z['polygonPx']], fill=255); m = np.asarray(m) > 0; n = int(m.sum())
            v = {'front': round(float((a_f & m).sum()) / n, 4), 'back': round(float((a_b & m).sum()) / n, 4), 'combined': round(float(((a_f | a_b) & m).sum()) / n, 4), 'limit': z['maxCover'], 'limit_applies_to': z['layer'], 'pixels': n}
            judged = v['front'] if z['layer'] == 'front' else v['combined']; v['judged'] = judged; out[z['id']] = v
            self.add('keep open: ' + z['id'].split(' (')[0], judged <= z['maxCover'], 'front %.1f %%, back %.1f %%, combined %.1f %%; the limit of %.0f %% applies to: %s' % (100 * v['front'], 100 * v['back'], 100 * v['combined'], 100 * z['maxCover'], z['layer']), v)
        return out

    def runtime(self):
        rd = self.p('runtime'); mf = os.path.join(rd, 'mine_s3_runtime.json')
        if not os.path.isfile(mf): return None
        man = json.load(open(mf)); miss = [f['file'] for f in man['files'].values() if not os.path.isfile(os.path.join(rd, f['file'])) or os.path.getsize(os.path.join(rd, f['file'])) != f['bytes']]
        self.add('runtime pack: files complete', not miss and man['version'] == self.comps['version'], '%d files, version %s; missing or of another size: %s' % (len(man['files']), man['version'], ', '.join(miss) or 'none'))
        for k, v in man.get('keep_open', {}).items(): self.add('runtime pack keeps open: ' + k.split(' (')[0], v['cover'] <= v['limit'], 'occluder layers %s cover %.1f %% (limit %.0f %%)' % (', '.join(v['occluder_layers']), 100 * v['cover'], 100 * v['limit']), v)
        cc = os.path.join(rd, 'compose_check.json'); rep = json.load(open(cc)) if os.path.isfile(cc) else None
        self.add('runtime pack: compose check', bool(rep and rep['passed'] and rep['version'] == man['version']), 'compose_check.json: %s' % ('%d poses, %d planted faults, passed = %s' % (len(rep['poses']), len(rep['faults']), rep['passed']) if rep else 'missing'))
        return {'files': {k: v['bytes'] for k, v in man['files'].items()}, 'keep_open': man.get('keep_open')}

    # ------------------------------------------------------------ export
    def export(self, out):
        if os.path.isdir(out): shutil.rmtree(out)
        files = []; mk = lambda *a: os.makedirs(os.path.join(out, *a), exist_ok=True) or os.path.join(out, *a)
        def same(src, *dst): files.append({'delivery': '/'.join(dst), 'file': '../' + src, 'how': 'the master itself (not copied)', 'sha256_16': sha(self.p(src))})
        looks = {'neutral': ('mine_s3_%s.png', 'file', 'wheel_face.png'), 'material': ('mine_s3_material_%s.png', 'file_material', 'wheelm_face.png')}
        man = {os.path.basename(f['file']): f for f in self.manifest['files'] if f.get('base3d') and '3d/mine_s3/' in f['base3d']}
        pivots = {'version': self.comps['version'], 'units': self.comps['units'], 'building': {'canvas': [1024, 1024], 'anchor': list(ANCHOR), 'anchor_is': 'plot corner, tile (0, 0, 0)'}, 'ports_px': self.ports, 'parts': {}}
        in_manifest = set()
        for look, (pat, key, wheel) in looks.items():
            for layer in ('back', 'front'): same(pat % layer, look, 'buildings', 'mine', 'mine_s3_%s.png' % layer)
            for m in ('snow', 'gloss', 'lights'): same('mine_s3_mask_%s.png' % m, look, 'buildings', 'mine', 'mine_s3_mask_%s.png' % m)
            same('mine_s3_ports.json', look, 'buildings', 'mine', 'mine_s3_ports.json')
            for fname, f in sorted(man.items()):
                if f['kind'] != 'part': continue
                src = os.path.basename(f['base3d'])
                if src == 'wheel_face.png': same(wheel, look, 'parts', fname); continue
                n = src[5:-4]; P = self.parts[n]; im = Image.open(self.p(P[key])).convert('RGBA'); cw, ch = f['canvas']; ax, ay = f['anchor']; in_manifest.add(n)
                sx_, sy_ = int(round(ax - P['anchor_in_file'][0])), int(round(ay - P['anchor_in_file'][1])); fits = sx_ >= 0 and sy_ >= 0 and sx_ + im.width <= cw and sy_ + im.height <= ch
                self.add('%s/%s fits its manifest canvas' % (look, fname), fits, 'master %d x %d placed at (%d, %d) on %d x %d' % (im.width, im.height, sx_, sy_, cw, ch))
                if not fits: continue
                cv = Image.new('RGBA', (cw, ch), (0, 0, 0, 0)); cv.paste(im, (sx_, sy_)); t = os.path.join(mk(look, 'parts'), fname); cv.save(t, optimize=True)
                back = np.asarray(Image.open(t))[sy_:sy_ + im.height, sx_:sx_ + im.width]; ident = bool((back == np.asarray(im)).all())
                files.append({'delivery': '%s/parts/%s' % (look, fname), 'file': '%s/parts/%s' % (look, fname), 'from': P[key], 'how': 'pasted unscaled at a whole-pixel offset on the manifest canvas', 'pixels_identical_to_master': ident})
                true_anchor = [round(P['anchor_in_file'][0] + sx_, 2), round(P['anchor_in_file'][1] + sy_, 2)]; piv = self.comps['pivots'][n]
                pivots['parts'][fname] = {'master': P['file'], 'canvas': [cw, ch], 'manifest_anchor': [ax, ay], 'exact_anchor_in_file': true_anchor, 'sub_pixel_rest': [round(true_anchor[0] - ax, 2), round(true_anchor[1] - ay, 2)], 'pivot': piv['port'], 'pivot_on_building_canvas': piv['pixel'],
                                           'draw_at_rest': [round(piv['pixel'][0] - true_anchor[0], 2), round(piv['pixel'][1] - true_anchor[1], 2)], 'motion': piv['motion'], 'group': n, 'in_manifest': True}
        for n, P in self.parts.items():                                # parts without a manifest entry: the cropped masters are the delivery; their placing is written here
            if n in in_manifest: continue
            piv = self.comps['pivots'][n]
            pivots['parts']['3d/' + P['file']] = {'master': P['file'], 'master_material': P['file_material'], 'canvas': P['size'], 'exact_anchor_in_file': P['anchor_in_file'], 'pivot': piv['port'], 'pivot_on_building_canvas': piv['pixel'], 'draw_at_rest': P['offset_on_building_canvas'], 'motion': piv['motion'], 'group': n, 'in_manifest': False}
            for look, (pat, key, wheel) in looks.items(): same(P[key], look, 'extra', n + '.png')
        for n in ('mine_s3_id.png', 'mine_s3_depth.png', 'mine_s3_normal.png', 'mine_s3_ao.png', 'mine_s3_sweep.png', 'mine_s3_passes.json', 'mine_s3_components.json'): same(n, 'data', n)
        ok = all(f.get('pixels_identical_to_master', True) for f in files); self.add('exported pixels identical to the masters', ok, '%d delivery names: %d files written on manifest canvases, %d are the masters themselves' % (len(files), sum('from' in f for f in files), sum('from' not in f for f in files)))
        json.dump(pivots, open(os.path.join(mk(), 'mine_s3_pivots.json'), 'w'), indent=1); json.dump({'note': 'file is relative to this folder; a delivery whose file starts with ../ is a master in the folder above, used as it is', 'files': files}, open(os.path.join(out, 'FILES.json'), 'w'), indent=1)
        return files


def run(d, manifest, geometry, out, quiet=False):
    R = Run(d, manifest, geometry); R.check_masters(); vis = R.visibility(); rt = R.runtime(); files = R.export(out) if out else []
    if out:
        json.dump({'masters_1024': vis, 'runtime_pack': rt and rt['keep_open']}, open(os.path.join(out, 'mine_s3_visibility.json'), 'w'), indent=1)
        json.dump({'version': R.comps['version'], 'failed': len(R.failed()), 'drift_limit_px': LIMIT, 'checks': R.rows, 'files': len(files)}, open(os.path.join(out, 'EXPORT_REPORT.json'), 'w'), indent=1)
    if not quiet:
        for r in R.rows: print('%-5s %-74s %s' % (r['result'], r['check'], r['detail'][:230]))
        print('\n%d checks, %d failed%s' % (len(R.rows), len(R.failed()), ('. Written to ' + out) if out else ''))
    return R


def selftest(d, manifest, geometry):
    """The export must refuse wrong masters. Copies of the masters with one planted fault each; every fault must fail on its own check, the untouched copy must pass."""
    tmp = tempfile.mkdtemp(prefix='export_selftest_'); res = {}
    cases = {'good': None, 'front layer shifted 5 px': 'layers registered on the object-ID pass', 'cage offset wrong by 5 px': 'silhouette drift of the part masters', 'a component lists the wrong layer': 'component layer lists agree with the object-ID table',
             'material wheel is a copy of the neutral wheel': 'the material wheel is a render of its own', 'a wall in front of the cage window': 'keep open: cage window', 'sheave 2 covered': 'keep open: sheave 2', 'motion test reports an intersection': 'motion test: no intersection, nothing fixed in a swept volume, nothing outside its swept volume'}
    try:
        for case, must in cases.items():
            c = os.path.join(tmp, case.replace(' ', '_')); os.makedirs(c); J = lambda n: json.load(open(os.path.join(c, n))); W = lambda n, j: json.dump(j, open(os.path.join(c, n), 'w'))
            for n in os.listdir(d):
                if os.path.isfile(os.path.join(d, n)) and not n.endswith('.blend'): shutil.copyfile(os.path.join(d, n), os.path.join(c, n))
            if case.startswith('front'):
                for n in ('mine_s3_front.png', 'mine_s3_material_front.png'): a = np.asarray(Image.open(os.path.join(c, n))); Image.fromarray(np.roll(a, 5, axis=1)).save(os.path.join(c, n))
            if case.startswith('cage'): j = J('mine_s3_parts.json'); j['parts']['cage']['offset_on_building_canvas'][0] += 5; W('mine_s3_parts.json', j)
            if case.startswith('a component'):
                j = J('mine_s3_components.json'); k = next(k for k, v in j['components'].items() if len(v['layers']) == 2 and 'front' in v['layers']); del j['components'][k]['layers']['front']; W('mine_s3_components.json', j)
            if case.startswith('material wheel'): shutil.copyfile(os.path.join(c, 'wheel_face.png'), os.path.join(c, 'wheelm_face.png'))
            if case.startswith('a wall') or case.startswith('sheave 2'):
                R0 = Run(c, manifest, geometry); pts, edges, P3 = R0.expected(); q = pts['bank'] if case.startswith('a wall') else pts['sheave2']; a = np.array(Image.open(os.path.join(c, 'mine_s3_front.png')))
                a[int(q[1]) - 70:int(q[1]) + 10, int(q[0]) - 30:int(q[0]) + 30] = (90, 90, 90, 255) if case.startswith('a wall') else a[int(q[1]) - 70:int(q[1]) + 10, int(q[0]) - 30:int(q[0]) + 30]
                if case.startswith('sheave 2'): a[int(q[1]) - 20:int(q[1]) + 20, int(q[0]) - 20:int(q[0]) + 20] = (90, 90, 90, 255)
                Image.fromarray(a).save(os.path.join(c, 'mine_s3_front.png'))
            if case.startswith('motion'): j = J('mine_s3_motion.json'); j['unintended'] = ['gear casing x winding drum flange (planted)']; W('mine_s3_motion.json', j)
            R = run(c, manifest, geometry, None, quiet=True); res[case] = sorted(r['check'] for r in R.failed())
            print('%-48s fails: %s' % (case, ', '.join(res[case]) or 'nothing'))
    finally: shutil.rmtree(tmp)
    ok = all((res[c] == [] if must is None else must in res[c]) for c, must in cases.items())
    print('\nSELF-TEST %s (%d cases)' % ('PASSED' if ok else 'FAILED', len(cases))); return ok


if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]; d, manifest, geometry = a[0], a[1], a[2]
    if '--selftest' in sys.argv: sys.exit(0 if selftest(d, manifest, geometry) else 1)
    out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else os.path.join(d, 'export')
    sys.exit(1 if run(d, manifest, geometry, out).failed() else 0)
