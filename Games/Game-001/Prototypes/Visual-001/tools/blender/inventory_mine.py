# Inventory of handover/3d/mine_s3: every file with what it is, the logical part it belongs to, its anchor, its masks and its template,
# reconciled with ASSET_MANIFEST.json and with the export index. Writes INVENTORY.json into the folder.
# Run:  python inventory_mine.py <mine_s3 dir> <ASSET_MANIFEST.json> [inventory of the state before, JSON]
# With bpy available the objects of the model are counted too (the model is built, nothing is rendered).
import sys, os, json, hashlib, collections

d, manifest = sys.argv[1], json.load(open(sys.argv[2])); before = json.load(open(sys.argv[3])) if len(sys.argv) > 3 else None
J = lambda n: json.load(open(os.path.join(d, n))); parts = J('mine_s3_parts.json')['parts']; comps = J('mine_s3_components.json'); passes = J('mine_s3_passes.json'); ports = J('mine_s3_ports.json'); meta = J('mine_s3_meta.json')
rt = J('runtime/mine_s3_runtime.json') if os.path.exists(os.path.join(d, 'runtime/mine_s3_runtime.json')) else None
ex = J('export/FILES.json')['files'] if os.path.exists(os.path.join(d, 'export/FILES.json')) else []
by3d = {f['base3d'][len('3d/mine_s3/'):]: f for f in manifest['files'] if (f.get('base3d') or '').startswith('3d/mine_s3/')}
delivered = collections.defaultdict(list)
for f in ex: delivered[f['file'][3:] if f['file'].startswith('../') else 'export/' + f['file']].append(f['delivery'])
MASKS = ['mine_s3_mask_snow.png', 'mine_s3_mask_gloss.png', 'mine_s3_mask_lights.png']; B = {'name': 'plot corner, tile (0, 0, 0)', 'px': [512, 440], 'canvas': [1024, 1024]}
TEXT = {'README.md': 'description of the folder', 'INVENTORY.json': 'this inventory', 'STRUCTURE.json': 'result of tools/blender/structure_check.py: what every fixed solid, body, wall edge and line end rests on', 'design.json': 'the mechanical design the model is built from (tools/blender/design_dump.js writes it from mech/design.js)', 'design_004.json': 'the design as it stood for model 004/005, kept for comparison',
        'mine_s3.blend': 'the Blender scene of model 006 (all objects, both looks, swept volumes)', 'contact-sheet.jpg': 'overview of the masters and data passes', 'motion-check.jpg': 'five states of the working cycle, rendered',
        'mine_s3_components.json': 'every component: layers, material, parent, origin, flags; pivots of the parts', 'mine_s3_meta.json': 'projection, camera, sun, all named points', 'mine_s3_motion.json': 'result of the mesh tests over the working cycle',
        'mine_s3_parts.json': 'the part masters: rectangle, anchor, sprites, motion', 'mine_s3_passes.json': 'object-ID table, flags, depth and normal encoding, lamp positions', 'mine_s3_ports.json': 'pixel position of every connection place',
        'mine_s3_id.png': 'object-ID pass (one colour per component and layer)', 'mine_s3_sweep.png': 'ID pass of the swept volumes', 'mine_s3_depth.png': 'depth, 16 bit', 'mine_s3_normal.png': 'world normal, 16 bit', 'mine_s3_ao.png': 'ambient occlusion'}
