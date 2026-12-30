# Model 006 of the level-40 mine (stage index 2): scene, primitives, materials, kinematics and mesh tests.
# The geometry itself is declared in mine_geometry.py; this file is the frame every script of the pipeline imports:
#   mine_s3.py       1024 masters, data passes, motion test, .blend           (kept deliverables of 005)
#   mine_runtime.py  the runtime picture pack (static, occluders, sprites, frames, textures, masks, manifest)
#   compose_check.py reference compositor against true renders
# All positions are game tiles local to the mine plot (x = screen lower right, y = screen lower left, z = up; 1 tile = 2 m).
# Blender X = game y, Blender Y = game x. Nothing here uses a clock: every pose is a function of a state dictionary.
import bpy, bmesh, json, math, os, time
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

VERSION = '006.2'
CANVAS, TILE, ANCHOR = 1024, 120, (512, 440)
ZPX = TILE / math.sqrt(2) * math.cos(math.radians(30))          # 73.485 px per tile of height
CAMDIST = 60.0
SUN = Vector((-0.55, 0.45, 0.70)).normalized()                  # game direction towards the sun (style guide)
VIEW = Vector((1.0, 1.0, math.tan(math.radians(30)) * math.sqrt(2))).normalized()   # game direction towards the camera


def G(x, y, z):
    return Vector((y, x, z))                                     # game -> Blender


def px(x, y, z, scale=1.0):
    """Pixel of a local point on the 1024 canvas (times scale)."""
    return [(ANCHOR[0] + (x - y) * TILE / 2) * scale, (ANCHOR[1] + (x + y) * TILE / 4 - z * ZPX) * scale]


def depth_of(x, y, z):
    """Distance towards the camera along the view axis (larger = nearer)."""
    return x * VIEW[0] + y * VIEW[1] + z * VIEW[2]


