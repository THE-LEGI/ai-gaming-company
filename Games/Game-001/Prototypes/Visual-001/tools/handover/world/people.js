// Workers of the site. Each has a task schedule on the walking routes of the site plan (site.nodes / site.edges). Feet are planted at
// fixed points of the route (no foot sliding by construction); hands and head aim at world points of the task. View only: workers never
// change the mechanical simulation, they react to it.
'use strict';
(function (root) {
  const STRIDE = 0.36, SPEED = 0.5;       // tiles: 0.72 m stride, 1.0 m/s
  function create(site, S, opt) {
    opt = opt || {}; const N = site.nodes, adj = {}; for (const [a, b] of site.edges) { (adj[a] = adj[a] || []).push(b); (adj[b] = adj[b] || []).push(a); }
    const route = (a, b) => { const prev = { [a]: null }, q = [a]; while (q.length) { const n = q.shift(); if (n === b) break; for (const m of adj[n] || []) if (!(m in prev)) { prev[m] = n; q.push(m); } } const out = []; for (let n = b; n != null; n = prev[n]) out.unshift(n); return out[0] === a ? out : [a]; };
    const mk = (id, at, look) => ({ id, at, node: at, path: null, s: 0, len: 0, pos: N[at].slice(), dir: [1, 0], dist: 0, pose: 'idle', t: 0, wait: 0, look, hand: null, step: 0, build: look.build, plan: [], maxFootDrift: 0, feet: null });
    const P = { list: [mk('signaller', 'hut', { vest: '#e8742a', helmet: '#f2d23c', build: 1.0 }), mk('mechanic', 'house', { vest: '#3f6f9a', helmet: '#e9e4d2', build: 1.06 }), mk('yardman', 'yardS', { vest: '#c9a23a', helmet: '#d9552e', build: 0.95 })] };
    const pathPoint = (w, s) => { let acc = 0; for (let i = 1; i < w.path.length; i++) { const a = N[w.path[i - 1]], b = N[w.path[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s <= acc + l || i === w.path.length - 1) { const t = Math.max(0, Math.min(1, (s - acc) / l)); return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], d: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }; } acc += l; } return { p: N[w.path[0]].slice(), d: [1, 0] }; };
    const go = (w, to) => { if (w.node === to) return; w.path = route(w.node, to); w.len = 0; for (let i = 1; i < w.path.length; i++) w.len += Math.hypot(N[w.path[i]][0] - N[w.path[i - 1]][0], N[w.path[i]][1] - N[w.path[i - 1]][1]); w.s = 0; w.pose = 'walk'; w.dest = to; };
    // foot position on the route for the walked distance s: planted for half a cycle, then swung forward (phase 0 = left, 0.5 = right)
    const foot = (w, s, ph) => { const c = s / STRIDE + ph, n = Math.floor(c), f = c - n, sw = f < 0.5 ? 0 : (1 - Math.cos((f - 0.5) * 2 * Math.PI)) / 2, q = pathPoint(w, Math.max(0, Math.min(w.len, STRIDE * (n + sw + 0.25 - ph)))); return { p: q.p, lift: f < 0.5 ? 0 : 0.05 * Math.sin((f - 0.5) * 2 * Math.PI), planted: f < 0.5, d: q.d }; };
    // tasks: [node, pose, seconds, world point the hands or eyes aim at]
    const D = S.D, T = D.truck, C = D.cast;
    const ROUND = { mechanic: [['mineS', 'inspect', 5, [D.hopM.c[0], D.YA, 1.0]], ['beltS', 'reach', 6, [D.belt.motor[0], D.belt.motor[1], D.belt.motor[2]]], ['furW', 'inspect', 5, [D.fur.arch.x, D.fur.arch.y, 1.2]], ['casterW', 'pull', 4, [C.x - 0.6, C.y0 + 2.2, 0.8]], ['yardM', 'rest', 6, null], ['house', 'pull', 4, [D.hoist.brake[0], D.hoist.brake[1], 0.8]]],
      yardman: [['yardS', 'sweep', 9, null], ['tableS', 'inspect', 6, [D.table.x0 + 2.2, D.table.y, 0.3]], ['yardM', 'carry', 0, null], ['gapS', 'rest', 5, null], ['yardS', 'idle', 4, null]] };
    P.step = (dt, env) => {
      for (const w of P.list) {
        w.t += dt; const tr = S.truck, haz = env && env.hazard && env.hazard.hold;
        if (w.pose === 'walk') { const v = SPEED * (w.carry ? 0.8 : 1) * (env && env.snowCover > 0.5 ? 0.85 : 1), before = w.feet; w.s = Math.min(w.len, w.s + v * dt); w.dist += v * dt; const q = pathPoint(w, w.s); w.pos = q.p; w.dir = q.d;
          let fl = foot(w, w.s, 0), fr = foot(w, w.s, 0.5); if (opt.footSlide) { fl = { p: [q.p[0] + 0.1 * q.d[0], q.p[1] + 0.1 * q.d[1]], lift: 0, planted: fl.planted, d: q.d }; fr = { p: [q.p[0] - 0.1 * q.d[0], q.p[1] - 0.1 * q.d[1]], lift: 0, planted: fr.planted, d: q.d }; } /* fault: feet carried along with the body */ if (before) for (const [a, b] of [[before[0], fl], [before[1], fr]]) if (a.planted && b.planted) w.maxFootDrift = Math.max(w.maxFootDrift, Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1])); w.feet = [fl, fr];
          if (w.s >= w.len) { w.node = w.dest; w.pose = 'arrive'; w.feet = null; } continue; }
        w.feet = null;
        if (haz && w.node !== 'hut') { go(w, 'hut'); continue; }       // hazard response: everybody walks to the assembly point at the hut
        if (w.id === 'signaller') {
          if ((tr.state === 'in' || tr.state === 'stand') && w.node !== 'post') { go(w, 'post'); continue; }
          if (w.node === 'post') { if (tr.state === 'stand') { w.pose = S.crane.job && S.crane.job.kind === 'load' && S.crane.load.length ? 'signal' : tr.restraint >= 1 ? 'wave' : 'watch'; w.hand = S.crane.load.length ? S.crane.claw() : null; w.lookAt = S.crane.load.length ? S.crane.claw() : [tr.x, T.y, 1]; w.left = 0; } else { w.pose = 'watch'; w.left = (w.left || 0) + dt; if (w.left > 3 && tr.state !== 'in') go(w, 'hut'); } continue; }
          w.pose = w.t % 40 < 25 ? 'idle' : 'rest'; w.lookAt = null; continue; }
        const R = ROUND[w.id]; if (w.pose === 'arrive' || !w.task) { w.task = R[w.step % R.length]; if (w.node !== w.task[0]) { go(w, w.task[0]); continue; } w.pose = w.task[1]; w.wait = w.task[2]; w.lookAt = w.task[3]; w.hand = w.task[1] === 'reach' || w.task[1] === 'pull' ? w.task[3] : null; w.carry = w.task[1] === 'carry'; }
        w.wait -= dt; if (w.wait <= 0) { w.step++; w.task = null; w.pose = 'arrive'; }
      }
    };
    P.foot = foot; P.STRIDE = STRIDE; return P;
  }
  const api = { create };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFPeople = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
