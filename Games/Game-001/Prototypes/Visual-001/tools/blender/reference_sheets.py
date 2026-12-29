# Reference sheets of the level-40 mine, model 006, for the artist: what the building is made of, in both looks.
#   reference_assembly_<look>.png   assembled  |  the fixed building (static layer)  |  what lies in front of the moving parts (occluders)
#   reference_parts_<look>.png      every movable part on its own, as the runtime pack cuts it up, with its name
# Run:  python reference_sheets.py <design.json> <work dir> <out dir> [samples] [--reuse]      (--reuse: lay the sheets out again from the renders in the work dir)
import sys, os, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mine_s3
from mine_model import px, VERSION

BG = (203, 205, 200)
GROUPS = [   # heading, [(sprite, label)]
    ('Cage (slides in the shaft)', [('cage_back', 'far half: floor with rails, far posts, guide shoes'), ('cage_front', 'near half: near posts, roof with hanger')]),
    ('Tub (rolls, tips with the cradle)', [('tub_back', 'body, far side, wheels'), ('tub_front', 'near side, coupling pin'), ('tub_door', 'end door on its hinge')]),
    ('Counterweight', [('counter', 'frame, slabs, rope socket, guide shoes')]),
    ('Winding drum and brake (turn)', [('drum_f0', 'flange 1'), ('drum_b1', 'barrel 1'), ('drum_f1', 'middle flange'), ('drum_b2', 'barrel 2'), ('drum_f2', 'flange 3'), ('drum_face0', 'flange face (turning features)'), ('brake_disc', 'brake disc'), ('brake_face', 'disc face'), ('shoe_n', 'brake shoe'), ('shoe_p', 'brake shoe'), ('coupling', 'flexible coupling')]),
    ('Head sheave (two of them)', [('sheave1_far', 'rim and hub, far half'), ('sheave1_spokes', 'spoke set (turns)'), ('sheave1_near', 'rim and hub, near half')]),
    ('Keps and tub ram', [('keps_n', 'keps bolt'), ('keps_p', 'keps bolt'), ('ram_tube', 'ram, first stage'), ('ram_rod', 'ram, second stage'), ('ram_head', 'head with buffer'), ('ram_pawl', 'pawl')]),
    ('Bank gate, tippler, hopper gate', [('bankgate', 'bank gate leaf'), ('cradle', 'tippler cradle'), ('cyl_barrel', 'tipping cylinder'), ('cyl_rod', 'piston rod with eye'), ('gate_plate', 'slide gate plate'), ('gate_rod', 'tail, clevis, rod')])]


def font(size):
    for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/dejavu/DejaVuSans.ttf'):
        if os.path.exists(f): return ImageFont.truetype(f, size)
    try: return ImageFont.load_default(size)
    except TypeError: return ImageFont.load_default()


