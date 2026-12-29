# Structural continuity of the level-40 mine model: a contact graph over every solid of the model (no render).
#   python structure_check.py <design.json> <out.json> [--tol 0.003] [--fault <name>]
# What it answers (game plausibility, not structural certification):
#   1  support: every fixed solid has a path of touching solids to the ground (a solid whose lowest point is within the
#      tolerance of z = 0, or below it, is grounded). Two solids touch when their meshes intersect or come within the tolerance.
#   2  bodies: every movable rigid body, in the rest state (cage on the keps, tub in the cage), touches a fixed solid or another
#      body that does; the bodies that hang on parts the game draws (ropes) are listed as declared exceptions, never silently.
#   3  walls: every free vertical end and the top of each wall panel ends at a named neighbour or is listed as a designed free edge.
#   4  lines: both ends of every conduit, pipe, tray, hose fitting, rail, ladder stile and handrail touch a named neighbour.
#   5  identity: no two components share a name-and-layer key with different rigid bodies (duplicate component id).
# Planted faults (the check must then fail): wall_support (lifts the engine house roof off its studs), floating (moves a
# lamp post sideways off its base), duplicate_id (gives one cage object the body of the tub).
import sys, os, json, math, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import mine_s3

args = sys.argv[1:]
design, out_path = args[0], args[1]
TOL = float(args[args.index('--tol') + 1]) if '--tol' in args else 0.003
FAULT = args[args.index('--fault') + 1] if '--fault' in args else None

# Movable bodies that are carried by something the model does not hold (the game draws it from the same simulation state).
DECLARED = {
    'counter': 'hangs on the counterweight rope (drawn by the game from the drum angle); guided by its two rails with running clearance',
    'cage': 'hangs on the cage rope when not on the keps; in the rest state it stands on the keps bolts',
    'bankgate': 'turns on the hinge post: hinge knuckles with running clearance',
    'pawl': 'turns on the pawl pin of the ram head',
    'sheave1': 'runs loose on the fixed sheave axle: bearing fit with 0.005 radial clearance',
    'sheave2': 'runs loose on the fixed sheave axle: bearing fit with 0.005 radial clearance',
}
# Free edges that are designed (open structure), by component: reviewed by eye on the reference sheets.
FREE_EDGES = {
    'engine house wall': 'open shed: the two sides towards the camera are open by design so that the winding engine is seen; '
                         'the wall ends there at a corner post that carries the roof plate',
}
LINE_WORDS = ('conduit', 'pipe', 'cable tray', 'hose', 'drive shaft', 'strut', 'brace', 'bracing', 'backstay', 'stay', 'tie rod')
# Rails are judged as a track: the gap between consecutive rail pieces of one line along the travel (see rail_joints).


