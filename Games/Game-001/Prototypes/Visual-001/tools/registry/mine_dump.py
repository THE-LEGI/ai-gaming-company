# Registry measurement of the level-40 mine model: builds the model (nothing is rendered) and writes, for every object the
# model declares, its component name, target layer or sprite, rigid body, flags, material kind and its measured axis-aligned
# bounds in local tiles of the mine plot (1 tile = 2 m) at the rest pose of the model. The registry generator reads this file;
# nobody edits it by hand.
# Run:  python tools/registry/mine_dump.py handover/3d/mine_s3/design.json registry/measured/mine_s3_objects.json
import sys, os, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'blender'))
import mine_s3
from mine_model import TILE, VERSION
from mathutils import Vector

design, out = sys.argv[1], sys.argv[2]
M = mine_s3.build(design, 1)
M.vl.update()
r4 = lambda v: round(float(v), 4)
rows = []
for r in M.OBJ:
    o = r['o']; mw = o.matrix_world
    pts = [mw @ v.co for v in o.data.vertices]
    lo = [min(p[i] for p in pts) for i in range(3)]; hi = [max(p[i] for p in pts) for i in range(3)]
    rows.append({'comp': r['comp'], 'to': r['to'], 'body': r['body'], 'flags': r['flags'], 'material': o['kind'], 'asm': r['asm'],
                 'verts': len(pts), 'lo_bl': lo, 'hi_bl': hi})
# the model keeps game tiles in Blender units through mine_model.G: find the inverse by probing it
from mine_model import G
o0 = Vector(G(0, 0, 0)); ex = Vector(G(1, 0, 0)) - o0; ey = Vector(G(0, 1, 0)) - o0; ez = Vector(G(0, 0, 1)) - o0
def inv(p):
    d = Vector(p) - o0
    return [d.dot(ex) / ex.length_squared, d.dot(ey) / ey.length_squared, d.dot(ez) / ez.length_squared]
for row, r in zip(rows, M.OBJ):
    o = r['o']; mw = o.matrix_world; pts = [inv(mw @ v.co) for v in o.data.vertices]
    row['min'] = [r4(min(p[i] for p in pts)) for i in range(3)]; row['max'] = [r4(max(p[i] for p in pts)) for i in range(3)]
    del row['lo_bl'], row['hi_bl']
doc = {'version': VERSION, 'what': 'measured bounds of every object of the level-40 mine model at its rest pose',
       'units': 'tiles local to the mine plot (world tile minus plots.mine); 1 tile = 2 m', 'method': 'axis-aligned bounds of the mesh vertices, model built by tools/blender/mine_s3.build',
       'source': ['tools/blender/mine_model.py', 'tools/blender/mine_geometry.py', 'handover/3d/mine_s3/design.json'],
       'rest_pose': {k: (round(v, 4) if isinstance(v, float) else v) for k, v in M.rest_state().items()},
       'sprites': {k: {'body': v['body'], 'kind': v['kind']} for k, v in M.SPRITE.items()},
       'points': {k: [r4(c) for c in v] for k, v in M.P.items()},
       'objects': rows}
with open(out, 'w') as f:
    f.write('{\n'); keys = [k for k in doc if k != 'objects']
    for k in keys: f.write(' %s: %s,\n' % (json.dumps(k), json.dumps(doc[k])))
    f.write(' "objects": [\n' + ',\n'.join('  ' + json.dumps(r) for r in rows) + '\n ]\n}\n')
print(len(rows), 'objects')