rows = []
for dp, dn, fn in os.walk(d):
    for f in sorted(fn):
        full = os.path.join(dp, f); rel = os.path.relpath(full, d).replace(os.sep, '/'); b = open(full, 'rb').read()
        r = {'file': rel, 'bytes': len(b), 'sha256_16': hashlib.sha256(b).hexdigest()[:16], 'what': None, 'logical_part': None, 'anchor': None, 'masks': None, 'template': None, 'manifest': None, 'delivered_as': delivered.get(rel) or None}
        m = by3d.get(rel)
        if m: r['manifest'] = m['file']; r['template'] = m.get('template')
        top = rel.split('/')[0]
        if rel in TEXT: r['what'] = TEXT[rel]; r['logical_part'] = 'building' if rel.startswith('mine_s3_') else None
        elif top == 'validation': r['what'] = 'output of the validation of the delivered art (written by the lead for model 005; not regenerated for 006)'
        elif top == 'reference': r['what'] = 'reference sheet for the artist (%s, %s look)' % ('assembled / static / occluders' if 'assembly' in f else 'movable parts on their own', 'provisional material' if 'material' in f else 'neutral clay'); r['logical_part'] = 'building' if 'assembly' in f else 'all movable parts'
        elif top == 'runtime':
            pg = next((k for k, v in rt['files'].items() if v['file'] == f), None) if rt else None
            r['what'] = {'static': 'runtime pack: the fixed building, cropped', 'fronts': 'runtime pack: atlas of the occluder layers (one per moving group)', 'parts': 'runtime pack: atlas of the sprites, frames and face-on textures of the movable parts', 'masks': 'runtime pack: masks of the fixed building, R snow, G gloss, B lights',
                         'ground': 'runtime pack: shadow of the building on the ground'}.get(pg, {'mine_s3_runtime.json': 'runtime pack: the manifest', 'README.md': 'runtime pack: how to draw it', 'compose_check.json': 'runtime pack: result of the compose check', 'compose_check.jpg': 'runtime pack: composed picture, true render and difference for four poses'}.get(f))
            if pg: r['anchor'] = {'offset_px': rt['files'][pg].get('offset_px'), 'scale': rt['files'][pg]['scale'], 'note': 'anchors of the single pictures: mine_s3_runtime.json'}; r['logical_part'] = {'static': 'building', 'masks': 'building', 'ground': 'building', 'fronts': 'building (occluders)', 'parts': 'all movable parts'}[pg]
            if pg == 'static': r['masks'] = ['runtime/' + rt['files']['masks']['file']]
        elif top == 'export':
            r['what'] = {'FILES.json': 'export: every delivery name with the file that holds it', 'EXPORT_REPORT.json': 'export: all checks with their results', 'mine_s3_pivots.json': 'export: placing of every part', 'mine_s3_visibility.json': 'export: keep-open measurements'}.get(f, 'export: part on the canvas of ASSET_MANIFEST.json (%s look)' % rel.split('/')[1])
            if f.endswith('.png'):
                e = next(m for m in manifest['files'] if m['file'] == 'parts/' + f); n = os.path.basename(e['base3d'])[5:-4]; r['logical_part'] = n; r['anchor'] = {'name': parts[n]['anchor_is'], 'px_in_file': e['anchor'], 'canvas': e['canvas']}; r['template'] = e.get('template'); r['manifest'] = e['file']
        elif f.startswith('mine_s3_mask_'): r['what'] = 'mask of the fixed building: ' + f[13:-4]; r['logical_part'] = 'building'; r['anchor'] = B
        elif f.startswith('mine_s3') and f.endswith('.png'):
            look = 'provisional material' if 'material' in f else 'neutral clay'; layer = 'back' if 'back' in f else 'front' if 'front' in f else 'complete (fixed building and all movable parts at rest)'
            r['what'] = 'layer master, %s look: %s' % (look, layer); r['logical_part'] = 'building'; r['anchor'] = B; r['masks'] = MASKS
            if 'material' in f and not r['template']: r['template'] = (by3d.get(f.replace('_material', '')) or {}).get('template')
        elif f.startswith('part_') or f.startswith('partm_'):
            n = f.split('_', 1)[1][:-4]; P = parts[n]; r['what'] = 'part master, %s look (cropped; free-standing)' % ('provisional material' if f.startswith('partm_') else 'neutral clay'); r['logical_part'] = n
            r['anchor'] = {'name': P['anchor_is'], 'px_in_file': P['anchor_in_file'], 'offset_on_building_canvas': P['offset_on_building_canvas']}; r['sprites'] = P['sprites_of_the_runtime_pack']
            if f.startswith('partm_') and ('part_' + n + '.png') in by3d: r['template'] = by3d['part_' + n + '.png'].get('template')
        elif f in ('wheel_face.png', 'wheelm_face.png'):
            r['what'] = 'head sheave face-on, %s look (256 px, hub in the centre)' % ('provisional material' if f[5] == 'm' else 'neutral clay'); r['logical_part'] = 'sheave1, sheave2'; r['anchor'] = {'name': 'hub', 'px_in_file': [128, 128]}
            if f == 'wheelm_face.png': r['template'] = by3d['wheel_face.png'].get('template')
        rows.append(r)
