# Numbered overview sheets of the level-40 mine, drawn from the model itself: plan, elevations and details as wire drawings of
# every mesh edge (true orthographic views in tiles), coloured by owning assembly, with the registry numbers and a lookup table
# (number, German name, ID). The numbers and names are read from registry/index.csv; nothing is typed here.
# Run:  python tools/registry/mine_sheets.py handover/3d/mine_s3/design.json registry <output dir>      (python with bpy and Pillow)
import sys, os, csv, json, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'blender'))
import mine_s3
from mine_model import G
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont

design, regdir, out = sys.argv[1], sys.argv[2], sys.argv[3]; os.makedirs(out, exist_ok=True)
LIMIT = int(sys.argv[4]) if len(sys.argv) > 4 else 390000        # largest JPEG in bytes; the quality is lowered until it fits
rows = list(csv.DictReader(open(os.path.join(regdir, 'index.csv'), encoding='utf-8'))); by_id = {r['id']: r for r in rows}; by_key = {r['source_key']: r for r in rows if r['system'] == 'mine.s3' and r['source_key']}
M = mine_s3.build(design, 1); M.vl.update()
o0 = Vector(G(0, 0, 0)); ax = [Vector(G(1, 0, 0)) - o0, Vector(G(0, 1, 0)) - o0, Vector(G(0, 0, 1)) - o0]
inv = lambda p: [(Vector(p) - o0).dot(a) / a.length_squared for a in ax]
OBJ = []
for r in M.OBJ:
    if r['to'] == 'ground' or r['to'].startswith('sweep:'): continue
    o = r['o']; mw = o.matrix_world; v = [inv(mw @ x.co) for x in o.data.vertices]; rec = by_key[r['comp']]
    OBJ.append(dict(rec=rec, asm=rec['owner'], v=v, e=[tuple(e.vertices) for e in o.data.edges], lo=[min(p[i] for p in v) for i in range(3)], hi=[max(p[i] for p in v) for i in range(3)]))
ASM = sorted(set(o['asm'] for o in OBJ), key=lambda a: by_id[a]['nr'])
PAL = [(31, 119, 180), (255, 127, 14), (44, 160, 44), (214, 39, 40), (148, 103, 189), (140, 86, 75), (227, 119, 194), (90, 90, 90), (150, 150, 20), (23, 160, 180), (20, 60, 140), (200, 90, 0), (0, 110, 60), (150, 0, 60), (90, 50, 150), (110, 70, 30), (190, 60, 150), (40, 40, 40), (120, 120, 0), (0, 120, 140), (70, 100, 180), (180, 120, 60), (60, 140, 100)]
COL = {a: PAL[i % len(PAL)] for i, a in enumerate(ASM)}
def font(sz, bold=False):
    for f in (['DejaVuSans-Bold.ttf', 'LiberationSans-Bold.ttf'] if bold else ['DejaVuSans.ttf', 'LiberationSans-Regular.ttf']):
        try: return ImageFont.truetype(f, sz)
        except OSError: pass
    return ImageFont.load_default()
VIEWS = {'plan': (0, 1, 2, 'Draufsicht (x nach rechts, y nach unten)', False), 'side': (0, 2, 1, 'Ansicht von vorn links (x nach rechts, z nach oben; Blick entlang -y)', True), 'end': (1, 2, 0, 'Ansicht von vorn rechts (y nach rechts, z nach oben; Blick entlang -x)', True)}

