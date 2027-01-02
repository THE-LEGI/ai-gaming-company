// Does the host's levelled ground lie under the village drawings? node pads.cjs <export>   (every village building of 91 countries)
// <export> holds the integration branch:  git archive <branch> Games/Game-001/Prototypes/Visual-001/tools .../alpha10 Games/Game-001/Development/web/game-core.js | tar -x -C <export>
// Runs the host's own levelled() from alpha10/world10.js, then two proposed changes to it, and measures with EFVillage.seat (DEEPEST 0.3).
// Node geometry only: how a pad's edge looks is not judged here.
'use strict';
const fs = require('fs'), path = require('path'), V0 = path.resolve(process.argv[2] || '.', 'Games/Game-001/Prototypes/Visual-001'), T = V0 + '/tools';
process.env.EF_WORLD = V0;
const K = require(T + '/settlement-world/tests/kit.cjs'), root = { EFSettlementWorld: K.load().X };
for (const [n, f] of [['EFWorldRegion', 'region'], ['EFWorldResources', 'resources'], ['EFWorldSites', 'sites']]) root[n] = require(T + '/settlement-world/src/' + f + '.js');
for (const f of ['src/expand', 'src/supply', 'index']) new Function('globalThis', 'module', 'require', fs.readFileSync(T + '/world-expansion/' + f + '.js', 'utf8'))(root, undefined);
const FPj = JSON.parse(fs.readFileSync(T + '/early-industry/footprints.json', 'utf8')), catalog = K.game().Catalog;
const mine = f => T + '/village-art/src/' + f, ei = f => require(T + '/early-industry/src/' + f);
globalThis.EFRegionalKit = { hull: q => q }; globalThis.EFEIScale = ei('scale-spec.js'); globalThis.EFEIFigure = ei('figure.js'); globalThis.EFEIKit = ei('kit.js');
require(mine('kit.js')); const V = require(mine('village.js')); ['residential.js', 'food.js', 'infra.js'].forEach(f => require(mine(f)));
const F = require(T + '/settlement-world/src/footprints.js'), TY = (F.table || root.EFWorldFootprints.table)(FPj), S = root.EFWorldSites;
const src = fs.readFileSync(V0 + '/alpha10/world10.js', 'utf8'), cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b));
const size = t => { const s = (F.size || root.EFWorldFootprints.size)(t, catalog, 'x', TY); return s ? [s.box[2] - s.box[0], s.box[3] - s.box[1]] : [2.4, 2]; };
const TYPES = ['timber_house','house','brick_house','apartment','farm','windmill','warehouse','granary','bakery','watermill','fishing_hut','station','tower','garden','grain_field'];
// the host's own levelling code, taken from world10.js
const levelledSrc = cut('const span = (h, r)', '  function site(plan, record)');
// experiment: a point that lies on a building's own ground takes that building's height; only the rounded-up margin goes to the first pad
const A="return [Math.floor(b[0]), Math.floor(b[1]), Math.ceil(b[2]), Math.ceil(b[3]), z, road] }", B="const f = flat.find(b => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]);";
if (!levelledSrc.includes(A) || !levelledSrc.includes(B)) throw new Error('host code changed');
const fixedSrc = levelledSrc.replace(A, "return [Math.floor(b[0]), Math.floor(b[1]), Math.ceil(b[2]), Math.ceil(b[3]), z, road, b] }").replace(B, "const away = b => Math.max(b[6][0] - x, 0, x - b[6][2]) ** 2 + Math.max(b[6][1] - y, 0, y - b[6][3]) ** 2; let f = null; for (const b of flat) if (x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && (!f || away(b) < away(f))) f = b;");
const run = (place, code) => { const acc = { n: 0, padded: 0, beyondPad: 0, onTwoPads: 0, needs: 0, raised: 0, worstRaise: 0, worstFall: 0, worstStep: 0, stepOver03: 0, examples: [] }, by = {};
  for (const c of place) { const rect = it => { const [w, d] = size(it.type); return [it.at[0] - w / 2, it.at[1] - d / 2, it.at[0] + w / 2, it.at[1] + d / 2]; };
    const levelled = new Function('items', 'rect', 'groundOf', 'W', code + '\nreturn levelled')(c.items, rect, it => rect(it), { EF11Village: { TYPES } });
    const out = levelled(c.site);
    for (const it of c.items) { if (!TYPES.includes(it.type) || it.type === 'fishing_hut' || it.type === 'watermill') continue; const o = V.object(it.type, { id: it.key, x: it.at[0], y: it.at[1], axis: 'x' }), sit = V.seat(o, out.height), r = rect(it), f = V.footprint(o);
      const padded = out !== c.site && c.items.length && (() => { const z = []; for (const x of [r[0], r[2]]) for (const y of [r[1], r[3]]) z.push(c.site.height(x, y)); return true; })();
      const span = (() => { const z = [r[0], (r[0] + r[2]) / 2, r[2]].flatMap(x => [r[1], (r[1] + r[3]) / 2, r[3]].map(y => c.site.height(x, y))); return Math.max(...z) - Math.min(...z); })();
      const pz = Math.max(0, c.site.height((r[0] + r[2]) / 2, (r[1] + r[3]) / 2)), isPad = span > 0.15; acc.n++; by[it.type] = by[it.type] || { n: 0, needs: 0, raised: 0 }; by[it.type].n++;
      if (isPad) { acc.padded++; const P = [Math.floor(r[0]), Math.floor(r[1]), Math.ceil(r[2]), Math.ceil(r[3])]; if (f[0] < P[0] || f[1] < P[1] || f[2] > P[2] || f[3] > P[3]) acc.beyondPad++;
        const raise = sit.z - pz; if (raise > 0.05) { acc.raised++; by[it.type].raised++; acc.worstRaise = Math.max(acc.worstRaise, +raise.toFixed(2)); }
        let step = 0; for (let i = 0; i <= 8; i++) for (const [x, y, ix, iy] of [[P[0] + (P[2] - P[0]) * i / 8, P[1], 0, -0.1], [P[0] + (P[2] - P[0]) * i / 8, P[3], 0, 0.1], [P[0], P[1] + (P[3] - P[1]) * i / 8, -0.1, 0], [P[2], P[1] + (P[3] - P[1]) * i / 8, 0.1, 0]]) step = Math.max(step, Math.abs(c.site.height(x + ix, y + iy) - pz)); acc.worstStep = Math.max(acc.worstStep, +step.toFixed(2)); if (step > 0.3) acc.stepOver03++; }
      if (sit.needsLevelling) { acc.needs++; by[it.type].needs++; if (acc.examples.length < 4) acc.examples.push([c.id, it.type, it.at, +sit.fall.toFixed(2), isPad]); } acc.worstFall = Math.max(acc.worstFall, sit.fall); } }
  acc.by = by; return acc; };
