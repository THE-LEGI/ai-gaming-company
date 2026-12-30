# Geometry of model 006 of the level-40 mine, declared from the mechanical design (design.json = mech/design.js at stage index 2).
# Every number that is a port, a pivot, a travel limit or a clearance of the machine comes from the design file; the steelwork
# round it is fitted to those numbers. Fixed building: targets 'back' / 'front' (the hand split of 005, kept for the 1024 masters).
# Movable parts: one target per sprite; several sprites can belong to one rigid body (see the sprite table at the top of build()).
# Swept volumes: 'sweep:<group>' (never rendered into a picture; used as holdouts for the occluder layers and in the mesh tests).
import math
import bpy
from mathutils import Vector
from mine_model import G, px


def build(M):
    D = M.D; PL = D['plots']['mine']; H = D['hoist']; TP = D['tip']; HM = D['hopM']; SEG = D['planes']['A']['segs']
    lx = lambda x: x - PL[0]
    ly = lambda y: y - PL[1]
    box, beam, cyl, ibeam, solid, lathe, tube, poly, plate3 = M.box, M.beam, M.cyl, M.ibeam, M.solid, M.lathe, M.tube, M.poly, M.plate3
    pxz, pxy, pyz = M.prism_xz, M.prism_xy, M.prism_yz
    P, K = M.P, M.K
    lerp = lambda a, b, f: tuple(a[i] + (b[i] - a[i]) * f for i in range(3))
    towards = lambda a, b, dist: lerp(a, b, dist / math.dist(a, b))
    cx, cy, bank, deck, R = lx(H['cage']['x']), D['YA'] - PL[1], H['cage']['zBank'], H['deckZ'], H['sheaveR']
    cwy, sx, axle = ly(H['counter']['y']), lx(H['sheave1'][0]), H['sheave1'][2]
    C = H['cage']; hw = C['w'] / 2
    tc = (cx, cy + 0.25)                                             # centre of the headframe
    dx_, dz = lx(H['drum'][0]), H['drum'][2]; Rd = H['drumR']; ROPE = H['rope']['d']
    dy0, dy1 = ly(H['drumY'][0]), ly(H['drumY'][1]); my, gy, by_ = ly(H['motor'][1]), ly(H['gearbox'][1]), ly(H['brake'][1])
    pvx = lx(TP['pivot'][0]); tubL, tubW, tubH, tubF = TP['tubL'], TP['tubW'], TP['tubH'], TP['floor']
    hc = (lx(HM['c'][0]), ly(HM['c'][1])); h0, h1, z0, z1 = HM['h0'], HM['h1'], HM['z0'], HM['z1']
    K.update(cx=cx, cy=cy, cwy=cwy, bank=bank, pvx=pvx, dx=dx_, dz=dz, sx=sx, axle=axle, deck=deck, R=R, Rd=Rd, hc=hc, tc=tc)

    # ---------------------------------------------------------------- sprite table: id -> rigid body, kind
    #   kind 'sprite'  ordinary picture with baked light        'frames'  one picture per 5 deg of cradle tilt
    #        'face'    face-on texture of a turning wheel        'plane'   face-on texture of a flat swinging leaf
    #        'strip'   frames over one symmetry period (coupling)
    S = M.sprite
    S('coupling', 'coupling', 'strip')
    for n in ('drum_f0', 'drum_b1', 'drum_f1', 'drum_b2', 'drum_f2', 'brake_disc'): S(n, 'drum')
    for n in ('drum_face0', 'drum_face1', 'drum_face2'): S(n, 'drum', 'face', texture='drum_face')
    S('brake_face', 'drum', 'face', texture='brake_face')
    S('shoe_n', 'shoe_n'); S('shoe_p', 'shoe_p')
    for k in (1, 2):
        S('sheave%d_far' % k, 'sheave%d' % k); S('sheave%d_near' % k, 'sheave%d' % k); S('sheave%d_spokes' % k, 'sheave%d' % k, 'face', texture='sheave_spokes')
    S('keps_n', 'keps_n'); S('keps_p', 'keps_p')
    S('cage_back', 'cage'); S('cage_front', 'cage'); S('counter', 'counter')
    S('ram_tube', 'ram_tube'); S('ram_rod', 'ram_head'); S('ram_head', 'ram_head'); S('ram_pawl', 'pawl')     # the rod is drawn under the first stage, the head over it
    S('tub_back', 'tub', 'frames'); S('tub_front', 'tub', 'frames'); S('tub_door', 'door', 'plane')
    S('cradle', 'cradle', 'frames'); S('cyl_barrel', 'barrel', 'frames'); S('cyl_rod', 'rod', 'frames')
    S('gate_plate', 'gate'); S('gate_rod', 'gate'); S('bankgate', 'bankgate', 'plane')

    # ---------------------------------------------------------------- ground, shaft collar and pit
    CO = H['collar']; AP = (lx(CO['x'][0]), ly(CO['y'][0]), lx(CO['x'][1]), ly(CO['y'][1]))     # the shaft opening of the design (both compartments): x0, y0, x1, y1
    K['aperture'] = AP; K['collar_top'] = 0.12; cw_ = 0.08
    big = 40.0
    for q in ([(-big, -big), (big, -big), (big, AP[1]), (-big, AP[1])], [(-big, AP[3]), (big, AP[3]), (big, big), (-big, big)],
              [(-big, AP[1]), (AP[0], AP[1]), (AP[0], AP[3]), (-big, AP[3])], [(AP[2], AP[1]), (big, AP[1]), (big, AP[3]), (AP[2], AP[3])]):
        poly([(p[0], p[1], 0.0) for p in q], [(0, 1, 2, 3)], 'ground', 'ground')      # the ground the building stands on (never in a picture)
    for a, b in [((AP[0] - cw_, AP[1] - cw_), (AP[2] + cw_, AP[1])), ((AP[0] - cw_, AP[3]), (AP[2] + cw_, AP[3] + cw_)), ((AP[0] - cw_, AP[1]), (AP[0], AP[3])), ((AP[2], AP[1]), (AP[2] + cw_, AP[3]))]:
        box((a[0], a[1], 0), (b[0], b[1], 0.12), 'back', 'collar', 'snow')
    box((AP[0], cy + 0.33, 0), (AP[2], cy + 0.365, 0.1), 'back', 'collar')         # low kerb between the two compartments
    PD = -2.4                                                          # the pit is lined; its floor lies below every moving part
    box((AP[0] - 0.03, AP[1] - 0.03, PD), (AP[0], AP[3] + 0.03, 0), 'back', 'pit lining'); box((AP[2], AP[1] - 0.03, PD), (AP[2] + 0.03, AP[3] + 0.03, 0), 'back', 'pit lining')
    box((AP[0] - 0.03, AP[1] - 0.03, PD), (AP[2] + 0.03, AP[1], 0), 'back', 'pit lining'); box((AP[0] - 0.03, AP[3], PD), (AP[2] + 0.03, AP[3] + 0.03, 0), 'back', 'pit lining')
    box((AP[0] - 0.03, AP[1] - 0.03, PD - 0.03), (AP[2] + 0.03, AP[3] + 0.03, PD), 'back', 'pit lining')
    # collar fence on the two far sides (the near sides stay open for the picture)
    FX, FY0, FY1 = AP[0] - 0.16, AP[1] - 0.16, AP[3] + 0.1
    for a, b in (((FX, FY0), (AP[2] + 0.1, FY0)), ((FX, FY0), (FX, FY1))):
        for h in (0.28, 0.5): cyl((a[0], a[1], h), (b[0], b[1], h), 0.016, 'back', 'collar fence', 'gloss')
        for k in range(5): q = (a[0] + (b[0] - a[0]) * k / 4, a[1] + (b[1] - a[1]) * k / 4); cyl((q[0], q[1], 0), (q[0], q[1], 0.5), 0.018, 'back', 'collar fence')

    # ---------------------------------------------------------------- headframe (unchanged from 005 except where noted)
    HB, HT = 0.95, 0.6
    def at(sx_, sy_, z): k = HB + (HT - HB) * z / deck; return (tc[0] + sx_ * k, tc[1] + sy_ * k, z)
    K['frame_at'] = at
    for s in [(-1, -1), (1, -1), (-1, 1), (1, 1)]:
        layer = 'front' if s == (1, 1) else 'back'; f0 = at(*s, 0); lw = 0.15 if layer == 'front' else 0.17
        ibeam(at(*s, 0.145), at(*s, deck - 0.03), lw, lw, layer, 'headframe leg'); box((f0[0] - 0.21, f0[1] - 0.21, 0), (f0[0] + 0.21, f0[1] + 0.21, 0.12), layer, 'leg footing', 'snow')
        b0 = at(*s, 0.13); box((b0[0] - 0.16, b0[1] - 0.16, 0.12), (b0[0] + 0.16, b0[1] + 0.16, 0.145), layer, 'leg base plate')
        for u in (-1, 1):
            for v_ in (-1, 1): cyl((b0[0] + u * 0.12, b0[1] + v_ * 0.12, 0.12), (b0[0] + u * 0.12, b0[1] + v_ * 0.12, 0.2), 0.022, layer, 'anchor bolt', 'gloss', seg=8)
        c0 = at(*s, deck); box((c0[0] - 0.13, c0[1] - 0.13, deck - 0.03), (c0[0] + 0.13, c0[1] + 0.13, deck), layer, 'leg cap plate')
        if layer == 'back':                                              # bolted splice half way up
            m = at(*s, 1.76); box((m[0] - 0.1, m[1] - 0.1, 1.62), (m[0] + 0.1, m[1] + 0.1, 1.9), layer, 'leg splice plate')
            for zz in (1.68, 1.84):
                for u in (-0.055, 0.055):
                    cyl((m[0] + 0.1, m[1] + u, zz), (m[0] + 0.125, m[1] + u, zz), 0.02, layer, 'splice bolt', 'gloss', seg=8); cyl((m[0] + u, m[1] + 0.1, zz), (m[0] + u, m[1] + 0.125, zz), 0.02, layer, 'splice bolt', 'gloss', seg=8)
    FACES = [((-1, -1), (1, -1), 'back'), ((-1, -1), (-1, 1), 'back'), ((1, -1), (1, 1), 'front'), ((-1, 1), (1, 1), 'front')]
    levels = [0.9, 1.75, 2.6, 3.3, deck - 0.05]
    for a, b, layer in FACES:
        for i, zl in enumerate(levels):
            portal = (a, b) == ((1, -1), (1, 1))                         # the +x face is a portal: tub track and tipping cylinder pass through it
            if portal and zl == 1.75: continue
            if layer == 'back': ibeam(at(*a, zl), at(*b, zl), 0.1, 0.08, layer, 'ring beam')
            elif portal and zl == 0.9:                                   # interrupted at the cylinder stand
                pa, pb = at(*a, zl), at(*b, zl); beam(pa, (pa[0], cy - 0.13, zl), 0.06, layer, 'ring beam'); beam((pb[0], cy + 0.13, zl), pb, 0.06, layer, 'ring beam')
            else: beam(at(*a, zl), at(*b, zl), 0.08 if portal and zl == 2.6 else 0.06, layer, 'portal beam' if portal and zl == 2.6 else 'ring beam')
            if layer == 'back' or zl > 3.0:
                for p, q in ((a, b), (b, a)):
                    c_ = at(*p, zl); g1 = towards(c_, at(*q, zl), 0.3); g2 = towards(c_, at(*p, min(deck, zl + 1)), 0.3) if zl < deck - 0.2 else towards(c_, at(*p, zl - 1), 0.3); plate3(c_, g1, g2, layer, 'gusset plate')
            if i + 1 < len(levels) and not (layer == 'front' and zl < 2.5 and a == (1, -1)):
                ramx = (a, b) == ((-1, -1), (-1, 1)) and zl == 1.75          # the tub ram passes through this panel of the -x face: K brace instead of a cross
                if ramx:
                    mid = lerp(at(*a, 2.6), at(*b, 2.6), 0.5); beam(at(*a, zl), mid, 0.055, layer, 'bracing'); beam(at(*b, zl), mid, 0.055, layer, 'bracing')
                else:
                    beam(at(*a, zl), at(*b, levels[i + 1]), 0.055 if layer == 'back' else 0.045, layer, 'bracing')
                    if layer == 'back': beam(at(*b, zl), at(*a, levels[i + 1]), 0.055, layer, 'bracing')
    for s in (-1, 1):
        ibeam((1.0, tc[1] + s * 0.55, 0.145), (tc[0] - 0.45, tc[1] + s * 0.42, deck), 0.14, 0.12, 'back', 'backstay'); box((0.8, tc[1] + s * 0.55 - 0.18, 0), (1.16, tc[1] + s * 0.55 + 0.18, 0.12), 'back', 'backstay footing', 'snow')
        box((0.86, tc[1] + s * 0.55 - 0.13, 0.12), (1.12, tc[1] + s * 0.55 + 0.13, 0.145), 'back', 'backstay base plate')
        for u in (-1, 1):
            for v_ in (-1, 1): cyl((0.99 + u * 0.1, tc[1] + s * 0.55 + v_ * 0.1, 0.12), (0.99 + u * 0.1, tc[1] + s * 0.55 + v_ * 0.1, 0.2), 0.022, 'back', 'anchor bolt', 'gloss', seg=8)
    ibeam((1.0 + 0.45 * 0.45, tc[1] - 0.55 + 0.13 * 0.45, 0.45 * deck), (1.0 + 0.45 * 0.45, tc[1] + 0.55 - 0.13 * 0.45, 0.45 * deck), 0.08, 0.07, 'back', 'backstay tie')

    # ---------------------------------------------------------------- sheave deck: frame, rope slot with trimmers, railing, bearing frames, axle
    Dk = 0.75; GX0, GX1 = tc[0] - Dk, tc[0] - Dk + 0.3                # gangway opening in the far railing
    X0, X1, Y0, Y1 = tc[0] - Dk, tc[0] + Dk, tc[1] - Dk, tc[1] + Dk
    box((X0, Y0, deck), (X1, Y0 + 0.24, deck + 0.08), 'back', 'deck', 'snow'); box((X0, Y1 - 0.24, deck), (X1, Y1, deck + 0.08), 'front', 'deck', 'snow')
    box((X1 - 0.3, Y0 + 0.24, deck), (X1, Y1 - 0.24, deck + 0.08), 'front', 'deck', 'snow'); box((X0, Y0 + 0.24, deck), (X0 + 0.16, Y1 - 0.24, deck + 0.08), 'back', 'deck', 'snow')
    SL = H['deckSlot']; sx0, sx1, sy0, sy1 = lx(SL['x'][0]), lx(SL['x'][1]), ly(SL['y'][0]), ly(SL['y'][1])     # the rope slot of the design
    K['slot'] = (sx0, sy0, sx1, sy1)
    # trimmer beams frame the slot; grating closes the rest of the opening of the deck frame
    ibeam((X0 + 0.16, sy0 - 0.03, deck + 0.04), (X1 - 0.3, sy0 - 0.03, deck + 0.04), 0.08, 0.06, 'back', 'deck slot trimmer'); ibeam((X0 + 0.16, sy1 + 0.03, deck + 0.04), (X1 - 0.3, sy1 + 0.03, deck + 0.04), 0.08, 0.06, 'front', 'deck slot trimmer')
    ibeam((sx1 + 0.03, sy0, deck + 0.04), (sx1 + 0.03, sy1, deck + 0.04), 0.08, 0.06, 'front', 'deck slot trimmer')
    box((X0 + 0.16, Y0 + 0.24, deck + 0.05), (X1 - 0.3, sy0 - 0.06, deck + 0.08), 'back', 'deck grating', 'snow'); box((X0 + 0.16, sy1 + 0.06, deck + 0.05), (X1 - 0.3, Y1 - 0.24, deck + 0.08), 'front', 'deck grating', 'snow')
    box((sx1 + 0.06, sy0 - 0.06, deck + 0.05), (X1 - 0.3, sy1 + 0.06, deck + 0.08), 'front', 'deck grating', 'snow')
    def railing(pa, pb, layer, kick):
        n = max(1, int(round(math.dist(pa, pb) / 0.5)))
        for h in (0.3, 0.55): beam((pa[0], pa[1], deck + h), (pb[0], pb[1], deck + h), 0.035, layer, 'railing', '', True, seg=10)
        for k in range(n + 1): q = (pa[0] + (pb[0] - pa[0]) * k / n, pa[1] + (pb[1] - pa[1]) * k / n); beam((q[0], q[1], deck + 0.08), (q[0], q[1], deck + 0.55), 0.035, layer, 'railing', '', True, seg=10)
        if kick: box((min(pa[0], pb[0]) - 0.01, min(pa[1], pb[1]) - 0.01, deck + 0.08), (max(pa[0], pb[0]) + 0.01, max(pa[1], pb[1]) + 0.01, deck + 0.16), layer, 'railing kick plate')
    railing((GX1, Y0), (X1, Y0), 'back', True)                           # far side; the gangway from the stair arrives at its -x end
    railing((X0, Y0), (X0, cy - 0.22), 'back', True); railing((X0, cwy + 0.22), (X0, Y1), 'back', True)    # -x side, open where the two sheaves overhang the deck (005 ran this railing through both wheels)
    railing((X1, Y0), (X1, Y1), 'front', False); railing((X0, Y1), (X1, Y1), 'front', False)
    # two bearing frames: a girder along x on two posts each, outside the wheels; the fixed axle is clamped in a block on each girder
    GZ = axle - 0.075                                                   # top of the girders
    for yy, layer in ((cy - 0.16, 'back'), (cwy + 0.16, 'front')):
        ibeam((X0 + 0.02, yy, GZ - 0.04), (X1 - 0.25, yy, GZ - 0.04), 0.08, 0.06, layer, 'sheave bearing girder')
        for xx in (X0 + 0.06, X1 - 0.27): beam((xx, yy, deck + 0.08), (xx, yy, GZ - 0.08), 0.055, layer, 'sheave bearing girder')
        box((sx - 0.08, yy - 0.035, GZ), (sx + 0.08, yy + 0.035, GZ + 0.035), layer, 'sheave bearing block'); tube((sx, 0, axle), 'y', yy - 0.035, yy + 0.035, 0.07, 0.039, layer, 'sheave bearing cap')
    cyl((sx, cy - 0.22, axle), (sx, cwy + 0.22, axle), 0.04, 'back', 'sheave axle (fixed; both wheels run loose on it)', 'gloss', seg=24)
    # ---- the two head sheaves: grooved rim and hub (rotationally symmetric, split at the plane of the spokes), six flat spokes (turning texture)
    GB = R - ROPE / 2                                                   # groove bottom: the rope centre line runs at R
    K['sheave'] = dict(groove=GB, flange=R + 0.025, rim_in=0.405, half=0.035, spoke_half=0.012, hub=0.08, bore=0.045)
    for k, yy in ((1, cy), (2, cwy)):
        c = (sx, yy, axle); far, near, spk = 'sheave%d_far' % k, 'sheave%d_near' % k, 'sheave%d_spokes' % k
        lathe(c, 'y', [(0.405, -0.035), (R + 0.025, -0.035), (R + 0.025, -0.02), (GB, -0.012), (GB, 0.012), (0.405, 0.012)], far, 'sheave %d rim' % k, 'gloss')
        lathe(c, 'y', [(0.405, 0.012), (GB, 0.012), (R + 0.025, 0.02), (R + 0.025, 0.035), (0.405, 0.035)], near, 'sheave %d rim' % k, 'gloss')
        tube(c, 'y', -0.05, 0.012, 0.08, 0.045, far, 'sheave %d hub' % k); tube(c, 'y', 0.012, 0.05, 0.08, 0.045, near, 'sheave %d hub' % k)
        for j in range(6):
            a = j * math.pi / 3; u = (math.cos(a), math.sin(a)); n = (-u[1], u[0]); r0, r1, w = 0.078, 0.408, 0.017
            pxz([(c[0] + u[0] * r0 - n[0] * w, c[2] + u[1] * r0 - n[1] * w), (c[0] + u[0] * r1 - n[0] * w, c[2] + u[1] * r1 - n[1] * w), (c[0] + u[0] * r1 + n[0] * w, c[2] + u[1] * r1 + n[1] * w), (c[0] + u[0] * r0 + n[0] * w, c[2] + u[1] * r0 + n[1] * w)], yy - 0.012, yy + 0.012, spk, 'sheave %d spoke' % k)
        w = 0.026; pxz([(c[0] + 0.27, c[2] - w), (c[0] + 0.36, c[2] - w), (c[0] + 0.36, c[2] + w), (c[0] + 0.27, c[2] + w)], yy - 0.0125, yy + 0.0125, spk, 'sheave %d mark (first spoke, at +x for angle 0)' % k)
        lathe((sx, yy, axle), 'y', [(0.0445, -0.052), (R + 0.03, -0.052), (R + 0.03, 0.052), (0.0445, 0.052)], 'sweep:sheave%d' % k, 'sweep: sheave %d' % k)
        P['sheave%d' % k] = (sx, yy, axle)
    for i, lamp in enumerate([(X1, Y1, deck + 0.75), (X1, Y0, deck + 0.75)]):
        L_ = 'front' if i == 0 else 'back'; beam((lamp[0], lamp[1], deck + 0.08), lamp, 0.04, L_, 'lamp post', '', True, seg=10)
        box((lamp[0] - 0.1, lamp[1] - 0.06, lamp[2] - 0.05), (lamp[0] + 0.1, lamp[1] + 0.06, lamp[2] + 0.07), L_, 'floodlight', 'light'); M.LAMPS.append(dict(name='deck floodlight %d' % (i + 1), at=[lamp[0], lamp[1], lamp[2]]))

    # ---------------------------------------------------------------- stair, landing, gangway (005)
    SY = (0.28, 0.56, 0.66, 0.94); ZM = deck / 2; SX0 = GX1; SX1 = SX0 + ZM / 1.385
    def flight(xa, za, xb, zb, y0, y1, n=9):
        for yy in (y0, y1):
            beam((xa, yy, za), (xb, yy, zb), 0.05, 'back', 'stair stringer'); cyl((xa, yy, za + 0.5), (xb, yy, zb + 0.5), 0.016, 'back', 'stair handrail', seg=8); cyl((xa, yy, za + 0.27), (xb, yy, zb + 0.27), 0.012, 'back', 'stair handrail', seg=8)
            for f in (0.0, 0.33, 0.67, 1.0): q = lerp((xa, yy, za), (xb, yy, zb), f); cyl(q, (q[0], q[1], q[2] + 0.5), 0.016, 'back', 'stair handrail', seg=8)
        for k in range(n): q = lerp((xa, 0, za), (xb, 0, zb), (k + 0.5) / n); box((q[0] - 0.065, y0 + 0.025, q[2] - 0.012), (q[0] + 0.065, y1 - 0.025, q[2] + 0.012), 'back', 'stair tread', 'snow')
    def platform(x0, x1, y0, y1, z, comp, rails):
        box((x0, y0, z - 0.04), (x1, y1, z), 'back', comp, 'snow')
        for a, b in rails:
            for h in (0.27, 0.5): cyl((a[0], a[1], z + h), (b[0], b[1], z + h), 0.016 if h > 0.4 else 0.012, 'back', 'stair handrail', seg=8)
            for f in (0.0, 0.5, 1.0): cyl((a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, z), (a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, z + 0.5), 0.016, 'back', 'stair handrail', seg=8)
            box((min(a[0], b[0]) - 0.006, min(a[1], b[1]) - 0.006, z), (max(a[0], b[0]) + 0.006, max(a[1], b[1]) + 0.006, z + 0.07), 'back', 'stair toe board')
    flight(SX0, 0.0, SX1, ZM, SY[0], SY[1]); flight(SX1, ZM, SX0, deck, SY[2], SY[3])
    box((SX0 - 0.25, SY[0] - 0.04, 0), (SX0 + 0.02, SY[1] + 0.04, 0.05), 'back', 'stair footing', 'snow')
    LX1 = SX1 + 0.32
    platform(SX1, LX1, SY[0], SY[3], ZM, 'stair landing grating', [((SX1, SY[0]), (LX1, SY[0])), ((LX1, SY[0]), (LX1, SY[3])), ((LX1, SY[3]), (SX1 + 0.02, SY[3]))])
    for q in ((SX1 + 0.06, SY[0] + 0.05), (LX1 - 0.05, SY[0] + 0.05), (SX1 + 0.06, SY[3] - 0.05), (LX1 - 0.05, SY[3] - 0.05)):
        ibeam((q[0], q[1], 0.05), (q[0], q[1], ZM - 0.04), 0.07, 0.07, 'back', 'stair column'); box((q[0] - 0.08, q[1] - 0.08, 0), (q[0] + 0.08, q[1] + 0.08, 0.05), 'back', 'stair footing', 'snow')
    GY1 = Y0
    platform(GX0, GX1, SY[2], GY1, deck, 'gangway grating', [((GX0, SY[2]), (GX0, GY1)), ((GX1, SY[3]), (GX1, GY1)), ((GX0, SY[2]), (GX1 - 0.02, SY[2]))])
    for xx in (GX0 + 0.04, GX1 - 0.04):
        ibeam((xx, 1.25, 0.05), (xx, 1.25, deck - 0.04), 0.08, 0.08, 'back', 'gangway column'); box((xx - 0.09, 1.16, 0), (xx + 0.09, 1.34, 0.05), 'back', 'stair footing', 'snow')
        beam((xx, 1.25, deck - 0.55), (xx, SY[2] + 0.04, deck - 0.05), 0.045, 'back', 'gangway knee brace')
    ibeam((GX0 + 0.04, 1.25, 1.9), (GX1 - 0.04, 1.25, 1.9), 0.06, 0.05, 'back', 'gangway column tie')

    # ---------------------------------------------------------------- guides: two rails for the cage, two for the counterweight, with brackets
    for gd in H['guides']:
        gx, gyy = lx(gd[0]), ly(gd[1]); beam((gx, gyy, PD + 0.05), (gx, gyy, deck), 0.05, 'back', 'cage guide rail', 'gloss')
        for zl in (0.9, 2.6, 3.3): beam((at(-1, -1, zl)[0], gyy, zl), (gx - 0.025, gyy, zl), 0.035, 'back', 'guide bracket')
    CG = [(lx(g[0]), ly(g[1])) for g in H['counter']['guides']]; K['counter_guides'] = CG; GT = 0.024
    for gx, gyy in CG: beam((gx, gyy, PD + 0.05), (gx, gyy, deck - 0.02), GT, 'back' if gx < cx else 'front', 'counterweight guide rail', 'gloss')
    beam((CG[0][0], CG[0][1], deck - 0.04), (CG[0][0], sy1 + 0.03, deck - 0.04), 0.03, 'front', 'guide bracket')     # top of the -x counterweight rail hangs from the near trimmer
    box((CG[1][0] - 0.012, CG[1][1] - 0.03, deck - 0.03), (sx1 + 0.06, CG[1][1] + 0.03, deck), 'front', 'guide bracket')
    # bank-level bunton behind the shaft: carries the -x keps housing and the front end of the ram beam
    BX = cx - 0.45
    ibeam((BX, at(-1, -1, 1.87)[1] + 0.02, 1.87), (BX, at(-1, 1, 1.87)[1] - 0.02, 1.87), 0.06, 0.06, 'back', 'bank bunton')

    # ---------------------------------------------------------------- keps (landing catches): two housings, two bolts that slide along x under the cage floor
    KP = H['keps']; kb_y, kb_z = ly(KP['bolt'][0]), KP['bolt'][1]; KH, KHY, KHZ = KP['house']; kby, kbz = KP['boltSize'][0] / 2, KP['boltSize'][1] / 2
    KL = 0.24                                                           # length of a bolt: it passes through its housing
    K['keps'] = dict(y=kb_y, z=kb_z, tip=KP['tip'], stroke=KP['stroke'], half=[kby, kbz], len=KL)
    for s, name in ((-1, 'keps_n'), (1, 'keps_p')):
        xc = cx + s * KP['x']; xa, xb = xc - KH, xc + KH
        box((xa, kb_y - KHY, kb_z - KHZ), (xb, kb_y + KHY, kb_z - kbz - 0.001), 'back', 'keps housing')
        if s < 0: box((xa, kb_y - KHY, kb_z + kbz + 0.001), (xb, kb_y + KHY, kb_z + KHZ), 'back', 'keps housing')      # the +x housing is an open channel in the bank floor: the tub runs over it
        for u in (-1, 1): box((xa, kb_y + u * KHY, kb_z - kbz - 0.001), (xb, kb_y + u * (kby + 0.001), kb_z + kbz - (0.001 if s > 0 else -0.001)), 'back', 'keps housing')
        cyl((xc - 0.06, kb_y, kb_z - KHZ - 0.03), (xc + 0.06, kb_y, kb_z - KHZ - 0.03), 0.026, 'back', 'keps actuator', seg=12)
        if s < 0:                                                           # 006.1: the -x housing stood 0.03 above the bunton that carries it: two packers beside the actuator
            for u in (-1, 1): box((BX - 0.03, kb_y + u * KHY, 1.9), (BX + 0.03, kb_y + u * (kby + 0.001), kb_z - KHZ), 'back', 'keps housing seat')
        tip = cx + s * KP['tip']; back_ = tip + s * KL                      # modelled drawn back: the tip stands at the side plane of the cage envelope
        box((min(tip, back_), kb_y - kby, kb_z - kbz), (max(tip, back_), kb_y + kby, kb_z + kbz - 0.001), name, 'keps bolt', 'gloss')      # 0.001 under the cage chair
        lo, hi = min(tip - s * KP['stroke'], back_), max(tip - s * KP['stroke'], back_)
        box((lo - 0.002, kb_y - kby - 0.0005, kb_z - kbz - 0.0005), (hi + 0.002, kb_y + kby + 0.0005, kb_z + kbz - 0.0005), 'sweep:' + name, 'sweep: keps bolt ' + ('-x' if s < 0 else '+x'))
        P[name + '_tip'] = (tip, kb_y, kb_z)

    # ---------------------------------------------------------------- bank (tipping floor): floor with a slot for the +x keps, flush rails, columns, railings, gate posts
    BK = TP['bank']; x0b, x1b = lx(BK['min'][0]), lx(BK['max'][0])       # the bank floor of the design: 0.06 from the cage, 0.05 from the cradle
    FT = BK['max'][2]; FB = BK['min'][2]                                # floor top; the rail heads stand 0.01 above it, level with the cage rails
    box((x0b, kb_y + KHY + 0.002, FB), (x1b, cy + 0.4, FT), 'back', 'bank floor', 'snow'); box((x0b, cy - 0.4, FB), (x1b, kb_y - KHY - 0.002, FT), 'back', 'bank floor', 'snow')
    for s in (-1, 1):
        # 006.1: the rail ends reach over the floor edges to 0.010 from the cage rail and 0.013 from the cradle rail (the floor edges stand
        # 0.065 and 0.050 off: more than the tub wheel is wide, diameter 0.06)
        box((cx + H['cage']['w'] / 2 + 0.005, cy + s * 0.11 - 0.01, FT), (x1b + 0.037, cy + s * 0.11 + 0.01, bank), 'back', 'bank rail', 'gloss')
        L_ = 'back' if s < 0 else 'front'
        ibeam((x0b, cy + s * 0.37, FB - 0.03), (x1b, cy + s * 0.37, FB - 0.03), 0.06, 0.04, L_, 'bank beam')
        if s < 0: beam(((x0b + x1b) / 2, cy - 0.36, 0.04), ((x0b + x1b) / 2, cy - 0.36, FB - 0.06), 0.07, 'back', 'bank column'); box(((x0b + x1b) / 2 - 0.07, cy - 0.43, 0), ((x0b + x1b) / 2 + 0.07, cy - 0.29, 0.04), 'back', 'footing', 'snow')
        yy = cy + s * 0.4
        for xx in (x0b + 0.02, x1b - 0.02): beam((xx, yy, FT), (xx, yy, bank + 0.5), 0.035, L_, 'bank railing', '', True, seg=10)
        for h in (0.25, 0.5): beam((x0b + 0.02, yy, bank + h), (x1b - 0.02, yy, bank + h), 0.035 if h > 0.4 else 0.025, L_, 'bank railing', 'gloss', True, seg=10)
        box((x0b + 0.02, yy - 0.008, FT), (x1b - 0.02, yy + 0.008, bank + 0.06), L_, 'bank toe board')
    # the near side of the bank stands on no column (it would stand in front of the cage): two cross beams from the far side carry it, and a tie to the near tippler post
    for xx in (x0b + 0.03, x1b - 0.03): ibeam((xx, cy - 0.35, FB - 0.03), (xx, cy + 0.35, FB - 0.03), 0.05, 0.04, 'back', 'bank cross beam')
    beam(((x0b + x1b) / 2, cy - 0.36, FB - 0.4), ((x0b + x1b) / 2, cy - 0.02, FB - 0.07), 0.04, 'back', 'bank knee brace'); beam((x0b + 0.03, cy - 0.02, FB - 0.075), (x1b - 0.03, cy - 0.02, FB - 0.075), 0.04, 'back', 'bank trimmer')
    beam((x1b - 0.02, cy + 0.37, FB - 0.035), (pvx - 0.03, cy + 0.62 - 0.03, FB - 0.035), 0.04, 'front', 'bank tie to the tippler post')
    # ---- bank gate: one flat leaf on a round post; modelled CLOSED (along +y, barring the shaft side); open it lies along +x beside the track
    BG = TP['bankGate']; HGX, HGY, GLn = lx(BG['hinge'][0]), ly(BG['hinge'][1]), BG['len']; bz0, bz1 = BG['z']
    K['bg_hinge'] = (HGX, HGY, bank); K['bg'] = dict(len=GLn, z0=bz0, z1=bz1, r0=0.032)
    cyl((HGX, HGY, FT), (HGX, HGY, bank + 0.62), 0.028, 'back', 'bank gate hinge post', seg=16)
    for h in (0.25, 0.5): beam((HGX, cy - 0.4, bank + h), (HGX, HGY - 0.028, bank + h), 0.025, 'back', 'bank railing', '', True, seg=10)      # closes the gap between railing and gate post
    box((HGX - 0.01, HGY + GLn + 0.008, bank + 0.22), (HGX + 0.01, cy + 0.4, bank + 0.28), 'front', 'bank gate latch')
    gt = 0.012                                                           # half thickness of the leaf: flat bars, so that one face-on texture is exact
    def leafbar(ya, za, yb, zb, comp='bank gate'): box((HGX - gt, HGY + ya, za), (HGX + gt, HGY + yb, zb), 'bankgate', comp)
    leafbar(0.045, bz1 - 0.03, GLn, bz1); leafbar(0.045, bz0, GLn, bz0 + 0.03); leafbar(0.045, bz0, 0.07, bz1); leafbar(GLn - 0.025, bz0, GLn, bz1)
    for f in (0.27, 0.46, 0.65, 0.84): leafbar(GLn * f - 0.008, bz0 + 0.03, GLn * f + 0.008, bz1 - 0.03)
    pyz([(HGY + 0.07, bz0 + 0.03), (HGY + 0.07, bz0 + 0.055), (HGY + GLn - 0.025, bz1 - 0.03), (HGY + GLn - 0.025, bz1 - 0.055)], HGX - gt, HGX + gt, 'bankgate', 'bank gate')
    for zz in (bz0 + 0.07, bz1 - 0.07): leafbar(0.031, zz - 0.02, 0.045, zz + 0.02)
    for r0_, r1_, mg in ((0.0295, 0.2, 0.45), (0.2, GLn + 0.004, 0.07)): lathe((HGX, HGY, 0), 'z', [(r0_, bz0 - 0.008), (r1_, bz0 - 0.008), (r1_, bz1 + 0.008), (r0_, bz1 + 0.008)], 'sweep:bankgate', 'sweep: bank gate', seg=64, sector=(-mg, math.pi / 2 + mg))
    P['bankgate_hinge'] = (HGX, HGY, bank)

    # ---------------------------------------------------------------- tub ram: fixed barrel on a beam behind the shaft; two telescoping stages, head with buffer and pawl
    RM = TP['ram']; ry_, rz_ = ly(RM['y']), RM['z']; rb0, rb1 = lx(RM['barrel'][0]), lx(RM['barrel'][1]); rest = lx(RM['rest'])
    K.update(ram_rest=rest, ram_y=ry_, ram_z=rz_, ram_tube=RM['tube'], ram_gap=RM['gap'])
    ax_r = (0, ry_, rz_)
    tube(ax_r, 'x', rb0, rb1, 0.06, 0.048, 'back', 'tub ram barrel'); cyl((rb0 - 0.025, ry_, rz_), (rb0, ry_, rz_), 0.06, 'back', 'tub ram barrel')
    tube(ax_r, 'x', rb1 - 0.03, rb1, 0.072, 0.048, 'back', 'tub ram barrel flange')
    for xx in (rb0 + 0.1, rb1 - 0.1): box((xx - 0.04, ry_ - 0.045, rz_ - 0.11), (xx + 0.04, ry_ + 0.045, rz_ - 0.05), 'back', 'tub ram saddle')
    ibeam((rb0 - 0.02, ry_, rz_ - 0.15), (BX + 0.05, ry_, rz_ - 0.15), 0.08, 0.07, 'back', 'tub ram beam')
    box((BX - 0.03, ry_ - 0.03, 1.9), (BX + 0.03, ry_ + 0.03, rz_ - 0.19), 'back', 'tub ram post')
    rpx = at(-1, -1, 1.75)[0]; box((rpx - 0.03, ry_ - 0.03, 1.8), (rpx + 0.03, ry_ + 0.03, rz_ - 0.19), 'back', 'tub ram post'); beam((rpx, ry_, 1.82), (rb0 + 0.03, ry_, rz_ - 0.2), 0.04, 'back', 'tub ram knee brace')
    tube(ax_r, 'x', rb0 + 0.015, rb1 - 0.0005, 0.044, 0.03, 'ram_tube', 'tub ram first stage tube', 'gloss')      # at rest its front end is flush with the barrel and the head stands on it
    hx0 = rest - RM['head'] + 0.001                                              # back of the head
    cyl((rb0 + 0.05, ry_, rz_), (hx0, ry_, rz_), 0.027, 'ram_rod', 'tub ram second stage rod', 'gloss', seg=16)
    box((hx0, ry_ - 0.055, rz_ - 0.05), (rest - 0.008, ry_ + 0.055, rz_ + 0.05), 'ram_head', 'tub ram head'); box((rest - 0.008, ry_ - 0.045, rz_ - 0.04), (rest, ry_ + 0.045, rz_ + 0.04), 'ram_head', 'tub ram buffer')
    # pawl: a fork of two hook plates beside the head, on a cross pin through it. Hooked (pawl = 1) the notches lie over the coupling pin of the tub,
    # which stands 0.01 in front of the head face (ram.gap 0.02); lifted (pawl = 0) the fork has turned up about its pin by pawl_lift.
    pvp = (rest - 0.06, ry_, rz_); K['pawl_pivot'] = pvp; K['pawl_lift'] = 1.0
    cyl((pvp[0], ry_ - 0.07, rz_), (pvp[0], ry_ + 0.07, rz_), 0.005, 'ram_head', 'tub ram pawl pin', seg=8)
    for u in (-1, 1):
        ya, yb = sorted((ry_ + u * 0.058, ry_ + u * 0.066))
        tube((pvp[0], 0, rz_), 'y', ya, yb, 0.012, 0.006, 'ram_pawl', 'tub ram pawl', seg=12)
        box((pvp[0], ya, rz_ + 0.006), (rest + 0.019, yb, rz_ + 0.017), 'ram_pawl', 'tub ram pawl'); box((rest + 0.016, ya, rz_ - 0.002), (rest + 0.019, yb, rz_ + 0.006), 'ram_pawl', 'tub ram pawl finger')
    P['ram_rest'] = (rest, ry_, rz_); P['pawl_pivot'] = pvp

    # ---------------------------------------------------------------- winding engine: foundation, open shed, motor - coupling - two-stage gear casing - drum - bearing - brake
    hy0, hy1 = ly(H['house']['min'][1]), ly(H['house']['max'][1]); hz = H['house']['max'][2]
    box((0.1, hy0, 0), (0.92, hy1, 0.1), 'back', 'engine foundation', 'snow'); box((0.1, hy0, 0.1), (0.16, hy1, hz), 'back', 'engine house wall'); box((0.1, hy0, 0.1), (0.92, hy0 + 0.03, hz), 'back', 'engine house wall')
    pxz([(0.06, hz + 0.22), (0.34, hz + 0.08), (0.34, hz + 0.13), (0.06, hz + 0.27)], hy0 - 0.05, hy1 + 0.05, 'back', 'engine house roof', 'snow')
    # 006.1: the roof floated 0.17 above the wall. It stands on studs on the wall head and on a post at the open end of the wall (open eaves);
    # the gable wall, which carries no roof, is closed by a wall plate. The roof overhangs the wall by 0.18 towards the engine (eave).
    zr = lambda x: hz + 0.22 - 0.5 * (x - 0.06)
    for k in range(7): ys = hy0 + 0.04 + k * (hy1 - hy0 - 0.13) / 6; pxz([(0.1, hz), (0.16, hz), (0.16, zr(0.16)), (0.1, zr(0.1))], ys, ys + 0.05, 'back', 'engine house wall stud')
    pxz([(0.16, 0.1), (0.22, 0.1), (0.22, zr(0.22)), (0.16, zr(0.16))], hy1 - 0.06, hy1, 'back', 'engine house wall post')
    box((0.16, hy0 - 0.01, hz), (0.92, hy0 + 0.04, hz + 0.03), 'back', 'engine house wall plate')
    box((0.16, hy1 - 0.94, 1.2), (0.215, hy1 - 0.86, 1.212), 'back', 'lamp bracket (engine house)')
    box((0.16, hy1 - 0.5, 0.7), (0.165, hy1 - 0.2, 1.05), 'back', 'engine house window', 'light')
    box((0.165, hy1 - 0.95, 1.14), (0.21, hy1 - 0.85, 1.2), 'back', 'lamp glass (engine house)', 'light'); M.LAMPS.append(dict(name='engine house lamp', at=[0.19, hy1 - 0.9, 1.17]))
    # motor (body between my - 0.14 and my + 0.08 as in the blueprint; the far end is kept 0.015 off the shed wall)
    cyl((dx_, my - 0.12, dz), (dx_, my + 0.08, dz), 0.15, 'back', 'winding motor', seg=32); cyl((dx_, my - 0.135, dz), (dx_, my - 0.12, dz), 0.13, 'back', 'winding motor fan cowl', seg=32)
    for k in range(4): cyl((dx_, my - 0.09 + k * 0.045, dz), (dx_, my - 0.078 + k * 0.045, dz), 0.165, 'back', 'motor cooling fin', seg=32)
    box((dx_ - 0.15, my - 0.11, 0.1), (dx_ + 0.15, my + 0.07, dz - 0.12), 'back', 'motor base')
    box((dx_ - 0.07, my - 0.08, dz + 0.14), (dx_ + 0.07, my + 0.04, dz + 0.22), 'back', 'motor terminal box'); cyl((dx_ - 0.07, my - 0.02, dz + 0.18), (dx_ - 0.11, my - 0.02, dz + 0.18), 0.03, 'back', 'cable gland', seg=10)
    WX = 0.16
    cyl((dx_ - 0.11, my - 0.02, dz + 0.18), (WX + 0.07, my - 0.02, dz + 0.18), 0.018, 'back', 'power conduit', seg=8)
    box((WX, my - 0.14, 0.6), (WX + 0.07, my + 0.1, 1.0), 'back', 'switch cabinet (motor starter)')
    MX, MY, MZ = 0.3, hy0 - 0.22, 2.3
    cyl((MX, MY, 0), (MX, MY, MZ), 0.035, 'back', 'power feed mast', seg=12); box((MX - 0.03, MY - 0.28, MZ - 0.2), (MX + 0.03, MY + 0.28, MZ - 0.14), 'back', 'power feed crossarm')
    for u in (-0.22, 0, 0.22): cyl((MX, MY + u, MZ - 0.14), (MX, MY + u, MZ - 0.05), 0.022, 'back', 'insulator', seg=10)
    for a, b in (((MX + 0.045, MY, MZ - 0.3), (MX + 0.045, MY, 1.1)), ((MX + 0.045, MY, 1.1), (MX + 0.045, hy0 + 0.08, 1.1)), ((MX + 0.045, hy0 + 0.08, 1.1), (WX + 0.035, hy0 + 0.08, 1.1)), ((WX + 0.035, hy0 + 0.08, 1.1), (WX + 0.035, hy0 + 0.08, 1.0))): cyl(a, b, 0.016, 'back', 'power conduit', seg=8)
    cyl((MX + 0.045, hy0 - 0.03, 1.1), (MX + 0.045, hy0 + 0.06, 1.1), 0.03, 'back', 'wall cable gland', seg=10)
    P['power_feed'] = (MX, MY, MZ - 0.05)
    # cable tray from the cabinet along the far backstay to the deck lamps
    beam((0.24, hy0 + 0.1, 1.0), (0.24, hy0 + 0.1, 1.24), 0.03, 'back', 'cable tray'); beam((0.24, hy0 + 0.1, 1.24), (1.02, tc[1] - 0.62, 1.24), 0.03, 'back', 'cable tray')
    beam((1.02, tc[1] - 0.62, 1.24), (tc[0] - 0.45, tc[1] - 0.49, deck + 0.012), 0.035, 'back', 'cable tray', wid=0.02)       # 006.1: ended 0.024 short of the deck
    # flexible coupling between motor and gear casing (turns at motor speed; design hoist.coupling): two hubs, a rubber element, six driving lugs
    CP = H['coupling']; cr_ = CP['r']; c0y, c1y = my + 0.0815, gy - 0.0615
    cyl((dx_, c0y, dz), (dx_, c0y + 0.012, dz), cr_, 'coupling', 'coupling hub', seg=32); cyl((dx_, c1y - 0.012, dz), (dx_, c1y, dz), cr_, 'coupling', 'coupling hub', seg=32)
    cyl((dx_, c0y + 0.012, dz), (dx_, c1y - 0.012, dz), 0.05, 'coupling', 'coupling buffer element', seg=32)
    for j in range(6):
        a = j * math.pi / 3; u = (math.cos(a), math.sin(a)); n = (-u[1], u[0]); r0, r1, w = 0.052, cr_ - 0.002, 0.011
        pxz([(dx_ + u[0] * r0 - n[0] * w, dz + u[1] * r0 - n[1] * w), (dx_ + u[0] * r1 - n[0] * w, dz + u[1] * r1 - n[1] * w), (dx_ + u[0] * r1 + n[0] * w, dz + u[1] * r1 + n[1] * w), (dx_ + u[0] * r0 + n[0] * w, dz + u[1] * r0 + n[1] * w)], c0y + 0.0125, c1y - 0.0125, 'coupling', 'coupling lug %d' % j if j else 'coupling lug mark')
    cyl((dx_, c0y - 0.001, dz), (dx_, c1y + 0.001, dz), cr_ + 0.002, 'sweep:coupling', 'sweep: coupling', seg=48)
    K['coupling'] = dict(y0=c0y, y1=c1y, r=cr_, period=math.pi / 3)
    # gear casing (design box gy - 0.06 .. gy + 0.10): two reductions, 12 : 1. The intermediate wheel of the design (hoist.gearMid, radius hoist.sight.r)
    # runs under the sight glass on top of the casing; the game draws its passing teeth into the four corners given in the manifest.
    GM = H['gearMid']; gmx, gmy, gmz = lx(GM[0]), ly(GM[1]), GM[2]; SG = H['sight']; K['gear_mid'] = (gmx, gmy, gmz)
    gy0, gy1, gyn = gy - 0.06, gy + 0.10, gy - 0.03; hr = SG['r'] + 0.025    # neck from gy0 to gyn, housing from gyn to gy1
    GC = 'gear casing (two stages, 12 : 1)'
    cyl((dx_, gy0, dz), (dx_, gyn, dz), 0.075, 'back', 'gear casing input bearing', seg=24)
    cyl((gmx, gyn, gmz), (gmx, gy1, gmz), hr, 'back', GC, seg=48)
    box((gmx - hr, gyn, 0.1), (gmx + hr, gy1, gmz), 'back', 'gear casing base')
    box((gmx - hr - 0.03, gyn - 0.004, gmz - 0.012), (gmx + hr + 0.03, gy1, gmz + 0.012), 'back', 'gear casing flange (split line)')
    for u in (-1, 1):
        for yy in (gyn + 0.02, (gyn + gy1) / 2, gy1 - 0.02): cyl((gmx + u * (hr + 0.016), yy, gmz - 0.022), (gmx + u * (hr + 0.016), yy, gmz + 0.024), 0.009, 'back', 'gear casing bolt', 'gloss', seg=8)
    cyl((gmx + 0.115, gyn - 0.012, gmz - 0.075), (gmx + 0.115, gyn, gmz - 0.075), 0.04, 'back', 'gear bearing cap', seg=16)       # layshaft of the second stage
    sgx0, sgx1 = gmx - SG['len'] / 2, gmx + SG['len'] / 2; sgy0, sgy1 = gmy - SG['wid'] / 2, gmy + SG['wid'] / 2; sgz = gmz + hr + 0.004
    box((sgx0 - 0.014, sgy0 - 0.012, gmz + hr - 0.07), (sgx1 + 0.014, sgy1 + 0.012, sgz - 0.006), 'back', 'gear casing sight frame')
    for a, b in (((sgx0 - 0.014, sgy0 - 0.012), (sgx1 + 0.014, sgy0)), ((sgx0 - 0.014, sgy1), (sgx1 + 0.014, sgy1 + 0.012)), ((sgx0 - 0.014, sgy0), (sgx0, sgy1)), ((sgx1, sgy0), (sgx1 + 0.014, sgy1))):
        box((a[0], a[1], sgz - 0.006), (b[0], b[1], sgz + 0.004), 'back', 'gear casing sight frame')
    box((sgx0, sgy0, sgz - 0.006), (sgx1, sgy1, sgz), 'back', 'sight glass pane (the game draws the passing teeth here)', '', 'dark')
    K['sight'] = dict(corners=[(sgx0, sgy0, sgz), (sgx1, sgy0, sgz), (sgx1, sgy1, sgz), (sgx0, sgy1, sgz)], wheel_centre=[gmx, gmy, gmz], r=SG['r'], teeth=SG['teeth'])
    cyl((gmx - 0.1, gy1 - 0.03, gmz + hr - 0.05), (gmx - 0.1, gy1 - 0.03, gmz + hr + 0.0), 0.014, 'back', 'gear casing breather', seg=8)
    # drum: barrel radius = pitch radius - rope / 2, three flanges; split along y so that rope wraps and flanges can be drawn in depth order
    BR = Rd - ROPE / 2; FR = 0.335; ft = H['rope']['flange']; ym = (dy0 + dy1) / 2
    K['drum'] = dict(barrel=BR, flange=FR, y=[dy0, dy0 + ft, ym - ft / 2, ym + ft / 2, dy1 - ft, dy1], face_y=[dy0 + ft, ym + ft / 2, dy1])
    def dcyl(ya, yb, r, to, comp, flags=''): return cyl((dx_, ya, dz), (dx_, yb, dz), r, to, comp, flags, seg=48)
    dcyl(gy1 + 0.0015, dy0, 0.07, 'drum_f0', 'drum shaft collar'); dcyl(dy0, dy0 + ft, FR, 'drum_f0', 'winding drum flange')
    dcyl(dy0 + ft, ym - ft / 2, BR, 'drum_b1', 'winding drum barrel'); dcyl(ym - ft / 2, ym + ft / 2, FR, 'drum_f1', 'winding drum flange')
    dcyl(ym + ft / 2, dy1 - ft, BR, 'drum_b2', 'winding drum barrel'); dcyl(dy1 - ft, dy1, FR, 'drum_f2', 'winding drum flange')
    def face_features(yf, to, kind):
        """Thin raised features on a +y face that make the rotation readable; one face-on texture serves every copy."""
        def radial(a, r0, r1, w, th, comp, mat=None):
            u = (math.cos(a), math.sin(a)); n = (-u[1], u[0])
            pxz([(dx_ + u[0] * r0 - n[0] * w, dz + u[1] * r0 - n[1] * w), (dx_ + u[0] * r1 - n[0] * w, dz + u[1] * r1 - n[1] * w), (dx_ + u[0] * r1 + n[0] * w, dz + u[1] * r1 + n[1] * w), (dx_ + u[0] * r0 + n[0] * w, dz + u[1] * r0 + n[1] * w)], yf, yf + th, to, comp, '', mat)
        if kind == 'drum':
            for j in range(6):
                a = j * math.pi / 3; radial(a, 0.09, 0.325, 0.012, 0.005, 'drum flange rib' if j else 'drum flange mark (first rib, at +x for angle 0)')
                b = a + math.pi / 6; cyl((dx_ + 0.2 * math.cos(b), yf, dz + 0.2 * math.sin(b)), (dx_ + 0.2 * math.cos(b), yf + 0.002, dz + 0.2 * math.sin(b)), 0.045, to, 'drum lightening hole', '', 'dark', seg=20)
            for j in range(12): b = (j + 0.5) * math.pi / 6; cyl((dx_ + 0.314 * math.cos(b), yf, dz + 0.314 * math.sin(b)), (dx_ + 0.314 * math.cos(b), yf + 0.005, dz + 0.314 * math.sin(b)), 0.011, to, 'drum flange bolt', 'gloss', seg=8)
        else:
            for j in range(8):
                a = j * math.pi / 4; radial(a, 0.085, 0.175, 0.011, 0.002, 'brake disc slot', 'dark')
            radial(math.pi / 8, 0.12, 0.175, 0.02, 0.003, 'brake disc mark (at 22.5 deg for angle 0)')
            for j in range(6): b = j * math.pi / 3; cyl((dx_ + 0.045 * math.cos(b), yf, dz + 0.045 * math.sin(b)), (dx_ + 0.045 * math.cos(b), yf + 0.025, dz + 0.045 * math.sin(b)), 0.009, to, 'brake disc hub bolt', 'gloss', seg=8)
    for k, yf in enumerate(K['drum']['face_y']): face_features(yf, 'drum_face%d' % k, 'drum')
    dcyl(gy1 + 0.0012, dy1 + 0.019, FR + 0.004, 'sweep:drum', 'sweep: winding drum')
    P['drum'] = (dx_, ym, dz)
    # outboard bearing between drum and brake: pedestal with a real bore
    py0, py1 = dy1 + 0.022, dy1 + 0.068
    box((dx_ - 0.09, py0, 0.1), (dx_ + 0.09, py1, dz - 0.07), 'back', 'drum bearing pedestal'); tube((dx_, 0, dz), 'y', py0, py1, 0.085, 0.038, 'back', 'drum bearing cap')
    for u in (-1, 1): cyl((dx_ + u * 0.07, (py0 + py1) / 2, dz - 0.07), (dx_ + u * 0.07, (py0 + py1) / 2, dz + 0.075), 0.01, 'back', 'drum bearing bolt', 'gloss', seg=8)
    # brake: disc on the drum shaft, two shoes that slide +-x by brakeDisc.gap, stands
    BD = H['brakeDisc']; bt = 0.02
    dcyl(dy1 + 0.0195, by_ - bt, 0.035, 'brake_disc', 'drum shaft', 'gloss'); dcyl(by_ - bt, by_ + bt, BD['r'], 'brake_disc', 'brake disc', 'gloss'); dcyl(by_ + bt, by_ + bt + 0.022, 0.065, 'brake_disc', 'brake disc hub')
    dcyl(by_ + bt + 0.022, by_ + bt + 0.036, 0.028, 'brake_disc', 'drum shaft', 'gloss')
    face_features(by_ + bt, 'brake_face', 'brake')
    K['brake'] = dict(r=BD['r'], face_y=by_ + bt, y=[by_ - bt, by_ + bt])
    dcyl(by_ - bt - 0.002, by_ + bt + 0.038, BD['r'] + 0.003, 'sweep:brake_disc', 'sweep: brake disc'); dcyl(dy1 + 0.0192, by_ - bt, 0.0365, 'sweep:brake_disc', 'sweep: brake disc')
    for s, name in ((-1, 'shoe_n'), (1, 'shoe_p')):
        arc = [(dx_ + s * (BD['r'] + 0.0015) * math.cos(math.radians(a)), dz + (BD['r'] + 0.0015) * math.sin(math.radians(a))) for a in range(-28, 29, 7)]
        xo = dx_ + s * (BD['shoeX'] + 0.02); pxz(arc + [(xo, dz + 0.113), (xo, dz - 0.113)], by_ - 0.023, by_ + 0.023, name, 'brake shoe')
        xi = dx_ + s * ((BD['r'] + 0.0015) * math.cos(math.radians(28)) - 0.001); xe = xo + s * (BD['gap'] + 0.001)
        box((min(xi, xe), by_ - 0.0245, dz - 0.115), (max(xi, xe), by_ + 0.0245, dz + 0.115), 'sweep:' + name, 'sweep: brake shoe ' + ('-x' if s < 0 else '+x'))
        sh0 = dx_ + s * (BD['r'] + 0.002); sh1 = dx_ + s * (BD['shoeX'] + 0.055)
        box((min(sh0, sh1), by_ - 0.03, dz - 0.15), (max(sh0, sh1), by_ + 0.03, dz - 0.118), 'back', 'brake stand shelf')
    box((dx_ + BD['shoeX'] + 0.055, by_ - 0.03, 0.1), (dx_ + BD['shoeX'] + 0.11, by_ + 0.03, dz + 0.15), 'back', 'brake stand'); cyl((dx_ + BD['shoeX'] + 0.11, by_, dz), (dx_ + BD['shoeX'] + 0.15, by_, dz), 0.035, 'back', 'brake spring pot', seg=12)
    box((WX, by_ - 0.03, 0.1), (dx_ - BD['shoeX'] - 0.055, by_ + 0.03, dz + 0.15), 'back', 'brake stand')
    # rope tangent points of the design
    r1, r2 = H['rope1'], H['rope2']
    P['rope1Drum'] = (lx(r1[0][0]), cy, r1[0][1]); P['rope1Sheave'] = (lx(r1[1][0]), cy, r1[1][1]); P['rope2Drum'] = (lx(r2[0][0]), cwy, r2[0][1]); P['rope2Sheave'] = (lx(r2[1][0]), cwy, r2[1][1])

    # ---------------------------------------------------------------- tippler: posts with bearings, stub shafts, cradle (movable), chute, cylinder stand
    for s in (-1, 1):
        L_ = 'back' if s < 0 else 'front'; yy = cy + s * 0.62
        rake = 0.0 if s < 0 else 0.22                                  # the near post is raked away from the shaft: upright it would stand in front of the cage
        beam((pvx + rake, yy, 0.08), (pvx, yy, bank - 0.065), 0.1 if s < 0 else 0.08, L_, 'tippler pivot post'); box((pvx + rake - 0.12, yy - 0.12, 0), (pvx + rake + 0.12, yy + 0.12, 0.1), L_, 'footing', 'snow')
        tube((pvx, 0, bank), 'y', yy - 0.05, yy + 0.05, 0.065, 0.032, L_, 'tippler pivot bearing cap')
        ya, yb = cy + s * 0.2045, cy + s * 0.69; cyl((pvx, ya, bank), (pvx, yb, bank), 0.03, L_, 'tippler pivot shaft (stub; the cradle turns on the two stubs)', 'gloss', seg=16)
    PV = (pvx, cy, bank)
    CR = TP['cylinder']['r']; cl = tubL + 0.02                                                     # length of the cradle behind the pivot
    for s in (-1, 1):
        ya, yb = cy + s * 0.14, cy + s * 0.199
        box((pvx - cl, min(ya, yb), bank - 0.06), (pvx - 0.005, max(ya, yb), bank - 0.012), 'cradle', 'tippler cradle side beam'); cyl((pvx, cy + s * 0.156, bank), (pvx, yb, bank), 0.04, 'cradle', 'tippler cradle pivot boss', seg=20)
        box((pvx - cl, cy + s * 0.11 - 0.01, bank - 0.012), (pvx - 0.005, cy + s * 0.11 + 0.01, bank), 'cradle', 'tippler cradle rail', 'gloss')
        box((pvx - 0.068, cy + s * 0.11 - 0.012, bank), (pvx - 0.048, cy + s * 0.11 + 0.012, bank + 0.03), 'cradle', 'tippler cradle wheel stop')
    for lxx in (-cl + 0.02, -0.26, -0.085): box((pvx + lxx, cy - 0.14, bank - 0.045), (pvx + lxx + 0.03, cy + 0.14, bank - 0.012), 'cradle', 'tippler cradle sleeper')
    box((pvx - cl, cy - 0.14, bank - 0.06), (pvx - cl + 0.02, cy + 0.14, bank - 0.045), 'cradle', 'tippler cradle end beam')
    EY = TP['cylinder']['eye']; EYE = (pvx + EY[0], cy, bank + EY[1])     # rod eye in the cradle frame (flat cradle)
    box((EYE[0] - 0.025, cy - 0.14, EYE[2] + CR['eye'] + 0.002), (EYE[0] + 0.025, cy + 0.14, bank - 0.004), 'cradle', 'tippler cradle eye beam')
    for u in (-1, 1): box((EYE[0] - 0.022, cy + u * 0.058 - 0.006, EYE[2] - 0.03), (EYE[0] + 0.022, cy + u * 0.058 + 0.006, EYE[2] + CR['eye'] + 0.002), 'cradle', 'tippler cradle eye lug')
    cyl((EYE[0], cy - 0.066, EYE[2]), (EYE[0], cy + 0.066, EYE[2]), 0.011, 'cradle', 'tippler cradle eye pin', 'gloss', seg=8)
    P['tippler'] = PV; P['bank'] = (cx, cy, bank); P['shaft'] = (cx, cy, 0.1)
    # chute and spoon: floor and walls are closed prisms (the solidified sheets of 005 rendered black on the near side)
    def trough(sg, half, comp, wallh, nearh, cap=9.0, x_wall=None):
        a = (lx(sg[0]), sg[1]); b = (lx(sg[2]), sg[3]); L = math.dist(a, b)
        dxs, dzs = (b[0] - a[0]) / L, (b[1] - a[1]) / L; nd = (dzs * 0.03, -dxs * 0.03)                               # 0.03 below the sliding face
        pxz([a, b, (b[0] + nd[0], b[1] + nd[1]), (a[0] + nd[0], a[1] + nd[1])], cy - half, cy + half, 'back', comp)
        xa = x_wall if x_wall is not None else a[0]; za = a[1] + (xa - a[0]) * dzs / dxs
        pxz([(xa, za), b, (b[0], min(cap, b[1] + wallh)), (xa, min(cap, za + wallh))], cy - half - 0.03, cy - half, 'back', comp)
        pxz([(xa, za), b, (b[0], min(cap, b[1] + nearh)), (xa, min(cap, za + nearh))], cy + half, cy + half + 0.03, 'front', comp)
    trough(SEG[0], 0.2, 'tippler chute', 0.14, 0.06, x_wall=pvx + 0.045)
    ce = (lx(SEG[0][2]), SEG[0][3])
    # the chute is carried from below by two struts off the -x wall of the hopper; they stand under the chute, where the chute itself hides them
    for u in (-1, 1): xs_ = ce[0] - 0.1; zs_ = SEG[0][3] + 0.1 * (SEG[0][1] - SEG[0][3]) / (ce[0] - lx(SEG[0][0])) - 0.034; beam((hc[0] - h1 - 0.02, cy + u * 0.1, z1 + 0.012), (xs_, cy + u * 0.1, zs_ - 0.02), 0.035, 'back', 'chute strut')
    trough(SEG[1], 0.215, 'loading spoon', 0.1, 0.06, z0 - 0.06)
    sa = (lx(SEG[1][0]), SEG[1][1]); box((sa[0] - 0.03, cy - 0.245, sa[1] - 0.05), (sa[0], cy + 0.245, z0 - 0.06), 'back', 'loading spoon back plate')
    # 006.1: the spoon hung in the air (0.039 from its nearest neighbour). It now hangs on two straps from the side walls of the hopper at its
    # outlet end and lies on a bearer under the two guide rails of the slide gate at its back plate; all three stand outside the path of the lump.
    sb_ = lx(SEG[1][2])
    for u, L_ in ((-1, 'back'), (1, 'front')): ya, yb = sorted((cy + u * 0.245, cy + u * 0.26)); box((sb_ - 0.03, ya, SEG[1][3] + 0.01), (sb_, yb, z0 + 0.14), L_, 'loading spoon hanger')
    P['chute_start'] = (lx(SEG[0][0]), cy, SEG[0][1]); P['chute_end'] = (ce[0], cy, ce[1]); P['outlet'] = (lx(SEG[1][2]), cy, SEG[1][3]); P['beltStart'] = (3.9, cy, 0.55)
    # tipping cylinder: trunnion on an open A-frame stand, barrel of fixed length, rod with eye; manifold with the two fixed hose fittings of the design
    cb = TP['cylinder']['base']; CB = (lx(cb[0]), cy, cb[1]); K['CB'] = CB; BARREL, ROD = TP['cylinder']['barrel'], TP['cylinder']['rodLen']; K['EYE0'] = EYE
    for s in (-1, 1):
        L_ = 'back' if s < 0 else 'front'; yy = cy + s * 0.1025
        for u in (-1, 1): beam((CB[0] + u * 0.1, yy, 0.05), (CB[0] + u * 0.016, yy, CB[2] - 0.03), 0.035, L_, 'cylinder stand')
        tube((CB[0], 0, CB[2]), 'y', yy - 0.022, yy + 0.022, 0.045, 0.024, L_, 'cylinder stand boss')
    for zz in (0.5, 1.0):
        for u in (-1, 1): xx = CB[0] + u * (0.1 - 0.084 * (zz - 0.05) / (CB[2] - 0.08)); beam((xx, cy - 0.085, zz), (xx, cy + 0.085, zz), 0.03, 'back', 'cylinder stand tie')
    box((CB[0] - 0.14, cy - 0.17, 0), (CB[0] + 0.14, cy + 0.17, 0.05), 'back', 'cylinder stand footing', 'snow')
    CR = TP['cylinder']['r']; ua = ((EYE[0] - CB[0]) / math.dist(CB, EYE), (EYE[2] - CB[2]) / math.dist(CB, EYE))
    along = lambda d_, dy=0.0: (CB[0] + ua[0] * d_, cy + dy, CB[2] + ua[1] * d_)
    cyl(along(-0.03), along(0.015), CR['barrel'], 'cyl_barrel', 'tipping cylinder barrel', seg=24)
    for d0, d1, ro, ri, nm in ((0.015, BARREL - 0.035, CR['barrel'], 0.031, 'tipping cylinder barrel'), (BARREL - 0.035, BARREL, CR['gland'], 0.0295, 'tipping cylinder gland')):
        o = tube((0, 0, 0), 'z', d0, d1, ro, ri, 'cyl_barrel', nm, seg=24); o.matrix_world = M.Tr(CB) @ M.rot_y((0, 0, 0), -(math.pi / 2 - math.atan2(ua[1], ua[0])))
    cyl((CB[0], cy - 0.128, CB[2]), (CB[0], cy - 0.058, CB[2]), 0.022, 'cyl_barrel', 'tipping cylinder trunnion pin', 'gloss', seg=16); cyl((CB[0], cy + 0.058, CB[2]), (CB[0], cy + 0.128, CB[2]), 0.022, 'cyl_barrel', 'tipping cylinder trunnion pin', 'gloss', seg=16)
    HP = TP['hosePort']
    for k, hs in enumerate(TP['hoses']): pp = along(hs['port']); pq = (pp[0] - ua[1] * HP[1], cy, pp[2] + ua[0] * HP[1]); cyl((pq[0], cy + HP[0] + 0.012, pq[2]), (pq[0], cy + HP[0] - 0.012, pq[2]), 0.014, 'cyl_barrel', 'tipping cylinder port', seg=10); P['hose%d_port' % k] = (pq[0], cy + HP[0], pq[2])
    eb = lambda d_: (EYE[0] - ua[0] * d_, cy, EYE[2] - ua[1] * d_)
    cyl(eb(0.03), eb(ROD), CR['rod'], 'cyl_rod', 'tipping cylinder rod', 'gloss', seg=16); tube((EYE[0], 0, EYE[2]), 'y', cy - CR['eyeY'], cy + CR['eyeY'], CR['eye'], 0.0125, 'cyl_rod', 'tipping cylinder rod eye', seg=20)
    K['cyl'] = dict(barrel=BARREL, rod=ROD)
    fits = [(lx(h_['from'][0]), ly(h_['from'][1]), h_['from'][2]) for h_ in TP['hoses']]
    mbx0, mbx1 = min(f[0] for f in fits) - 0.025, max(f[0] for f in fits) + 0.025; fy, fz = fits[0][1], fits[0][2]
    box((mbx0, fy - 0.015, fz - 0.08), (mbx1, fy + 0.015, fz - 0.02), 'back', 'hydraulic manifold'); box((mbx1 - 0.03, fy + 0.015, fz - 0.07), (mbx1, cy - 0.12, fz - 0.04), 'back', 'hydraulic manifold bracket')
    for k, f in enumerate(fits): cyl((f[0], f[1], f[2] - 0.02), f, 0.012, 'back', 'hydraulic fitting', seg=8); P['hose%d_from' % k] = f
    PPX, PPY = CB[0] - 0.12, 1.3
    box((PPX - 0.2, PPY - 0.15, 0), (PPX + 0.2, PPY + 0.15, 0.3), 'back', 'hydraulic tank'); cyl((PPX - 0.12, PPY, 0.38), (PPX + 0.08, PPY, 0.38), 0.075, 'back', 'hydraulic pump motor', seg=16); box((PPX + 0.08, PPY - 0.06, 0.3), (PPX + 0.17, PPY + 0.06, 0.44), 'back', 'hydraulic pump')
    for u in (-0.02, 0.02):
        q0 = (PPX + 0.125 + u, PPY + 0.06, 0.4); q1 = (q0[0], fy - 0.05 + u, 0.4); q2 = ((mbx0 + mbx1) / 2 + u, q1[1], 0.4); q3 = (q2[0], q1[1], fz - 0.05); q4 = (q2[0], fy - 0.015, fz - 0.05)
        for a, b in ((q0, q1), (q1, q2), (q2, q3), (q3, q4)): cyl(a, b, 0.013, 'back', 'hydraulic pipe', 'gloss', seg=8)
    P['cyl_base'] = CB; P['rod_eye'] = EYE

    # ---------------------------------------------------------------- ore hopper on four columns, slide gate with guide frame and cylinder
    def hq(hwid, z): return [(hc[0] - hwid, hc[1] - hwid, z), (hc[0] + hwid, hc[1] - hwid, z), (hc[0] + hwid, hc[1] + hwid, z), (hc[0] - hwid, hc[1] + hwid, z)]
    zb = z0 + 0.004; mouth = 0.105                                       # the plate slides just under the walls; the +x wall ends higher: the lump leaves under it
    tq, tqo = hq(h1, z1), hq(h1 + 0.04, z1)
    for i, layer in enumerate(['back', 'front', 'front', 'back']):      # walls -y, +x, +y, -x
        j = (i + 1) % 4; zc = zb + (mouth if i == 1 else 0); hb = h0 + (h1 - h0) * (zc - z0) / (z1 - z0); bq, bqo = hq(hb, zc), hq(hb + 0.04, zc)
        solid([bq[i], bq[j], bqo[j], bqo[i]], [tq[i], tq[j], tqo[j], tqo[i]], layer, 'ore hopper')
    # 006.2: guide plate in the foot of the hopper before the -x wall, across the whole width: every lump rolls in front of the start of the loading spoon
    LN = HM['liner']; wz_ = lambda z: h0 + (h1 - h0) * (z - z0) / (z1 - z0); tn_ = LN['t'] * math.sqrt(0.5); lq_ = lambda x, z: [(x, hc[1] - wz_(z), z), (x, hc[1] + wz_(z), z)]
    ox_ = hc[0] - HM['c'][0]; la_, lb_ = lq_(LN['x'] + ox_, LN['z']), lq_(LN['x1'] + ox_, LN['top']); lp_ = [la_[0], la_[1], lb_[1], lb_[0]]
    solid([(p[0] - tn_, p[1], p[2] - tn_) for p in lp_], lp_, 'back', 'hopper guide plate')
    RZ = 1.25; rw = h0 + (h1 - h0) * (RZ + 0.03 - z0) / (z1 - z0) + 0.04 + 0.032       # support ring round the hopper: its inner face clears the wall
    for i, s in enumerate([(-1, -1), (1, -1), (1, 1), (-1, 1)]):
        layer = 'front' if s == (1, 1) else 'back'; beam((hc[0] + s[0] * rw, hc[1] + s[1] * rw, 0.04), (hc[0] + s[0] * rw, hc[1] + s[1] * rw, RZ - 0.03), 0.08, layer, 'hopper column')
        box((hc[0] + s[0] * rw - 0.07, hc[1] + s[1] * rw - 0.07, 0), (hc[0] + s[0] * rw + 0.07, hc[1] + s[1] * rw + 0.07, 0.04), layer, 'footing', 'snow')
    for a, b, layer in FACES: beam((hc[0] + a[0] * rw, hc[1] + a[1] * rw, RZ), (hc[0] + b[0] * rw, hc[1] + b[1] * rw, RZ), 0.06, layer, 'hopper support ring')
    for i, layer in enumerate(['back', 'front', 'front', 'back']):      # stiffening angle round the mouth
        j = (i + 1) % 4; a, b = hq(h1 + 0.055, z1 - 0.02)[i], hq(h1 + 0.055, z1 - 0.02)[j]; beam(a, b, 0.03, layer, 'hopper rim')
    GA = HM['gate']; GS = GA['stroke']; K['gate_stroke'] = GS; pt, pb = z0 + GA['z'][1], z0 + GA['z'][0]; ph = GA['x'][1]; gz = (pt + pb) / 2      # the plate of the design (005 modelled a stroke of 0.34)
    gy1_ = hc[1] + GA['y'][1]; yr = hc[1] + GA['y'][0] - 0.23             # the design plate covers y -0.17 .. 0.15; a tail of 0.23 behind it stays in the guide frame when the gate is shut
    gy0_ = hc[1] + GA['y'][0]                                           # the plate proper (the design rectangle) is one sprite; its tail belongs to the sprite of the rod (the manifest canvas of the plate holds the rectangle only)
    box((hc[0] - ph, gy0_, pb), (hc[0] + ph, gy1_, pt), 'gate_plate', 'gate plate', 'gloss'); box((hc[0] - ph, yr, pb), (hc[0] + ph, gy0_, pt), 'gate_rod', 'gate plate tail', 'gloss'); box((hc[0] - 0.02, yr - 0.03, pb + 0.002), (hc[0] + 0.02, yr, pt - 0.002), 'gate_rod', 'gate plate clevis')
    cyl((hc[0], yr - 0.03, gz), (hc[0], yr - 0.4, gz), 0.016, 'gate_rod', 'gate cylinder rod', 'gloss', seg=12)
    by0, by1 = yr - 0.74, yr - 0.38
    tube((hc[0], 0, gz), 'y', by0, by1, 0.04, 0.02, 'back', 'gate cylinder'); cyl((hc[0], by0 - 0.02, gz), (hc[0], by0, gz), 0.04, 'back', 'gate cylinder', seg=16)
    gf0, gf1 = yr - GS - 0.04, hc[1] - h0 - 0.045                          # guide frame behind the hopper outlet (the lump leaves towards +x, nothing may stand beside the outlet)
    for u in (-1, 1):
        ge = gy1_ if u < 0 else gf1                                     # 006.1: the guide on the far side (-x) runs on under the outlet to the end of the shut plate; the side the lump leaves by (+x) stays free
        xa, xb_ = hc[0] + u * (ph + 0.005), hc[0] + u * (ph + 0.035); box((min(xa, xb_), gf0, pb - 0.016), (max(xa, xb_), ge, pt + 0.004), 'back', 'gate guide')
        xc_ = hc[0] + u * (ph - 0.012); box((min(xa, xc_), gf0, pb - 0.016), (max(xa, xc_), ge, pb - 0.003), 'back', 'gate guide')
    fcy = hc[1] - (h1 - 0.03)
    beam((hc[0] - (h1 - 0.03), fcy, pb - 0.041), (hc[0] + (h1 - 0.03), fcy, pb - 0.041), 0.05, 'back', 'gate guide beam'); box((hc[0] - 0.2, gf0, pb - 0.03), (hc[0] + 0.2, gf0 + 0.03, pb - 0.016), 'back', 'gate guide')
    # 006.1: bearer under the two guide rails, in the plane of the far side wall of the loading spoon: the back plate of the spoon is fixed to it
    box((hc[0] - ph - 0.035, cy - 0.24, pb - 0.046), (hc[0] + ph + 0.035, cy - 0.215, pb - 0.016), 'back', 'loading spoon bearer')
    beam((hc[0], by0 + 0.05, 0), (hc[0], by0 + 0.05, gz - 0.04), 0.05, 'back', 'gate cylinder post'); box((hc[0] - 0.06, by0 + 0.02, 0), (hc[0] + 0.06, by0 + 0.08, 0.04), 'back', 'footing', 'snow')
    box((hc[0] - 0.04, by1 - 0.06, pb - 0.016), (hc[0] + 0.04, by1 - 0.02, gz - 0.04), 'back', 'gate cylinder saddle')
    box((hc[0] - ph - 0.003, yr - GS - 0.032, pb - 0.0015), (hc[0] + ph + 0.003, gy1_ + 0.002, pt + 0.0015), 'sweep:gate', 'sweep: gate plate')
    cyl((hc[0], yr - 0.03, gz), (hc[0], yr - 0.4 - GS - 0.005, gz), 0.018, 'sweep:gate', 'sweep: gate plate', seg=24)
    P['hopperTop'] = (hc[0], hc[1], z1); P['gate'] = (hc[0], hc[1], z0)
    M.LAMPS.append(dict(name='engine house window', at=[0.163, hy1 - 0.35, 0.875]))
    # lamp over the tippler on the far bank railing post
    lp = (x1b - 0.02, cy - 0.4); beam((lp[0], lp[1], bank + 0.5), (lp[0], lp[1], bank + 0.95), 0.03, 'back', 'lamp post', '', True, seg=10); beam((lp[0], lp[1], bank + 0.93), (lp[0] + 0.16, lp[1] + 0.1, bank + 0.93), 0.025, 'back', 'lamp bracket')
    box((lp[0] + 0.11, lp[1] + 0.06, bank + 0.86), (lp[0] + 0.21, lp[1] + 0.14, bank + 0.915), 'back', 'lamp glass (tippler)', 'light'); M.LAMPS.append(dict(name='tippler lamp', at=[lp[0] + 0.16, lp[1] + 0.1, bank + 0.89]))

    # ---------------------------------------------------------------- cage: modelled at the bank; split into what stands behind and in front of a tub inside it
    cxa, cxb = cx - hw + 0.005, cx + hw - 0.005; cya, cyb = cy - hw, cy + hw; ct = bank + C['h']        # 0.005 narrower than the envelope: the drawn-back keps stand at the envelope
    # floor: a plate with two pockets at the -y side; over each pocket a chair whose underside (z = bank) lands on a keps bolt
    kx = KP['tip'] - KP['stroke'] - 0.012; ky0, ky1 = kb_y - kby - 0.012, kb_y + kby + 0.012
    box((cxa, ky1, bank - 0.01), (cxb, cyb, bank - 0.004), 'cage_back', 'cage floor'); box((cx - kx, cya, bank - 0.01), (cx + kx, ky1, bank - 0.004), 'cage_back', 'cage floor')
    for u in (-1, 1):
        xa, xb = sorted((cx + u * kx, cx + u * (hw - 0.005))); box((xa, cya, bank - 0.01), (xb, ky0, bank - 0.004), 'cage_back', 'cage floor')
        box((xa - 0.006, cya + 0.03, bank), (xb, ky1 + 0.004, bank + 0.012), 'cage_back', 'cage keps chair')
    for s in (-1, 1): box((cxa, cy + s * 0.11 - 0.01, bank - 0.004), (cxb, cy + s * 0.11 + 0.01, bank), 'cage_back', 'cage rail', 'gloss')
    for to, ya, yb in (('cage_back', cya, cya + 0.04), ('cage_front', cyb - 0.04, cyb)):
        box((cxa, ya + (0.0 if to == 'cage_back' else 0.01), bank - 0.004), (cxb, yb - (0.01 if to == 'cage_back' else 0.0), bank + 0.06), to, 'cage sill')
        for xa in (cxa, cxb - 0.04): box((xa, ya, bank + 0.06), (xa + 0.04, yb, ct - 0.06), to, 'cage post')
        box((cxa + 0.04, ya + 0.005, bank + 0.43), (cxb - 0.04, yb - 0.005, bank + 0.47), to, 'cage side rail')
        box((cxa, ya, ct - 0.06), (cxb, yb, ct - 0.01), 'cage_front', 'cage roof frame')
        ys = ya - 0.0035 if to == 'cage_back' else ya + 0.005              # slipper shoes bear on the inner faces of the two guide rails
        for zz in (bank + 0.02, ct - 0.14): box((cxa - 0.055, ys, zz), (cxa, ys + 0.0385, zz + 0.08), to, 'cage guide shoe')
        yc = ya + 0.04 if to == 'cage_back' else ya - 0.06
        box((cxa, yc, ct - 0.18), (cxa + 0.06, yc + 0.06, ct - 0.06), to, 'cage safety catch housing')
    beam((cxa + 0.04, cya + 0.02, bank + 0.06), (cxb - 0.04, cya + 0.02, bank + 0.43), 0.02, 'cage_back', 'cage brace')
    for xa in (cxa, cxb - 0.04): box((xa, cya + 0.04, ct - 0.06), (xa + 0.04, cyb - 0.04, ct - 0.01), 'cage_front', 'cage roof frame')
    box((cxa, cya, ct - 0.01), (cxb, cyb, ct), 'cage_front', 'cage roof')
    hg = H['rope']['hanger']
    box((cx - 0.06, cy - 0.06, ct), (cx + 0.06, cy + 0.06, ct + 0.015), 'cage_front', 'cage drawbar'); cyl((cx, cy, ct + 0.015), (cx, cy, ct + hg), 0.02, 'cage_front', 'cage drawbar (rope socket)', seg=12)
    for u in (-1, 1): beam((cx + u * 0.18, cy, ct + 0.006), (cx + u * 0.012, cy, ct + hg - 0.03), 0.018, 'cage_front', 'cage drawbar')
    P['cage_anchor'] = (cx, cy, bank); P['cage_rope'] = (cx, cy, ct + hg)
    zlo, zhi = C['zBottom'] - 0.012, bank + C['overshoot'] + C['h'] + hg + 0.012
    box((cxa - 0.0565, cya - 0.0045, zlo), (cxb + 0.002, cyb + 0.0045, zhi), 'sweep:cage', 'sweep: cage')
    box((rb1 + 0.0005, ry_ - 0.072, rz_ - 0.054), (cxa - 0.05, ry_ + 0.072, rz_ + 0.09), 'sweep:ram', 'sweep: tub ram')       # the ram between its barrel and the cage (pawl lifted included)
    cyl((rb0 + 0.012, ry_, rz_), (rb1 + 0.002, ry_, rz_), 0.0465, 'sweep:ram', 'sweep: tub ram', seg=32)                          # the first stage inside the bore of the fixed barrel

    # ---------------------------------------------------------------- counterweight: modelled with its base at z = 0; slabs in a frame, socket, slipper shoes
    CW = H['counter']; cwh, chw = CW['h'], CW['w'] / 2
    box((cx - chw, cwy - chw, 0), (cx + chw, cwy + chw, 0.03), 'counter', 'counterweight frame')
    for i in range(6): zz = 0.036 + i * 0.09; box((cx - chw + 0.005, cwy - chw + 0.005, zz), (cx + chw - 0.005, cwy + chw - 0.005, zz + 0.082), 'counter', 'counterweight slab')
    box((cx - chw, cwy - chw, 0.576), (cx + chw, cwy + chw, 0.61), 'counter', 'counterweight frame')
    for u in (-1, 1): box((cx + u * (chw - 0.0025) - 0.0025, cwy - 0.03, 0.03), (cx + u * (chw - 0.0025) + 0.0025, cwy + 0.03, 0.576), 'counter', 'counterweight frame'); box((cx - 0.03, cwy + u * (chw - 0.0025) - 0.0025, 0.03), (cx + 0.03, cwy + u * (chw - 0.0025) + 0.0025, 0.576), 'counter', 'counterweight frame')
    box((cx - 0.04, cwy - 0.015, 0.61), (cx + 0.04, cwy + 0.015, 0.64), 'counter', 'counterweight rope socket'); cyl((cx, cwy, 0.61), (cx, cwy, cwh), 0.02, 'counter', 'counterweight rope socket', seg=12)
    g0, g1 = CG[0], CG[1]
    for zz in (0.08, 0.45):
        box((g0[0] + GT / 2 + 0.004, cwy - 0.025, zz), (cx - chw + 0.001, cwy + 0.025, zz + 0.08), 'counter', 'counterweight guide shoe'); box((cx + chw - 0.001, cwy - 0.025, zz), (g1[0] - GT / 2 - 0.004, cwy + 0.025, zz + 0.08), 'counter', 'counterweight guide shoe')
        box((g0[0] - GT / 2 - 0.002, cwy + GT / 2 + 0.002, zz), (cx - chw + 0.001, cwy + GT / 2 + 0.028, zz + 0.08), 'counter', 'counterweight guide shoe')
    P['counter_anchor'] = (cx, cwy, 0.0); P['counter_rope'] = (cx, cwy, cwh)
    czl = bank - (bank + C['overshoot'] - C['zBottom']) - CW['drop'] - 0.012; czh = bank - CW['drop'] + cwh + 0.012
    xa, xb_, xc_ = g0[0] - GT / 2 - 0.0035, g0[0] + GT / 2 + 0.0025, g1[0] - GT / 2 - 0.0025
    pxy([(xb_, cwy - chw - 0.002), (xc_, cwy - chw - 0.002), (xc_, cwy + chw + 0.002), (xa, cwy + chw + 0.002), (xa, cwy + GT / 2 + 0.001), (xb_, cwy + GT / 2 + 0.001)], czl, czh, 'sweep:counter', 'sweep: counterweight')

    # ---------------------------------------------------------------- tub: modelled in the cage at the bank; body split for the ore, end door as a flat leaf, four wheels
    DL = TP['door']['len']; tl2 = tubL / 2; tx0, tx1 = cx - tl2, cx + tl2; ty0, ty1 = cy - tubW / 2, cy + tubW / 2; tft, ttop = bank + tubF, bank + tubH; wt = 0.018
    box((tx0, ty0, tft - 0.014), (tx1 - 0.006, ty1, tft), 'tub_back', 'tub floor'); box((tx0, ty0, tft), (tx1 - 0.006, ty0 + wt, ttop), 'tub_back', 'tub body'); box((tx0, ty0 + wt, tft), (tx0 + 0.02, ty1 - wt, ttop), 'tub_back', 'tub body')
    box((tx0, ty1 - wt, tft), (tx1 - 0.006, ty1, ttop), 'tub_front', 'tub body')
    PIN = RM['pawl']['pin']; pnx, pnz = cx + tl2 + 0.005 + PIN[0], bank + PIN[1]            # coupling pin of the design (tub frame), 0.01 behind the rear wall
    cyl((pnx, cy - 0.07, pnz), (pnx, cy + 0.07, pnz), 0.004, 'tub_back', 'tub coupling pin (the ram pawl hooks behind it)', 'gloss', seg=8)
    for u in (-1, 1): box((pnx - 0.0055, cy + u * 0.036 - 0.004, pnz - 0.012), (tx0, cy + u * 0.036 + 0.004, pnz + 0.012), 'tub_back', 'tub coupling lug')
    K['tub_pin'] = (pnx, cy, pnz)
    for s in (-1, 1): box((tx0 + 0.025, cy + s * 0.075 - 0.015, bank + 0.012), (tx1 - 0.03, cy + s * 0.075 + 0.015, tft - 0.014), 'tub_back', 'tub sole bar')
    TW = TP['wheels']; WR = TW['r']; wheels = []
    for wx in (TW['lx'][1] + tl2 + 0.005, TW['lx'][0] + tl2 + 0.005):
        for s in (-1, 1):
            c = (cx + wx, cy + s * TW['y'], bank + TW['z']); wheels.append(c)
            cyl((c[0], c[1] - 0.015, c[2]), (c[0], c[1] + 0.015, c[2]), WR - 0.001, 'tub_back', 'tub wheel', 'gloss', seg=20)
            box((c[0] - 0.036, c[1] - 0.02, tft), (c[0] + 0.036, c[1] + 0.02, bank + 2 * WR + 0.006), 'tub_back', 'tub wheel arch')
    K['tub_wheels'] = wheels; K['tub_wheel_r'] = WR
    dh = (cx + tl2 + 0.005 + TP['door']['hinge'][0], cy, bank + TP['door']['hinge'][1]); K['door_hinge'] = dh; K['door'] = dict(len=DL, half=tubW / 2 - 0.003)
    box((tx1 - 0.005, ty0 + 0.003, ttop - DL), (tx1, ty1 - 0.003, ttop - 0.001), 'tub_door', 'tub end door')
    # 006.1: the door is a top-hung flap (no latch: its weight keeps it shut on the level tub). Hinge pin over its upper edge, in a lug on each side wall
    cyl((tx1 - 0.0025, ty0, ttop + 0.003), (tx1 - 0.0025, ty1, ttop + 0.003), 0.0025, 'tub_front', 'tub door hinge pin', 'gloss', seg=8)
    box((tx1 - 0.009, ty0, ttop - 0.004), (tx1, ty0 + 0.0025, ttop + 0.006), 'tub_back', 'tub door hinge lug'); box((tx1 - 0.009, ty1 - 0.0025, ttop - 0.004), (tx1, ty1, ttop + 0.006), 'tub_front', 'tub door hinge lug'); P['tub_anchor'] = (cx + tl2 + 0.005, cy, bank)
    K['tub'] = dict(x0=-tl2, x1=tl2, half=tubW / 2, top=tubH)

    # ---------------------------------------------------------------- swept volumes that need the positions above
    # tub and ram on the bank (beyond the cage) and tipping on the cradle: one hull in the x-z plane
    def hull(points):
        pts = sorted(set((round(p[0], 6), round(p[1], 6)) for p in points))
        def half(ps):
            h = []
            for p in ps:
                while len(h) >= 2 and (h[-1][0] - h[-2][0]) * (p[1] - h[-2][1]) - (h[-1][1] - h[-2][1]) * (p[0] - h[-2][0]) <= 0: h.pop()
                h.append(p)
            return h
        lo, up = half(pts), half(pts[::-1]); return lo[:-1] + up[:-1]
    def swing(rect, pivot, a0, a1, n=26, sign=-1):
        """Corners of a rectangle [(lx0, lz0), (lx1, lz1)] in a frame that turns about pivot (x, z) from a0 to a1 (cradle convention)."""
        out = []
        for i in range(n + 1):
            th = a0 + (a1 - a0) * i / n; c, s = math.cos(th), math.sin(th)
            for qx in (rect[0][0], rect[1][0]):
                for qz in (rect[0][1], rect[1][1]): out.append((pivot[0] + qx * c + qz * s, pivot[1] - qx * s + qz * c))
        return out
    MT = TP['maxTilt']; xT = lx(TP['xTip'])
    tubrect = [(-tubL - 0.012, 0.0005), (0.0005, tubH + 0.02)]
    pts = swing(tubrect, (pvx, bank), 0, MT) + [(cx + hw - 0.003, bank + 0.0005), (cx + hw - 0.003, bank + tubH + 0.02), (pvx, bank + 0.0005)]       # 006.1: as high as the tub rectangle (the hinge pin of the door lies over the rim)
    DH = TP['door']['hinge']; K['door_max'] = 0.9                         # the door may swing this far beyond plumb (the ore pushes it)
    pxz(hull(pts), cy - tubW / 2 - 0.004, cy + tubW / 2 + 0.004, 'sweep:bank', 'sweep: tub and ram on the bank, tub tipping')
    dpts = []
    for i in range(27):
        th = MT * i / 26; hx_ = pvx + DH[0] * math.cos(th) + DH[1] * math.sin(th); hz_ = bank - DH[0] * math.sin(th) + DH[1] * math.cos(th)
        dpts += [(hx_ - 0.008, hz_ + 0.004), (hx_ + 0.004, hz_ + 0.004)]
        for j in range(13): w = -0.02 + (K['door_max'] + 0.02) * j / 12; dpts.append((hx_ + (DL + 0.004) * math.sin(w) + 0.004 * math.cos(w), hz_ - (DL + 0.004) * math.cos(w) + 0.004 * math.sin(w))); dpts.append((hx_ + (DL + 0.004) * math.sin(w) - 0.008 * math.cos(w), hz_ - (DL + 0.004) * math.cos(w) - 0.008 * math.sin(w)))
    pxz(hull(dpts), cy - tubW / 2 - 0.001, cy + tubW / 2 + 0.001, 'sweep:bank', 'sweep: tub and ram on the bank, tub tipping')
    crect = [(-cl - 0.003, -0.063), (-0.002, 0.033)]
    boss = [(pvx + 0.0415 * math.cos(i * math.pi / 16), bank + 0.0415 * math.sin(i * math.pi / 16)) for i in range(32)]
    pxz(hull(swing(crect, (pvx, bank), 0, MT) + boss), cy - 0.2015, cy + 0.2015, 'sweep:cradle', 'sweep: tippler cradle')
    lugrect = [(EY[0] - 0.024, EY[1] - 0.032), (EY[0] + 0.024, -0.03)]
    for u in (-1, 1): pxz(hull(swing(lugrect, (pvx, bank), 0, MT)), cy + u * 0.058 - 0.0085, cy + u * 0.058 + 0.0085, 'sweep:cradle', 'sweep: tippler cradle')
    # barrel and rod: sample the pose function itself
    bp, rp = [], []
    for i in range(27):
        th = MT * i / 26; e = M.eye_point(th); L = math.dist(CB, e); u = ((e[0] - CB[0]) / L, (e[2] - CB[2]) / L); n = (-u[1], u[0])
        for d_, w in ((-0.032, 0.072), (BARREL + 0.002, 0.072)): bp += [(CB[0] + u[0] * d_ + n[0] * w, CB[2] + u[1] * d_ + n[1] * w), (CB[0] + u[0] * d_ - n[0] * w, CB[2] + u[1] * d_ - n[1] * w)]
        for d_, w in ((L - ROD - 0.002, 0.0295), (L - 0.045, 0.0295), (L - 0.0449, 0.0415), (L + 0.0415, 0.0415)): rp += [(CB[0] + u[0] * d_ + n[0] * w, CB[2] + u[1] * d_ + n[1] * w), (CB[0] + u[0] * d_ - n[0] * w, CB[2] + u[1] * d_ - n[1] * w)]
    pxz(hull(bp), cy - 0.0715, cy + 0.0715, 'sweep:cylinder', 'sweep: tipping cylinder'); cyl((CB[0], cy - 0.1295, CB[2]), (CB[0], cy + 0.1295, CB[2]), 0.0232, 'sweep:cylinder', 'sweep: tipping cylinder', seg=32)
    pxz(hull(rp), cy - CR['eyeY'] - 0.0015, cy + CR['eyeY'] + 0.0015, 'sweep:cylinder', 'sweep: tipping cylinder')
    K['MT'] = MT; K['xTip'] = xT
    # ropes (drawn by the game): thin ribbons along the two rope paths
    FL = H['rope']['pitch'] * ((bank + C['overshoot'] - C['zBottom']) / Rd) / (4 * math.pi) + ROPE / 2 + 0.004     # half fleet travel + rope radius
    def span(pa, pb, yy, to, comp):
        L = math.dist(pa, pb); u = ((pb[0] - pa[0]) / L, (pb[2] - pa[2]) / L); n = (-u[1] * 0.012, u[0] * 0.012); a = (pa[0] - u[0] * 0.02, pa[2] - u[1] * 0.02); b = (pb[0] + u[0] * 0.01, pb[2] + u[1] * 0.01)
        pxz([(a[0] - n[0], a[1] - n[1]), (b[0] - n[0], b[1] - n[1]), (b[0] + n[0], b[1] + n[1]), (a[0] + n[0], a[1] + n[1])], yy - FL, yy + FL, to, comp)
    for k, yy, top in ((1, cy, P['cage_rope']), (2, cwy, P['counter_rope'])):
        pd, ps_ = P['rope%dDrum' % k], P['rope%dSheave' % k]; a_t = math.atan2(ps_[2] - axle, ps_[0] - sx)
        g = 'rope%da' % k
        span(pd, ps_, yy, 'sweep:' + g, 'sweep: rope %d, drum to sheave and round the sheave' % k)
        lathe((sx, yy, axle), 'y', [(GB + 0.0005, -0.0115), (R + ROPE / 2 + 0.004, -0.0115), (R + ROPE / 2 + 0.004, 0.0115), (GB + 0.0005, 0.0115)], 'sweep:' + g, 'sweep: rope %d, drum to sheave and round the sheave' % k, seg=96, sector=(-0.02, a_t + 0.03))
        zl = (C['zBottom'] + C['h'] + hg - 0.01) if k == 1 else czl + cwh
        box((cx - 0.012, yy - 0.012, zl), (cx + 0.012, yy + 0.012, axle), 'sweep:rope%dv' % k, 'sweep: rope %d, hanging part' % k)
    K['fleet_half'] = FL
    # ore (drawn by the game): flight from the tub over the chute, hopper content, lump on the spoon; belt inside the plot
    ch0 = (lx(SEG[0][0]), SEG[0][1]); r_ = D['LUMP']
    pxz([(ch0[0] + 0.012, ch0[1] + 0.003), (ce[0] - 0.002, ce[1] + 0.012), (hc[0] + h1 - 0.012, z1 + 0.004), (hc[0] + h1 - 0.012, bank + 0.1), (pvx + 0.3, bank + 0.42), (ch0[0] + 0.012, bank + 0.42)], cy - 0.195, cy + 0.195, 'sweep:ore_flight', 'sweep: ore leaving the tub, on the chute and falling into the hopper')
    hb = lambda z: h0 + (h1 - h0) * (z - z0) / (z1 - z0)
    # the swept volume of the ore ends 0.004 before the walls and before the guide plate (a five-sided body between the two side walls)
    zl_ = zb + 0.004; xl_ = lambda z: LN['x'] + ox_ + (z - LN['z']) * (LN['x1'] - LN['x']) / (LN['top'] - LN['z']) + 0.006; zt_ = next(z for z in [LN['z'] + i * 0.001 for i in range(1, 400)] if hc[0] - hb(z) + 0.004 >= xl_(z))
    sw_ = [(xl_(zl_), zl_), (hc[0] + hb(zl_) - 0.004, zl_), (hc[0] + h1 - 0.004, z1), (hc[0] - h1 + 0.004, z1), (hc[0] - hb(zt_) + 0.004, zt_)]
    solid([(x, hc[1] - hb(z) + 0.004, z) for x, z in sw_], [(x, hc[1] + hb(z) - 0.004, z) for x, z in sw_], 'sweep:ore_hopper', 'sweep: ore in the hopper')
    s0, s1 = (lx(SEG[1][0]), SEG[1][1]), (lx(SEG[1][2]), SEG[1][3])
    pxz([(s0[0] + 0.005, s0[1] + 0.006), (s1[0] + 0.005, s1[1] + 0.006), (s1[0] + 0.23, s1[1] - 0.09), (s1[0] + 0.23, z0), (hc[0] + hb(zb + mouth) + 0.008, zb + mouth - 0.006), (s0[0] + 0.005, zb + mouth - 0.006)], cy - h0 + 0.005, cy + h0 - 0.005, 'sweep:ore_spoon', 'sweep: lump under the gate and on the spoon')
    B = D['belt']; T0 = (lx(B['T0'][0]), B['T0'][1]); bt_ = B['t']
    bz = lambda x: T0[1] + (x - T0[0]) * bt_[1] / bt_[0]
    bx0, bx1 = T0[0] - B['pulleyR'] - 0.01, 4.02; bw = B['width'] / 2 + 0.01
    pxz([(bx0, bz(bx0) - B['returnDrop'] - 0.03), (bx1, bz(bx1) - B['returnDrop'] - 0.03), (bx1, bz(bx1) + 0.014), (bx0, bz(bx0) + 0.014)], cy - bw, cy + bw, 'sweep:belt', 'sweep: belt inside the plot')
    xo = s1[0] + 0.03; pxz([(xo, bz(xo) + 0.014), (bx1, bz(bx1) + 0.014), (bx1, bz(bx1) + 2 * r_ + 0.03), (xo, bz(xo) + 2 * r_ + 0.03)], cy - h0 - 0.02, cy + h0 + 0.02, 'sweep:belt', 'sweep: belt inside the plot')
    K['belt'] = dict(T0=T0, t=bt_, x1=bx1, half=B['width'] / 2)
    K['sweeps_of'] = dict(coupling=['coupling'], shoe_n=['shoe_n'], shoe_p=['shoe_p'], keps_n=['keps_n'], keps_p=['keps_p'], cage=['cage'], counter=['counter'],
                          ram_tube=['ram', 'cage', 'bank'], ram_head=['ram', 'cage', 'bank'], pawl=['ram', 'cage', 'bank'], tub=['cage', 'bank'], door=['cage', 'bank'], cradle=['cradle'],
                          barrel=['cylinder'], rod=['cylinder'], gate=['gate'], bankgate=['bankgate'], sheave1=['sheave1'], sheave2=['sheave2'])
    if M.variant != 40: import mine_looks; mine_looks.refit(M)              # ALPHA 08A: another look round the same machine
    # 006.1: one object per place. Adjoining runs of railings and fences each emitted their shared corner post; the second copy is removed.
    M.vl.update(); seen = set(); K['removed_duplicates'] = []
    for r in list(M.OBJ):
        o = r['o']; key = (r['comp'], r['to'], len(o.data.vertices), tuple(round(c, 5) for v in o.bound_box for c in (o.matrix_world @ Vector(v))))
        if key in seen: K['removed_duplicates'].append(r['comp']); M.OBJ.remove(r); bpy.data.objects.remove(o)
        else: seen.add(key)
    M.freeze()
    return M