def sheet(name, title, view, box=None, level='asm', only=None, cut=None, W=1200):
    """box: (u0, v0, u1, v1) in tiles of the view; level 'asm' numbers assemblies, 'part' numbers part types; only: assemblies to draw
    in colour (others grey); cut: (lo, hi) range along the viewing axis - objects wholly outside it are left out."""
    iu, iv, iw, vname, flip = VIEWS[view]; objs = [o for o in OBJ if not cut or (o['hi'][iw] >= cut[0] and o['lo'][iw] <= cut[1])]
    if box is None: box = (min(o['lo'][iu] for o in objs) - 0.15, min(o['lo'][iv] for o in objs) - 0.15, max(o['hi'][iu] for o in objs) + 0.15, max(o['hi'][iv] for o in objs) + 0.15)
    u0, v0, u1, v1 = box; pad = 70; s = (W - 2 * pad) / (u1 - u0); Hd = int((v1 - v0) * s) + 2 * pad
    X = lambda u: pad + (u - u0) * s; Y = (lambda v: Hd - pad - (v - v0) * s) if flip else (lambda v: pad + (v - v0) * s)
    inb = lambda o: o['hi'][iu] >= u0 and o['lo'][iu] <= u1 and o['hi'][iv] >= v0 and o['lo'][iv] <= v1
    objs = [o for o in objs if inb(o)]; lab = {}
    for o in objs:
        if only and o['asm'] not in only: continue
        k = o['asm'] if level == 'asm' else o['rec']['id']; b = lab.setdefault(k, [1e9, 1e9, -1e9, -1e9, 0, 0, 0])
        b[0] = min(b[0], o['lo'][iu]); b[1] = min(b[1], o['lo'][iv]); b[2] = max(b[2], o['hi'][iu]); b[3] = max(b[3], o['hi'][iv])
    f1, f2, fb, ft = font(17), font(15), font(16, True), font(24, True); keys = sorted(lab, key=lambda k: by_id[k]['nr']); cols = (1 if W < 1050 else 2) if level == 'asm' else 3; rowh = 24; nrows = math.ceil(len(keys) / cols)
    H = Hd + 60 + nrows * rowh + 60; im = Image.new('RGB', (W, H), (252, 251, 247)); d = ImageDraw.Draw(im)
    d.text((pad, 14), title, fill=(20, 20, 20), font=ft); d.text((pad, 44), vname + ' · 1 Feld = 2 m · Drahtmodell aller Kanten aus dem 3D-Modell 006.0', fill=(90, 90, 90), font=f2)
    for t in range(math.ceil(u0), math.floor(u1) + 1): d.line([X(t), pad, X(t), Hd - pad], fill=(228, 226, 218)); d.text((X(t) - 4, Hd - pad + 6), str(t), fill=(140, 140, 140), font=f2)
    for t in range(math.ceil(v0), math.floor(v1) + 1): d.line([pad, Y(t), W - pad, Y(t)], fill=(228, 226, 218)); d.text((pad - 26, Y(t) - 9), str(t), fill=(140, 140, 140), font=f2)
    for grey in (True, False):
        for o in objs:
            g = bool(only) and o['asm'] not in only
            if g != grey: continue
            c = (196, 196, 192) if g else COL[o['asm']]
            for a, b in o['e']:
                p, q = o['v'][a], o['v'][b]; d.line([X(p[iu]), Y(p[iv]), X(q[iu]), Y(q[iv])], fill=c, width=1 if g else 2)
    placed = []
    def free(r): return all(r[2] < p[0] or r[0] > p[2] or r[3] < p[1] or r[1] > p[3] for p in placed) and r[0] > 2 and r[2] < W - 2 and r[1] > 66 and r[3] < Hd - 2
    for k in keys:
        b = lab[k]; cx, cy = X((b[0] + b[2]) / 2), Y((b[1] + b[3]) / 2); t = by_id[k]['nr']; tw = d.textlength(t, font=fb) + 10; th = 22; best = None
        for rad in range(0 if level == "asm" else 34, 420, 14):
            for an in range(0, 360, 30):
                x = cx + rad * math.cos(math.radians(an)) - tw / 2; y = cy + rad * math.sin(math.radians(an)) - th / 2; r = (x, y, x + tw, y + th)
                if free(r): best = r; break
            if best: break
        if not best: best = (cx - tw / 2, cy - th / 2, cx + tw / 2, cy + th / 2)
        placed.append(best); col = COL[k] if level == 'asm' else COL[by_id[k]['owner']]; mx, my = (best[0] + best[2]) / 2, (best[1] + best[3]) / 2
        if abs(mx - cx) + abs(my - cy) > 4: d.line([cx, cy, mx, my], fill=(0, 0, 0), width=1); d.ellipse([cx - 3, cy - 3, cx + 3, cy + 3], fill=(0, 0, 0))
        d.rectangle(best, fill=(255, 255, 255), outline=col, width=2); d.text((best[0] + 5, best[1] + 2), t, fill=(0, 0, 0), font=fb)
    y0 = Hd + 20; d.text((pad, y0), 'Nr.  ·  Name  ·  ID' + ('   (Farbe = Baugruppe)' if level == 'asm' else '   (Farbe = Baugruppe des Teils)'), fill=(60, 60, 60), font=fb); cw = (W - 2 * pad) / cols
    for i, k in enumerate(keys):
        r = by_id[k]; x = pad + (i // nrows) * cw; y = y0 + 30 + (i % nrows) * rowh; col = COL[k] if level == 'asm' else COL[r['owner']]
        d.rectangle([x, y + 4, x + 12, y + 16], fill=col); t = r['nr'] + '  ' + r['name_de']; d.text((x + 18, y), t, fill=(0, 0, 0), font=f1)
        if cols < 3 and x + 30 + d.textlength(t, font=f1) + d.textlength(r['id'], font=f2) < x + cw: d.text((x + 24 + d.textlength(t, font=f1), y + 2), r['id'], fill=(110, 110, 110), font=f2)
    q = 86; path = os.path.join(out, name + '.jpg')
    while True:
        im.save(path, quality=q, optimize=True)
        if os.path.getsize(path) < LIMIT or q <= 38: break
        q -= 4
    json.dump({'sheet': name, 'title': title, 'view': view, 'box_tiles': box, 'lookup': [[by_id[k]['nr'], k, by_id[k]['name_de'], by_id[k]['name_en']] for k in keys]}, open(os.path.join(out, name + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    print(name, im.size, os.path.getsize(path), len(keys), 'labels')

A = lambda *n: set('mine.s3.asm.' + x for x in n)
sheet('mine-s3-01-plan', 'Mine Stufe 40 · Übersicht Draufsicht · Baugruppen', 'plan', W=1000)
sheet('mine-s3-02-ansicht-x-z', 'Mine Stufe 40 · Übersicht Ansicht x-z · Baugruppen', 'side', W=900)
sheet('mine-s3-03-ansicht-y-z', 'Mine Stufe 40 · Übersicht Ansicht y-z · Baugruppen', 'end', W=900)
sheet('mine-s3-04-haengebank-plan', 'Hängebank: Schachtsperre, Lore, Aufschieber, Korb · Draufsicht (z 1.9 bis 2.7)', 'plan', box=(0.7, 1.4, 3.4, 2.9), level='part', only=A('bankgate', 'tub', 'ram', 'cage', 'keps', 'bank'), cut=(1.9, 2.7))
sheet('mine-s3-05-haengebank-ansicht', 'Hängebank: Schachtsperre, Lore mit Entladeklappe, Kipper · Ansicht x-z (y 1.7 bis 2.5)', 'side', box=(1.3, 1.3, 3.8, 2.9), level='part', only=A('bankgate', 'tub', 'tippler', 'hydraulics'), cut=(1.7, 2.5))
sheet('mine-s3-06-trichterschieber', 'Bunker mit Trichterschieber und Führung · Ansicht y-z (x 3.1 bis 3.6)', 'end', box=(1.2, 0.4, 2.8, 1.7), level='part', only=A('hopper'), cut=(3.1, 3.6))
sheet('mine-s3-07-trichterschieber-plan', 'Trichterschieber: Platte, Führung, Zylinder · Draufsicht (z 0.72 bis 0.82)', 'plan', box=(2.9, 1.2, 3.8, 2.4), level='part', only=A('hopper'), cut=(0.72, 0.82))
sheet('mine-s3-08-maschinenhaus', 'Maschinenhaus: Wände, Dach, Fördermaschine · Ansicht x-z (ganze Tiefe)', 'side', box=(-0.1, -0.1, 1.2, 1.8), level='part', only=A('house'), cut=(1.4, 3.3))
sheet('mine-s3-09-maschinenhaus-plan', 'Maschinenhaus und Fördermaschine · Draufsicht (z 0 bis 1.6)', 'plan', box=(-0.1, 1.3, 1.2, 3.4), level='asm', only=A('house', 'winder', 'power'), cut=(0.0, 1.6))
