// The looks of the buildings (ALPHA 08A): which look is shown, and the short conversion from one to the next. Works only when the page sets
// ui.look = { mine, furnace, depot } (machine counts); without it every line of this file is asleep and the picture is the one of Alpha 07.
// The simulation knows nothing of it: mechanics, ports and measures of mech/design.js are the same in all five looks, only what stands
// around them changes. Rules and lists: progress.js, shell/<building>.parts.js. Pictures: shell/<building>.js.
'use strict';
(function (root) {
  const LONG = 2.6, SHORT = 1.3, NOTE = 3.6, WAIT = 10;       // seconds: conversion at a milestone, at a smaller improvement, name above the building, longest wait for pictures
  function create(K, H) {
    const { ui, g, P, clamp } = K, PR = root.EFProgress, ART = root.EFShellArt || {}, art = {}, now = {}, move = {}, notes = {}; let t = 0;
    const on = () => !!(ui.look && PR);
    // what is shown now. A changed count starts a conversion; `instant` (loading, another game) shows it at once
    function set(counts, instant) { if (!PR) return; ui.look = {}; for (const id of PR.IDS) ui.look[id] = Math.max(1, Math.floor(+counts[id]) || 1); sync(instant); }
    function sync(instant) { if (!on()) return; for (const id of PR.IDS) { const c = ui.look[id], old = now[id]; if (old && old.count === c) continue; const L = PR.one(id, c); now[id] = L; if (!old) continue;
        if (instant || c < old.count) { delete move[id]; delete notes[id]; continue; } if (old.key === L.key) continue;
        const ch = PR.change(id, old.count, c), m = move[id]; notes[id] = { t, ch };
        if (ui.reduceMotion || ui.calm) continue;       // no moving line: the new look stands there at once, the name tells what is new
        // one conversion at a time: a further purchase keeps the picture that is being replaced and only changes the goal (as soon as its pictures are ready)
        if (m) { m.next = L; m.long = m.long || ch.milestone; } else move[id] = { from: old, to: L, u: 0, long: ch.milestone, wait: 0 }; } }
    const ready = L => !art[L.id] || !art[L.id].ready || art[L.id].ready(L);       // pictures of a look may need a moment to be decoded; the old look stays until then
    function step(dt) { if (!on()) return; sync(false); t += dt; for (const id of Object.keys(move)) { const m = move[id]; if (m.next && (m.u === 0 || ready(m.next))) { m.to = m.next; m.next = null; }
        if (!ready(m.to)) { m.wait += dt; if (m.wait > WAIT) delete move[id]; continue; } m.u += dt / (m.long ? LONG : SHORT); if (m.u < 1) continue; if (m.next) move[id] = { from: m.to, to: m.next, u: 0, long: m.long, wait: 0 }; else delete move[id]; } for (const id of Object.keys(notes)) if (t - notes[id].t > NOTE) delete notes[id]; }
    const smooth = u => u * u * (3 - 2 * u);
    // height of the building line of a running conversion in tiles, or null
    function line(id) { const m = move[id]; if (!m) return null; const b = PR.BOX[id]; return b.min[2] + (b.max[2] - b.min[2] + 0.1) * smooth(clamp(m.u, 0, 1)); }
    function below(id) { const b = PR.BOX[id], z = line(id), L = P([b.min[0], b.max[1], z]), F = P([b.max[0], b.max[1], z]), R = P([b.max[0], b.min[1], z]), W = K.CW + 50, h = K.CH + 50; return { L, F, R, W, h }; }
    // Lamps: their glow is laid on later, outside the clip of pass(), so a lamp in the half that is cut away is left out here; and a new lamp lights
    // the yard only when the building line has reached it.
    let half = null; const hides = p => { if (!half) return false; const { L, F, R } = half.q, c = P(p), at = (a, b) => a[1] + (b[1] - a[1]) * clamp((c[0] - a[0]) / (b[0] - a[0]), 0, 1); return (c[1] < (c[0] < F[0] ? at(L, F) : at(F, R))) !== half.upper; };
    const lit = (id, p) => { const m = move[id]; return !m || m.from.has(p.id) || p.light[2] <= line(id); };
    // Draws one building. While it is converted: the new look below the building line, the old one above it, each inside its own outline, so
    // nothing is missing and nothing shows through. Machinery is not drawn here and is painted once, as always.
    function pass(id, paint) { const m = move[id], T = g.getTransform(); if (!m) { paint(now[id] || PR.one(id, 1)); return; } const q = below(id);
      for (const upper of [true, false]) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.moveTo(-50, q.L[1]); g.lineTo(q.L[0], q.L[1]); g.lineTo(q.F[0], q.F[1]); g.lineTo(q.R[0], q.R[1]); g.lineTo(q.W, q.R[1]); if (upper) { g.lineTo(q.W, -50); g.lineTo(-50, -50); } else { g.lineTo(q.W, q.h); g.lineTo(-50, q.h); } g.closePath(); g.clip(); g.setTransform(T); half = { q, upper }; paint(upper ? m.from : m.to); half = null; g.restore(); } }
    // scaffold at the building line: poles, two planks, a rail; it goes away with the end of the conversion
    function scaffold(id) { const m = move[id]; if (!m || !m.long) return; const z = line(id), { line: ln, sbox, col, NX, NY } = K, a = clamp(Math.min(m.u * 8, (1 - m.u) * 6), 0, 1); g.save(); g.globalAlpha = a;
      for (const [p, q] of PR.BOX[id].scaffold) { const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.95)), face = p[0] === q[0] ? NX : NY, at = i => [p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n];
        for (let i = 0; i <= n; i++) { const c = at(i); ln(g, [[c[0], c[1], 0], [c[0], c[1], z + 0.42]], col([150, 124, 84], face), Math.max(1, 2.6 * K.sc)); }
        for (let h = 0.55; h < z - 0.2; h += 0.9) ln(g, [[p[0], p[1], h], [q[0], q[1], h]], col([134, 110, 76], face), Math.max(1, 1.6 * K.sc));
        const w = 0.09; sbox(g, [Math.min(p[0], q[0]) - w, Math.min(p[1], q[1]) - w, z - 0.05], [Math.max(p[0], q[0]) + w, Math.max(p[1], q[1]) + w, z], [186, 150, 98], { edge: 1 }); ln(g, [[p[0], p[1], z + 0.36], [q[0], q[1], z + 0.36]], col([150, 124, 84], face), Math.max(1, 1.8 * K.sc)); }
      g.restore(); }
    // a little dust along the building line, on the clock of the picture
    function dust(dt, spawn) { for (const id of Object.keys(move)) { const m = move[id], b = PR.BOX[id]; if (!m.long || !ready(m.to) || Math.random() > dt * 14) continue; const side = Math.random() < 0.5, p = side ? [b.max[0] + 0.05, b.min[1] + Math.random() * (b.max[1] - b.min[1]), line(id)] : [b.min[0] + Math.random() * (b.max[0] - b.min[0]), b.max[1] + 0.05, line(id)]; spawn(p, [0.1, 0.1, 0.12], 'rgba(196,182,158,', 0.07, 1.1, 0.42 * (1 - 0.65 * K.env.dark)); } }
    // the picture code of a building; null as long as there is none (the scene then draws the building of Alpha 07)
    const of = id => art[id] || (ART[id] ? (art[id] = ART[id].create(K, H, api)) : null);
    const shape = id => (on() && now[id] ? now[id].shape : null),
      // height of the chimney that stands there at this moment: the old one until the building line has passed its top
      stack = () => { const m = move.furnace, old = m && m.from.shape.stack; return old && line('furnace') < old ? old : (shape('furnace') || {}).stack; }, parts = id => on() && now[id] ? now[id].parts : [];
    const note = id => notes[id] ? Object.assign({ u: (t - notes[id].t) / NOTE }, notes[id].ch) : null;
    // the still ground picture holds the shadows of what stands on it, so it must follow the look
    const groundKey = () => on() ? '|' + PR.IDS.map(id => { const L = PR.one(id, ui.look[id]); return L.stage + '.' + L.parts.filter(p => p.shadow).map(p => p.id).join('+'); }).join(',') : '';
    const api = { on, set, step, pass, line, hides, lit, scaffold, dust, of, shape, stack, parts, note, groundKey, look: id => now[id], state: () => ({ now: Object.fromEntries(Object.keys(now).map(k => [k, { count: now[k].count, stage: now[k].stage, parts: now[k].parts.map(p => p.id) }])), moving: Object.fromEntries(Object.keys(move).map(k => [k, { from: move[k].from.stage, to: (move[k].next || move[k].to).stage, u: move[k].u }])), notes: Object.keys(notes) }) };
    sync(true); return api;
  }
  const api = { create, LONG, SHORT, NOTE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFShell = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
