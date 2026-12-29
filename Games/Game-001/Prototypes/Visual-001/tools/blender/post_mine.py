# After mine_s3.py (model 006): crops every part master to its painted rectangle (the offset is kept; both looks of a part share ONE
# rectangle), turns the masks into 8-bit grey, measures the registration of the render against the written connection places on the
# object-ID pass, and writes mine_s3_parts.json, contact-sheet.jpg and motion-check.jpg.
# Run: python3 post_mine.py <dir with the renders>          (numpy and Pillow only)
import sys, json, os, shutil
import numpy as np
from PIL import Image, ImageDraw

d = sys.argv[1]; J = lambda n: json.load(open(os.path.join(d, n))); p = lambda n: os.path.join(d, n)
P = J('mine_s3_ports.json'); P.update(J('mine_s3_meta.json')['extra_points_px']); passes = J('mine_s3_passes.json'); comps = J('mine_s3_components.json')
DATA = ('_id.', '_depth.', '_normal.', '_ao.', '_sweep.', '_mask_')        # data passes are never re-encoded (16 bit and exact colours must survive)
for f in sorted(os.listdir(d)):                                             # remove the nearly invisible fringe (alpha 1..8) the renderer leaves
    if f.endswith('.png') and not any(k in f for k in DATA) and Image.open(p(f)).mode == 'RGBA':
        a = np.array(Image.open(p(f))); a[a[:, :, 3] <= 8] = 0; Image.fromarray(a).save(p(f))

parts = {}
for name, piv in comps['pivots'].items():
    f, fm = 'part_%s.png' % name, 'partm_%s.png' % name; a, b = Image.open(p(f)), Image.open(p(fm))
    if a.size != (1024, 1024): sys.exit('run mine_s3.py first: %s is already cropped' % f)
    m = (np.asarray(a)[:, :, 3] > 8) | (np.asarray(b)[:, :, 3] > 8); ys, xs = np.nonzero(m)
    r = [max(0, int(xs.min()) - 2), max(0, int(ys.min()) - 2), min(1024, int(xs.max()) + 3), min(1024, int(ys.max()) + 3)]; a.crop(r).save(p(f)); b.crop(r).save(p(fm)); pt = P[piv['port']]
    parts[name] = {'file': f, 'file_material': fm, 'offset_on_building_canvas': r[:2], 'size': [r[2] - r[0], r[3] - r[1]], 'anchor_is': piv['port'], 'anchor_in_file': [round(pt[0] - r[0], 2), round(pt[1] - r[1], 2)],
                   'sprites_of_the_runtime_pack': piv['sprites'], 'motion': piv['motion'], 'pose': 'free-standing, as modelled: cage at the bank, tub in the cage, everything at rest'}

un = (np.asarray(Image.open(p('mine_s3_back.png')))[:, :, 3] > 8) | (np.asarray(Image.open(p('mine_s3_front.png')))[:, :, 3] > 8)
for m in ('snow', 'gloss', 'lights'):                                       # masks: 8-bit grey without alpha, black outside the painted building
    a = np.asarray(Image.open(p('mine_s3_mask_%s.png' % m)).convert('RGBA')).astype(int); Image.fromarray(((a[:, :, 0] * a[:, :, 3] // 255) * un).astype(np.uint8), 'L').save(p('mine_s3_mask_%s.png' % m))

# registration: where a part is seen in the object-ID pass (rest state) against the written connection place
idm = np.asarray(Image.open(p('mine_s3_id.png')).convert('RGBA')).astype(int); key = idm[:, :, 0] * 65536 + idm[:, :, 1] * 256 + idm[:, :, 2]; opaque = idm[:, :, 3] > 200
ids = {k: v[0] * 65536 + v[1] * 256 + v[2] for k, v in passes['object_ids'].items()}; checks = {}; seen = {}
for name, piv in comps['pivots'].items():
    m = opaque & np.isin(key, [v for k, v in ids.items() if k.split(' @ ')[1] in piv['sprites']]); seen[name] = int(m.sum()); parts[name]['pixels_seen_at_rest'] = seen[name]
    if name in ('sheave1', 'sheave2') and m.any():
        ys, xs = np.nonzero(m); c = [(xs.min() + xs.max() + 1) / 2, (ys.min() + ys.max() + 1) / 2]; e = P[piv['port']]
        checks[name] = {'expected_px': e, 'centre_of_visible_bounding_box_px': [round(float(c[0]), 2), round(float(c[1]), 2)], 'pixels': seen[name], 'difference_px': round(float(np.hypot(e[0] - c[0], e[1] - c[1])), 2)}
json.dump({'version': comps['version'], 'parts': parts, 'registration_check': checks, 'note': 'sheave centres are measured on the visible bounding box in the object-ID pass (the building hides a part of each sheave); the other parts are measured on their free-standing masters by export_mine.py'},
          open(p('mine_s3_parts.json'), 'w'), indent=1)

def flat(name, bg): im = Image.open(p(name)).convert('RGBA'); b = Image.new('RGBA', im.size, bg); b.alpha_composite(im); return b.convert('RGB').crop((200, 60, 820, 700)).resize((413, 427))
G, K = (59, 107, 71, 255), (0, 0, 0, 255)
names = [('mine_s3_complete.png', G), ('mine_s3_back.png', G), ('mine_s3_front.png', G), ('mine_s3_material.png', G), ('mine_s3_id.png', K), ('mine_s3_normal.png', K), ('mine_s3_depth.png', K), ('mine_s3_ao.png', K), ('mine_s3_mask_snow.png', K), ('mine_s3_mask_gloss.png', K), ('mine_s3_mask_lights.png', K), ('mine_s3_sweep.png', K)]
sheet = Image.new('RGB', (413 * 4, 427 * 3), (20, 20, 20)); dr = ImageDraw.Draw(sheet)
for i, (n, bg) in enumerate(names): sheet.paste(flat(n, bg), ((i % 4) * 413, (i // 4) * 427)); dr.text(((i % 4) * 413 + 6, (i // 4) * 427 + 4), n[8:-4], fill=(255, 255, 255))
sheet.save(p('contact-sheet.jpg'), quality=86)
if os.path.isdir(p('motion')):                                              # five states of the working cycle, side by side
    labels = J('motion/labels.json'); row = Image.new('RGB', (5 * 420, 520), (96, 120, 84)); dr = ImageDraw.Draw(row)
    for i in range(5):
        im = Image.open(p('motion/pose_%d.png' % i)).convert('RGBA'); b = Image.new('RGBA', im.size, (96, 120, 84, 255)); b.alpha_composite(im); row.paste(b.convert('RGB').crop((330, 150, 750, 670)), (i * 420, 0)); dr.text((i * 420 + 8, 6), labels[i], fill=(255, 255, 255))
    row.save(p('motion-check.jpg'), quality=86); shutil.rmtree(p('motion'))
print(json.dumps(checks)); print({k: v['size'] for k, v in parts.items()}); print('seen at rest:', seen)
