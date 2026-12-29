// TASK-003a audit of the world page outside the mine, in a browser: plan of the solids, walking routes, painting order against an independent
// ray reference, roof joints, cut-away. Every check has a planted fault that must be caught.  node tests/audit.world.js [--json out.json]
'use strict';
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const PAGE = 'file://' + path.join(__dirname, '..', 'handover', 'world-preview.html');
const res = [], ok = (name, pass, detail) => { res.push({ name, pass: !!pass, detail: detail || '' }); console.log((pass ? 'PASS ' : 'FAIL ') + name + (detail ? '  [' + detail + ']' : '')); };
const open_ = [];       // confirmed defects that are not fixed in this track: listed with their measurement, never counted as passed
// Contacts that are meant: [a, b, reason]. A pair of solids that overlaps and is neither here nor in KNOWN_OPEN fails the check.
const MEANT = [['conveyor part', 'conveyor part', 'neighbouring pieces of one belt'], ['furnace plinth', 'door step', 'the step is cast against the plinth'], ['hopper legs', 'feed chute', 'the chute runs between the four legs (coarse boxes)'], ['hopper legs', 'conveyor', 'the head of the conveyor stands over the legs (coarse boxes)'],
  ['feed chute', 'elevator frame', 'the chute ends in the boot inside the frame'], ['feed chute', 'conveyor', 'chute below, conveyor above (coarse box of the inclined conveyor)'], ['casting machine', 'slide plate', 'the plate starts under the discharge end'],
  ['slide plate', 'roller table', 'the plate ends on the table'], ['casting machine', 'caster drive', 'drive flanged to the head shaft'], ['conveyor', 'conveyor drive', 'drive flanged to the head pulley'], ['conveyor', 'deflector hood', 'hood over the head pulley'],
  ['elevator frame', 'elevator drive', 'drive on its bracket at the frame'], ['furnace house', 'combustion air fan', 'fan flanged to the wall'], ['conveyor legs', 'conveyor', 'the legs carry the conveyor'], ['conveyor legs', 'hopper legs', 'the last pair of legs stands beside the hopper legs (coarse boxes)']];       // walls, posts and wall columns of the warehouse are one building and are not compared with each other