def on_bg(a):
    im = Image.fromarray(a); b = Image.new('RGBA', im.size, BG + (255,)); b.alpha_composite(im); return b.convert('RGB')


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]; design, work, out = args[:3]; samples = int(args[3]) if len(args) > 3 else 64; os.makedirs(work, exist_ok=True); os.makedirs(out, exist_ok=True)
    M = mine_s3.build(design, samples); F1, F2, F3 = font(34), font(22), font(17)
    static = [r for r in M.OBJ if r['static']]; ground = [r for r in M.OBJ if r['to'] == 'ground']; movers = [r for r in M.OBJ if r['body'] is not None]; sweeps = [r for r in M.OBJ if r['to'].startswith('sweep:')]
    def shot(name, size, **kw):
        path = os.path.join(work, name + '.png')
        if not ('--reuse' in sys.argv and os.path.exists(path)): M.show(size=size, **kw); M.render(path, quiet=True)
        a = np.array(Image.open(path).convert('RGBA')); a[a[:, :, 3] <= 8] = 0; return a
    def verts(recs, sc): return np.array([px(w.y, w.x, w.z, sc) for r in recs for w in (r['o'].matrix_world @ v.co for v in r['o'].data.vertices)])
    for material, look, title in ((False, 'neutral', 'neutral clay look'), (True, 'material', 'provisional material look')):
        M.look(material); M.set_pose(M.rest_state()); SC = 2; N = 1024 * SC
        full = shot('a_full_' + look, N, visible=static + movers, holdout=ground); st = shot('a_static_' + look, N, visible=static, holdout=ground); fr = shot('a_front_' + look, N, visible=static, holdout=ground + sweeps)
        cov = Image.new('L', (N, N), 0); d = ImageDraw.Draw(cov)                       # the occluders: the fixed building where it is nearer than a swept volume
        for r in sweeps:
            pts = [tuple(q) for q in verts([r], SC)]
            for p in r['o'].data.polygons: d.polygon([pts[i] for i in p.vertices], fill=255)
        fr[np.asarray(cov) == 0] = 0
        ys, xs = np.nonzero(full[:, :, 3]); b = [xs.min() - 20, ys.min() - 20, xs.max() + 21, ys.max() + 21]; w, h = b[2] - b[0], b[3] - b[1]
        sheet = Image.new('RGB', (3 * w + 80, h + 150), BG); dr = ImageDraw.Draw(sheet); dr.text((30, 22), 'Mine, level 40 - model %s - %s' % (VERSION, title), fill=(30, 30, 30), font=F1)
        for i, (a, cap) in enumerate(((full, 'assembled, at rest: cage at the bank, tub in the cage'), (st, 'the fixed building (static layer, drawn first)'), (fr, 'in front of the moving parts (occluder layers, drawn over them)'))):
            sheet.paste(on_bg(a[b[1]:b[3], b[0]:b[2]]), (20 + i * (w + 20), 80)); dr.text((30 + i * (w + 20), h + 96), cap, fill=(30, 30, 30), font=F2)
        sheet.save(os.path.join(out, 'reference_assembly_%s.png' % look), optimize=True)
        # movable parts, every sprite on its own, four times the size of the game canvas
        SC = 4; N = 1024 * SC; M.set_pose(M.model_state()); cells = {}
        for head, items in GROUPS:
            for sid, label in items:
                recs = [r for r in M.OBJ if r['to'] == sid]; v = verts(recs, SC); bx = [max(0, int(v[:, 0].min()) - 6), max(0, int(v[:, 1].min()) - 6), min(N, int(v[:, 0].max()) + 7), min(N, int(v[:, 1].max()) + 7)]
                a = shot('p_%s_%s' % (sid, look), N, visible=recs, border=bx); cells[sid] = on_bg(a[bx[1]:bx[3], bx[0]:bx[2]])
        W = 2400; x = 30; y = 90; rowh = 0; place = []
        for head, items in GROUPS:
            if x > 30: x = 30; y += rowh + 62; rowh = 0
            place.append(('head', head, 30, y)); y += 40
            for sid, label in items:
                im = cells[sid]; cw = max(im.width, int(F3.getlength(label)) + 8, int(F3.getlength(sid)) + 8)
                if x + cw > W - 30: x = 30; y += rowh + 62; rowh = 0
                place.append(('cell', (sid, label), x, y)); x += cw + 34; rowh = max(rowh, im.height)
        sheet = Image.new('RGB', (W, y + rowh + 90), BG); dr = ImageDraw.Draw(sheet); dr.text((30, 22), 'Mine, level 40 - model %s - movable parts as the runtime pack delivers them - %s' % (VERSION, title), fill=(30, 30, 30), font=F1)
        rows = {}
        for kind, what, x, y in place:
            if kind == 'cell': rows[y] = max(rows.get(y, 0), cells[what[0]].height)
        for kind, what, x, y in place:
            if kind == 'head': dr.text((x, y), what, fill=(30, 30, 30), font=F2); dr.line((x, y + 30, W - 30, y + 30), fill=(150, 150, 146), width=1)
            else:
                im = cells[what[0]]; sheet.paste(im, (x, y + rows[y] - im.height)); dr.text((x, y + rows[y] + 6), what[0], fill=(30, 30, 30), font=F3); dr.text((x, y + rows[y] + 28), what[1], fill=(80, 80, 80), font=F3)
        sheet.save(os.path.join(out, 'reference_parts_%s.png' % look), optimize=True)
    print('reference sheets written to', out)


if __name__ == '__main__':
    main()
