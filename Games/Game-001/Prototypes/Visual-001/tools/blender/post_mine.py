# After mine_s3.py: crops every movable component to its painted rectangle (the offset is kept), checks the registration of the
# render against the design (centre of the sheave pixels in the ID pass vs the calculated connection place) and writes a contact sheet.
# Prototype 005: the material look of a part (partm_*.png) is cropped with the SAME rectangle as its neutral look, never on its own;
# the five pictures of the motion test become motion-check.jpg.
# Run: python3 post_mine.py <dir with the renders>
import sys, json, os, shutil
import numpy as np
from PIL import Image
d = sys.argv[1]; P = json.load(open(d + '/mine_s3_ports.json')); P.update(json.load(open(d + '/mine_s3_meta.json'))['extra_points_px']); passes = json.load(open(d + '/mine_s3_passes.json'))
for f in sorted(os.listdir(d)):                                      # remove the nearly invisible fringe (alpha 1..8) the renderer leaves
    data = any(k in f for k in ('_id.', '_depth.', '_normal.', '_ao.', '_sweep.', '_mask_'))   # data passes are never re-encoded: Pillow would turn 16 bit into 8 bit (that happened in 004)
    if f.endswith('.png') and not data and Image.open(d + '/' + f).mode == 'RGBA':
        a = np.array(Image.open(d + '/' + f)); a[a[:, :, 3] <= 8] = 0; Image.fromarray(a).save(d + '/' + f)
parts = {}
for f in sorted(os.listdir(d)):
    if f.startswith('part_') and f.endswith('.png') and '_crop' not in f:
        im = Image.open(d + '/' + f)
        if im.size != (1024, 1024): sys.exit('run mine_s3.py first: %s is already cropped' % f)
        box = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox(); name = f[5:-4]
        pad = [max(0, box[0] - 2), max(0, box[1] - 2), min(im.width, box[2] + 2), min(im.height, box[3] + 2)]; im.crop(pad).save(d + '/' + f); Image.open(d + '/partm_' + f[5:]).crop(pad).save(d + '/partm_' + f[5:]); parts[name] = {'file': f, 'file_material': 'partm_' + f[5:], 'offset_on_building_canvas': pad[:2], 'size': [pad[2] - pad[0], pad[3] - pad[1]]}
un = (np.asarray(Image.open(d + '/mine_s3_back.png'))[:, :, 3] > 8) | (np.asarray(Image.open(d + '/mine_s3_front.png'))[:, :, 3] > 8)
for m in ('snow', 'gloss', 'lights'):                               # masks: 8-bit grey without alpha, black outside the painted building
    a = np.asarray(Image.open(d + '/mine_s3_mask_%s.png' % m).convert('RGBA')).astype(int); g8 = (a[:, :, 0] * a[:, :, 3] // 255) * un; Image.fromarray(g8.astype(np.uint8), 'L').save(d + '/mine_s3_mask_%s.png' % m)
anc = {'cage': 'cage_anchor', 'tub': 'tub_anchor', 'counter': 'counter_anchor', 'sheave1': 'sheave1', 'sheave2': 'sheave2', 'drum': 'drum', 'tippler': 'tippler', 'gate': 'gate', 'cylinder': 'cyl_base', 'rod': 'rod_eye', 'bankgate': 'bankgate_hinge'}
for n, p in parts.items(): p['anchor_in_file'] = [round(P[anc[n]][0] - p['offset_on_building_canvas'][0], 2), round(P[anc[n]][1] - p['offset_on_building_canvas'][1], 2)]; p['anchor_is'] = anc[n]
idm = np.asarray(Image.open(d + '/mine_s3_id.png').convert('RGBA')).astype(int); checks = {}
for comp, port in [('sheave 1', 'sheave1'), ('sheave 2', 'sheave2'), ('winding drum', 'drum')]:
    c = passes['object_ids'][comp]; m = (np.abs(idm[:, :, :3] - np.array(c)).sum(axis=2) < 12) & (idm[:, :, 3] > 200); ys, xs = np.nonzero(m)
    bb = [(xs.min() + xs.max() + 1) / 2, (ys.min() + ys.max() + 1) / 2]; checks[comp] = {'expected_px': P[port], 'centre_of_visible_bounding_box_px': [round(bb[0], 2), round(bb[1], 2)], 'pixels': int(m.sum())}
for k, ch in checks.items(): ch['difference_px'] = round(float(np.hypot(ch['expected_px'][0] - ch['centre_of_visible_bounding_box_px'][0], ch['expected_px'][1] - ch['centre_of_visible_bounding_box_px'][1])), 2)
json.dump({'parts': parts, 'registration_check': checks, 'note': 'sheave centres are measured on the visible bounding box in the ID pass; the drum is partly hidden, its value is informative only'}, open(d + '/mine_s3_parts.json', 'w'), indent=1)
def flat(name, bg): im = Image.open(d + '/' + name).convert('RGBA'); b = Image.new('RGBA', im.size, bg); b.alpha_composite(im); return b.convert('RGB').crop((200, 60, 820, 700)).resize((413, 427))
names = [('mine_s3_complete.png', (59, 107, 71, 255)), ('mine_s3_back.png', (59, 107, 71, 255)), ('mine_s3_front.png', (59, 107, 71, 255)), ('mine_s3_id.png', (0, 0, 0, 255)), ('mine_s3_normal.png', (0, 0, 0, 255)), ('mine_s3_depth.png', (0, 0, 0, 255)), ('mine_s3_ao.png', (0, 0, 0, 255)), ('mine_s3_mask_snow.png', (0, 0, 0, 255)), ('mine_s3_mask_gloss.png', (0, 0, 0, 255)), ('mine_s3_mask_lights.png', (0, 0, 0, 255)), ('mine_s3_sweep.png', (0, 0, 0, 255)), ('mine_s3_material.png', (96, 120, 84, 255))]
sheet = Image.new('RGB', (413 * 4, 427 * 3), (20, 20, 20))
for i, (n, bg) in enumerate(names): sheet.paste(flat(n, bg), ((i % 4) * 413, (i // 4) * 427))
sheet.save(d + '/contact-sheet.jpg', quality=88); print(json.dumps(checks)); print({k: v['size'] for k, v in parts.items()})
if os.path.isdir(d + '/motion'):                                    # motion test pictures: 0 / 25 / 50 / 75 / 100 % of every travel, side by side
    from PIL import ImageDraw
    row = Image.new('RGB', (5 * 420, 520), (96, 120, 84)); dr = ImageDraw.Draw(row)
    for i in range(5):
        im = Image.open(d + '/motion/pose_%d.png' % i).convert('RGBA'); b = Image.new('RGBA', im.size, (96, 120, 84, 255)); b.alpha_composite(im); row.paste(b.convert('RGB').crop((330, 150, 750, 670)), (i * 420, 0)); dr.text((i * 420 + 8, 6), '%d %% of travel' % (i * 25), fill=(255, 255, 255))
    row.save(d + '/motion-check.jpg', quality=88); shutil.rmtree(d + '/motion')