class Mine:
    """Scene + registry. Every object is recorded with: component name, target ('back' / 'front' for the fixed building,
    a sprite id for a movable part, 'sweep:<group>' for a swept volume, 'ground'), flags and the rigid body it belongs to."""

    def __init__(self, design_path, samples=64, scale=1, variant=None):
        self.variant = int(variant or os.environ.get('EF_MINE_LOOK') or 40)       # look by machine count: 40 = this model, 1, 20, 60, 80 see mine_looks.py
        self.D = json.load(open(design_path))
        self.PL = self.D['plots']['mine']
        self.samples, self.scale = samples, scale
        self.OBJ = []                 # dict(o, comp, to, flags, body, asm)
        self.P = {}                   # named points, local tiles [x, y, z]
        self.SPRITE = {}              # sprite id -> dict(body, kind, ...)
        self.GROUP = {}               # occluder group -> dict(sweep objects, note)
        self.LAMPS = []               # dict(name, at)
        self.K = {}                   # kinematic constants filled by the geometry
        self._scene()
        self._materials()

    # ------------------------------------------------------------------ scene, camera, light
    def _scene(self):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        S = self.S = bpy.context.scene
        S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = self.samples; S.cycles.use_denoising = True
        S.render.film_transparent = True; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'
        S.view_settings.view_transform = 'Standard'
        S.render.resolution_percentage = 100
        cam = self.cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); S.collection.objects.link(cam); S.camera = cam
        self.iso_camera()
        sun = self.sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); S.collection.objects.link(sun)
        sun.data.energy = 3.4; sun.data.angle = math.radians(3)
        sun.rotation_euler = G(SUN[0], SUN[1], SUN[2]).to_track_quat('Z', 'Y').to_euler()
        W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True
        bg = W.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.75, 0.8, 0.9, 1); bg.inputs[1].default_value = 0.8
        self.world_bg = bg
        self.vl = bpy.context.view_layer
        self.col = {}

    def iso_camera(self):
        """The game camera: orthographic, 45 deg about the vertical, 30 deg down; the plot corner lands on pixel ANCHOR."""
        cam = self.cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = CANVAS / TILE * math.sqrt(2)
        t = (CANVAS / 2 - ANCHOR[1]) / (TILE / 2); target = G(t, t, 0)
        d = Vector((1, 1, math.tan(math.radians(30)) * math.sqrt(2))).normalized()
        cam.location = target + d * CAMDIST; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); cam.data.clip_end = 200
        cam.data.shift_x = cam.data.shift_y = 0

    # ------------------------------------------------------------------ materials
    def _materials(self):
        def clay(name, v, rough=0.7):
            m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
            b.inputs['Base Color'].default_value = (v, v, v, 1); b.inputs['Roughness'].default_value = rough; return m

        def pbr(name, c, rough, metal=0.0, emit=0.0):
            m = bpy.data.materials.new('m_' + name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
            b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
            if emit: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = emit
            m.use_fake_user = True; return m
        self.CLAY = dict(clay=clay('clay', 0.42), dark=clay('dark', 0.02, 1.0), part=clay('part', 0.5, 0.55), ground=clay('ground', 0.22, 0.95))
        self.MATS = {   # named materials of the provisional colour pass: linear colour, roughness, metallic
            'blue steel': pbr('blue steel', (0.045, 0.13, 0.25), 0.55, 0.25), 'bare steel': pbr('bare steel', (0.48, 0.49, 0.5), 0.32, 0.9),
            'brass': pbr('brass', (0.62, 0.40, 0.10), 0.38, 0.9), 'concrete': pbr('concrete', (0.42, 0.40, 0.37), 0.95),
            'timber': pbr('timber', (0.20, 0.10, 0.045), 0.85), 'slate': pbr('slate', (0.035, 0.045, 0.085), 0.6),
            'safety yellow': pbr('safety yellow', (0.80, 0.47, 0.02), 0.6), 'cast iron': pbr('cast iron', (0.035, 0.04, 0.045), 0.6, 0.5),
            'rubber': pbr('rubber', (0.01, 0.01, 0.01), 0.8), 'glass': pbr('glass', (0.9, 0.62, 0.22), 0.3, 0, 0.6), 'void': self.CLAY['dark'],
            'grating': pbr('grating', (0.16, 0.18, 0.2), 0.7, 0.6), 'oxide red': pbr('oxide red', (0.33, 0.07, 0.035), 0.6, 0.2),
            'machine green': pbr('machine green', (0.05, 0.16, 0.10), 0.5, 0.3), 'pit lining': pbr('pit lining', (0.10, 0.095, 0.09), 0.95),
            'ground': self.CLAY['ground']}
        # first match wins; the more specific names come first
        self.RULES = [
            ('shaft opening', 'void'), ('sight glass pane', 'void'), ('lightening hole', 'void'), ('disc slot', 'void'), ('wheel hole', 'void'),
            ('pit lining', 'pit lining'), ('bracket', 'blue steel'), ('drum shaft collar', 'cast iron'), ('first stage collar', 'bare steel'),
            ('cage post', 'oxide red'), ('cage rail', 'bare steel'), ('hinge post', 'safety yellow'), ('hopper rim', 'blue steel'), ('keps chair', 'cast iron'), ('input bearing', 'machine green'), ('breather', 'brass'),
            ('gland', 'brass'), ('window', 'glass'), ('lamp glass', 'glass'), ('floodlight', 'glass'), ('fence', 'safety yellow'),
            ('footing', 'concrete'), ('foundation', 'concrete'), ('collar', 'concrete'), ('buffer', 'rubber'),
            ('mark', 'safety yellow'), ('anchor bolt', 'bare steel'), ('bolt', 'bare steel'), ('wall', 'timber'), ('roof frame', 'oxide red'),
            ('cage roof', 'oxide red'), ('roof', 'slate'),
            ('toe board', 'safety yellow'), ('railing', 'safety yellow'), ('handrail', 'safety yellow'), ('bank gate', 'safety yellow'),
            ('ladder', 'safety yellow'), ('tread', 'grating'), ('grating', 'grating'), ('cage floor', 'grating'), ('deck', 'grating'), ('floor', 'grating'),
            ('bearing cap', 'brass'), ('bearing block', 'blue steel'), ('bearing girder', 'blue steel'), ('bearing pedestal', 'machine green'),
            ('bearing', 'brass'), ('manifold', 'brass'), ('insulator', 'brass'), ('fitting', 'brass'), ('cylinder port', 'brass'), ('bush', 'brass'),
            ('cylinder stand', 'blue steel'), ('gate cylinder post', 'blue steel'), ('saddle', 'blue steel'), ('post', 'blue steel'),
            ('cage guide rail', 'bare steel'), ('counterweight guide rail', 'bare steel'), ('guide shoe', 'cast iron'),
            ('cage', 'oxide red'), ('rod', 'bare steel'), ('rail', 'bare steel'), ('shaft', 'bare steel'), ('axle', 'bare steel'),
            ('pin', 'bare steel'), ('disc', 'bare steel'), ('gate plate', 'bare steel'), ('first stage', 'bare steel'), ('pipe', 'bare steel'),
            ('rim', 'bare steel'), ('coupling bar', 'bare steel'), ('coupling', 'oxide red'), ('pawl', 'oxide red'),
            ('motor', 'machine green'), ('gear', 'machine green'), ('counterweight', 'cast iron'), ('shoe', 'cast iron'),
            ('pump', 'machine green'), ('tank', 'machine green'), ('cabinet', 'machine green'), ('conduit', 'cast iron'), ('cable', 'cast iron'),
            ('tub ram', 'machine green'), ('tub', 'cast iron'), ('mast', 'timber'),
            ('crossarm', 'timber'), ('drum', 'cast iron'), ('sheave', 'cast iron'), ('cylinder', 'machine green'),
            ('keps', 'cast iron'), ('brake', 'cast iron'), ('lamp', 'cast iron'), ('ground', 'ground')]

    def kind_of(self, comp, flags):
        """Material of a component: the first rule whose words occur as whole words, in sequence, in the component name."""
        name = ' ' + comp.split(' (')[0] + ' '
        for k, m in self.RULES:
            if ' ' + k + ' ' in name: return m
        return 'bare steel' if 'gloss' in flags else 'blue steel'

    def look(self, material):
        """material=True: the named colour pass; False: neutral clay."""
        for r in self.OBJ:
            o = r['o']
            if o.data.materials: o.data.materials[0] = self.MATS[o['kind']] if material else bpy.data.materials[o['clay']]

    # ------------------------------------------------------------------ registry
    def sprite(self, sid, body, kind='sprite', **kw):
        self.SPRITE[sid] = dict(body=body, kind=kind, **kw)

    def _collection(self, name):
        if name not in self.col:
            c = bpy.data.collections.new(name); self.S.collection.children.link(c); self.col[name] = c
        return self.col[name]

    def add(self, o, to, comp, flags='', mat=None, asm=None):
        static = to in ('back', 'front')
        if not static and not to.startswith('sweep:') and to != 'ground' and not to.startswith('proxy:'):
            assert to in self.SPRITE, 'undeclared sprite ' + to
        cname = to if static or to == 'ground' else ('sweep' if to.startswith('sweep:') else ('proxy' if to.startswith('proxy:') else 'p_' + to))
        clay = mat or ('ground' if to == 'ground' else ('clay' if static else 'part'))
        o.data.materials.append(self.CLAY[clay]); self._collection(cname).objects.link(o)
        o['clay'] = self.CLAY[clay].name; o['kind'] = 'void' if mat == 'dark' else self.kind_of(comp, flags); o['to'] = to; o['comp'] = comp
        body = None if static or to == 'ground' or ':' in to else self.SPRITE[to]['body']
        if to.startswith('sweep:'):                                  # a swept volume is seen by the camera only (as a holdout): it must not shade or darken anything
            o.visible_shadow = o.visible_diffuse = o.visible_glossy = o.visible_transmission = o.visible_volume_scatter = False
        rec = dict(o=o, comp=comp, to=to, flags=flags, body=body, static=static, asm=asm)
        self.OBJ.append(rec)
        return o

    def _mesh(self, name, bm):
        me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return bpy.data.objects.new(name, me)

    # ------------------------------------------------------------------ primitives (game coordinates)
    def box(self, a, b, to, comp, flags='', mat=None, asm=None):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); o = self._mesh(comp, bm)
        o.location = G((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
        o.scale = (abs(b[1] - a[1]), abs(b[0] - a[0]), abs(b[2] - a[2]))
        return self.add(o, to, comp, flags, mat, asm)

    def beam(self, a, b, th, to, comp, flags='', rnd=False, mat=None, asm=None, seg=20, wid=None):
        """Bar from a to b: square (th x wid, wid defaults to th) or round (diameter th)."""
        A, B = G(*a), G(*b); v = B - A; bm = bmesh.new()
        if rnd: bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=th / 2, radius2=th / 2, depth=1)
        else: bmesh.ops.create_cube(bm, size=1)
        o = self._mesh(comp, bm); o.location = (A + B) / 2; o.rotation_euler = v.to_track_quat('Z', 'Y').to_euler()
        o.scale = (1, 1, v.length) if rnd else (th, wid or th, v.length)
        return self.add(o, to, comp, flags, mat, asm)

    def cyl(self, a, b, r, to, comp, flags='', mat=None, asm=None, seg=20):
        return self.beam(a, b, 2 * r, to, comp, flags, True, mat, asm, seg)

    def ibeam(self, a, b, d, w, to, comp, flags='', asm=None):
        """I-section: two flanges and a web; d = depth (web direction), w = flange width."""
        A, B = G(*a), G(*b); v = B - A; bm = bmesh.new(); tf = max(0.2 * d, 0.014); tw = max(0.24 * w, 0.014)
        for sx_, sy_, oy in ((tw, d - 2 * tf, 0), (w, tf, (d - tf) / 2), (w, tf, -(d - tf) / 2)):
            bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation((0, oy, 0)) @ Matrix.Diagonal((sx_, sy_, 1, 1)))
        o = self._mesh(comp, bm); o.location = (A + B) / 2; o.rotation_euler = v.to_track_quat('Z', 'Y').to_euler(); o.scale = (1, 1, v.length)
        return self.add(o, to, comp, flags, None, asm)

    def solid(self, bottom, top, to, comp, flags='', mat=None, asm=None):
        """Closed body between two polygons with the same number of corners (lists of game points)."""
        bm = bmesh.new(); n = len(bottom)
        vb = [bm.verts.new(G(*p)) for p in bottom]; vt = [bm.verts.new(G(*p)) for p in top]
        bm.faces.new(vb); bm.faces.new(vt)
        for i in range(n):
            j = (i + 1) % n; bm.faces.new([vb[i], vb[j], vt[j], vt[i]])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        return self.add(self._mesh(comp, bm), to, comp, flags, mat, asm)

    def prism_xz(self, poly, y0, y1, to, comp, flags='', mat=None, asm=None):
        """Polygon in the x-z plane [(x, z), ...] extruded from y0 to y1."""
        return self.solid([(p[0], y0, p[1]) for p in poly], [(p[0], y1, p[1]) for p in poly], to, comp, flags, mat, asm)

    def prism_xy(self, poly, z0, z1, to, comp, flags='', mat=None, asm=None):
        return self.solid([(p[0], p[1], z0) for p in poly], [(p[0], p[1], z1) for p in poly], to, comp, flags, mat, asm)

    def prism_yz(self, poly, x0, x1, to, comp, flags='', mat=None, asm=None):
        return self.solid([(x0, p[0], p[1]) for p in poly], [(x1, p[0], p[1]) for p in poly], to, comp, flags, mat, asm)

    def lathe(self, c, axis, profile, to, comp, flags='', mat=None, asm=None, seg=48, sector=None):
        """Body of revolution. c: a point of the axis; axis: 'x', 'y' or 'z'; profile: closed polygon [(r, t), ...] with r > 0 the
        distance from the axis and t the position along it (relative to c). sector=(a0, a1): only that part of the turn, closed
        by two flat ends (angles as in EFDesign.wheelPoint for the y axis: from +x towards +z)."""
        bm = bmesh.new(); n = len(profile); full = sector is None
        a0, a1 = (0.0, 2 * math.pi) if full else sector
        steps = seg if full else max(2, int(round(seg * (a1 - a0) / (2 * math.pi))))
        rings = []
        for k in range(steps if full else steps + 1):
            a = a0 + (a1 - a0) * k / steps; ca, sa = math.cos(a), math.sin(a); ring = []
            for r, t in profile:
                if axis == 'y': p = (c[0] + r * ca, c[1] + t, c[2] + r * sa)
                elif axis == 'x': p = (c[0] + t, c[1] + r * ca, c[2] + r * sa)
                else: p = (c[0] + r * ca, c[1] + r * sa, c[2] + t)
                ring.append(bm.verts.new(G(*p)))
            rings.append(ring)
        m = len(rings)
        for k in range(m if full else m - 1):
            r0, r1 = rings[k], rings[(k + 1) % m]
            for i in range(n):
                j = (i + 1) % n; bm.faces.new([r0[i], r0[j], r1[j], r1[i]])
        if not full: bm.faces.new(rings[0]); bm.faces.new(rings[-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        return self.add(self._mesh(comp, bm), to, comp, flags, mat, asm)

    def tube(self, c, axis, t0, t1, r_out, r_in, to, comp, flags='', mat=None, asm=None, seg=32):
        """Hollow cylinder (a sleeve with a real bore) from t0 to t1 along the axis through c."""
        return self.lathe(c, axis, [(r_in, t0), (r_out, t0), (r_out, t1), (r_in, t1)], to, comp, flags, mat, asm, seg)

    def poly(self, verts, faces, to, comp, flags='', thick=0.0, mat=None, asm=None):
        bm = bmesh.new(); v = [bm.verts.new(G(*p)) for p in verts]
        for f in faces: bm.faces.new([v[i] for i in f])
        if thick: bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=thick)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        return self.add(self._mesh(comp, bm), to, comp, flags, mat, asm)

    def plate3(self, p, q, r, to, comp, th=0.022):
        """Triangular gusset: a real prism (no solidify), so that its normals are right."""
        P_, Q_, R_ = Vector(p), Vector(q), Vector(r); n = (Q_ - P_).cross(R_ - P_).normalized() * th / 2
        return self.solid([tuple(P_ - n), tuple(Q_ - n), tuple(R_ - n)], [tuple(P_ + n), tuple(Q_ + n), tuple(R_ + n)], to, comp)

    # ------------------------------------------------------------------ kinematics
    @staticmethod
    def Tr(v): return Matrix.Translation(G(*v))

    @classmethod
    def rot_y(cls, pivot, a):
        """Turn about a line parallel to game y through pivot; +a takes +x towards +z (EFDesign.wheelPoint)."""
        return cls.Tr(pivot) @ Matrix.Rotation(a, 4, 'X') @ cls.Tr(pivot).inverted()

    @classmethod
    def rot_z(cls, pivot, a):
        """Turn about the vertical through pivot; +a takes +y towards +x."""
        return cls.Tr(pivot) @ Matrix.Rotation(a, 4, 'Z') @ cls.Tr(pivot).inverted()

    def rest_state(self):
        """The canonical valid state: cage on the keps at the bank with the tub inside, everything closed and at rest."""
        H, T = self.D['hoist'], self.D['tip']; K = self.K
        return dict(cageZ=H['cage']['zBank'], ropeZ=H['cage']['zBank'], tilt=0.0, tubX=K['cx'], tubZ=H['cage']['zBank'], gate=0.0, bankGate=0.0,
                    keps=1.0, brake=1.0, ram=K['ram_rest'], pawl=1.0, door=0.0, drumA=0.0, sheave1A=0.0, sheave2A=0.0, motorA=0.0)

    def counter_z(self, st):
        C = self.D['hoist']['cage']; return C['zBank'] - (st['ropeZ'] - C['zBottom']) - self.D['hoist']['counter']['drop']

    def eye_point(self, th):
        """Rod eye of the tipping cylinder for a cradle angle th: pivot + R(th) * eye (design tip.cylinder.eye)."""
        K = self.K; ex, ez = self.D['tip']['cylinder']['eye']
        return (K['pvx'] + ex * math.cos(th) + ez * math.sin(th), K['cy'], K['bank'] - ex * math.sin(th) + ez * math.cos(th))

    def cyl_angle(self, th):
        e = self.eye_point(th); cb = self.K['CB']; return math.atan2(e[2] - cb[2], e[0] - cb[0])

    def pose(self, st):
        """Rigid transform (Blender matrix) of every body for a state. This is the single statement of how the model moves."""
        K = self.K; H, T = self.D['hoist'], self.D['tip']; Tr, ry, rz = self.Tr, self.rot_y, self.rot_z
        bank = K['bank']; out = {}
        out['cage'] = Tr((0, 0, st['cageZ'] - bank))
        out['counter'] = Tr((0, 0, self.counter_z(st)))
        tub = ry((st['tubX'] + T['tubL'] / 2 + 0.005, K['cy'], st['tubZ']), -st['tilt']) @ Tr((st['tubX'] - K['cx'], 0, st['tubZ'] - bank))
        out['tub'] = tub
        out['door'] = tub @ ry(K['door_hinge'], st['door'])                    # door angle: + swings the lower edge outwards (+x)
        out['cradle'] = ry((K['pvx'], K['cy'], bank), -st['tilt'])
        a0, a1 = self.cyl_angle(0.0), self.cyl_angle(st['tilt']); e = self.eye_point(st['tilt'])
        out['barrel'] = ry(K['CB'], a1 - a0)
        out['rod'] = Tr(e) @ Matrix.Rotation(a1 - a0, 4, 'X') @ Tr(self.eye_point(0.0)).inverted()
        out['gate'] = Tr((0, -K['gate_stroke'] * st['gate'], 0))
        out['bankgate'] = rz(K['bg_hinge'], st['bankGate'] * math.pi / 2)
        kp = H['keps']['stroke'] * st['keps']
        out['keps_n'] = Tr((kp, 0, 0)); out['keps_p'] = Tr((-kp, 0, 0))
        gap = H['brakeDisc']['gap'] * (1 - st['brake'])
        out['shoe_n'] = Tr((-gap, 0, 0)); out['shoe_p'] = Tr((gap, 0, 0))
        ext = st['ram'] - K['ram_rest']; te = min(ext, T['ram']['tube'])
        out['ram_tube'] = Tr((te, 0, 0)); out['ram_head'] = Tr((ext, 0, 0))
        out['pawl'] = Tr((ext, 0, 0)) @ ry(K['pawl_pivot'], (1 - st['pawl']) * K['pawl_lift'])       # pawl: 1 hooked on the coupling pin (as modelled), 0 lifted
        dr = (K['dx'], 0, K['dz'])
        out['drum'] = ry(dr, st['drumA']); out['coupling'] = ry(dr, st['motorA'])
        out['sheave1'] = ry((K['sx'], 0, K['axle']), st['sheave1A']); out['sheave2'] = ry((K['sx'], 0, K['axle']), st['sheave2A'])
        return out

    def freeze(self):
        """Call once after the geometry: remembers the modelled (rest) matrices."""
        self.vl.update()
        self.BASE = {r['o'].name: r['o'].matrix_basis.copy() for r in self.OBJ}

    def set_pose(self, st=None):
        ps = self.pose(st or self.rest_state()); rest = self.pose(self.model_state())
        for r in self.OBJ:
            o = r['o']
            if r['body'] and r['body'] in ps: o.matrix_world = ps[r['body']] @ rest[r['body']].inverted() @ self.BASE[o.name]
            else: o.matrix_world = self.BASE[o.name]
        self.vl.update()

    def model_state(self):
        """The state in which the parts are MODELLED (the declaration pose of the geometry file): cage at the bank, tub in the
        cage, keps drawn back, brake applied, ram at rest, both gates closed, cradle flat, counterweight with its base at z = 0."""
        s = self.rest_state(); C = self.D['hoist']['cage']
        s.update(keps=0.0, ropeZ=C['zBank'] - self.D['hoist']['counter']['drop'] + C['zBottom'])
        return s

    # ------------------------------------------------------------------ rendering
    def show(self, visible, holdout=(), shadow_only=(), border=None, size=None, crop=False):
        """visible / holdout / shadow_only: predicates on a registry record (or collections of records)."""
        f = lambda sel: (sel if callable(sel) else (lambda r, s=set(id(x) for x in sel): id(r) in s))
        V, Hd, Sh = f(visible), f(holdout), f(shadow_only)
        for r in self.OBJ:
            o = r['o']; h = bool(Hd(r)); s = bool(Sh(r)); v = bool(V(r)) or h or s
            o.hide_render = not v; o.is_holdout = h; o.visible_camera = not s or h
        S = self.S; n = size or CANVAS * self.scale; S.render.resolution_x = S.render.resolution_y = n
        if border:
            x0, y0, x1, y1 = border            # pixels of the render, top-left origin
            S.render.use_border = True; S.render.use_crop_to_border = bool(crop)
            S.render.border_min_x = max(0.0, x0 / n); S.render.border_max_x = min(1.0, x1 / n)
            S.render.border_min_y = max(0.0, 1 - y1 / n); S.render.border_max_y = min(1.0, 1 - y0 / n)
        else: S.render.use_border = False

    def render(self, path, quiet=False):
        self.S.render.filepath = path; t0 = time.time(); bpy.ops.render.render(write_still=True)
        if not quiet: print('rendered', os.path.basename(path), round(time.time() - t0, 1), 's', flush=True)

    # ------------------------------------------------------------------ mesh tests
    @staticmethod
    def _tree(o):
        me = o.data; M_ = o.matrix_world
        vs = [M_ @ v.co for v in me.vertices]
        return BVHTree.FromPolygons(vs, [p.vertices[:] for p in me.polygons]), vs

    @staticmethod
    def _aabb(pts):
        return [min(p[i] for p in pts) for i in range(3)], [max(p[i] for p in pts) for i in range(3)]

    def trees(self, recs):
        out = []
        for r in recs:
            t, vs = self._tree(r['o']); lo, hi = self._aabb(vs); out.append((r, t, vs, lo, hi))
        return out

    @staticmethod
    def _inside(tree, p):
        """Point inside a closed mesh: parity of crossings along three directions (majority)."""
        votes = 0
        for d in (Vector((0.5377, 0.6123, 0.5796)), Vector((-0.71, 0.21, 0.672)), Vector((0.13, -0.87, 0.475))):
            n = 0; o = Vector(p)
            for _ in range(64):
                hit = tree.ray_cast(o, d)
                if hit[0] is None: break
                n += 1; o = hit[0] + d * 1e-5
            votes += n % 2
        return votes >= 2

    def cycle_states(self):
        """Labelled states along one working cycle, as the simulation runs it (every one is a state the machine is allowed to be in)."""
        H, T, K = self.D['hoist'], self.D['tip'], self.K; C = H['cage']; R = T['ram']; out = []
        base = self.rest_state(); lin = lambda a, b, n: [a + (b - a) * i / (n - 1) for i in range(n)]
        def S(label, **kw):
            st = dict(base); st.update(kw); st.setdefault('ropeZ', st['cageZ']); out.append((label, st)); return st
        zb, zt = C['zBottom'], C['zBank'] + C['overshoot']; touch = lambda tx: tx - T['tubL'] / 2 - R['gap']; rest = K['ram_rest']; xt = K['xTip']
        for i, z in enumerate(lin(zb, zt, 14)):
            S('hoist z %.2f' % z, cageZ=z, ropeZ=z + (0.01 if i % 2 else -0.01), tubZ=z, keps=0, brake=0, pawl=0, gate=(i % 5) / 4, drumA=0.37 * i, sheave1A=0.53 * i, sheave2A=0.29 * i, motorA=0.11 * i)
        for k in (0.33, 0.67, 1.0): S('keps in %.2f' % k, cageZ=zt, tubZ=zt, keps=k, brake=0.5, pawl=0)
        S('on keps', pawl=0)
        for r in lin(rest, touch(K['cx']), 4): S('ram to tub %.3f' % r, ram=r, pawl=0)
        S('pawl half', ram=touch(K['cx']), pawl=0.5); S('pawl on', ram=touch(K['cx']), pawl=1)
        lim = K['bg_hinge'][0] - T['bankGate']['clear'] - T['tubL'] / 2          # the tub waits here until the bank gate is fully open
        for g in lin(0, 1, 6): S('bank gate %.1f' % g, ram=touch(K['cx']), bankGate=g)
        for g in lin(0, 1, 6): S('bank gate %.1f, tub at the gate' % g, tubX=lim, ram=touch(lim), bankGate=g)
        for tx in lin(K['cx'], xt, 12): S('ram out, tub x %.3f' % tx, tubX=tx, ram=touch(tx), bankGate=1)
        pin = R['pawl']['pin']; hyp = math.hypot(*pin)
        for i, th in enumerate([0.02, 0.04, 0.06] + lin(0, K['MT'], 11)[1:] + [math.radians(a) for a in (17, 33, 42.5)]):
            allowed = max(0.0, min(1.0, 1 - 2 * hyp * math.sin(th / 2) / R['pawl']['clear']))
            for door in (th, min(th + K['door_max'], th + 0.3 * (i % 4))):
                S('tip %.1f deg, door %.2f' % (math.degrees(th), door), tubX=xt, ram=touch(xt), bankGate=1, tilt=th, door=door, pawl=allowed, gate=1.0)
        for r in lin(touch(xt), rest, 6): S('ram back alone %.3f' % r, tubX=xt, ram=r, bankGate=1, pawl=0, tilt=K['MT'], door=K['MT'])
        for b in (0, 0.5): S('brake %.1f' % b, brake=b, pawl=0)
        return out

    def check_motion(self, verbose=True):
        """Mesh tests over the working cycle:
           1  no movable part intersects a fixed part or a part of another rigid body;
           2  no fixed part reaches into a swept volume;
           3  every vertex of every movable part lies inside a swept volume of its group (so the occluder layers are complete)."""
        fixed = self.trees([r for r in self.OBJ if r['static']])
        sweeps = {}
        for r in self.OBJ:
            if r['to'].startswith('sweep:'): sweeps.setdefault(r['to'][6:], []).append(r)
        res = dict(states=0, hits={}, sweep_hits=[], outside={})
        self.set_pose(self.model_state())
        sw = self.trees([r for g in sweeps.values() for r in g])
        for ra, rb in self.overlaps(sw, fixed): res['sweep_hits'].append([ra['comp'], rb['comp']])
        swt = {g: [self._tree(r['o'])[0] for r in rs] for g, rs in sweeps.items()}
        movers = [r for r in self.OBJ if r['body']]
        for label, st in self.cycle_states():
            self.set_pose(st); res['states'] += 1
            mv = self.trees(movers)
            for ra, rb in self.overlaps(mv, fixed): res['hits'].setdefault('%s | %s' % (ra['comp'], rb['comp']), []).append(label)
            for i, a in enumerate(mv):
                for b in mv[i + 1:]:
                    if a[0]['body'] == b[0]['body']: continue
                    if self.overlaps([a], [b]): res['hits'].setdefault('%s | %s' % (a[0]['comp'], b[0]['comp']), []).append(label)
            for r, t, vs, lo, hi in mv:
                groups = self.K['sweeps_of'].get(r['body'])
                if not groups: continue                                  # wheels: tested by their own swept solids below
                bad = sum(1 for v in vs if not any(self._inside(t2, v) for g in groups for t2 in swt[g]))
                if bad: res['outside'].setdefault(r['comp'], []).append('%s (%d of %d vertices)' % (label, bad, len(vs)))
        self.set_pose(self.model_state())
        for r in movers:
            if r['body'] in ('drum', 'sheave1', 'sheave2', 'coupling'):
                groups = {'drum': ['drum', 'brake_disc'], 'coupling': ['coupling'], 'sheave1': ['sheave1'], 'sheave2': ['sheave2']}.get(r['body'])
                if not groups: continue
                t, vs = self._tree(r['o']); bad = sum(1 for v in vs if not any(self._inside(t2, v) for g in groups for t2 in swt[g]))
                if bad: res['outside'].setdefault(r['comp'], []).append('rest (%d of %d vertices)' % (bad, len(vs)))
        if verbose:
            print('motion test:', res['states'], 'states;', len(res['hits']), 'intersecting pairs;', len(res['sweep_hits']), 'fixed parts in swept volumes;', len(res['outside']), 'parts outside their swept volume')
            for k, v in res['hits'].items(): print('  HIT', k, '|', len(v), 'states, first:', v[0])
            for a, b in res['sweep_hits']: print('  IN SWEEP', a, '<-', b)
            for k, v in res['outside'].items(): print('  OUTSIDE', k, '|', len(v), 'states, first:', v[0])
        return res

    def overlaps(self, A, B, skip=lambda ra, rb: False):
        """Pairs (record a, record b) whose meshes intersect or of which one lies inside the other."""
        found = []
        for ra, ta, va, loa, hia in A:
            for rb, tb, vb, lob, hib in B:
                if ra is rb or skip(ra, rb): continue
                if not all(loa[i] <= hib[i] and hia[i] >= lob[i] for i in range(3)): continue
                if ta.overlap(tb) or self._inside(tb, va[0]) or self._inside(ta, vb[0]): found.append((ra, rb))
        return found