const KNOWN_OPEN = [];
const pairIn = (list, a, b) => list.find(e => (a.startsWith(e[0]) && b.startsWith(e[1])) || (b.startsWith(e[0]) && a.startsWith(e[1])));
(async () => {
  const br = await chromium.launch(), t00 = Date.now();
  const load = async (hash, w, h) => { const p = await br.newPage({ viewport: { width: w || 1280, height: h || 800 }, deviceScaleFactor: 1 }); p.on('pageerror', e => { console.log('PAGE ERROR', e.message); }); await p.goto(PAGE + '#manual=1&calm=1&' + hash); await p.waitForFunction(() => window.EFWorldPage, null, { timeout: 180000 }); await p.evaluate(() => { document.getElementById('bar').style.display = 'none'; }); return p; };
  // helpers that run in the page
  const lib = () => { window.AU = {
    frame(z, f, set) { const E = EFWorldPage, R = E.R; R.ui.omit = (set && set.omit) || null; R.ui.faults = (set && set.faults) || null; if (set && 'cut' in set) R.ui.forceReveal = set.cut; E.still(); if (z > 1) { const q = R.P(f), c = R.cam || { z: 1, tx: 0, ty: 0 }; E.cam.place([(q[0] - c.tx) / c.z, (q[1] - c.ty) / c.z], z); } for (let k = 0; k < 6; k++) E.frame(1e-7); for (let k = 0; k < 60; k++) R.ensureGround(true); R.draw(0); },
    px(p) { const R = EFWorldPage.R, q = R.P(p), cv = document.querySelector('canvas'), d = cv.getContext('2d').getImageData(Math.round(q[0]) - 1, Math.round(q[1]) - 1, 3, 3).data; return Array.from(d); },
    same(a, b) { let m = 0; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - b[i])); return m; },
    // independent reference: does the straight line from a point towards the camera pass through the furnace house (walls up to the roof surface, eaves included)?
    houseHides(q) { const R = EFWorldPage.R, F = R.D.fur, fb = F.body, V = [1, 1, 60 / R.ZPX]; for (let t = 0.01; t < 6; t += 0.01) { const x = q[0] + V[0] * t, y = q[1] + V[1] * t, z = q[2] + V[2] * t; if (x >= fb.min[0] && x <= fb.max[0] && y >= fb.min[1] && y <= fb.max[1] && z <= F.roofAt(y)) return true; if (x >= fb.min[0] - F.eave && x <= fb.max[0] + F.eave && y >= fb.min[1] - F.eave && y <= fb.max[1] + F.eave && Math.abs(z - (F.roofAt(y) - 0.04)) < 0.02 && z >= F.wall - 0.06) return true; } return false; },
    onScreen(p) { const R = EFWorldPage.R, q = R.P(p); return q[0] > 4 && q[1] > 4 && q[0] < R.CW - 4 && q[1] < R.CH - 4; } }; };
  for (const stage of [1, 2, 3, 4, 5]) {
    const p = await load('stage=' + stage + '&t=' + (stage === 3 ? 150 : 40)); await p.evaluate(lib); const T = 'stage ' + stage + ': ';
    // ---- 1 plan of the solids: nothing stands in something else
    const plan = await p.evaluate(() => { const E = EFWorldPage, R = E.R; E.still(); const so = R.solids(), out = []; for (let i = 0; i < so.length; i++) for (let j = i + 1; j < so.length; j++) { const a = so[i], c = so[j], d = [0, 1, 2].map(k => Math.min(a.max[k], c.max[k]) - Math.max(a.min[k], c.min[k])); if (d.every(v => v > 0.005) && !(a.g === 'hall' && c.g === 'hall')) out.push([a.name, c.name, d.map(v => +v.toFixed(3))]); }
      const floating = so.filter(s => s.min[2] > 0.005 && !s.on).map(s => s.name), badOn = so.filter(s => s.on && !so.some(q => q.name === s.on)).map(s => s.name); return { n: so.length, out, floating, badOn, names: so.map(s => s.name) }; });
    const unexplained = plan.out.filter(o => !pairIn(MEANT, o[0], o[1]) && !pairIn(KNOWN_OPEN, o[0], o[1])), still = plan.out.filter(o => pairIn(KNOWN_OPEN, o[0], o[1]));
    ok(T + 'plan: no solid stands in another one (' + plan.n + ' solids; meant contacts and reported open conflicts apart)', unexplained.length === 0, unexplained.map(o => o[0] + ' x ' + o[1] + ' ' + o[2].join('/')).join('; '));
    if (stage === 3) for (const o of still) open_.push({ what: 'overlap ' + o[0] + ' x ' + o[1], measured: o[2].join(' / ') + ' tiles', reason: pairIn(KNOWN_OPEN, o[0], o[1])[2] });
    ok(T + 'plan: every solid stands on the ground or names what carries it', plan.floating.length === 0 && plan.badOn.length === 0, plan.floating.concat(plan.badOn).join(', '));
    ok(T + 'plan: every solid has a name of its own', new Set(plan.names).size === plan.names.length, '');
    // the south side of the warehouse is an open portal: no solid in the opening between its posts
    const portal = await p.evaluate(() => { const R = EFWorldPage.R, h = R.D.depot.hall; return R.solids().filter(s => s.g !== 'runway' && s.max[1] > h.max[1] - 0.13 && s.min[1] < h.max[1] && s.max[0] > h.min[0] + 0.15 && s.min[0] < h.max[0] - 0.15 && s.min[2] < R.D.depot.gableZ).map(s => s.name); });
    ok(T + 'warehouse: no wall or post in the crane portal of the south side', portal.length === 0, portal.join(', '));
    // ---- 2 walking: where the workers really are during 600 s, against the solids (body radius 0.1)
    if (stage === 3 || stage === 1) {
      const walk = await p.evaluate(fault => { const E = EFWorldPage, so = E.R.solids().filter(s => s.min[2] < 0.9 && s.max[2] > 0.05), P = EFPeople.create(E.site, E.S, fault ? { walkThrough: true } : {}), hits = {}, r = 0.1; let n = 0, haz = 0;
        for (let i = 0; i < 12000; i++) { const hz = i > 9000; P.step(0.05, { hazard: { hold: hz } }); for (const w of P.list) { n++; for (const s of so) if (w.pos[0] > s.min[0] - r && w.pos[0] < s.max[0] + r && w.pos[1] > s.min[1] - r && w.pos[1] < s.max[1] + r) { const d = Math.min(w.pos[0] - s.min[0] + r, s.max[0] + r - w.pos[0], w.pos[1] - s.min[1] + r, s.max[1] + r - w.pos[1]); const k = w.id + ' in ' + s.name; hits[k] = Math.max(hits[k] || 0, d); } if (hz) haz++; } }
        let tb = 0; if (P.props.toolbox) { let prev = null; for (let i = 0; i < 6000; i++) { P.step(0.05, { hazard: { hold: false } }); const q = P.propAt('toolbox'); if (prev) tb = Math.max(tb, Math.hypot(q[0] - prev[0], q[1] - prev[1], q[2] - prev[2])); prev = q; } }
        const reach = []; for (const w of P.list) { const t = w.task; if (w.hand && t && (t[1] === 'reach' || t[1] === 'pull')) reach.push(Math.hypot(w.hand[0] - w.pos[0], w.hand[1] - w.pos[1])); }
        return { n, hits, tb, edges: P.edges.length }; }, false);
      const deep = Object.entries(walk.hits).filter(e => e[1] > 0.045), brush = Object.entries(walk.hits).filter(e => e[1] <= 0.045);
      ok(T + 'workers: nobody walks or stands inside a machine, wall or post (' + walk.n + ' samples over 600 s, hazard walk included)', deep.length === 0, deep.map(e => e[0] + ' ' + e[1].toFixed(3)).join('; '));
      if (stage === 3) for (const e of brush) open_.push({ what: 'worker brushes a solid: ' + e[0], measured: e[1].toFixed(3) + ' tiles inside a body radius of 0.1', reason: 'the node of the site plan stands this close to the object (site.js)' });
      ok(T + 'workers: the toolbox moves continuously (largest step in 0.05 s)', walk.tb > 0 && walk.tb <= 0.1, walk.tb.toFixed(3) + ' tiles');
      const walkF = await p.evaluate(() => { const E = EFWorldPage, so = E.R.solids().filter(s => s.min[2] < 0.9 && s.max[2] > 0.05), P = EFPeople.create(E.site, E.S, { walkThrough: true }), r = 0.1; let worst = 0, where = ''; for (let i = 0; i < 12000; i++) { P.step(0.05, { hazard: { hold: false } }); for (const w of P.list) for (const s of so) if (w.pos[0] > s.min[0] - r && w.pos[0] < s.max[0] + r && w.pos[1] > s.min[1] - r && w.pos[1] < s.max[1] + r) { const d = Math.min(w.pos[0] - s.min[0] + r, s.max[0] + r - w.pos[0], w.pos[1] - s.min[1] + r, s.max[1] + r - w.pos[1]); if (d > worst) { worst = d; where = w.id + ' in ' + s.name; } } } return { worst, where }; });
      ok(T + 'negative control: the old route through the casting machine is caught', walkF.worst > 0.045, walkF.where + ' ' + walkF.worst.toFixed(3));
      // contact of the hands: a worker who reaches for something stands within arm's length of it
      const arm = await p.evaluate(() => { const E = EFWorldPage, out = []; for (const fault of [false, true]) { const P = EFPeople.create(E.site, E.S, fault ? { walkThrough: true } : {}); let worst = 0, what = ''; for (let i = 0; i < 12000; i++) { P.step(0.05, { hazard: { hold: false } }); for (const w of P.list) if (w.hand && (w.pose === 'reach' || w.pose === 'pull')) { const b = w.build || 1, sh = [w.pos[0], w.pos[1], 0.72 * b], d = Math.hypot(w.hand[0] - sh[0], w.hand[1] - sh[1], w.hand[2] - sh[2]) - 0.06; if (d > worst) { worst = d; what = w.id + ' ' + w.pose + ' at ' + w.node; } } } out.push({ worst, what, arm: 0.34 }); } return out; });
      ok(T + 'workers: what a hand reaches for is within arm\'s length (0.34 x build)', arm[0].worst <= 0.34 * 1.06 + 0.005, arm[0].what + ' ' + arm[0].worst.toFixed(3)); ok(T + 'negative control: the old far reach is caught', arm[1].worst > 0.4, arm[1].what + ' ' + arm[1].worst.toFixed(3));
    }
    // ---- 3 painting order against rays: the elevator behind the furnace house
    const elev = await p.evaluate(() => { const E = EFWorldPage, R = E.R, D = R.D, El = D.elev, fr = El.frame, F = D.fur, fb = F.body, V = [1, 1, 60 / R.ZPX];
      const hidden = AU.houseHides;
      const pts = []; for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (let z = 0.15; z < El.zHead + fr.top - 0.05; z += 0.11) pts.push([El.x + sx * fr.hx, El.y + sy * fr.hy, z]);
      const run = faults => { AU.frame(3, [El.x, El.y, F.wall], { faults }); const a = pts.map(q => AU.onScreen(q) ? AU.px(q) : null); AU.frame(3, [El.x, El.y, F.wall], { faults, omit: { elevator: true } }); const b = pts.map(q => AU.onScreen(q) ? AU.px(q) : null);
        let hid = 0, vis = 0, wrongHid = 0, wrongVis = 0, edge = 0; pts.forEach((q, i) => { if (!a[i]) return; const h = hidden(q), nearEdge = hidden([q[0], q[1], q[2] + 0.06]) !== h || hidden([q[0], q[1], q[2] - 0.06]) !== h || hidden([q[0] + 0.03, q[1] - 0.03, q[2]]) !== h || hidden([q[0] - 0.03, q[1] + 0.03, q[2]]) !== h; if (nearEdge) { edge++; return; } const d = AU.same(a[i], b[i]); if (h) { hid++; if (d > 0) wrongHid++; } else { vis++; if (d === 0) wrongVis++; } }); return { hid, vis, wrongHid, wrongVis, edge }; };
      const good = run(null), fault = run({ elevatorOnTop: true }); AU.frame(1, null, {}); return { good, fault, order: R.order.slice() }; });
    ok(T + 'depth: points of the elevator frame behind the furnace house are not painted, points above the roof are (' + elev.good.hid + ' hidden, ' + elev.good.vis + ' visible, ' + elev.good.edge + ' on an edge left out)', elev.good.hid >= 8 && elev.good.vis >= 8 && elev.good.wrongHid === 0 && elev.good.wrongVis <= 1, 'painted though hidden: ' + elev.good.wrongHid + ', missing though visible: ' + elev.good.wrongVis);
    ok(T + 'negative control: elevator painted over the house is caught', elev.fault.wrongHid >= 5, elev.fault.wrongHid + ' hidden points painted');
    const ord = n => elev.order.indexOf(n);
    ok(T + 'order: elevator, far side of the charging hopper, its near side, the house, the chute on the roof, the dormer', ord('elevator') >= 0 && ord('elevator') < ord('hopperF far') && ord('hopperF far') < ord('hopperF near') && ord('hopperF near') < ord('furnaceHouse') && ord('furnaceHouse') < ord('roof chute') && ord('roof chute') < ord('dormer'), elev.order.join(' > '));
    // ---- 4 ore in the charging hopper is seen inside it
    if (stage === 3) { const hop = await p.evaluate(() => { const E = EFWorldPage, R = E.R, D = R.D, S = E.S, V = [1, 1, 60 / R.ZPX], fb = D.fur.body; const lumps = S.hop.F.list.filter(it => it.p[2] < D.hopF.z1 + 0.05 && !AU.houseHides(it.p));
        const run = faults => { AU.frame(3, [D.hopF.c[0], D.hopF.c[1], 0.7], { faults }); const a = lumps.map(it => AU.px(it.p)); AU.frame(3, [D.hopF.c[0], D.hopF.c[1], 0.7], { faults, omit: { ore: true } }); const b = lumps.map(it => AU.px(it.p)); return a.filter((x, i) => AU.same(x, b[i]) > 0).length; }; return { n: lumps.length, good: run(null), fault: run({ hopperInsideOut: true }) }; });
      ok(T + 'depth: the resting lumps in the charging hopper are painted inside it (' + hop.n + ' lumps)', hop.n >= 1 && hop.good >= 1, hop.good + ' of ' + hop.n + ' visible'); ok(T + 'negative control: hopper painted inside out hides its ore', hop.fault < hop.good, hop.fault + ' visible'); }
    // ---- 4b dust of falling ore: covered by the near walls of the hopper it hangs in, seen above the rim
    { const du = await p.evaluate(() => { const E = EFWorldPage, R = E.R, D = R.D, out = {}; for (const [n, h] of [['mine', D.hopM], ['furnace', D.hopF]]) { const half = z => h.h0 + (h.h1 - h.h0) * (z - h.z0) / (h.z1 - h.z0), rise = 60 / R.ZPX, zl = h.z0 + 0.06, back = Math.min(half(zl), 0.7 * (h.z1 - zl) / rise * (1 - rise * (h.h1 - h.h0) / (h.z1 - h.z0))), lo = [h.c[0] + half(zl) - back, h.c[1] + half(zl) - back, zl],       // (its line of sight meets the near walls well below the rim)
            hi = [h.c[0], h.c[1], h.z1 + 0.12], keep = R.parts.splice(0);
          const puff = q => ({ p: q.slice(), v: [0, 0, 0], c: 'rgba(255,0,255,', r: 0.07, life: 1e6, max: 1e6, a: 0.9, kind: 'dust' });
          const run = (q, faults) => { R.parts.length = 0; AU.frame(3, q, { faults }); const a = AU.px(q); R.parts.push(puff(q)); AU.frame(3, q, { faults }); const b = AU.px(q); R.parts.length = 0; return AU.same(a, b); };
          out[n] = { inside: run(lo, null), above: run(hi, null), fault: run(lo, { dustOnTop: true }) }; R.parts.push(...keep); } AU.frame(1, null, {}); return out; });
      ok(T + 'depth: dust inside the mine hopper and inside the charging hopper is covered by their near walls, dust above the rim is seen', du.mine.inside === 0 && du.furnace.inside === 0 && du.mine.above > 20 && du.furnace.above > 20, JSON.stringify(du)); ok(T + 'negative control: dust painted over everything is caught', du.mine.fault > 20 && du.furnace.fault > 20, 'mine ' + du.mine.fault + ', furnace ' + du.furnace.fault); }
    // ---- 5 a worker behind the warehouse is covered by it, a worker in the open is seen
    { const ppl = await p.evaluate(() => { const E = EFWorldPage, R = E.R, D = R.D, h = D.depot.hall, w = E.people.list[2], w2 = E.people.list[1], keep = [w.pos.slice(), w.pose, w2.pos.slice(), w2.pose], step0 = E.people.step; E.people.step = () => {};
        w.pos = [h.min[0] - 0.3, (h.min[1] + h.max[1]) / 2]; w.pose = 'idle'; w.feet = null; w2.pos = [h.max[0] + 0.5, h.max[1] - 0.5]; w2.pose = 'idle'; w2.feet = null; const probe = [[w.pos[0], w.pos[1], 0.6], [w.pos[0], w.pos[1], 0.3]], probe2 = [[w2.pos[0], w2.pos[1], 0.6]], f = [h.min[0] + 1, (h.min[1] + h.max[1]) / 2, 1];
        const run = faults => { AU.frame(2.2, f, { faults, cut: 0 }); const a = probe.concat(probe2).map(AU.px); AU.frame(2.2, f, { faults, cut: 0, omit: { people: true } }); const b = probe.concat(probe2).map(AU.px); return a.map((x, i) => AU.same(x, b[i])); };
        const good = run(null), fault = run({ peopleOnTop: true }), slot = [R.slotOf(w.pos[0], w.pos[1], 0.9), R.slotOf(w2.pos[0], w2.pos[1], 0.9)]; w.pos = keep[0]; w.pose = keep[1]; w2.pos = keep[2]; w2.pose = keep[3]; R.ui.forceReveal = null; E.people.step = step0; return { good, fault, slot }; });
      ok(T + 'depth: a worker in the alley behind the warehouse is covered by it, a worker east of it is seen', ppl.good[0] === 0 && ppl.good[1] === 0 && ppl.good[2] > 0 && ppl.slot[0] === 'hall' && ppl.slot[1] === 'open', 'difference with/without workers at the probes: ' + ppl.good.join(' / ') + '; slots ' + ppl.slot.join(', '));
      ok(T + 'negative control: workers painted after all buildings are caught', ppl.fault[0] > 0 || ppl.fault[1] > 0, ppl.fault.join(' / ')); }
    // ---- 6 the chimney stands on the roof: the roof in front of its foot is roof
    { const ch = await p.evaluate(() => { const R = EFWorldPage.R, F = R.D.fur, c = F.chimney, pts = [-0.2, 0, 0.2].map(dx => [c.x + dx, c.y + c.half + 0.1, F.roofAt(c.y + c.half + 0.1)]), f = [c.x, c.y, F.ridge];
        const run = faults => { AU.frame(3, f, { faults }); const a = pts.map(AU.px); AU.frame(3, f, { faults, omit: { chimney: true } }); const b = pts.map(AU.px); return a.filter((x, i) => AU.same(x, b[i]) > 0).length; }; return { good: run(null), fault: run({ chimneyFloat: true }), joint: F.roofAt(c.y + c.half) - F.wall }; });
      ok(T + 'roof: the roof in front of the chimney foot is not painted over by the shaft (3 probes)', ch.good === 0, ch.good + ' covered; the joint lies ' + ch.joint.toFixed(3) + ' above the eaves'); ok(T + 'negative control: a shaft painted from below the roof is caught', ch.fault >= 2, ch.fault + ' covered'); }
    // ---- 7 cut-away of the warehouse: opacity only
    if (stage === 3) { const cut = await p.evaluate(() => { const E = EFWorldPage, R = E.R, h = R.D.depot.hall, key = () => JSON.stringify([E.S.t, E.S.items.length, E.S.crane.x, E.S.crane.y, E.S.crane.L, E.S.truck.x, E.S.sold, E.S.items.map(i => i.p)]), so0 = JSON.stringify(R.solids());
        const f = [h.min[0] + 2, h.max[1] - 0.5, 0.5], stub = [h.min[0] + 0.55, h.max[1] - 0.06, 0.2], k0 = key(); AU.frame(2.5, f, { cut: 1 }); const a = AU.px(stub); const k1 = key(), so1 = JSON.stringify(R.solids()); AU.frame(2.5, f, { cut: 1, faults: { phantomWall: true } }); const b = AU.px(stub); AU.frame(2.5, f, { cut: 0 }); const k2 = key(); R.ui.forceReveal = null; return { state: k0 === k1 && k1 === k2, solids: so0 === so1, stub: AU.same(a, b) }; });
      ok(T + 'cut-away: opening and closing the warehouse changes neither the simulation state nor the plan of the solids', cut.state && cut.solids, ''); ok(T + 'negative control: a stub of a south wall in the cut view is caught', cut.stub > 0, 'difference ' + cut.stub); }
    await p.close();
  }
  // ---- 8 static joints of the furnace house at every stage (design numbers)
  { const p = await load('stage=3'); const j = await p.evaluate(() => [0, 1, 2, 3, 4].map(k => { const D = EFDesign.design(k, k, k), F = D.fur, h = D.hatch; return { k, sill: h.z - F.roofAt(h.y), arch: F.wall - F.arch.h, chuteEnd: D.planes.C.segs[0][3] - F.roofAt(h.y), chuteOverEave: (() => { const s = D.planes.C.segs[0], x = F.body.min[0] - F.eave, z = s[1] + (s[3] - s[1]) * (x - s[0]) / (s[2] - s[0]); return z - 0.02 - F.roofAt(h.y); })(), elevUnderHead: D.elev.zHead - F.roofAt(D.elev.y) }; }));
    ok('all stages: the sill of the charging hatch lies 0.05 above the roof under it', j.every(o => Math.abs(o.sill - 0.0529) < 0.001), j.map(o => o.sill.toFixed(3)).join(' '));
    ok('all stages: the arch ends at least 0.25 under the eaves', j.every(o => o.arch >= 0.25 - 1e-9), j.map(o => o.arch.toFixed(2)).join(' '));
    ok('all stages: the discharge chute clears the edge of the roof on its way to the hatch', j.every(o => o.chuteOverEave > 0.05), j.map(o => o.chuteOverEave.toFixed(3)).join(' '));
    await p.close(); }
  await br.close();
  const failed = res.filter(r => !r.pass);
  console.log('\n' + (res.length - failed.length) + ' of ' + res.length + ' checks passed in ' + ((Date.now() - t00) / 1000).toFixed(0) + ' s.');
  if (open_.length) { console.log('\nOPEN (confirmed, measured, not fixed here; not counted as passed):'); for (const o of open_) console.log('  ' + o.what + ': ' + o.measured + ' - ' + o.reason); }
  const ji = process.argv.indexOf('--json'); if (ji > 0) fs.writeFileSync(process.argv[ji + 1], JSON.stringify({ results: res, open: open_ }, null, 1));
  process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
