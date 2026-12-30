# The looks of the mine by machine count (ALPHA 08A): 1 timber, 20 timber and steel, 40 the riveted steel of model 006, 60 guarded
# plant, 80 modern shaft plant. One model, one mechanism: mine_geometry.build() declares the machine and the steelwork of look 40;
# for every other look refit() takes away the fixed components named in DROP and puts its own in their place, fitted to the same
# points (leg lines, ring levels that carry guides and bunton, deck slot, bearing height, hopper mouth, engine foundation).
# Never touched: movable parts, swept volumes, guides, keps, ram, tippler, gate, drum, brake, gear casing with the sight glass.
# So ropes, cage, counterweight, tub and belt meet the same places in all five looks. Proof: check_motion() and structure_check.py
# with EF_MINE_LOOK=1|20|60|80. Look 40 never reaches this file: its geometry stays byte-equal.
import math
import bpy, bmesh
from mathutils import Vector
from mine_model import G

LOOKS = (1, 20, 40, 60, 80)
lin = lambda c: tuple((v / 255 / 12.92 if v <= 10 else ((v / 255 + 0.055) / 1.055) ** 2.4) for v in c)
# extra materials: sRGB, roughness, metallic, emission
KINDS = {
    'oak a': ((182, 138, 90), 0.85, 0, 0), 'oak b': ((164, 121, 76), 0.85, 0, 0), 'oak c': ((143, 103, 64), 0.88, 0, 0), 'oak d': ((196, 154, 105), 0.85, 0, 0),
    'beam a': ((132, 90, 54), 0.85, 0, 0), 'beam b': ((112, 76, 47), 0.88, 0, 0), 'beam c': ((146, 102, 63), 0.85, 0, 0),
    'log a': ((172, 126, 80), 0.85, 0, 0), 'log b': ((156, 112, 70), 0.85, 0, 0),
    'stone a': ((156, 150, 138), 0.95, 0, 0), 'stone b': ((130, 125, 115), 0.95, 0, 0), 'stone c': ((174, 166, 152), 0.95, 0, 0),
    'shingle a': ((122, 104, 86), 0.92, 0, 0), 'shingle b': ((102, 87, 72), 0.92, 0, 0), 'shingle c': ((138, 118, 96), 0.92, 0, 0),
    'brick a': ((172, 92, 68), 0.92, 0, 0), 'brick b': ((152, 78, 58), 0.92, 0, 0), 'mortar': ((170, 158, 142), 0.95, 0, 0), 'coping': ((186, 178, 162), 0.95, 0, 0),
    'iron': ((62, 66, 72), 0.6, 0.35, 0), 'strap': ((98, 114, 132), 0.55, 0.3, 0), 'rail grey': ((156, 164, 170), 0.5, 0.4, 0), 'slate tile': ((70, 80, 98), 0.7, 0, 0), 'slate dark': ((58, 67, 84), 0.7, 0, 0),
    'paint': ((150, 170, 182), 0.55, 0.1, 0), 'paint deep': ((72, 108, 138), 0.55, 0.1, 0), 'sheet a': ((176, 184, 186), 0.6, 0.1, 0), 'sheet b': ((152, 161, 165), 0.6, 0.1, 0), 'signal': ((235, 178, 30), 0.6, 0, 0), 'black': ((34, 36, 40), 0.7, 0, 0),
    'concrete new': ((178, 175, 166), 0.95, 0, 0), 'grating new': ((92, 98, 104), 0.7, 0.4, 0), 'wear plate': ((116, 120, 124), 0.4, 0.7, 0),
    'box grey': ((196, 202, 205), 0.5, 0, 0), 'panel light': ((206, 211, 211), 0.55, 0, 0), 'panel shade': ((178, 186, 188), 0.55, 0, 0), 'teal': ((38, 130, 134), 0.5, 0, 0), 'teal deep': ((26, 94, 102), 0.5, 0, 0),
    'screen': ((142, 196, 202), 0.25, 0, 0), 'window blue': ((64, 104, 126), 0.2, 0.2, 0), 'led': ((236, 246, 255), 0.3, 0, 0.75), 'flame': ((255, 186, 84), 0.3, 0, 0.7), 'beacon': ((230, 60, 40), 0.3, 0, 0.6), 'duct': ((160, 176, 180), 0.45, 0.2, 0)}

# moving parts that take the hue of the look (the game mixes it over the pictures of look 40), and the colour of lit panes and lamps at night
TONES = {1: dict(bankgate=(150, 104, 62), cradle=(92, 88, 82)), 20: dict(bankgate=(132, 128, 118), cradle=(84, 92, 100)), 80: dict(cradle=(38, 120, 126))}
LIGHT = {1: 'rgb(255,190,100)', 60: 'rgb(255,234,184)', 80: 'rgb(255,244,214)'}

# what every look takes away of look 40 (component names without the remark in brackets)
TOWER = ['headframe leg', 'leg footing', 'leg base plate', 'leg cap plate', 'leg splice plate', 'splice bolt', 'anchor bolt', 'gusset plate', 'bracing', 'backstay', 'backstay footing', 'backstay base plate', 'backstay tie', 'ring beam']
DECK = ['deck', 'deck grating', 'railing', 'railing kick plate', 'sheave bearing girder', 'floodlight', 'lamp post']
STAIR = ['stair stringer', 'stair handrail', 'stair tread', 'stair footing', 'stair landing grating', 'stair toe board', 'stair column', 'gangway grating', 'gangway column', 'gangway knee brace', 'gangway column tie']
HOUSE = ['engine foundation', 'engine house wall', 'engine house roof', 'engine house wall stud', 'engine house wall post', 'engine house wall plate', 'lamp bracket', 'engine house window', 'lamp glass']
HOPPER = ['ore hopper', 'hopper column', 'hopper support ring', 'hopper rim']
OTHER = ['collar fence', 'cable tray', 'bank railing', 'bank toe board']
DROP = TOWER + DECK + STAIR + HOUSE + HOPPER + OTHER
CORNERS = [(-1, -1), (1, -1), (-1, 1), (1, 1)]
SIDES = [((-1, -1), (1, -1), 'far right'), ((-1, -1), (-1, 1), 'far left'), ((1, -1), (1, 1), 'portal'), ((-1, 1), (1, 1), 'near')]
RINGS = [0.9, 1.75, 2.6, 3.3, 3.75]                       # they carry guide brackets, ram post and bank bunton: the same levels in every look


def fhash(i, k=0):
    v = math.sin((i + 1) * 127.1 + k * 311.7) * 43758.5453; return v - math.floor(v)