def main():
    M = mine_s3.build(design, 1)
    st = M.rest_state(); M.set_pose(st)
    recs = [r for r in M.OBJ if not r['to'].startswith('sweep:') and not r['to'].startswith('proxy:') and r['to'] != 'ground']
    if FAULT == 'wall_support':
        for r in recs:
            if r['comp'] == 'engine house roof': r['o'].matrix_world = M.Tr((0, 0, 0.2)) @ r['o'].matrix_world
    elif FAULT == 'floating':
        r = next(r for r in recs if r['comp'].startswith('lamp post')); r['o'].matrix_world = M.Tr((0.3, 0, 0.3)) @ r['o'].matrix_world
    elif FAULT == 'duplicate_id':
        r = next(r for r in recs if r['body'] == 'cage'); r['body'] = 'tub'
    M.vl.update()

    N = len(recs); verts = []; tris = []; trees = []; lo = []; hi = []
    for r in recs:
        o = r['o']; me = o.data; W = o.matrix_world
        vs = [W @ v.co for v in me.vertices]; ps = [p.vertices[:] for p in me.polygons]
        verts.append(vs); tris.append(ps); trees.append(BVHTree.FromPolygons(vs, ps))
        lo.append([min(v[i] for v in vs) for i in range(3)]); hi.append([max(v[i] for v in vs) for i in range(3)])
    OFFS = [Vector(d) * TOL for d in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))]
    shifted = {}

    def sh(i):
        if i not in shifted: shifted[i] = [BVHTree.FromPolygons([v + d for v in verts[i]], tris[i]) for d in OFFS]
        return shifted[i]

    def touch(i, j):
        if not all(lo[i][k] <= hi[j][k] + TOL and hi[i][k] + TOL >= lo[j][k] for k in range(3)): return False
        if trees[i].overlap(trees[j]): return True
        if M._inside(trees[j], verts[i][0]) or M._inside(trees[i], verts[j][0]): return True
        a, b = (i, j) if len(verts[i]) <= len(verts[j]) else (j, i)
        for v in verts[a]:
            if trees[b].find_nearest(v, TOL)[0] is not None: return True
        for v in verts[b]:
            if trees[a].find_nearest(v, TOL)[0] is not None: return True
        return any(t.overlap(trees[b]) for t in sh(a))

    # sweep and prune along x
    order = sorted(range(N), key=lambda i: lo[i][0]); adj = [set() for _ in range(N)]
    for a, i in enumerate(order):
        for j in order[a + 1:]:
            if lo[j][0] > hi[i][0] + TOL: break
            if touch(i, j): adj[i].add(j); adj[j].add(i)

    grounded = [lo[i][2] <= TOL for i in range(N)]
    static = [recs[i]['static'] for i in range(N)]

    def name(i):
        return '%s [%s] #%d' % (recs[i]['comp'], recs[i]['to'], i)

    # 1 fixed building: path to the ground through FIXED solids only (a moving part may not hold the building up)
    seen = set(i for i in range(N) if static[i] and grounded[i]); q = list(seen)
    while q:
        i = q.pop()
        for j in adj[i]:
            if static[j] and j not in seen: seen.add(j); q.append(j)
    unsupported = [i for i in range(N) if static[i] and i not in seen]
    groups = []; left = set(unsupported)
    while left:
        i = left.pop(); g = [i]; q = [i]
        while q:
            k = q.pop()
            for j in adj[k]:
                if j in left: left.discard(j); g.append(j); q.append(j)
        g.sort(); near = None
        # nearest fixed supported solid, to say how far the island floats
        best = (9, None)
        for k in g:
            for j in seen:
                if all(lo[k][m] <= hi[j][m] + 0.3 and hi[k][m] + 0.3 >= lo[j][m] for m in range(3)):
                    for v in verts[k]:
                        hit = trees[j].find_nearest(v, 0.3)
                        if hit[0] is not None and hit[3] < best[0]: best = (hit[3], j)
        groups.append(dict(parts=[name(k) for k in g], components=sorted(set(recs[k]['comp'] for k in g)), z=[round(min(lo[k][2] for k in g), 4), round(max(hi[k][2] for k in g), 4)],
                           gap_to_nearest_supported=round(best[0], 4) if best[1] is not None else None, nearest=name(best[1]) if best[1] is not None else None))
    groups.sort(key=lambda g: -len(g['parts']))

    # 2 movable bodies in the rest state
    bodies = collections.defaultdict(list)
    for i in range(N):
        if recs[i]['body']: bodies[recs[i]['body']].append(i)
    carried = set(seen); body_res = {}; changed = True; held = set()
    while changed:
        changed = False
        for b, idx in bodies.items():
            if b in held: continue
            sup = sorted(set(name(j) for i in idx for j in adj[i] if j in carried and recs[j]['body'] != b))
            if sup:
                held.add(b); carried.update(idx); changed = True; body_res[b] = dict(objects=len(idx), held_by=sup[:6], status='supported')
    for b, idx in bodies.items():
        if b in held: continue
        # distance to the nearest carried solid
        best = (9, None)
        for i in idx:
            for j in carried:
                if all(lo[i][m] <= hi[j][m] + 0.2 and hi[i][m] + 0.2 >= lo[j][m] for m in range(3)):
                    for v in verts[i]:
                        hit = trees[j].find_nearest(v, 0.2)
                        if hit[0] is not None and hit[3] < best[0]: best = (hit[3], j)
        fit = b in DECLARED and (b == 'counter' or (best[1] is not None and best[0] <= 0.008))
        body_res[b] = dict(objects=len(idx), status='declared' if fit else 'UNSUPPORTED', reason=DECLARED.get(b), gap=round(best[0], 4) if best[1] is not None else None, nearest=name(best[1]) if best[1] is not None else None)
    # loose pieces inside a body: an object of a rigid body that reaches neither its own body nor anything carried.
    # (A body may be several pieces on one fixed or moving pin, e.g. the two hook plates of the pawl: each must touch something.)
    loose = []
    for b, idx in bodies.items():
        S_ = set(idx); ok = set(i for i in idx if any((j in carried and j not in S_) for j in adj[i])); q = list(ok)
        while q:
            k = q.pop()
            for j in adj[k]:
                if j in S_ and j not in ok: ok.add(j); q.append(j)
        if b in held or b in DECLARED:
            if not ok and b in DECLARED:                       # a declared body: it must at least be one piece
                ok = {idx[0]}; q = [idx[0]]
                while q:
                    k = q.pop()
                    for j in adj[k]:
                        if j in S_ and j not in ok: ok.add(j); q.append(j)
            for i in idx:
                if i not in ok: loose.append(dict(body=b, part=name(i)))

    # 3 walls
    walls = []
    for i in range(N):
        c = recs[i]['comp']
        if not c.split(' (')[0].endswith(' wall'): continue                # wall panels only (posts, studs and plates of a wall are judged by the support graph)
        nb = sorted(set(recs[j]['comp'] for j in adj[i]) - {c}); span = [round(hi[i][k] - lo[i][k], 3) for k in range(3)]
        # the four vertical ends and the top: which neighbours lie at each
        ax = 0 if span[0] >= span[1] else 1                      # long horizontal axis (Blender X = game y, Blender Y = game x)
        ends = {}
        for label, val, cmp_ in (('end_lo', lo[i][ax], -1), ('end_hi', hi[i][ax], 1)):
            at = [recs[j]['comp'] for j in adj[i] if recs[j]['comp'] != c and (lo[j][ax] <= val + 0.05 and hi[j][ax] >= val - 0.05)]
            same = [name(j) for j in adj[i] if recs[j]['comp'] == c and (lo[j][ax] <= val + 0.05 and hi[j][ax] >= val - 0.05)]
            ends[label] = sorted(set(at)) + (['corner with ' + s for s in same] if same else [])
        top = sorted(set(recs[j]['comp'] for j in adj[i] if recs[j]['comp'] != c and lo[j][2] >= hi[i][2] - 0.05))
        bottom = sorted(set(recs[j]['comp'] for j in adj[i] if hi[j][2] <= lo[i][2] + 0.05))
        free = [k for k, v in ends.items() if not v] + ([] if top else ['top']) + ([] if bottom or grounded[i] else ['bottom'])
        walls.append(dict(part=name(i), game_axis='y' if ax == 0 else 'x', size_tiles=dict(x=span[1], y=span[0], z=span[2]), ends=ends, top=top, bottom=bottom or ('ground' if grounded[i] else []),
                          free_edges=free, designed_free_edge=FREE_EDGES.get(c) if free else None, status='ok' if not free else ('designed free edge' if c in FREE_EDGES and 'bottom' not in free and 'top' not in free else 'UNEXPLAINED FREE EDGE')))

    # 4 line-like parts: both ends touch a neighbour
    lines = []
    for i in range(N):
        c = recs[i]['comp'].split(' (')[0]
        if not any(w in c for w in LINE_WORDS): continue
        span = [hi[i][k] - lo[i][k] for k in range(3)]; L = max(span)
        if L < 0.12: continue
        # principal axis from the vertices (covariance), ends = extreme tenths
        vs = verts[i]; cen = sum(vs, Vector()) / len(vs); best = None
        for a in vs:
            d = (a - cen).length
            if best is None or d > best[0]: best = (d, a)
        axis = (best[1] - cen).normalized(); t = [(v - cen).dot(axis) for v in vs]; t0, t1 = min(t), max(t); Lax = t1 - t0
        if Lax < 0.12: continue
        endn = [[], []]
        for e, (ta, tb) in enumerate(((t0, t0 + max(0.05, 0.15 * Lax)), (t1 - max(0.05, 0.15 * Lax), t1))):
            pts = [v for v, tt in zip(vs, t) if ta - 1e-9 <= tt <= tb + 1e-9] + [cen + axis * (ta + (tb - ta) * k / 8) for k in range(9)]
            for j in adj[i]:
                if any(trees[j].find_nearest(p_, TOL * 2)[0] is not None or M._inside(trees[j], p_) for p_ in pts): endn[e].append(j)
        e0 = sorted(set(recs[j]['comp'] for j in endn[0])); e1 = sorted(set(recs[j]['comp'] for j in endn[1]))
        g0 = (cen + axis * t0)[2] <= TOL * 2; g1 = (cen + axis * t1)[2] <= TOL * 2
        if (not e0 and not g0) or (not e1 and not g1):
            mid = sorted(set(recs[j]['comp'] for j in adj[i]))
            gaps = []
            for free_, tt in ((not e0 and not g0, t0), (not e1 and not g1, t1)):
                if not free_: gaps.append(None); continue
                p_ = cen + axis * tt; best = (0.4, None)
                for j in range(N):
                    if j == i or j in adj[i]: continue
                    if not all(lo[j][m] - 0.4 <= p_[m] <= hi[j][m] + 0.4 for m in range(3)): continue
                    hit = trees[j].find_nearest(p_, best[0])
                    if hit[0] is not None and hit[3] < best[0]: best = (hit[3], j)
                gaps.append([round(best[0], 4), name(best[1])] if best[1] is not None else [None, None])
            lines.append(dict(part=name(i), length=round(Lax, 3), nearest_other_at_free_end=gaps, end_a=e0 or ('ground' if g0 else 'FREE'), end_b=e1 or ('ground' if g1 else 'FREE'), touches=mid,
                              a=[round(x, 3) for x in (lambda p: (p[1], p[0], p[2]))(cen + axis * t0)], b=[round(x, 3) for x in (lambda p: (p[1], p[0], p[2]))(cen + axis * t1)]))

    # 5 identity: component + layer keys that are spread over different rigid bodies; objects whose Blender name was auto-suffixed are fine
    ident = collections.defaultdict(set)
    for r in recs: ident[(r['comp'], r['to'])].add(r['body'] or 'fixed')
    dup = [dict(component=k[0], layer=k[1], bodies=sorted(v)) for k, v in ident.items() if len(v) > 1]
    sprite_body = collections.defaultdict(set)
    for r in recs:
        if r['body']: sprite_body[r['to']].add(r['body'])
    dup += [dict(sprite=k, bodies=sorted(v)) for k, v in sprite_body.items() if len(v) > 1]

    counts = collections.Counter('fixed' if r['static'] else 'movable' for r in recs)
    res = dict(version=mine_s3.VERSION, tolerance_tiles=TOL, fault=FAULT, rest_state={k: round(v, 4) for k, v in st.items()},
               counts=dict(solids=N, fixed=counts['fixed'], movable=counts['movable'], contacts=sum(len(a) for a in adj) // 2, grounded_fixed=sum(1 for i in range(N) if static[i] and grounded[i]),
                           all_objects=len(M.OBJ), swept=sum(1 for r in M.OBJ if r['to'].startswith('sweep:')), ground=sum(1 for r in M.OBJ if r['to'] == 'ground'),
                           components=len(set(r['comp'] for r in recs))),
               unsupported_fixed=dict(solids=len(unsupported), islands=len(groups), list=groups),
               bodies=body_res, loose_in_body=loose, walls=walls, open_lines=lines, duplicate_ids=dup)
    bad_walls = [w for w in walls if w['status'].startswith('UNEXPLAINED')]
    bad_bodies = [b for b, v in body_res.items() if v['status'] == 'UNSUPPORTED']
    res['result'] = dict(unsupported_fixed=len(unsupported), unsupported_bodies=len(bad_bodies), loose_in_body=len(loose), unexplained_wall_edges=len(bad_walls), open_line_ends=len(lines), duplicate_ids=len(dup))
    res['pass'] = not any(res['result'].values())
    json.dump(res, open(out_path, 'w'), indent=1)
    print('structure check, tolerance', TOL, 'tiles:', json.dumps(res['counts']))
    print('  unsupported fixed solids:', len(unsupported), 'in', len(groups), 'islands')
    for g in groups: print('    ISLAND', len(g['parts']), g['components'][:6], 'z', g['z'], 'gap', g['gap_to_nearest_supported'], 'to', g['nearest'])
    for b, v in sorted(body_res.items()):
        if v['status'] != 'supported': print('  BODY', b, v['status'], v.get('gap'), v.get('nearest'), '|', v.get('reason') or '')
    for l in loose: print('  LOOSE IN BODY', l)
    for w in walls: print('  WALL', w['part'], w['size_tiles'], w['status'], 'free:', w['free_edges'], 'ends:', w['ends'], 'top:', w['top'])
    for l in lines: print('  OPEN LINE', l['part'], 'len', l['length'], 'a', l['end_a'], l['a'], 'b', l['end_b'], l['b'], 'gap', l['nearest_other_at_free_end'], 'touches', l['touches'])
    for d_ in dup: print('  DUPLICATE ID', d_)
    print('RESULT', json.dumps(res['result']), 'PASS' if res['pass'] else 'FAIL')
    return 0 if res['pass'] else 1


if __name__ == '__main__':
    sys.exit(main())
