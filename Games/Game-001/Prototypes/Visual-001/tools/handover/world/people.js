// Workers of the site. Each has a task schedule on the walking routes of the site plan (site.nodes / site.edges). Feet are planted at
// fixed points of the route (no foot sliding by construction); hands and head aim at world points of the task. View only: workers never
// change the mechanical simulation, they react to it.
'use strict';
(function (root) {
  const STRIDE = 0.36, SPEED = 0.5;       // tiles: 0.72 m stride, 1.0 m/s
  function create(site, S, opt) {
    opt = opt || {}; const N = site.nodes, adj = {};
    // TASK-003a. A walking route is used only if a person can walk it: the straight edge yardM - yardS runs through the head of the casting machine and its slide
    // plate (x 8.5 to 9.5 at y 9.0), so nobody takes it any more. Casting line and roller table divide the yard into a west and an east part with no way round on foot;
    // each worker now stays in his part (fault 'walkThrough' restores the old edge for the checks).
    const BLOCKED = opt.walkThrough ? [] : [['yardM', 'yardS']], blocked = (a, b) => BLOCKED.some(e => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a));
    for (const [a, b] of site.edges) { if (blocked(a, b)) continue; (adj[a] = adj[a] || []).push(b); (adj[b] = adj[b] || []).push(a); }
    const reach = (a, b) => { const r = route(a, b); return r[r.length - 1] === b; };
    const route = (a, b) => { const prev = { [a]: null }, q = [a]; while (q.length) { const n = q.shift(); if (n === b) break; for (const m of adj[n] || []) if (!(m in prev)) { prev[m] = n; q.push(m); } } const out = []; for (let n = b; n != null; n = prev[n]) out.unshift(n); return out[0] === a ? out : [a]; };
    const mk = (id, at, look) => ({ id, at, node: at, path: null, s: 0, len: 0, pos: N[at].slice(), dir: [1, 0], dist: 0, pose: 'idle', t: 0, wait: 0, look, hand: null, step: 0, build: look.build, plan: [], maxFootDrift: 0, feet: null });
    const P = { list: [mk('signaller', 'hut', { vest: '#e8742a', helmet: '#f2d23c', build: 1.0 }), mk('mechanic', 'house', { vest: '#3f6f9a', helmet: '#e9e4d2', build: 1.06 }), mk('yardman', opt.walkThrough ? 'yardS' : 'yardM', { vest: '#c9a23a', helmet: '#d9552e', build: 0.95 })] };
    P.edges = site.edges.filter(e => !blocked(e[0], e[1]));       // the routes that are really walked
    const pathPoint = (w, s) => { let acc = 0; for (let i = 1; i < w.path.length; i++) { const a = N[w.path[i - 1]], b = N[w.path[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s <= acc + l || i === w.path.length - 1) { const t = Math.max(0, Math.min(1, (s - acc) / l)); return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], d: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }; } acc += l; } return { p: N[w.path[0]].slice(), d: [1, 0] }; };
    const go = (w, to) => { if (w.node === to || !reach(w.node, to)) return; w.path = route(w.node, to); w.len = 0; for (let i = 1; i < w.path.length; i++) w.len += Math.hypot(N[w.path[i]][0] - N[w.path[i - 1]][0], N[w.path[i]][1] - N[w.path[i - 1]][1]); w.s = 0; w.pose = 'walk'; w.dest = to; };
    // foot position on the route for the walked distance s: planted for half a cycle, then swung forward (phase 0 = left, 0.5 = right)
    const foot = (w, s, ph) => { const c = s / STRIDE + ph, n = Math.floor(c), f = c - n, sw = f < 0.5 ? 0 : (1 - Math.cos((f - 0.5) * 2 * Math.PI)) / 2, q = pathPoint(w, Math.max(0, Math.min(w.len, STRIDE * (n + sw + 0.25 - ph)))); return { p: q.p, lift: f < 0.5 ? 0 : 0.05 * Math.sin((f - 0.5) * 2 * Math.PI), planted: f < 0.5, d: q.d }; };
    // tasks: [node, pose, seconds, world point the hands or eyes aim at]
    const D = S.D, T = D.truck, C = D.cast;
    // Every task either only looks at its point or touches something that is really within arm's length of where the worker stands (before, the mechanic
    // 'reached' for the belt drive from 1.3 tiles away, 'pulled' at the brake through the wall of the engine house and at nothing beside the casting line).
    const hs = D.hoist.house, Bm = D.belt.motor, home = N.yardM;
    const ROUND = opt.walkThrough ? { mechanic: [['mineS', 'inspect', 5, [D.hopM.c[0], D.YA, 1.0]], ['beltS', 'reach', 6, [D.belt.motor[0], D.belt.motor[1], D.belt.motor[2]]], ['furW', 'inspect', 5, [D.fur.arch.x, D.fur.arch.y, 1.2]], ['casterW', 'pull', 4, [C.x - 0.6, C.y0 + 2.2, 0.8]], ['yardM', 'rest', 6, null], ['house', 'pull', 4, [D.hoist.brake[0], D.hoist.brake[1], 0.8]]],
      yardman: [['yardS', 'sweep', 9, null], ['tableS', 'inspect', 6, [D.table.x0 + 2.2, D.table.y, 0.3]], ['yardM', 'carry', 0, null], ['gapS', 'rest', 5, null], ['yardS', 'idle', 4, null]] } : {
      mechanic: [['mineS', 'inspect', 5, [D.hopM.c[0], D.YA, 1.0]], ['beltS', 'inspect', 5, [N.beltS[0], D.YA, 0.8]], ['furW', 'reach', 6, [Math.max(Bm[0] - 0.12, Math.min(Bm[0] + 0.12, N.furW[0])), Bm[1] + 0.22, Bm[2]]], ['casterW', 'inspect', 5, [C.x, C.y0 + 2.2, C.z]], ['yardS', 'rest', 6, null], ['house', 'inspect', 4, [hs.max[0], (hs.min[1] + hs.max[1]) / 2, 0.8]]],
      yardman: [['yardM', 'sweep', 9, null], ['tableS', 'inspect', 6, [D.table.x0 + 2.2, D.table.y, 0.3]], ['yardM', 'pick', 1.2, 'toolbox'], ['gapS', 'put', 1.2, 'toolbox'], ['gapS', 'rest', 5, null], ['gapS', 'pick', 1.2, 'toolbox'], ['yardM', 'put', 1.2, 'toolbox'], ['yardM', 'idle', 4, null]] };
    // Things the workers handle exist all the time (before, a box appeared in the yardman's hands for one step and his broom only while he swept):
    // the toolbox stands on the ground beside the node where it was put down or is carried; the broom lies at its place or is in the sweeper's hands.
    const spot = n => [N[n][0] + 0.2, N[n][1] - 0.16, 0];
    P.props = opt.walkThrough ? {} : { toolbox: { p: spot('yardM'), at: 'yardM', held: null, size: [0.16, 0.1, 0.11] }, broom: { p: [home[0] - 0.22, home[1] + 0.12, 0], held: null, len: 0.62 } };
    // where a carried thing is: in front of the body at carrying height; while it is picked up or put down it moves with the hand between the ground and that place
    const carryAt = (w, pr) => { const a = pr && pr.a != null ? pr.a : Math.atan2(w.dir[1], w.dir[0]); return [w.pos[0] + Math.cos(a) * 0.16, w.pos[1] + Math.sin(a) * 0.16, 0.42 * (w.build || 1)]; }, ease = q => q <= 0 ? 0 : q >= 1 ? 1 : q * q * (3 - 2 * q);
    P.propAt = k => { const pr = P.props[k], w = P.list.find(x => x.id === (pr.held || pr.by)); if (!w) return pr.p.slice(); const c = carryAt(w, pr); if (pr.held && !pr.by) return c;
      const f = 1 - Math.max(0, w.wait) / w.task[2], u = ease(w.pose === 'pick' ? (f - 0.5) * 2 : 1 - f * 2); return [pr.p[0] + (c[0] - pr.p[0]) * u, pr.p[1] + (c[1] - pr.p[1]) * u, pr.p[2] + (c[2] - pr.p[2]) * u]; };
    P.step = (dt, env) => {
      // a carried thing swings round with the body at a limited rate (the body itself turns at once at a corner of the route)
      for (const k of Object.keys(P.props)) { const pr = P.props[k], w = P.list.find(x => x.id === (pr.held || pr.by)); if (!w || k === 'broom') { pr.a = null; continue; } const want = Math.atan2(w.dir[1], w.dir[0]); if (pr.a == null) pr.a = want; let d = want - pr.a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; pr.a += Math.max(-4 * dt, Math.min(4 * dt, d)); }
      for (const w of P.list) {
        w.t += dt; const tr = S.truck, haz = env && env.hazard && env.hazard.hold;
        if (w.pose === 'walk') { const v = SPEED * (w.carry ? 0.8 : 1) * (env && env.snowCover > 0.5 ? 0.85 : 1), before = w.feet; w.s = Math.min(w.len, w.s + v * dt); w.dist += v * dt; const q = pathPoint(w, w.s); w.pos = q.p; w.dir = q.d;
          let fl = foot(w, w.s, 0), fr = foot(w, w.s, 0.5); if (opt.footSlide) { fl = { p: [q.p[0] + 0.1 * q.d[0], q.p[1] + 0.1 * q.d[1]], lift: 0, planted: fl.planted, d: q.d }; fr = { p: [q.p[0] - 0.1 * q.d[0], q.p[1] - 0.1 * q.d[1]], lift: 0, planted: fr.planted, d: q.d }; } /* fault: feet carried along with the body */ if (before) for (const [a, b] of [[before[0], fl], [before[1], fr]]) if (a.planted && b.planted) w.maxFootDrift = Math.max(w.maxFootDrift, Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1])); w.feet = [fl, fr];
          if (w.s >= w.len) { w.node = w.dest; w.pose = 'arrive'; w.feet = null; } continue; }
        w.feet = null;
        if (haz) { const safe = reach(w.node, 'hut') ? 'hut' : 'house'; if (w.node !== safe) { go(w, safe); continue; } }       // hazard response: everybody walks to the assembly point he can reach on foot (the hut; from the west yard the engine house)
        if (w.id === 'signaller') {
          if ((tr.state === 'in' || tr.state === 'stand') && w.node !== 'post') { go(w, 'post'); continue; }
          if (w.node === 'post') { if (tr.state === 'stand') { w.pose = S.crane.job && S.crane.job.kind === 'load' && S.crane.load.length ? 'signal' : tr.restraint >= 1 ? 'wave' : 'watch'; w.hand = S.crane.load.length ? S.crane.claw() : null; w.lookAt = S.crane.load.length ? S.crane.claw() : [tr.x, T.y, 1]; w.left = 0; } else { w.pose = 'watch'; w.left = (w.left || 0) + dt; if (w.left > 3 && tr.state !== 'in') go(w, 'hut'); } continue; }
          w.pose = w.t % 40 < 25 ? 'idle' : 'rest'; w.lookAt = null; continue; }
        const R = ROUND[w.id]; if (w.pose === 'arrive' || !w.task) { w.task = R[w.step % R.length]; if (w.node !== w.task[0]) { go(w, w.task[0]); continue; } w.pose = w.task[1]; w.wait = w.task[2]; const pr = typeof w.task[3] === 'string' ? P.props[w.task[3]] : null; w.lookAt = pr ? pr.p : w.task[3]; w.hand = w.task[1] === 'reach' || w.task[1] === 'pull' ? w.task[3] : null; if (!pr) w.carry = w.task[1] === 'carry';
          if (pr && w.pose === 'put') pr.p = spot(w.node); if (pr) { const d = [pr.p[0] - w.pos[0], pr.p[1] - w.pos[1]], l = Math.hypot(d[0], d[1]) || 1; w.dir = [d[0] / l, d[1] / l]; pr.by = w.id; w.hand = pr.p; }
          if (P.props.broom) P.props.broom.held = w.pose === 'sweep' ? w.id : P.props.broom.held === w.id ? null : P.props.broom.held; }
        w.wait -= dt; if (w.wait <= 0) { const pr = w.task && typeof w.task[3] === 'string' ? P.props[w.task[3]] : null;
          if (pr && w.pose === 'pick') { pr.held = w.id; pr.at = null; w.carry = true; } if (pr && w.pose === 'put') { pr.held = null; pr.at = w.node; w.carry = false; } if (pr) pr.by = null;       // hand-over at the end of the movement: the box is in the hand or on the ground, never both or neither
          w.step++; w.task = null; w.pose = 'arrive'; w.hand = null; }
      }
    };
    P.foot = foot; P.STRIDE = STRIDE; return P;
  }
  const api = { create };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFPeople = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