class Refit:
    def __init__(self, M):
        self.M, self.K, self.D, self.n = M, M.K, M.D, 0
        for name, (c, rough, metal, emit) in KINDS.items():
            m = bpy.data.materials.new('m_' + name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; m.use_fake_user = True
            b.inputs['Base Color'].default_value = (*lin(c), 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
            if emit: b.inputs['Emission Color'].default_value = (*lin(c), 1); b.inputs['Emission Strength'].default_value = emit
            M.MATS[name] = m
        K, D = self.K, self.D; H = D['hoist']; PL = M.PL; self.deck = K['deck']; self.tc = K['tc']; self.at = K['frame_at']; self.cy, self.cwy = K['cy'], K['cwy']
        self.hx0, self.hy0, self.hy1, self.hz = 0.1, H['house']['min'][1] - PL[1], H['house']['max'][1] - PL[1], H['house']['max'][2]
        self.X0, self.X1, self.Y0, self.Y1 = self.tc[0] - 0.75, self.tc[0] + 0.75, self.tc[1] - 0.75, self.tc[1] + 0.75; self.top = self.deck + 0.08
        M.LAMPS[:] = []

    # ---- tools
    def drop(self, names):
        M = self.M; names = set(names)
        for r in [r for r in M.OBJ if r['static'] and r['comp'].split(' (')[0] in names]: M.OBJ.remove(r); bpy.data.objects.remove(r['o'])

    def paint(self, table, default=None):
        """Other material for components that stay: by name (longest name that begins the component name), else by the material they have."""
        for r in self.M.OBJ:
            if not r['static'] or r.get('look'): continue
            name = r['comp'].split(' (')[0]; hit = max((k for k in table if name.startswith(k)), key=len, default=None); k = table[hit] if hit else (default or {}).get(r['o']['kind'])
            if k: r['o']['kind'] = k

    def tag(self, o, kind, flags=''):
        r = self.M.OBJ[-1]; r['look'] = True; r['flags'] = flags; o['kind'] = self.pick(kind); return o

    def pick(self, kind):
        """A tuple of materials stands for a natural material: the pieces take turns by a fixed hash."""
        if isinstance(kind, str): return kind
        self.n += 1; return kind[int(fhash(self.n) * len(kind)) % len(kind)]

    def box(self, a, b, comp, kind, flags=''): return self.tag(self.M.box([min(a[i], b[i]) for i in range(3)], [max(a[i], b[i]) for i in range(3)], 'back', comp), kind, flags)
    def bar(self, a, b, th, comp, kind, wid=None, flags=''): return self.tag(self.M.beam(a, b, th, 'back', comp, wid=wid), kind, flags)
    def rod(self, a, b, d, comp, kind, flags='', seg=10): return self.tag(self.M.cyl(a, b, d / 2, 'back', comp, seg=seg), kind, flags)
    def ibeam(self, a, b, d, w, comp, kind, flags=''): return self.tag(self.M.ibeam(a, b, d, w, 'back', comp), kind, flags)
    def solid(self, bottom, top, comp, kind, flags=''): return self.tag(self.M.solid(bottom, top, 'back', comp), kind, flags)
    def slope(self, poly, y0, y1, comp, kind, flags=''): return self.tag(self.M.prism_xz(poly, y0, y1, 'back', comp), kind, flags)
    def slope_y(self, poly, x0, x1, comp, kind, flags=''): return self.tag(self.M.prism_yz(poly, x0, x1, 'back', comp), kind, flags)
    def plate(self, p, q, r, comp, kind, th=0.03): return self.tag(self.M.plate3(p, q, r, 'back', comp, th), kind)
    def lamp(self, name, at, r=0.5, a=0.6, c=(255, 214, 140)): self.M.LAMPS.append(dict(name=name, at=list(at), r=r, a=a, c=list(c)))

    def stone(self, x, y, rx, ry, h, comp='field stones', kind=('stone a', 'stone b', 'stone c'), z=0.0):
        """One field stone: a ball of 42 corners, pushed in and out by a fixed hash, flat at the ground."""
        self.n += 1; s = self.n; bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1)
        for i, v in enumerate(bm.verts): f = 0.82 + 0.3 * fhash(s, i); v.co = Vector((v.co.x * f * ry, v.co.y * f * rx, max(0.0, v.co.z * f + 0.55) * h / 1.5))
        bmesh.ops.convex_hull(bm, input=bm.verts[:], use_existing_faces=False); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        o = self.M._mesh(comp, bm); o.location = G(x, y, z); return self.tag(self.M.add(o, 'back', comp), kind, 'snow')

    # ---- foundations: feet = places of the four legs and the two backstays
    def feet(self):
        out = [tuple(self.at(*s, 0)[:2]) + (0.21,) for s in CORNERS]; return out + [(0.99, self.tc[1] + s * 0.55, 0.17) for s in (-1, 1)]

    def field_stones(self, x, y, r, h=0.13):
        self.stone(x, y, r * 0.92, r * 0.92, h * 1.15)
        for k in range(6): a = k * math.pi / 3 + 0.5 * fhash(int(x * 90), k); self.stone(x + math.cos(a) * r * 0.82, y + math.sin(a) * r * 0.82, r * (0.34 + 0.16 * fhash(k, 3)), r * (0.34 + 0.16 * fhash(k, 4)), h * (0.7 + 0.5 * fhash(k, 5)))

    def pier(self, x, y, r, h, courses, kind, cap, comp='masonry pier'):
        """Masonry: a core with bricks on the two faces that are seen, joints staggered from course to course, a coping stone on top."""
        c = h / courses; w = 2 * r / 3; self.box((x - r + 0.012, y - r + 0.012, 0), (x + r - 0.012, y + r - 0.012, h), comp, 'mortar')
        for i in range(courses):
            for ax in (0, 1):
                for k in range(-1, 3):
                    u0, u1 = max(-r, -r + (k + 0.5 * (i % 2)) * w), min(r, -r + (k + 1 + 0.5 * (i % 2)) * w)
                    if u1 - u0 < 0.02: continue
                    p, q = [x + u0 + 0.005, y + u0 + 0.005], [x + u1 - 0.005, y + u1 - 0.005]; p[ax] = (x, y)[ax] + r - 0.03; q[ax] = (x, y)[ax] + r - (0.0 if ax else 0.001)
                    self.box((p[0], p[1], i * c + 0.004), (q[0], q[1], (i + 1) * c - 0.004), comp, kind)
        self.box((x - r - 0.015, y - r - 0.015, h), (x + r + 0.015, y + r + 0.015, h + 0.04), comp + ' coping', cap, 'snow')

    # ---- headframe
    def legs(self, th, kind, z0, round_=False, near=None, slim=None, comp='headframe leg'):
        for s in CORNERS:
            t = near if near and s == (1, 1) else (slim or th) if s == (1, -1) else th; a, b = self.at(*s, z0), self.at(*s, self.deck - 0.01)
            if round_: self.rod(a, b, t, comp, kind, seg=12)
            else: self.bar(a, b, t, comp, kind)
        for s in (-1, 1):
            a, b = (0.99, self.tc[1] + s * 0.55, z0 - 0.06), (self.tc[0] - 0.45, self.tc[1] + s * 0.42, self.deck)
            if round_: self.rod(a, b, th * 0.86, comp.replace('leg', 'backstay'), kind, seg=12)
            else: self.bar(a, b, th * 0.86, comp.replace('leg', 'backstay'), kind)
        y = lambda s, f: self.tc[1] + s * (0.55 - 0.13 * f); f = 0.45
        self.bar((0.99 + 0.46 * f, y(-1, f), f * self.deck), (0.99 + 0.46 * f, y(1, f), f * self.deck), th * 0.5, 'backstay tie', kind)

    def rings(self, th, kind, over=0.0, near=None, comp='ring beam', skip=()):
        """Horizontal frames at the levels that carry something; over: timber heads that stand out beyond the leg."""
        for a, b, face in SIDES:
            for zl in RINGS:
                if face == 'portal' and zl in (1.75, 2.6): continue             # tub track; the portal beam stays
                if (face, zl) in skip: continue
                p, q = Vector(self.at(*a, zl)), Vector(self.at(*b, zl)); d = (q - p).normalized() * over; t = near or th
                if face == 'portal' and zl == 0.9:                              # interrupted at the cylinder stand
                    self.bar(tuple(p - d), (p.x, self.cy - 0.13, zl), 0.06, comp, kind); self.bar((q.x, self.cy + 0.13, zl), tuple(q + d), 0.06, comp, kind); continue
                self.bar(tuple(p - d), tuple(q + d), th if face.startswith('far') else t, comp, kind)

    def panel_bars(self, face, i, th, kind, pattern, comp='bracing', rnd=False):
        """Bracing of one panel between ring level i and i + 1: '/', '\\', 'x' or 'k' (two bars to the middle of the upper beam)."""
        a, b = next((s[0], s[1]) for s in SIDES if s[2] == face); z0, z1 = RINGS[i], RINGS[i + 1]; f = self.rod if rnd else self.bar
        if pattern in '/x': f(self.at(*a, z0), self.at(*b, z1), th, comp, kind)
        if pattern in '\\x': f(self.at(*b, z0), self.at(*a, z1), th, comp, kind)
        if pattern == 'k':
            m = (Vector(self.at(*a, z1)) + Vector(self.at(*b, z1))) / 2
            f(self.at(*a, z0), tuple(m), th, comp, kind); f(self.at(*b, z0), tuple(m), th, comp, kind)

    def gussets(self, size, kind, levels, faces, th=0.03):
        for a, b, face in SIDES:
            if face not in faces: continue
            for zl in levels:
                for p, q in ((a, b), (b, a)):
                    c = Vector(self.at(*p, zl)); u = (Vector(self.at(*q, zl)) - c).normalized() * size
                    for dz in (1, -1): self.plate(tuple(c), tuple(c + u), tuple(Vector(self.at(*p, min(self.deck - 0.01, max(0.2, zl + dz * size))))), 'gusset plate', kind, th)

    def straps(self, levels, r, h, kind, bolts=None, near=None):
        """Bands round the legs: square collars on the round logs; with near (half width on the thinner near leg) sleeves that lean and turn with
        a square leg, because a level box would let the corners of the leaning leg stick out of it."""
        f = math.sqrt(0.5)                                      # square legs turn one flat side towards the yard, direction (1, 1)
        for s in CORNERS:
            for zl in levels:
                x, y, _ = self.at(*s, zl)
                if near is None: k = r if s != (1, 1) else r - 0.01; self.box((x - k, y - k, zl - h / 2), (x + k, y + k, zl + h / 2), 'steel strap', kind); continue
                k = near if s == (1, 1) else r; self.bar(self.at(*s, zl - h / 2), self.at(*s, zl + h / 2), 2 * k, 'steel strap', kind)
                for q in (-0.5, 0.5) if bolts else (): px, py = x + f * k * (1 + q), y + f * k * (1 - q); self.rod((px - 0.01, py - 0.01, zl), (px + 0.013, py + 0.013, zl), 0.032, 'strap bolt', bolts, 'gloss', 8)

    # ---- sheave deck: a floor round the rope slot, edge beams, railing with one gap for the way up
    def deck_floor(self, style, kind, edge, depth=0.1):
        X0, X1, Y0, Y1, d, sx1 = self.X0, self.X1, self.Y0, self.Y1, self.deck, self.K['slot'][2] + 0.06; ya, yb = self.K['slot'][1] - 0.06, self.K['slot'][3] + 0.06
        for a, b in (((X0, Y0), (X1, Y0)), ((X0, Y1), (X1, Y1)), ((X0, Y0), (X0, Y1)), ((X1, Y0), (X1, Y1))):
            w = 0.035; v = w if a[1] == b[1] else -w - 0.0005; self.box((min(a[0], b[0]) - w, min(a[1], b[1]) - v, d - depth + 0.08), (max(a[0], b[0]) + w, max(a[1], b[1]) + v, d + 0.03 if style == 'boards' else d + 0.075), 'deck edge beam', edge)
        areas = [(X0, X1, Y0, ya), (X0, X1, yb, Y1), (sx1, X1, ya, yb), (X0, X0 + 0.16, ya, yb)]
        for x0, x1, y0, y1 in areas:
            if style == 'boards':
                n = max(1, int(round((y1 - y0) / 0.105))); w = (y1 - y0) / n
                for k in range(n): o = 0.03 * (fhash(k, int(y0 * 50)) - 0.3); self.box((x0 - o if x0 == X0 else x0, y0 + k * w + 0.005, d + 0.03), (x1 + o if x1 == X1 else x1, y0 + (k + 1) * w - 0.005, d + 0.08), 'deck boards', kind, 'snow')
            else:
                self.box((x0, y0, d), (x1, y1, d + 0.06), 'deck plate', kind, 'snow')
                if style == 'grating':
                    n = int((x1 - x0) / 0.055)
                    for k in range(1, n): x = x0 + (x1 - x0) * k / n; self.box((x - 0.008, y0 + 0.03, d + 0.06), (x + 0.008, y1 - 0.03, d + 0.08), 'deck grating bars', edge)
                    self.box((x0, (y0 + y1) / 2 - 0.012, d + 0.06), (x1, (y0 + y1) / 2 + 0.012, d + 0.08), 'deck grating bars', edge)
                else: self.box((x0 + 0.02, y0 + 0.02, d + 0.06), (x1 - 0.02, y1 - 0.02, d + 0.08), 'deck plate', kind, 'snow')
        self.box((X0 + 0.16, ya - 0.02, d), (sx1, ya + 0.02, d + 0.08), 'deck slot frame', edge); self.box((X0 + 0.16, yb - 0.02, d), (sx1, yb + 0.02, d + 0.08), 'deck slot frame', edge)

    def rail(self, a, b, style, z, kinds, h=0.55, comp='railing', thick=0.05):
        """Railing from a to b on a floor at height z. styles: wood, pipe, guard (pipe with toe board), mesh (posts, bars, broad hand rail), glass."""
        L = math.dist(a, b); n = max(1, int(round(L / (0.62 if style == 'glass' else 0.5)))); at = lambda f, dz: (a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, z + dz); lo, hi = (min(a[0], b[0]), min(a[1], b[1])), (max(a[0], b[0]), max(a[1], b[1]))
        post, bar = kinds[0], kinds[-1]; e = 0.0 if a[1] == b[1] else 0.0012; slab = lambda w, z0, z1, name, kind: self.box((lo[0] - w + e, lo[1] - w + e, z + z0 + e), (hi[0] + w - e, hi[1] + w - e, z + z1 - e), name, kind)
        if style == 'wood':
            for k in range(n + 1): p = at(k / n, 0); self.bar(p, (p[0], p[1], z + h + 0.03), thick, comp + ' post', post)
            self.bar(at(0, h), at(1, h), thick * 0.9, comp, bar); self.bar(at(0, h * 0.5), at(1, h * 0.5), thick * 0.7, comp, bar)
        elif style in ('pipe', 'guard'):
            for k in range(n + 1): self.rod(at(k / n, 0), at(k / n, h), 0.036, comp + ' post', post)
            for q in (0.5, 1.0): self.rod(at(0, h * q), at(1, h * q), 0.036, comp, bar)
            if style == 'guard': slab(0.01, 0, 0.09, comp + ' toe board', bar)
        elif style == 'mesh':
            for k in range(n + 1): self.bar(at(k / n, 0), at(k / n, h), 0.04, comp + ' post', post)
            m = max(2, int(L / 0.055)); slab(0.022, h - 0.02, h + 0.02, comp, bar); slab(0.01, 0.0, 0.1, comp + ' toe board', bar); slab(0.009, 0.1, 0.12, comp, post); slab(0.009, h - 0.1, h - 0.08, comp, post)
            for k in range(1, m): self.bar(at(k / m, 0.1), at(k / m, h - 0.09), 0.012, comp + ' mesh', post)
        else:
            for k in range(n + 1): self.bar(at(k / n, 0), at(k / n, h), 0.036, comp + ' post', post)
            slab(0.022, h - 0.02, h + 0.02, comp, bar); slab(0.01, 0.0, 0.07, comp + ' toe board', post); slab(0.007, 0.09, h - 0.05, comp + ' pane', 'screen')

    def deck_rails(self, style, kinds, gap, h=0.55):
        """gap = (x0, x1): where the way up arrives on the far right edge. The far left edge stays open where the two sheaves overhang it."""
        X0, X1, Y0, Y1, z = self.X0, self.X1, self.Y0, self.Y1, self.top
        if gap[0] - X0 > 0.1: self.rail((X0, Y0), (gap[0], Y0), style, z, kinds, h)
        if X1 - gap[1] > 0.1: self.rail((gap[1], Y0), (X1, Y0), style, z, kinds, h)
        self.rail((X0, Y0), (X0, self.cy - 0.22), style, z, kinds, h); self.rail((X0, self.cwy + 0.22), (X0, Y1), style, z, kinds, h); self.rail((X1, Y0), (X1, Y1), style, z, kinds, h); self.rail((X0, Y1), (X1, Y1), style, z, kinds, h)

    def bearing_frames(self, style, kind, foot=None):
        """The two girders under the sheave axle: the bearing blocks of the machine stay where they are, only what carries them differs."""
        GZ = self.K['axle'] - 0.075; sx = self.K['sx']
        for yy in (self.cy - 0.16, self.cwy + 0.16):
            a, b = self.X0 + 0.02, self.X1 - 0.25
            if style == 'timber':
                self.bar((a, yy, GZ - 0.045), (b, yy, GZ - 0.045), 0.075, 'sheave girder', kind, 0.09)
                for xx in (a + 0.06, b - 0.06): self.bar((xx, yy, self.top - 0.02), (xx, yy, GZ - 0.05), 0.075, 'sheave girder post', kind)
                self.bar((sx - 0.25, yy, self.top - 0.02), (sx - 0.12, yy, GZ - 0.07), 0.05, 'sheave girder strut', kind); self.bar((sx + 0.5, yy, self.top - 0.02), (sx + 0.14, yy, GZ - 0.07), 0.05, 'sheave girder strut', kind)
            elif style == 'steel':
                self.ibeam((a, yy, GZ - 0.045), (b, yy, GZ - 0.045), 0.09, 0.075, 'sheave girder', kind)
                for xx in (a + 0.05, sx - 0.02, b - 0.04): self.bar((xx, yy, self.top - 0.02), (xx, yy, GZ - 0.08), 0.06, 'sheave girder post', kind)
            else:                                              # box: one plate girder with a broad foot under the bearing
                self.bar((a, yy, GZ - 0.05), (b, yy, GZ - 0.05), 0.08, 'sheave girder', kind, 0.1)
                self.slope([(sx - 0.26, self.top - 0.01), (sx + 0.26, self.top - 0.01), (sx + 0.13, GZ - 0.09), (sx - 0.13, GZ - 0.09)], yy - 0.03, yy + 0.03, 'sheave girder foot', foot or kind)
                self.bar((b - 0.05, yy, self.top - 0.02), (b - 0.05, yy, GZ - 0.09), 0.07, 'sheave girder post', kind)

    # ---- the way up
    def ladder(self):
        """Look 1: a plain ladder in two parts with a rest between them, on the far right side of the headframe."""
        w = 0.15; xm = 2.42; y0, ym, y1, zm = 0.62, 1.06, 1.53, 1.95; K_ = ('oak a', 'oak d')
        def part(ya, za, yb, zb, x, n):
            for u in (-1, 1): self.bar((x + u * w, ya, za), (x + u * w, yb, zb), 0.05, 'ladder stile', 'oak b')
            for k in range(n): f = (k + 0.6) / n; self.rod((x - w, ya + (yb - ya) * f, za + (zb - za) * f), (x + w, ya + (yb - ya) * f, za + (zb - za) * f), 0.036, 'ladder rung', K_)
        part(y0, 0.0, ym, zm + 0.42, xm + 0.36, 13); part(ym + 0.03, zm, y1, self.top + 0.5, xm, 13)
        for k in range(4): self.box((xm - 0.24, ym - 0.32 + k * 0.105, zm - 0.04), (xm + 0.6, ym - 0.225 + k * 0.105, zm), 'ladder rest boards', ('oak a', 'oak b', 'oak d'), 'snow')
        for xx in (xm - 0.2, xm + 0.56):
            self.rod((xx, ym - 0.24, 0.02), (xx, ym - 0.24, zm - 0.04), 0.075, 'ladder rest post', 'beam c', seg=10); self.bar((xx, ym - 0.32, zm - 0.07), (xx, 1.62, zm - 0.07), 0.06, 'ladder rest beam', 'beam a'); self.stone(xx, ym - 0.24, 0.1, 0.1, 0.07)
        self.rail((xm - 0.22, ym - 0.3), (xm + 0.58, ym - 0.3), 'wood', zm, ('beam c', 'oak a'), 0.45, 'ladder rest railing'); self.rail((xm + 0.58, ym - 0.3), (xm + 0.58, ym + 0.06), 'wood', zm, ('beam c', 'oak a'), 0.45, 'ladder rest railing')
        return (xm - 0.2, self.X1)

    SY = (0.28, 0.56, 0.66, 0.94)
    def stairs(self, string, tread, nose, rstyle, rkinds, column, th=0.05, foot='concrete'):
        """Looks 20 to 80: the two flights, landing and gangway of look 40, with their own strings, treads, edges, railings and columns."""
        SY = self.SY; d = self.deck; GX0, GX1 = self.X0, self.X0 + 0.3; ZM = d / 2; SX0 = GX1; SX1 = SX0 + ZM / 1.385; LX1 = SX1 + 0.32; self.LX1, self.SX1, self.ZM = LX1, SX1, ZM
        def flight(xa, za, xb, zb, y0, y1, n=9):
            for yy in (y0, y1):
                self.bar((xa, yy, za), (xb, yy, zb), 0.035, 'stair string', string, th); hx = lambda f, h: (xa + (xb - xa) * f, yy, za + (zb - za) * f + h)
                if rstyle in ('mesh', 'glass'):
                    self.bar(hx(0, 0.5), hx(1, 0.5), 0.035, 'stair handrail', rkinds[-1]); self.bar(hx(0, 0.1), hx(1, 0.1), 0.02, 'stair handrail', rkinds[0]); [self.bar(hx(j / 22, 0.1), hx(j / 22, 0.49), 0.013, 'stair baluster', rkinds[0]) for j in range(1, 22)]
                else:
                    for h, t in ((0.5, 0.034), (0.27, 0.026)): (self.bar if rstyle == 'wood' else self.rod)(hx(0, h), hx(1, h), t, 'stair handrail', rkinds[-1])
                for f in (0.0, 0.33, 0.67, 1.0): (self.bar if rstyle == 'wood' else self.rod)(hx(f, 0), hx(f, 0.5), 0.034, 'stair rail post', rkinds[0])
            for k in range(n):
                f = (k + 0.5) / n; x, z = xa + (xb - xa) * f, za + (zb - za) * f; self.box((x - 0.07, y0 + 0.02, z - 0.015), (x + 0.07, y1 - 0.02, z + 0.012), 'stair tread', tread, 'snow')
                if nose: s = 1 if xb < xa else -1; self.box((x + s * 0.05, y0 + 0.02, z - 0.02), (x + s * 0.078, y1 - 0.02, z + 0.017), 'stair tread edge', nose)
        flight(SX0, 0.0, SX1, ZM, SY[0], SY[1]); flight(SX1, ZM, SX0, d, SY[2], SY[3])
        def floor(x0, x1, y0, y1, z, comp):
            if tread and isinstance(tread, tuple):
                n = int(round((y1 - y0) / 0.11)); w = (y1 - y0) / n
                for k in range(n): self.box((x0, y0 + k * w + 0.004, z - 0.045), (x1, y0 + (k + 1) * w - 0.004, z), comp, tread, 'snow')
                self.box((x0 + 0.02, y0 + 0.02, z - 0.1), (x0 + 0.08, y1 - 0.02, z - 0.045), comp + ' joist', string); self.box((x1 - 0.08, y0 + 0.02, z - 0.1), (x1 - 0.02, y1 - 0.02, z - 0.045), comp + ' joist', string)
            else: self.box((x0, y0, z - 0.05), (x1, y1, z), comp, tread, 'snow'); self.box((x0 - 0.012, y0 - 0.012, z - 0.11), (x1 + 0.012, y1 + 0.012, z - 0.05), comp + ' frame', string)
        floor(SX1, LX1, SY[0], SY[3], ZM, 'stair landing'); floor(GX0, GX1, SY[2], self.Y0, d, 'gangway floor')
        R = lambda a, b, z: self.rail(a, b, rstyle, z, rkinds, 0.5, 'stair railing')
        R((SX1, SY[0]), (LX1, SY[0]), ZM); self.landing_open or R((LX1, SY[0]), (LX1, SY[3]), ZM); R((LX1, SY[3]), (SX1 + 0.02, SY[3]), ZM); R((GX0, SY[2]), (GX0, self.Y0), d); R((GX1, SY[3]), (GX1, self.Y0), d); R((GX0, SY[2]), (GX1 - 0.02, SY[2]), d)
        zb = 0.05
        self.box((SX0 - 0.25, SY[0] - 0.04, 0), (SX0 + 0.02, SY[1] + 0.04, zb), 'stair footing', foot, 'snow')
        legs = [(SX1 + 0.06, SY[0] + 0.05), (LX1 - 0.05, SY[0] + 0.05), (SX1 + 0.06, SY[3] - 0.05), (LX1 - 0.05, SY[3] - 0.05)]
        for q in legs: self.bar((q[0], q[1], zb), (q[0], q[1], ZM - 0.05), column[1], 'stair column', column[0]); self.box((q[0] - 0.09, q[1] - 0.09, 0), (q[0] + 0.09, q[1] + 0.09, zb + 0.02), 'stair footing', foot, 'snow')
        for p, q in ((legs[2], legs[3]), (legs[1], legs[3])):      # the two sides towards the camera are braced
            for z0, z1 in ((0.2, 1.0), (1.0, ZM - 0.12)): self.bar((p[0], p[1], z0), (q[0], q[1], z1), 0.035, 'stair column brace', column[2]); self.bar((q[0], q[1], z0), (p[0], p[1], z1), 0.035, 'stair column brace', column[2])
        for xx in (GX0 + 0.04, GX1 - 0.04):
            self.bar((xx, 1.25, zb), (xx, 1.25, d - 0.05), column[1], 'gangway column', column[0]); self.box((xx - 0.09, 1.16, 0), (xx + 0.09, 1.34, zb + 0.02), 'stair footing', foot, 'snow'); self.bar((xx, 1.25, d - 0.55), (xx, SY[2] + 0.04, d - 0.07), 0.05, 'gangway knee brace', column[2])
        self.bar((GX0 + 0.04, 1.25, 1.9), (GX1 - 0.04, 1.25, 1.9), 0.06, 'gangway column tie', column[2])
        return (GX0, GX1)
    landing_open = False

    # ---- hopper: the inner faces are those of the machine (the ore lies on them); outside, columns and rim differ
    def hopper(self, wall, strips, column, ring, rim, foot, t=0.04, near_strips=None):
        HM = self.D['hopM']; hc, (h0, h1, z0, z1) = self.K['hc'], (HM['h0'], HM['h1'], HM['z0'], HM['z1']); self.hc, self.h1, self.z1 = hc, h1, z1; zb = z0 + 0.004; mouth = 0.105
        half = lambda z: h0 + (h1 - h0) * (z - z0) / (z1 - z0); q = lambda w, z: [(hc[0] - w, hc[1] - w, z), (hc[0] + w, hc[1] - w, z), (hc[0] + w, hc[1] + w, z), (hc[0] - w, hc[1] + w, z)]
        self.hq, self.half = q, half
        for i in range(4):                                     # walls -y, +x, +y, -x; the +x wall ends higher: the lump leaves under it
            j = (i + 1) % 4; za = zb + (mouth if i == 1 else 0)
            for k in range(strips):
                a, b = za + (z1 - za) * k / strips, za + (z1 - za) * (k + 1) / strips - (0.004 if strips > 1 and k < strips - 1 else 0); o = t - (0.008 * (k % 2) if strips > 1 else 0)
                lo_, hi_, lo2, hi2 = q(half(a), a), q(half(b), b), q(half(a) + o, a), q(half(b) + o, b); self.solid([lo_[i], lo_[j], lo2[j], lo2[i]], [hi_[i], hi_[j], hi2[j], hi2[i]], 'ore hopper', wall)
        RZ = 1.25; self.rw = rw = half(RZ + 0.03) + 0.04 + 0.032; C4 = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; self.rz = RZ
        for s in C4:
            x, y = hc[0] + s[0] * rw, hc[1] + s[1] * rw; self.bar((x, y, 0.03), (x, y, RZ + 0.03), column[1], 'hopper column', column[0])
            if foot[0] == 'stones': self.stone(x, y, 0.13, 0.13, 0.1); self.stone(x + 0.1, y + 0.05, 0.06, 0.05, 0.05)
            else: self.box((x - 0.09, y - 0.09, 0), (x + 0.09, y + 0.09, foot[1]), 'hopper footing', foot[0], 'snow')
        for a, b in zip(C4, C4[1:] + C4[:1]): self.bar((hc[0] + a[0] * rw, hc[1] + a[1] * rw, RZ), (hc[0] + b[0] * rw, hc[1] + b[1] * rw, RZ), ring[1], 'hopper support ring', ring[0])
        r = q(h1 + 0.05, z1 - 0.02)
        for i in range(4): self.bar(r[i], r[(i + 1) % 4], rim[1] if i < 3 else 0.028, 'hopper rim', rim[0])              # the tipping cylinder swings close by the fourth side

    def hopper_bands(self, levels, kind, t=0.052, h=0.035):
        for z in levels:
            a, b = self.hq(self.half(z) + t, z), self.hq(self.half(z + h) + t, z + h)
            for i in range(4):
                j = (i + 1) % 4; ia, ib = self.hq(self.half(z) + 0.02, z), self.hq(self.half(z + h) + 0.02, z + h)
                if i == 1 and z < 0.95: continue
                self.solid([ia[i], ia[j], a[j], a[i]], [ib[i], ib[j], b[j], b[i]], 'hopper band', kind)

    def hopper_ribs(self, n, kind, t=0.075, w=0.03):
        """Upright ribs on the two walls towards the camera and at the corners."""
        hc = self.hc; z0, z1 = 0.95, self.z1 - 0.03
        for i in range(n):
            f = -1 + 2 * (i + 0.5) / n
            for ax in (0, 1):
                p = []
                for z in (z0, z1): h = self.half(z); p.append((h, z))
                def P(u, h, z, o): v = [hc[0] + u, hc[1] + u]; v[ax] = hc[ax] + h + o; v[1 - ax] = hc[1 - ax] + u; return (v[0], v[1], z)
                bot = [P(f * p[0][0] - w / 2, p[0][0], z0, 0.03), P(f * p[0][0] + w / 2, p[0][0], z0, 0.03), P(f * p[0][0] + w / 2, p[0][0], z0, t), P(f * p[0][0] - w / 2, p[0][0], z0, t)]
                top = [P(f * p[1][0] - w / 2, p[1][0], z1, 0.03), P(f * p[1][0] + w / 2, p[1][0], z1, 0.03), P(f * p[1][0] + w / 2, p[1][0], z1, t), P(f * p[1][0] - w / 2, p[1][0], z1, t)]
                self.solid(bot, top, 'hopper rib', kind)

    def wear_plates(self, kind, bolt):
        """Bolted plates on the outside of the feed side, where the lumps strike: rows of plates over the two far walls, seen inside the mouth."""
        hc = self.hc; h = self.half
        for ax in (0, 1):
            for r, (za, zb) in enumerate(((1.24, 1.355), (1.37, 1.485))):
                n = 4
                for k in range(n):
                    f0, f1 = -0.92 + 1.84 * k / n + 0.01, -0.92 + 1.84 * (k + 1) / n - 0.01
                    def P(f, z, o): v = [0, 0]; v[ax] = hc[ax] - h(z) + o; v[1 - ax] = hc[1 - ax] + f * h(z); return (v[0], v[1], z)
                    self.solid([P(f0, za, -0.002), P(f1, za, -0.002), P(f1, za, 0.0035), P(f0, za, 0.0035)], [P(f0, zb, -0.002), P(f1, zb, -0.002), P(f1, zb, 0.0035), P(f0, zb, 0.0035)], 'hopper wear plate', kind)

    # ---- bank railings with the lamp over the tippler
    def bank_rails(self, style, kinds, lamp):
        BK = self.D['tip']['bank']; PL = self.M.PL; x0, x1 = BK['min'][0] - PL[0] + 0.02, BK['max'][0] - PL[0] - 0.02; FT = BK['max'][2]; bank = self.K['bank']; HGX, HGY = self.K['bg_hinge'][:2]
        for s in (-1, 1): self.rail((x0, self.cy + s * 0.4), (x1, self.cy + s * 0.4), style, FT, kinds, 0.51, 'bank railing', 0.034)
        for h in (0.25, 0.5): self.rod((HGX, self.cy - 0.4, bank + h), (HGX, HGY - 0.026, bank + h), 0.028, 'bank railing', kinds[-1])
        lx, ly = x1, self.cy - 0.4; self.rod((lx, ly, bank + 0.45), (lx, ly, bank + 0.95), 0.034, 'lamp post', kinds[0]); self.bar((lx, ly, bank + 0.93), (lx + 0.16, ly + 0.1, bank + 0.93), 0.025, 'lamp arm', kinds[0])
        self.lantern((lx + 0.16, ly + 0.1, bank + 0.92), lamp, 'tippler')

    def lantern(self, p, lamp, name):
        """lamp: 'oil' (small lantern under a cap), 'bulb' (glass globe under an enamel shade), 'flood' (box with a bright face), 'led' (flat bar)."""
        x, y, z = p
        if lamp == 'oil':
            self.box((x - 0.035, y - 0.035, z - 0.1), (x + 0.035, y + 0.035, z - 0.02), 'lantern glass (%s)' % name, 'flame', 'light'); self.box((x - 0.048, y - 0.048, z - 0.022), (x + 0.048, y + 0.048, z), 'lantern cap', 'iron'); self.box((x - 0.045, y - 0.045, z - 0.115), (x + 0.045, y + 0.045, z - 0.1), 'lantern base', 'iron'); self.lamp(name + ' lamp', (x, y, z - 0.06), 0.34, 0.5, (255, 180, 92))
        elif lamp == 'bulb':
            self.tag(self.M.lathe((x, y, z - 0.07), 'z', [(0.012, 0.07), (0.075, 0.0), (0.06, 0.0), (0.004, 0.06)], 'back', 'lamp shade', seg=16), 'strap'); self.rod((x, y, z - 0.16), (x, y, z - 0.05), 0.075, 'lamp bulb (%s)' % name, 'glass', 'light'); self.lamp(name + ' lamp', (x, y, z - 0.11), 0.5, 0.6)
        elif lamp == 'flood':
            self.box((x - 0.09, y - 0.09, z - 0.08), (x + 0.09, y + 0.09, z), 'floodlight housing', 'black'); self.box((x - 0.075, y - 0.075, z - 0.1), (x + 0.075, y + 0.075, z - 0.08), 'floodlight glass (%s)' % name, 'led', 'light'); self.box((x + 0.09, y - 0.07, z - 0.075), (x + 0.1, y + 0.07, z - 0.01), 'floodlight glass (%s)' % name, 'led', 'light'); self.box((x - 0.07, y + 0.09, z - 0.075), (x + 0.07, y + 0.1, z - 0.01), 'floodlight glass (%s)' % name, 'led', 'light'); self.lamp(name + ' floodlight', (x, y, z - 0.08), 0.62, 0.66, (255, 236, 196))
        else:
            self.box((x - 0.07, y - 0.07, z - 0.03), (x + 0.07, y + 0.07, z), 'LED housing', 'box grey'); self.box((x - 0.06, y - 0.06, z - 0.045), (x + 0.06, y + 0.06, z - 0.03), 'LED field (%s)' % name, 'led', 'light'); self.box((x - 0.06, y + 0.07, z - 0.026), (x + 0.06, y + 0.076, z - 0.004), 'LED field (%s)' % name, 'led', 'light'); self.box((x + 0.07, y - 0.06, z - 0.026), (x + 0.076, y + 0.06, z - 0.004), 'LED field (%s)' % name, 'led', 'light'); self.lamp(name + ' LED', (x, y, z - 0.03), 0.6, 0.62, (222, 238, 255))

    def deck_lamps(self, lamp, kind, h=0.75):
        for i, (x, y) in enumerate(((self.X1, self.Y1), (self.X1, self.Y0))): self.rod((x, y, self.top - 0.01), (x, y, self.top + h), 0.04, 'lamp post', kind); self.lantern((x, y, self.top + h + (0.025 if lamp == 'led' else 0.06)), lamp, 'deck %d' % (i + 1)) if lamp != 'oil' else (self.bar((x, y, self.top + h - 0.02), (x + 0.12, y, self.top + h - 0.02), 0.025, 'lamp arm', 'iron'), self.lantern((x + 0.12, y, self.top + h - 0.02), lamp, 'deck %d' % (i + 1)))

    def fence(self, style, kinds):
        """Fence on the two far sides of the shaft collar."""
        AP = self.K['aperture']; X, Y0, Y1 = AP[0] - 0.16, AP[1] - 0.16, AP[3] + 0.1
        self.rail((X, Y0), (AP[2] + 0.1, Y0), style, 0.0, kinds, 0.5, 'collar fence'); self.rail((X, Y0), (X, Y1), style, 0.0, kinds, 0.5, 'collar fence')

    def tray(self, th, wid, kind):
        """Cable line from the switch cabinet along the far backstay to the deck."""
        y0, tc, d = self.hy0, self.tc, self.deck; p = [(0.24, y0 + 0.1, 0.98), (0.24, y0 + 0.1, 1.24), (1.02, tc[1] - 0.62, 1.24), (tc[0] - 0.45, tc[1] - 0.49, d + 0.036)]
        for a, b in zip(p, p[1:]): self.bar(a, b, th, 'cable tray', kind, wid)


# ---------------------------------------------------------------------------------------------------- look 1: timber on field stones
def timber(R):
    OAK, BEAM = ('oak a', 'oak b', 'oak c', 'oak d'), ('beam a', 'beam b', 'beam c')
    for x, y, r in R.feet(): R.field_stones(x, y, r)
    R.legs(0.185, ('log a', 'log b'), 0.09, True, 0.155); R.rings(0.095, ('log b', 'beam c'), 0.13, 0.066)
    for i, pat in enumerate('/\\/\\'): R.panel_bars('far right', i, 0.075, 'oak c', pat, rnd=True); R.panel_bars('far left', i, 0.075, 'oak c', pat if i != 1 else 'k', rnd=True)
    R.panel_bars('near', 0, 0.06, 'oak b', '/', rnd=True); R.panel_bars('near', 3, 0.05, 'oak b', '\\', rnd=True)
    R.straps((0.32, 2.05), 0.1, 0.05, 'iron')
    R.deck_floor('boards', OAK, 'beam b', 0.13); R.deck_rails('wood', ('beam c', 'oak a'), R.ladder()); R.bearing_frames('timber', 'beam a'); R.deck_lamps('oil', 'beam c', 0.72)
    R.fence('wood', ('beam c', 'oak a')); R.bank_rails('wood', ('beam c', 'oak a'), 'oil')
    # engine house: planks on posts, a roof of split shingles, a small shutter window
    hx, y0, y1, hz = R.hx0, R.hy0, R.hy1, R.hz
    R.box((hx, y0, 0), (0.92, y1, 0.1), 'engine floor of planks on stones', 'beam b')
    for k in range(16): w = (y1 - y0) / 16; R.box((hx + 0.004, y0 + k * w + 0.004, 0.1), (0.92, y0 + (k + 1) * w - 0.004, 0.105), 'engine floor boards', OAK, 'snow')
    for k in range(7): R.stone(0.94, y0 + 0.1 + k * 0.26, 0.09, 0.13, 0.1);
    for k in range(4): R.stone(0.2 + k * 0.2, y1 + 0.02, 0.12, 0.07, 0.1)
    n = 17; w = (y1 - y0) / n
    for k in range(n):
        ya, yb = y0 + k * w, y0 + (k + 1) * w; top = hz + 0.02 * (fhash(k, 7) - 0.4); win = 2.7 < (ya + yb) / 2 < 3.0
        for za, zb in (((0.1, 0.7), (1.02, top)) if win else ((0.1, top),)): R.box((hx + 0.012 * (k % 2), ya + 0.003, za), (hx + 0.06, yb - 0.003, zb), 'engine house planks', OAK)
    R.box((hx + 0.005, 2.7, 0.7), (hx + 0.045, 3.0, 1.02), 'engine house window', 'flame', 'light'); R.lamp('engine house window', (0.163, 2.85, 0.86), 0.6, 0.2, (255, 186, 100))
    for a, b in (((2.68, 0.68), (3.02, 0.72)), ((2.68, 1.0), (3.02, 1.04)), ((2.835, 0.7), (2.865, 1.02))): R.box((hx + 0.04, a[0], a[1]), (hx + 0.075, b[0], b[1]), 'window frame', 'beam b')
    for k in range(7): R.box((hx + 0.06 + k * 0.108, y0 + 0.004 * (k % 2), 0.1), (hx + 0.162 + k * 0.108, y0 + 0.03, hz - 0.04 * k), 'engine house planks', OAK)
    for yy in (y0 + 0.03, 1.9, y1 - 0.05): R.bar((hx + 0.075, yy, 0.09), (hx + 0.075, yy, hz + 0.1), 0.07, 'engine house post', 'beam a')
    R.bar((hx + 0.08, y0 - 0.02, hz + 0.085), (hx + 0.08, y1 + 0.02, hz + 0.085), 0.06, 'engine house wall plate', 'beam a')
    zr = lambda x: hz + 0.25 - 0.5 * (x - 0.02)
    for row in range(4):                                       # shingles, overlapping rows
        xa, xb = 0.0 + row * 0.085, 0.11 + row * 0.085; m = 14
        for k in range(m): yy = y0 - 0.07 + (y1 - y0 + 0.14) * k / m; e = 0.02 * fhash(k, row); R.slope([(xa, zr(xa) - 0.02), (min(0.335, xb + e), zr(xb + e) - 0.012), (min(0.335, xb + e), zr(xb + e) + 0.014), (xa, zr(xa) + 0.006)], yy + 0.004, yy + (y1 - y0 + 0.14) / m - 0.004, 'engine house shingles', ('shingle a', 'shingle b', 'shingle c'), 'snow')
    R.slope([(0.004, zr(0) - 0.036), (0.326, zr(0.326) - 0.032), (0.326, zr(0.326) - 0.006), (0.004, zr(0) - 0.012)], y0 - 0.06, y1 + 0.06, 'engine house roof boards', 'beam b')
    for yy in (y0 + 0.03, 2.05, 2.62, y1 - 0.05): R.slope([(0.0, zr(0) - 0.07), (0.32, zr(0.32) - 0.055), (0.32, zr(0.32) - 0.01), (0.0, zr(0) - 0.018)], yy - 0.03, yy + 0.03, 'engine house rafter', 'beam b')
    R.bar((hx + 0.12, 2.3, 1.14), (hx + 0.2, 2.3, 1.14), 0.02, 'lamp arm', 'iron'); R.box((hx + 0.05, 2.28, 1.1), (hx + 0.12, 2.32, 1.18), 'lamp arm', 'iron'); R.lantern((hx + 0.19, 2.3, 1.14), 'oil', 'engine house')
    # hopper of planks with iron bands on timber posts
    R.hopper(OAK, 5, ('log b', 0.1), ('beam c', 0.075), ('log a', 0.05), ('stones', 0)); R.hopper_bands((0.98, 1.33), 'iron')
    hc, rw = R.hc, R.rw
    for a, b in (((1, 1), (1, -1)), ((-1, 1), (1, 1))): R.bar((hc[0] + a[0] * rw, hc[1] + a[1] * rw, 0.75), (hc[0] + (a[0] * 0.45 + b[0] * 0.55) * rw, hc[1] + (a[1] * 0.45 + b[1] * 0.55) * rw, 1.22), 0.05, 'hopper brace', 'oak c')
    R.tray(0.022, 0.022, 'iron')
    R.paint({'collar': 'beam b', 'pit lining': 'beam b', 'portal beam': 'beam a', 'deck slot trimmer': 'beam b', 'bank floor': 'oak b', 'bank beam': 'beam a', 'bank cross beam': 'beam a', 'bank column': 'beam c', 'bank knee brace': 'beam a', 'bank trimmer': 'beam a', 'bank tie': 'beam b', 'bank bunton': 'beam b', 'guide bracket': 'beam b',
             'bank gate': 'iron', 'tippler pivot post': 'beam a', 'footing': 'stone b', 'cylinder stand': 'iron', 'cylinder stand footing': 'stone a', 'tub ram beam': 'beam b', 'tub ram post': 'beam a', 'tub ram knee brace': 'beam a', 'tub ram saddle': 'iron', 'chute strut': 'beam a', 'gate guide beam': 'beam b', 'gate cylinder post': 'beam c', 'sheave bearing block': 'iron',
             'power feed mast': 'beam a', 'tippler chute': 'iron', 'loading spoon': 'iron', 'hopper guide plate': 'iron', 'gate guide': 'iron'}, {'blue steel': 'iron', 'safety yellow': 'oak a', 'concrete': 'stone a', 'grating': 'oak b'})


# ---------------------------------------------------------------------------------------------------- look 20: timber held by steel, on masonry
def braced(R):
    BEAM, BR = ('beam a', 'beam c'), ('brick a', 'brick b')
    for x, y, r in R.feet(): R.pier(x, y, r - 0.015, 0.2, 3, BR, 'coping')
    R.legs(0.17, BEAM, 0.2, near=0.145); R.rings(0.09, 'beam b', 0.1, 0.06)
    for i in range(4):
        R.panel_bars('far right', i, 0.042, 'strap', 'x', 'steel brace')
        R.panel_bars('far left', i, 0.042, 'strap', 'x' if i != 1 else 'k', 'steel brace')
    for i, pat in ((0, '/'), (1, '\\'), (3, 'x')): R.panel_bars('near', i, 0.036, 'strap', pat, 'steel brace')
    R.gussets(0.17, 'strap', (0.9, 1.75, 2.6, 3.3), ('far right', 'far left')); R.gussets(0.12, 'strap', (0.9, 3.3), ('near', 'portal'), 0.025); R.straps((0.42, 1.35, 2.2, 2.95), 0.099, 0.065, 'strap', 'bare steel', 0.086)
    gap = R.stairs('beam b', ('oak a', 'oak b', 'oak d'), 'strap', 'pipe', ('rail grey', 'rail grey'), ('beam a', 0.085, 'strap'), 0.09, 'coping')
    R.deck_floor('boards', ('oak a', 'oak b', 'oak d'), 'strap', 0.13); R.deck_rails('guard', ('rail grey', 'rail grey'), gap); R.bearing_frames('steel', 'strap'); R.deck_lamps('bulb', 'strap', 0.7)
    R.fence('pipe', ('rail grey', 'rail grey')); R.bank_rails('guard', ('rail grey', 'rail grey'), 'bulb')
    # engine house: brick to half height, boards above, slate roof with a second roof over motor and gear casing
    hx, y0, y1, hz = R.hx0, R.hy0, R.hy1, R.hz; zp = 0.52
    R.box((hx, y0, 0), (0.92, y1, 0.1), 'engine foundation', 'coping', 'snow')
    for c in range(6):
        za, zb = 0.1 + c * (zp - 0.1) / 6, 0.1 + (c + 1) * (zp - 0.1) / 6; n = 12; w = (y1 - y0) / n; o = (c % 2) * w / 2
        for k in range(-1, n + 1):
            ya, yb = max(y0, y0 + k * w + o), min(y1, y0 + (k + 1) * w + o)
            if yb - ya > 0.02: R.box((hx, ya + 0.003, za + 0.003), (hx + 0.06, yb - 0.003, zb - 0.003), 'engine house brick', BR)
        for k in range(6): R.box((hx + 0.06 + k * 0.125 + (c % 2) * 0.05, y0, za + 0.003), (min(0.92, hx + 0.19 + k * 0.125 + (c % 2) * 0.05), y0 + 0.05, zb - 0.003), 'engine house brick', BR)
    R.box((hx + 0.006, y0 + 0.004, 0.1), (hx + 0.052, y1 - 0.004, zp), 'engine house masonry', 'mortar'); R.box((hx + 0.052, y0 + 0.006, 0.1), (0.91, y0 + 0.045, zp), 'engine house masonry', 'mortar')
    R.box((hx - 0.01, y0 - 0.01, zp), (hx + 0.058, y1 + 0.005, zp + 0.035), 'engine house sill', 'coping'); R.box((hx + 0.058, y0 - 0.01, zp), (0.93, y0 + 0.06, zp + 0.035), 'engine house sill', 'coping')
    n = 17; w = (y1 - y0) / n
    for k in range(n):
        ya, yb = y0 + k * w, y0 + (k + 1) * w; win = any(a < (ya + yb) / 2 < b for a, b in ((2.65, 3.05), (2.0, 2.3)))
        for za, zb in (((zp + 0.035, 0.7), (1.08, hz)) if win else ((zp + 0.035, hz),)): R.box((hx + 0.01, ya + 0.002, za), (hx + 0.055, yb - 0.002, zb), 'engine house boards', ('oak b', 'oak c', 'beam c'))
    for k in range(7): R.box((hx + 0.055 + k * 0.109, y0 + 0.008, zp + 0.035), (hx + 0.161 + k * 0.109, y0 + 0.04, hz), 'engine house boards', ('oak b', 'oak c', 'beam c'))
    for a, b in ((2.65, 3.05), (2.0, 2.3)):
        R.box((hx + 0.01, a, 0.7), (hx + 0.045, b, 1.08), 'engine house window', 'glass', 'light'); R.lamp('engine house window', (0.163, (a + b) / 2, 0.88), 0.7, 0.25)
        for q in ((a, 0.68, b, 0.715), (a, 1.06, b, 1.095), ((a + b) / 2 - 0.013, 0.7, (a + b) / 2 + 0.013, 1.08), (a, 0.7, a + 0.025, 1.08), (b - 0.025, 0.7, b, 1.08)): R.box((hx + 0.04, q[0], q[1]), (hx + 0.07, q[2], q[3]), 'window frame', 'coping')
    for yy in (y0 + 0.05, y1 - 0.045): R.bar((hx + 0.09, yy, 0.09), (hx + 0.09, yy, hz + 0.12), 0.065, 'engine house post', 'beam a')
    R.bar((hx + 0.09, y0 - 0.02, hz + 0.095), (hx + 0.09, y1 + 0.02, hz + 0.095), 0.06, 'engine house wall plate', 'beam a')
    zr = lambda x: hz + 0.25 - 0.5 * (x - 0.02)
    for row in range(4):
        xa, xb = row * 0.085, 0.1 + row * 0.085; m = 18
        for k in range(m): yy = y0 - 0.07 + (y1 - y0 + 0.14) * k / m; R.slope([(xa, zr(xa) - 0.018), (min(0.34, xb), zr(xb) - 0.01), (min(0.34, xb), zr(xb) + 0.012), (xa, zr(xa) + 0.004)], yy + 0.002, yy + (y1 - y0 + 0.14) / m - 0.002, 'engine house slates', ('slate tile', 'slate dark'), 'snow')
    R.slope([(-0.01, zr(0) - 0.05), (0.33, zr(0.33) - 0.045), (0.33, zr(0.33) - 0.009), (-0.01, zr(0) - 0.012)], y0 - 0.06, y1 + 0.06, 'engine house roof boards', 'beam b')
    # second roof: over motor and gear casing, on two posts; it ends before the ropes
    for k in range(5): xa = 0.36 + k * 0.125; R.slope([(xa, 1.26 - 0.24 * (xa - 0.36)), (xa + 0.135, 1.26 - 0.24 * (xa - 0.225) + 0.0), (xa + 0.135, 1.28 - 0.24 * (xa - 0.225)), (xa, 1.285 - 0.24 * (xa - 0.36))], y0 - 0.05, 1.9, 'motor roof slates', ('slate tile', 'slate dark'), 'snow')
    R.box((0.34, y0 - 0.02, 1.215), (0.4, 1.88, 1.262), 'motor roof beam', 'beam a'); R.box((0.9, y0 - 0.02, 1.08), (0.96, 1.88, 1.125), 'motor roof beam', 'beam a')
    for yy in (y0 + 0.02, 1.85): R.slope([(0.36, 1.19), (0.94, 1.06), (0.94, 1.1), (0.36, 1.23)], yy - 0.025, yy + 0.025, 'motor roof rafter', 'beam b')
    R.bar((0.93, 1.85, 0.09), (0.93, 1.85, 1.09), 0.06, 'motor roof post', 'beam a'); R.bar((0.37, 1.85, 0.09), (0.37, 1.85, 1.23), 0.055, 'motor roof post', 'beam a'); R.bar((0.93, y0 + 0.02, 0.09), (0.93, y0 + 0.02, 1.09), 0.06, 'motor roof post', 'beam a')
    R.bar((hx + 0.12, 2.42, 1.16), (hx + 0.2, 2.42, 1.16), 0.02, 'lamp arm', 'strap'); R.box((hx + 0.04, 2.4, 1.12), (hx + 0.12, 2.44, 1.2), 'lamp arm', 'strap'); R.lantern((hx + 0.19, 2.42, 1.17), 'bulb', 'engine house')
    # hopper: planks in a steel frame
    R.hopper(('oak b', 'oak c', 'beam c'), 4, ('beam a', 0.09), ('strap', 0.07), ('strap', 0.045), ('coping', 0.1)); R.hopper_bands((0.97, 1.2, 1.42), 'strap', 0.055, 0.03)
    q0, q1 = R.hq(R.half(0.93) + 0.046, 0.93), R.hq(R.half(1.49) + 0.046, 1.49)
    for i in range(4): R.bar(q0[i], q1[i], 0.045, 'hopper corner angle', 'strap')
    hc, rw = R.hc, R.rw
    for a, b in (((1, 1), (1, -1)), ((-1, 1), (1, 1)), ((1, -1), (1, 1))): R.rod((hc[0] + a[0] * rw, hc[1] + a[1] * rw, 0.3), (hc[0] + (a[0] + b[0]) / 2 * rw, hc[1] + (a[1] + b[1]) / 2 * rw, 1.23), 0.03, 'hopper brace', 'rail grey')
    R.tray(0.03, 0.03, 'strap')
    R.paint({'collar': 'coping', 'portal beam': 'strap', 'bank beam': 'strap', 'bank column': 'beam a', 'tippler pivot post': 'beam a', 'tub ram beam': 'strap', 'tub ram post': 'beam a', 'power feed mast': 'beam a', 'bank floor': 'oak b', 'deck slot trimmer': 'strap', 'footing': 'coping'}, {'blue steel': 'strap', 'safety yellow': 'rail grey', 'concrete': 'coping'})


# ---------------------------------------------------------------------------------------------------- look 60: painted steel with guards
def guarded(R):
    for x, y, r in R.feet(): R.box((x - r, y - r, 0), (x + r, y + r, 0.1), 'leg foundation', 'concrete new', 'snow'); R.box((x - r + 0.05, y - r + 0.05, 0.1), (x + r - 0.05, y + r - 0.05, 0.27), 'leg foundation', 'concrete new', 'snow')
    R.legs(0.19, 'paint', 0.25, near=0.14); R.rings(0.115, 'paint deep', near=0.062)
    for i in range(4): R.panel_bars('far right', i, 0.062, 'paint deep', 'k' if i % 2 else 'x'); R.panel_bars('far left', i, 0.062, 'paint deep', 'k' if i == 1 else 'x')
    for i, pat in ((0, '/'), (1, '\\'), (3, '/')): R.panel_bars('near', i, 0.045, 'paint deep', pat)
    R.gussets(0.2, 'paint', (0.9, 1.75, 2.6, 3.3), ('far right', 'far left'), 0.04); R.gussets(0.14, 'paint', (0.9, 3.3), ('near', 'portal'), 0.03); R.straps((0.35,), 0.118, 0.12, 'signal', near=0.094); R.straps((2.17,), 0.109, 0.26, 'paint deep', 'bare steel', 0.084)
    gap = R.stairs('paint', 'grating new', 'signal', 'guard', ('signal', 'signal'), ('paint', 0.085, 'paint deep'), 0.11, 'concrete new')
    R.deck_floor('grating', 'grating new', 'paint', 0.2); R.deck_rails('guard', ('signal', 'signal'), gap, 0.58); R.bearing_frames('box', 'paint', 'paint deep'); R.deck_lamps('flood', 'paint deep', 0.8)
    R.fence('guard', ('signal', 'signal')); R.bank_rails('guard', ('signal', 'signal'), 'flood')
    # beam with a chain hoist over the sheaves, for changing them
    gx = R.K['sx']; top = 5.12
    for yy, px_ in ((R.Y0 + 0.06, gx), (R.Y1 - 0.05, gx - 0.2)): R.bar((px_, yy, R.top - 0.01), (px_, yy, top - 0.05), 0.07, 'hoist beam post', 'paint'); R.bar((px_ - 0.03, yy, top - 0.09), (gx + 0.06, yy, top - 0.09), 0.06, 'hoist beam head', 'paint deep')
    R.ibeam((gx, R.Y0 - 0.12, top), (gx, R.Y1 + 0.1, top), 0.12, 0.09, 'hoist beam', 'signal'); R.box((gx - 0.06, 1.62, top - 0.13), (gx + 0.06, 1.76, top - 0.02), 'chain hoist', 'black'); R.rod((gx, 1.69, top - 0.4), (gx, 1.69, top - 0.12), 0.02, 'hoist chain', 'bare steel'); R.box((gx - 0.03, 1.66, top - 0.46), (gx + 0.03, 1.72, top - 0.39), 'hoist hook block', 'signal')
    # engine house: ribbed sheet on a concrete foot, higher, with a roof vent
    hx, y0, y1 = R.hx0, R.hy0, R.hy1; hz = 1.62; zp = 0.3
    R.box((hx, y0, 0), (0.92, y1, 0.1), 'engine foundation', 'concrete new', 'snow'); R.box((hx, y0, 0.1), (hx + 0.075, y1, zp), 'engine house foot', 'concrete new', 'snow'); R.box((hx + 0.075, y0, 0.1), (0.92, y0 + 0.05, zp), 'engine house foot', 'concrete new', 'snow')
    R.box((hx + 0.01, y0 + 0.01, zp), (hx + 0.045, y1 - 0.01, hz), 'engine house sheet wall', 'sheet b'); R.box((hx + 0.045, y0 + 0.01, zp), (0.91, y0 + 0.035, hz), 'engine house sheet wall', 'sheet b')
    n = 24; w = (y1 - y0 - 0.04) / n
    for k in range(n): R.box((hx + 0.045, y0 + 0.02 + (k + 0.2) * w, zp), (hx + 0.06, y0 + 0.02 + (k + 0.75) * w, hz), 'engine house sheet rib', 'sheet a')
    for k in range(11): R.box((hx + 0.07 + k * 0.068, y0 + 0.035, zp), (hx + 0.11 + k * 0.068, y0 + 0.048, hz), 'engine house sheet rib', 'sheet a')
    for a, b in ((2.55, 3.05), (1.95, 2.35)):
        R.box((hx + 0.04, a, 0.82), (hx + 0.075, b, 1.22), 'window frame', 'paint deep'); R.box((hx + 0.07, a + 0.03, 0.85), (hx + 0.08, b - 0.03, 1.19), 'engine house window', 'glass', 'light'); R.box((hx + 0.07, (a + b) / 2 - 0.012, 0.84), (hx + 0.085, (a + b) / 2 + 0.012, 1.2), 'window frame', 'paint deep'); R.lamp('engine house window', (0.163, (a + b) / 2, 1.02), 0.75, 0.28, (255, 226, 170))
    R.box((hx + 0.045, y1 - 0.07, zp - 0.2), (hx + 0.11, y1 + 0.004, hz + 0.05), 'engine house corner post', 'paint deep'); R.box((0.85, y0 - 0.004, 0.1), (0.925, y0 + 0.07, hz), 'engine house corner post', 'paint deep')
    zr = lambda x: hz + 0.2 - 0.45 * (x - 0.02)
    R.slope([(-0.02, zr(0) - 0.05), (0.345, zr(0.345) - 0.02), (0.345, zr(0.345) + 0.02), (-0.02, zr(0) + 0.0)], y0 - 0.07, y1 + 0.07, 'engine house roof', 'sheet b', 'snow')
    for k in range(15): yy = y0 - 0.04 + k * (y1 - y0 + 0.08) / 14; R.slope([(-0.02, zr(0) - 0.002), (0.345, zr(0.345) + 0.018), (0.345, zr(0.345) + 0.035), (-0.02, zr(0) + 0.018)], yy - 0.014, yy + 0.014, 'engine house roof seam', 'sheet a')
    R.box((0.33, y0 - 0.07, zr(0.34) - 0.04), (0.36, y1 + 0.07, zr(0.34) + 0.01), 'engine house gutter', 'signal'); R.box((hx, y0 + 0.02, hz - 0.02), (hx + 0.05, y1 - 0.02, hz + 0.13), 'engine house wall plate', 'paint deep')
    R.box((0.0, 2.2, zr(0.12) - 0.04), (0.2, 2.5, zr(0.12) + 0.13), 'roof ventilator', 'paint'); R.box((-0.02, 2.17, zr(0.12) + 0.13), (0.22, 2.53, zr(0.12) + 0.16), 'roof ventilator cap', 'paint deep', 'snow')
    # guards: sheet hood with louvres over motor and coupling, railing with mesh round the drum
    a, b = (0.27, y0 + 0.02, 0.1), (0.735, 1.825, 0.82); th = 0.014
    R.box((a[0], a[1], b[2] - th), (b[0], b[1], b[2]), 'motor guard', 'signal', 'snow'); R.box((b[0] - th, a[1], a[2]), b, 'motor guard', 'signal'); R.box((a[0], a[1], a[2]), (a[0] + th, b[1], b[2]), 'motor guard', 'signal'); R.box((a[0], a[1], a[2]), (b[0], a[1] + th, b[2]), 'motor guard', 'signal')
    for k in range(5): R.box((b[0], a[1] + 0.04, 0.3 + k * 0.085), (b[0] + 0.012, b[1] - 0.04, 0.345 + k * 0.085), 'motor guard louvre', 'black')
    R.box((a[0] + 0.05, a[1] + 0.05, b[2]), (b[0] - 0.05, b[1] - 0.09, b[2] + 0.02), 'motor guard lid', 'black')
    R.rail((0.915, 1.88), (0.915, y1 - 0.02), 'mesh', 0.1, ('signal', 'signal'), 0.42, 'drum guard')
    R.box((hx + 0.05, 2.38, 1.36), (hx + 0.1, 2.52, 1.44), 'lamp arm', 'paint deep'); R.lantern((hx + 0.19, 2.45, 1.44), 'flood', 'engine house')
    # cased cable line with junction boxes
    R.tray(0.075, 0.06, 'sheet a'); R.box((0.98, 1.66, 1.14), (1.12, 1.8, 1.36), 'cable junction box', 'sheet a'); R.box((0.2, y0 + 0.05, 0.95), (0.3, y0 + 0.16, 1.05), 'cable junction box', 'sheet a')
    # hopper: thicker, ribs outside, wear plates inside, heavy frame
    R.hopper('paint', 1, ('paint', 0.115), ('paint deep', 0.09), ('signal', 0.05), ('concrete new', 0.14), 0.045); R.hopper_ribs(4, 'paint deep'); R.hopper_bands((1.12,), 'paint deep', 0.07, 0.04); R.wear_plates('wear plate', 'black')
    hc, rw = R.hc, R.rw
    for a_, b_ in (((1, 1), (1, -1)), ((-1, 1), (1, 1))):
        for p, q in ((a_, b_), (b_, a_)): R.bar((hc[0] + p[0] * rw, hc[1] + p[1] * rw, 0.92), (hc[0] + (p[0] * 0.3 + q[0] * 0.7 * 0 + p[0] * 0.2) * rw if p[0] != q[0] else hc[0] + p[0] * rw, hc[1] + (p[1] * 0.5) * rw if p[1] != q[1] else hc[1] + p[1] * rw, 1.22), 0.05, 'hopper knee brace', 'paint deep')
    R.paint({'collar': 'concrete new', 'portal beam': 'paint', 'bank floor': 'grating new', 'deck slot trimmer': 'paint deep', 'footing': 'concrete new', 'tub ram beam': 'paint', 'tub ram knee brace': 'paint', 'power feed mast': 'sheet b', 'power feed crossarm': 'sheet b', 'tippler chute': 'paint deep', 'loading spoon': 'paint deep'}, {'blue steel': 'paint', 'safety yellow': 'signal', 'concrete': 'concrete new'})


# ---------------------------------------------------------------------------------------------------- look 80: box girders, cladding, control room
def modern(R):
    LIGHT = 'panel light'
    for x, y, r in R.feet(): R.box((x - r, y - r, 0), (x + r, y + r, 0.08), 'leg foundation', 'concrete new', 'snow'); R.solid([(x - r + 0.03, y - r + 0.03, 0.08), (x + r - 0.03, y - r + 0.03, 0.08), (x + r - 0.03, y + r - 0.03, 0.08), (x - r + 0.03, y + r - 0.03, 0.08)], [(x - r + 0.08, y - r + 0.08, 0.32), (x + r - 0.08, y - r + 0.08, 0.32), (x + r - 0.08, y + r - 0.08, 0.32), (x - r + 0.08, y + r - 0.08, 0.32)], 'leg foundation', 'concrete new')
    R.legs(0.205, 'box grey', 0.3, near=0.136, slim=0.17); R.rings(0.12, 'box grey', near=0.06, skip={('near', 1.75)}); R.bar(R.at(-1, 1, 1.75), R.at(1, 1, 1.75), 0.052, 'ring beam', 'box grey')
    R.panel_bars('near', 0, 0.075, 'teal', '/', 'box brace'); R.panel_bars('near', 3, 0.06, 'teal', 'k', 'box brace'); R.panel_bars('far left', 0, 0.08, 'teal', '/', 'box brace'); R.panel_bars('far left', 2, 0.08, 'teal', '\\', 'box brace'); R.panel_bars('far left', 3, 0.08, 'teal', '/', 'box brace')
    R.straps((0.42,), 0.126, 0.18, 'teal', near=0.092); R.straps((3.3,), 0.12, 0.22, 'teal', near=0.088)
    # cladding of the far right face between the ring beams, with joints and a window strip
    P = lambda f, z, o: (lambda a, b: (a[0] + (b[0] - a[0]) * f, a[1] + o, z))(R.at(-1, -1, z), R.at(1, -1, z))
    for i, (z0, z1) in enumerate(((0.96, 1.69), (1.81, 2.54), (2.66, 3.24), (3.36, 3.69))):
        for k in range(4):
            f0, f1 = 0.075 + 0.85 * k / 4 + 0.006, 0.075 + 0.85 * (k + 1) / 4 - 0.006; kind = 'teal' if i == 3 else (LIGHT if (k + i) % 2 else 'panel shade')
            R.solid([P(f0, z0, -0.03), P(f1, z0, -0.03), P(f1, z0, 0.0), P(f0, z0, 0.0)], [P(f0, z1, -0.03), P(f1, z1, -0.03), P(f1, z1, 0.0), P(f0, z1, 0.0)], 'cladding panel', kind)
        R.solid([P(0.05, z0 - 0.02, -0.035), P(0.95, z0 - 0.02, -0.035), P(0.95, z0 - 0.02, -0.028), P(0.05, z0 - 0.02, -0.028)], [P(0.05, z1 + 0.02, -0.035), P(0.95, z1 + 0.02, -0.035), P(0.95, z1 + 0.02, -0.028), P(0.05, z1 + 0.02, -0.028)], 'cladding rail', 'teal deep')
    R.landing_open = True
    gap = R.stairs('box grey', 'grating new', 'signal', 'mesh', ('box grey', 'teal'), ('box grey', 0.1, 'teal'), 0.13, 'concrete new')
    R.deck_floor('plate', 'grating new', 'box grey', 0.24); X0, X1, Y0, Y1 = R.X0, R.X1, R.Y0, R.Y1
    R.box((X0 - 0.045, Y1 + 0.035, R.deck - 0.06), (X1 + 0.045, Y1 + 0.047, R.deck + 0.02), 'deck fascia', 'teal'); R.box((X1 + 0.035, Y0 - 0.045, R.deck - 0.06), (X1 + 0.047, Y1 + 0.047, R.deck + 0.02), 'deck fascia', 'teal')
    R.deck_rails('mesh', ('box grey', 'teal'), gap, 0.54); R.bearing_frames('box', 'box grey', 'teal'); R.deck_lamps('led', 'box grey', 0.85); R.fence('mesh', ('box grey', 'teal')); R.bank_rails('guard', ('box grey', 'teal'), 'led')
    # portal over the sheaves with an electric hoist; mast with wind gauge and obstruction light
    gx = R.K['sx']; top = 5.12
    for yy, px_ in ((Y0 + 0.06, gx), (Y1 - 0.05, gx - 0.2)): R.bar((px_, yy, R.top - 0.01), (px_, yy, top + 0.05), 0.09, 'hoist portal', 'box grey'); R.bar((px_ - 0.04, yy, top - 0.07), (gx + 0.06, yy, top - 0.07), 0.08, 'hoist portal', 'box grey')
    R.box((gx - 0.06, Y0 - 0.12, top - 0.03), (gx + 0.06, Y1 + 0.08, top + 0.1), 'hoist portal', 'box grey', 'snow'); R.box((gx - 0.065, 1.95, top - 0.14), (gx + 0.065, 2.2, top - 0.03), 'electric hoist', 'teal')
    R.rod((gx, Y0 - 0.02, top + 0.1), (gx, Y0 - 0.02, top + 0.42), 0.028, 'signal mast', 'box grey'); R.box((gx - 0.03, Y0 - 0.05, top + 0.42), (gx + 0.03, Y0 + 0.01, top + 0.49), 'obstruction light glass', 'beacon', 'light'); R.lamp('obstruction light', (gx, Y0 - 0.02, top + 0.46), 0.3, 0.6, (255, 70, 50)); R.bar((gx, Y0 - 0.02, top + 0.3), (gx + 0.18, Y0 - 0.02, top + 0.3), 0.02, 'wind gauge arm', 'box grey'); R.box((gx + 0.14, Y0 - 0.05, top + 0.3), (gx + 0.22, Y0 + 0.01, top + 0.35), 'wind gauge', 'black')
    # LED strips down the near leg and under the deck edge
    a, b = Vector(R.at(1, 1, 1.0)), Vector(R.at(1, 1, 3.0)); R.bar((a.x + 0.088, a.y, a.z), (b.x + 0.088, b.y, b.z), 0.02, 'LED strip', 'led', 0.03, 'light'); R.lamp('leg LED', ((a.x + b.x) / 2 + 0.09, (a.y + b.y) / 2, 2.0), 0.55, 0.16, (214, 236, 255))
    R.box((X0 + 0.1, Y1 + 0.034, R.deck - 0.1), (X1 - 0.1, Y1 + 0.045, R.deck - 0.075), 'LED strip', 'led', 'light')
    # engine house: insulated panels, flat roof with a rim, window band; behind it the electrical room
    hx, y0, y1 = R.hx0, R.hy0, R.hy1; hz = 1.6
    R.box((hx, y0, 0), (0.92, y1, 0.1), 'engine foundation', 'concrete new', 'snow'); R.box((hx, y0, 0.1), (hx + 0.06, y1, hz), 'engine house wall', LIGHT); R.box((hx + 0.06, y0, 0.1), (0.92, y0 + 0.05, hz), 'engine house wall', LIGHT)
    for z in (0.1, 0.62): R.box((hx + 0.055, y0 + 0.05, z), (hx + 0.066, y1 + 0.004, z + 0.09 if z < 0.5 else z + 0.05), 'engine house trim', 'teal'); R.box((hx + 0.06, y0 + 0.045, z), (0.92, y0 + 0.056, z + 0.09 if z < 0.5 else z + 0.05), 'engine house trim', 'teal')
    R.box((hx + 0.056, 1.8, 0.95), (hx + 0.064, y1 - 0.12, 1.3), 'window frame', 'teal deep'); R.box((hx + 0.06, 1.83, 0.98), (hx + 0.07, y1 - 0.15, 1.27), 'engine house window', 'glass', 'light')
    for k in range(1, 4): yy = 1.83 + k * (y1 - 0.15 - 1.83) / 4; R.box((hx + 0.06, yy - 0.012, 0.97), (hx + 0.075, yy + 0.012, 1.28), 'window frame', 'teal deep')
    for yy in (2.1, 2.7): R.lamp('engine house window', (0.17, yy, 1.12), 0.75, 0.28, (240, 240, 220))
    ex = -0.52                                                 # electrical room: door and louvres on the side towards the yard
    R.box((ex, 1.72, 0), (hx, y1, 0.08), 'electrical room floor', 'concrete new'); R.box((ex + 0.02, 1.74, 0.08), (hx, y1 - 0.01, hz + 0.04), 'electrical room', LIGHT)
    for k in range(1, 5): x = ex + 0.02 + k * 0.115; R.box((x - 0.004, y1 - 0.012, 0.1), (x + 0.004, y1 - 0.006, hz), 'electrical room joint', 'panel shade')
    R.box((ex + 0.1, y1 - 0.012, 0.08), (ex + 0.42, y1 + 0.004, 1.06), 'electrical room door', 'teal'); R.box((ex + 0.15, y1, 0.72), (ex + 0.37, y1 + 0.008, 0.95), 'electrical room louvre', 'teal deep'); R.box((ex + 0.36, y1, 0.5), (ex + 0.39, y1 + 0.02, 0.56), 'electrical room door handle', 'bare steel'); R.box((ex + 0.06, y1, 0), (ex + 0.46, y1 + 0.16, 0.08), 'electrical room step', 'concrete new', 'snow')
    R.box((ex - 0.03, 1.69, hz + 0.04), (0.36, y1 + 0.04, hz + 0.13), 'engine house roof', 'box grey', 'snow'); R.box((ex + 0.01, 1.73, hz + 0.13), (0.32, y1, hz + 0.135), 'engine house roof', 'panel shade', 'snow'); R.box((hx - 0.02, y0 - 0.04, hz), (0.36, 1.69, hz + 0.13), 'engine house roof', 'box grey', 'snow'); R.box((ex - 0.034, y1 + 0.036, hz + 0.05), (0.364, y1 + 0.046, hz + 0.09), 'engine house roof trim', 'teal'); R.box((0.356, y0 - 0.04, hz + 0.05), (0.366, y1 + 0.046, hz + 0.09), 'engine house roof trim', 'teal')
    R.box((ex + 0.1, 2.0, hz + 0.13), (ex + 0.42, 2.42, hz + 0.33), 'cooling unit', 'panel shade', 'snow'); R.rod((ex + 0.26, 2.21, hz + 0.32), (ex + 0.26, 2.21, hz + 0.345), 0.26, 'cooling unit fan', 'black', seg=20); R.box((ex + 0.1, 2.75, hz + 0.13), (ex + 0.3, 2.95, hz + 0.24), 'cable entry box', 'teal')
    # one housing over motor and coupling, mesh guard before the drum, LED line under the roof
    a, b = (0.27, y0 + 0.055, 0.1), (0.735, 1.825, 0.82); th = 0.016
    R.box((a[0], a[1], b[2] - th), (b[0], b[1], b[2]), 'motor housing', 'box grey', 'snow'); R.box((b[0] - th, a[1], a[2]), b, 'motor housing', 'teal'); R.box((a[0], a[1], a[2]), (a[0] + th, b[1], b[2]), 'motor housing', 'box grey'); R.box((a[0], a[1], a[2]), (b[0], a[1] + th, b[2]), 'motor housing', 'box grey')
    for k in range(3): R.box((b[0], a[1] + 0.03, 0.4 + k * 0.1), (b[0] + 0.01, b[1] - 0.05, 0.44 + k * 0.1), 'motor housing vent', 'teal deep')
    R.rail((0.915, 1.88), (0.915, y1 - 0.02), 'mesh', 0.1, ('box grey', 'teal'), 0.42, 'drum guard'); R.box((hx + 0.06, 1.9, 1.42), (hx + 0.11, 3.0, 1.46), 'LED field (engine house)', 'led', 'light'); R.lamp('engine house LED', (0.22, 2.4, 1.42), 0.7, 0.6, (222, 238, 255))
    R.tray(0.08, 0.06, 'teal'); R.box((0.97, 1.65, 1.13), (1.13, 1.81, 1.38), 'cable junction box', 'box grey')
    # hopper: smooth shell, wear plates, dust hood with a duct to the filter
    R.hopper('box grey', 1, ('box grey', 0.115), ('teal', 0.09), ('teal', 0.055), ('concrete new', 0.14), 0.045); R.wear_plates('wear plate', 'black'); R.hopper_bands((1.0,), 'teal', 0.062, 0.05)
    hc, h1 = R.hc, R.h1; x0, x1, yb = 3.07, hc[0] + h1 + 0.045, hc[1] - h1 - 0.045
    R.slope_y([(yb, 1.49), (yb + 0.02, 1.49), (yb + 0.02, 2.36), (yb, 2.36)], x0 + 0.003, x1 - 0.003, 'dust hood', LIGHT); R.slope_y([(yb, 2.36), (yb + 0.33, 2.48), (yb + 0.33, 2.51), (yb, 2.39)], x0 - 0.014, x1 + 0.014, 'dust hood', 'teal', 'snow'); R.slope_y([(yb + 0.31, 2.43), (yb + 0.33, 2.43), (yb + 0.33, 2.5), (yb + 0.31, 2.5)], x0 - 0.012, x1 + 0.012, 'dust hood', 'teal deep')
    for xx in (x0, x1 - 0.02): R.slope_y([(yb, 1.49 if xx > x0 else 2.1), (yb + 0.12, 1.49 if xx > x0 else 2.1), (yb + 0.325, 2.43), (yb + 0.325, 2.49), (yb, 2.38)], xx, xx + 0.02, 'dust hood', LIGHT)
    dx, dy = 3.74, yb - 0.24; R.rod((dx, yb + 0.02, 2.16), (dx, dy, 2.16), 0.2, 'dust duct', 'duct', seg=16); R.rod((dx, dy, 2.25), (dx, dy, 1.2), 0.2, 'dust duct', 'duct', seg=16)
    for z in (1.55, 1.95): R.rod((dx, dy, z), (dx, dy, z + 0.035), 0.23, 'dust duct flange', 'teal', seg=16)
    R.box((3.54, 0.98, 0.12), (3.94, 1.44, 1.22), 'dust filter', LIGHT, 'snow'); R.box((3.52, 0.96, 0), (3.96, 1.46, 0.12), 'dust filter base', 'concrete new', 'snow'); R.box((3.535, 0.975, 0.86), (3.946, 1.446, 0.94), 'dust filter trim', 'teal'); R.box((3.62, 1.44, 0.26), (3.86, 1.452, 0.72), 'dust filter door', 'panel shade'); R.box((3.94, 1.06, 0.3), (3.952, 1.36, 0.7), 'dust filter door', 'panel shade')
    # control room at the stair landing: view of bank, tippler and hopper
    zf = R.ZM; cx0, cx1, cy0, cy1 = R.LX1, R.LX1 + 0.8, 0.1, 0.94; h = 1.08
    R.box((cx0, cy0, zf - 0.12), (cx1, cy1, zf), 'control room floor', 'box grey'); R.box((cx0, cy0 + 0.02, zf), (cx1 - 0.02, cy1 - 0.02, zf + 0.36), 'control room wall', LIGHT); R.box((cx0, cy0 + 0.02, zf + 0.86), (cx1 - 0.02, cy1 - 0.02, zf + h), 'control room wall', LIGHT)
    R.box((cx0, cy0 + 0.04, zf + 0.36), (cx1 - 0.035, cy1 - 0.035, zf + 0.86), 'control room window band', 'glass', 'light'); R.box((cx0, cy1 - 0.021, zf + 0.12), (cx1 - 0.019, cy1 - 0.013, zf + 0.22), 'control room trim', 'teal'); R.box((cx1 - 0.021, cy0 + 0.02, zf + 0.12), (cx1 - 0.013, cy1 - 0.013, zf + 0.22), 'control room trim', 'teal')
    for x in (cx0 + 0.02, cx0 + 0.27, cx0 + 0.52, cx1 - 0.04): R.box((x - 0.018, cy1 - 0.045, zf + 0.35), (x + 0.018, cy1 - 0.018, zf + 0.87), 'control room mullion', 'teal deep')
    for y in (cy0 + 0.04, cy0 + 0.42): R.box((cx1 - 0.045, y - 0.018, zf + 0.35), (cx1 - 0.018, y + 0.018, zf + 0.87), 'control room mullion', 'teal deep')
    R.box((cx0 - 0.05, cy0 - 0.05, zf + h), (cx1 + 0.06, cy1 + 0.06, zf + h + 0.09), 'control room roof', 'teal', 'snow'); R.box((cx0 - 0.02, cy0 - 0.02, zf + h + 0.09), (cx1 + 0.03, cy1 + 0.03, zf + h + 0.1), 'control room roof', 'panel shade', 'snow'); R.box((cx0 + 0.12, cy0 + 0.12, zf + h + 0.1), (cx0 + 0.4, cy0 + 0.42, zf + h + 0.24), 'air conditioner', 'panel shade', 'snow'); R.rod((cx1 - 0.1, cy0 + 0.1, zf + h + 0.09), (cx1 - 0.1, cy0 + 0.1, zf + h + 0.55), 0.022, 'aerial', 'black')
    R.lamp('control room window', (cx1 - 0.3, cy1, zf + 0.6), 0.8, 0.3, (255, 226, 170)); R.lamp('control room window', (cx1, cy0 + 0.45, zf + 0.6), 0.7, 0.26, (255, 226, 170))
    for x in (cx0 + 0.09, cx1 - 0.08):
        for y in (cy0 + 0.08, cy1 - 0.08): R.bar((x, y, 0.06), (x, y, zf - 0.1), 0.1, 'control room column', 'box grey'); R.box((x - 0.09, y - 0.09, 0), (x + 0.09, y + 0.09, 0.09), 'control room footing', 'concrete new', 'snow')
    R.bar((cx1 - 0.08, cy0 + 0.08, 0.25), (cx1 - 0.08, cy1 - 0.08, zf - 0.14), 0.055, 'control room brace', 'teal')
    R.paint({'collar': 'concrete new', 'portal beam': 'box grey', 'bank floor': 'grating new', 'deck slot trimmer': 'box grey', 'footing': 'concrete new', 'tub ram beam': 'box grey', 'tub ram knee brace': 'box grey', 'tub ram barrel': 'teal', 'power feed mast': 'box grey', 'power feed crossarm': 'box grey', 'tippler chute': 'teal deep', 'loading spoon': 'teal deep', 'bank gate': 'signal', 'tippler pivot post': 'box grey', 'cylinder stand': 'teal deep', 'gear casing': 'teal', 'switch cabinet': 'box grey', 'hydraulic': 'teal'},
            {'blue steel': 'box grey', 'safety yellow': 'signal', 'concrete': 'concrete new', 'machine green': 'teal'})
    R.paint({'gear casing sight frame': 'teal deep', 'hydraulic pipe': 'bare steel', 'hydraulic fitting': 'brass', 'hydraulic manifold': 'brass', 'gear casing bolt': 'bare steel', 'gear casing breather': 'brass', 'gate guide beam': 'box grey', 'bank gate latch': 'signal'})


def refit(M):
    R = Refit(M); R.drop(DROP); {1: timber, 20: braced, 60: guarded, 80: modern}[M.variant](R)
    for r in M.OBJ:                                            # flags of a refitted part decide its mask, not its material name
        if r.get('look'): r['o'].name = r['comp']
    return R