sha = collections.Counter(r['sha256_16'] for r in rows); copies = sum(v - 1 for v in sha.values() if v > 1)
mine = [f for f in manifest['files'] if (f.get('building') == 'mine' and f.get('stage') == 3) or (f.get('base3d') or '').startswith('3d/mine_s3/') or f['file'] in ('parts/tub_loaded.png', 'parts/ore_lumps.png')]
rec = [{'manifest_file': f['file'], 'kind': f['kind'], 'base3d': f.get('base3d'), 'base3d_exists': bool(f.get('base3d')) and os.path.exists(os.path.join(d, f['base3d'][len('3d/mine_s3/'):])), 'template': f.get('template'),
        'in_export_index': any(x['delivery'].endswith('/' + os.path.basename(f['file'])) for x in ex), 'note': None if f.get('base3d') else 'no 3D base and no file: the load of the tub and the ore are drawn by the game (not part of this track)'} for f in mine]
counts = {'files': len(rows), 'bytes': sum(r['bytes'] for r in rows), 'files_that_are_byte_copies_of_another': copies, 'components': len(comps['components']), 'object_ids': len(passes['object_ids']), 'part_masters': len(parts), 'named_points': len(meta['points_local_tiles']), 'ports': len(ports),
          'components_by_layer': dict(collections.Counter(l for v in comps['components'].values() for l in v['layers'] if l in ('back', 'front'))), 'components_in_more_than_one_layer': sum(len(v['layers']) > 1 for v in comps['components'].values()),
          'objects_static_and_movable': sum(v['objects'] for v in comps['components'].values())}
if rt: counts['runtime'] = {'sprites': len(rt['sprites']), 'framesets': {k: len(v['frames']) for k, v in rt['framesets'].items()}, 'textures': len(rt['textures']), 'occluder_layers': len(rt['fronts']), 'coupling_frames': len(rt['coupling']['frames']) + 1, 'recipe_steps': len(rt['recipe'])}
try:
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import mine_s3
    M = mine_s3.build(os.path.join(d, 'design.json'), 1); c = collections.Counter('fixed, back' if r['to'] == 'back' else 'fixed, front' if r['to'] == 'front' else 'ground' if r['to'] == 'ground' else 'swept volumes' if r['to'].startswith('sweep:') else 'movable' for r in M.OBJ)
    counts['objects'] = dict(c, total=len(M.OBJ)); counts['sprite_ids_of_the_model'] = len(M.SPRITE); counts['swept_volume_groups'] = len(set(r['to'] for r in M.OBJ if r['to'].startswith('sweep:')))
except ImportError: counts['objects'] = 'not counted (bpy not available)'
not_in_manifest = sorted(n for n, P in parts.items() if P['file'] not in by3d)
out = {'version': comps['version'], 'folder': 'handover/3d/mine_s3', 'counts': counts, 'by_folder': {k: [sum(1 for r in rows if (r['file'].split('/')[0] if '/' in r['file'] else '(root)') == k), sum(r['bytes'] for r in rows if (r['file'].split('/')[0] if '/' in r['file'] else '(root)') == k)] for k in sorted(set(r['file'].split('/')[0] if '/' in r['file'] else '(root)' for r in rows))},
       'reconciliation_with_ASSET_MANIFEST': rec, 'part_masters_without_a_manifest_entry': not_in_manifest, 'files': rows}
if before: out['state_before_006'] = {k: before[k] for k in ('files', 'bytes', 'by_folder', 'duplicate_groups', 'files_that_are_byte_copies', 'bytes_in_copies')}
json.dump(out, open(os.path.join(d, 'INVENTORY.json'), 'w'), indent=1)
n = sum(r['what'] is None for r in rows); print(json.dumps(counts)); print('files without a description:', [r['file'] for r in rows if r['what'] is None]); print('not in manifest:', not_in_manifest)