const list = [['original', 0]]; for (const b of ['alpine', 'lowland', 'arid']) { let n = 0; for (let s = 1; n < 30 && s < 800; s++) if (K.country(b, s).ok) { list.push([b, s]); n++; } }
const places = list.map(([biome, seed]) => { const c = K.country(biome, seed), Wd = root.EFWidened.widen({ site: c.site, record: c.record, areas: K.areas(), catalog, footprints: FPj }), g = Wd.wide.ground, shown = Wd.showcase(Wd.wide), res = root.EFWorldResources.find(g);
  const built = S.settle({ ground: g, found: Wd.wide.found, buildings: shown, standing: root.EFWorldRegion.built({ ground: g, found: Wd.wide.found, buildings: shown, supply: res.supply }) });
  return { id: biome + seed, site: Wd.land.site, items: built.map(b => ({ key: String(b.id), type: b.type, at: b.at, view: 'works' })) }; });
const C="[r[0], (r[0] + r[2]) / 2, r[2]].flatMap(x => [r[1], (r[1] + r[3]) / 2, r[3]].map(y => h(x, y)))"; if (!fixedSrc.includes(C)) throw new Error('span changed');
const fineSrc = fixedSrc.replace(C, "Array.from({ length: 13 }, (_, i) => i / 12).flatMap(u => Array.from({ length: 13 }, (_, j) => j / 12).map(v => h(r[0] + (r[2] - r[0]) * u, r[1] + (r[3] - r[1]) * v)))");
const D="if (!flat.length) return base", E="return f && !(f[5]"; if (!fixedSrc.includes(D) || !fixedSrc.includes(E)) throw new Error('code changed');
const keepSrc = fixedSrc.replace(D, D + "; const own = items.filter(i => !i.axis && i.type !== 'quarry' && (i.view === 'works' || i.view === 'site' || i.view === 'plan')).map(rect)").replace(E, "if (f && own.some(r => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]) && !(x >= f[6][0] && x <= f[6][2] && y >= f[6][1] && y <= f[6][3])) return base.height(x, y); return f && !(f[5]");
for (const [n, c] of [['as host', levelledSrc], ['nearest own ground first', fixedSrc], ['and a margin never on another building', keepSrc]]) { const r = run(places, c); console.log(n, JSON.stringify({ buildings: r.n, padded: r.padded, needLevelling: r.needs, raised: r.raised, worstRaise: r.worstRaise, worstFall: r.worstFall, edgeStepOver0_3: r.stepOver03, worstStep: r.worstStep })); }
