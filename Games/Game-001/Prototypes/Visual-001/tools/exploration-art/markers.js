// ALPHA 11C markers above the fog: expedition groups and their way, discoveries, mysterious places, news at a resident's home.
// Only what the host supplies is shown. A mysterious place is given by id and position alone: nothing of its content can be drawn.
(function (root) {
  'use strict';
  const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const lodOf = s => s < 0.22 ? 0 : s < 0.55 ? 1 : 2;       // s: canvas px per design px (the renderer's sc times the zoom)
  // position and walking direction of a group: way = [[x, y], ...], progress 0..1 along it; returning walks it backwards
  function along(way, progress, returning) {
    const seg = []; let total = 0; for (let i = 1; i < way.length; i++) { const l = Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]); seg.push(l); total += l; }
    let d = clamp(returning ? 1 - progress : progress, 0, 1) * total, i = 0; while (i < seg.length - 1 && d > seg[i]) d -= seg[i++];
    const u = seg[i] ? d / seg[i] : 0, a = way[i], b = way[i + 1], k = returning ? -1 : 1, l = seg[i] || 1;
    return { x: lerp(a[0], b[0], u), y: lerp(a[1], b[1], u), dir: [k * (b[0] - a[0]) / l, k * (b[1] - a[1]) / l], length: total };
  }
  const SHIRT = [[168, 64, 50], [62, 96, 132], [96, 122, 72], [184, 132, 56], [120, 84, 128]];
  const HOME = { news: '#e9a83c', return: '#5aa86a', wish: '#5c8fd0' };
  function pin(c, x, y, r, fill, glow) {
    if (glow) { const g = c.createRadialGradient(x, y - r * 2.2, 0, x, y - r * 2.2, r * 3); g.addColorStop(0, 'rgba(255,222,150,' + (0.5 * glow).toFixed(2) + ')'); g.addColorStop(1, 'rgba(255,222,150,0)'); c.fillStyle = g; c.fillRect(x - r * 3, y - r * 5.2, r * 6, r * 6); }
    c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(x, y, r * 0.6, r * 0.25, 0, 0, TAU); c.fill();
    c.fillStyle = fill; c.strokeStyle = '#fff6e4'; c.lineWidth = Math.max(1, r * 0.17);
    c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x - r * 0.3, y - r, x - r, y - r * 1.3, x - r, y - r * 2.1); c.arc(x, y - r * 2.1, r, Math.PI, 0); c.bezierCurveTo(x + r, y - r * 1.3, x + r * 0.3, y - r, x, y); c.closePath(); c.fill(); c.stroke();
  }
  // icons, drawn with lines around [x, y] in a circle of radius r
  function icon(c, kind, x, y, r) {
    c.strokeStyle = c.fillStyle = '#fff6e4'; c.lineWidth = Math.max(1.2, r * 0.18); c.lineJoin = c.lineCap = 'round'; c.beginPath();
    const L = (...p) => { for (let i = 0; i < p.length; i += 2) c[i ? 'lineTo' : 'moveTo'](x + p[i] * r, y + p[i + 1] * r); };
    if (kind === 'resource') { L(0, -0.62, 0.55, -0.05, 0, 0.62, -0.55, -0.05, 0, -0.62); L(-0.55, -0.05, 0.55, -0.05); }
    else if (kind === 'settlement' || kind === 'news') { L(-0.58, 0.05, 0, -0.55, 0.58, 0.05); L(-0.4, -0.05, -0.4, 0.5, 0.4, 0.5, 0.4, -0.05); }
    else if (kind === 'return') { L(0.15, -0.5, -0.5, -0.05, 0.15, 0.35); L(-0.5, -0.05, 0.25, -0.05, 0.55, 0.2, 0.55, 0.55); }
    else if (kind === 'wish') { for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 0.28 : 0.66; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q * r, y + Math.sin(a) * q * r); } }
    else if (kind === 'group') { L(-0.45, 0.6, -0.45, -0.6, 0.55, -0.3, -0.45, 0.02); }
    else if (kind === 'mystery') { c.arc(x, y - r * 0.24, r * 0.3, Math.PI, TAU * 1.14); c.quadraticCurveTo(x, y + r * 0.02, x, y + r * 0.22); c.stroke(); c.beginPath(); c.arc(x, y + r * 0.55, r * 0.1, 0, TAU); c.fill(); return; }
    else { L(0, -0.6, 0, 0.15); c.stroke(); c.beginPath(); c.arc(x, y + r * 0.5, r * 0.1, 0, TAU); c.fill(); return; }
    c.stroke();
  }
  // view as for the fog; state: {groups, discoveries, mysteries, homes, t, dark, reducedMotion}; known(x, y) -> 0..1; dpr: canvas px per screen px
  function draw(ctx, view, state, known, dpr) {
    const s = view.sc * view.z, u = (dpr || 1), lod = lodOf(s / u), t = state.reducedMotion ? 0 : state.t || 0, dark = clamp(state.dark || 0, 0, 1), R = (lod ? 12 : 9.5) * u;
    const at = (x, y, z) => [((x - y) * 60 * view.sc + view.ox) * view.z + view.tx, ((x + y) * 30 * view.sc - (z || 0) * 73.485 * view.sc + view.oy) * view.z + view.ty];
    ctx.save(); ctx.lineJoin = ctx.lineCap = 'round';
    for (const g of state.groups || []) {
      const here = along(g.way, g.progress, g.returning), n = g.way.length;
      // the way: walked part solid, the part ahead dotted; over fog it shows where they go, not what is there
      const pts = []; for (let i = 0; i <= 60; i++) { const q = along(g.way, i / 60, false); pts.push(at(q.x, q.y)); }
      const done = Math.round((g.returning ? 1 - g.progress : g.progress) * 60);
      for (const [from, to, dash, colr] of [[0, done, [], 'rgba(255,214,130,.95)'], [done, 60, [2 * u, 7 * u], 'rgba(255,240,210,.85)']]) { const a = g.returning ? (dash.length ? 0 : done) : from, b = g.returning ? (dash.length ? done : 60) : to; if (b <= a) continue;
        ctx.setLineDash([]); ctx.strokeStyle = 'rgba(40,28,16,.45)'; ctx.lineWidth = 4.4 * u; ctx.setLineDash(dash); ctx.beginPath(); for (let i = a; i <= b; i++) ctx[i === a ? 'moveTo' : 'lineTo'](pts[i][0], pts[i][1]); ctx.stroke();
        ctx.strokeStyle = colr; ctx.lineWidth = 2.4 * u; ctx.stroke(); }
      ctx.setLineDash([]);
      const goal = at(...g.way[g.returning ? 0 : n - 1]); ctx.strokeStyle = 'rgba(255,226,160,.95)'; ctx.lineWidth = 2 * u; ctx.beginPath(); ctx.ellipse(goal[0], goal[1], 11 * u, 5.5 * u, 0, 0, TAU); ctx.stroke();
      const p = at(here.x, here.y), count = clamp(g.size || 3, 1, 5), walking = g.progress > 0 && g.progress < 1 && !state.reducedMotion;
      let top = p[1];
      if (lod && root.EFEIKit && root.EFEIFigure) {       // the game's own figures, enlarged a little while the view is wide
        const grow = Math.max(1, 0.5 * u / s), K = { sc: s * grow, env: { dark, snowCover: 0 }, lightK: { shadowA: 0.2 }, P: q => { const b = at(here.x, here.y), a = at(q[0], q[1], q[2]); return [b[0] + (a[0] - b[0]) * grow, b[1] + (a[1] - b[1]) * grow]; },
          css: (c, a) => 'rgba(' + c.map(Math.round).join() + ',' + (a === undefined ? 1 : a) + ')', lit: c => c.map((v, i) => v * (1 - dark * [0.52, 0.46, 0.32][i])), dim: c => c };
        const G = root.EFEIKit.pen(K, ctx, [here.x, here.y, 0]), people = root.EFEIScale.PEOPLE;
        for (let i = 0; i < count; i++) { const back = i * 0.34, side = (i % 2 ? 0.16 : -0.12); G.person([-here.dir[0] * back - here.dir[1] * side, -here.dir[1] * back + here.dir[0] * side, 0],
          { pose: walking ? 'walk' : 'stand', dist: t * 0.7 + i * 0.37, dir: here.dir }, Object.assign({}, people[i % people.length], { shirt: SHIRT[i % 5], legs: [84, 72, 60], hat: [150, 112, 70] })); }
        top = p[1] - 70 * K.sc;
      }
      if (lod < 2) { pin(ctx, p[0], top, R, '#a4552f', dark); icon(ctx, 'group', p[0], top - R * 2.1, R); }
    }
    ctx.setLineDash([]);
    for (const d of state.discoveries || []) { const k = known(d.x, d.y); if (k < 0.5) continue; const p = at(d.x, d.y); ctx.globalAlpha = clamp((k - 0.5) * 2, 0, 1); pin(ctx, p[0], p[1], R, '#3f7f78', d.fresh ? 1 : dark * 0.6); icon(ctx, d.kind, p[0], p[1] - R * 2.1, R); ctx.globalAlpha = 1; }
    for (const m of state.mysteries || []) {       // only while the place is still unknown
      if (known(m.x, m.y) >= 0.5) continue; const p = at(m.x, m.y), pulse = state.reducedMotion ? 0.7 : 0.6 + 0.4 * Math.sin(t * 1.6 + m.x);
      const g = ctx.createRadialGradient(p[0], p[1] - 8 * u, 0, p[0], p[1] - 8 * u, 30 * u); g.addColorStop(0, 'rgba(190,168,255,' + (0.7 * pulse).toFixed(3) + ')'); g.addColorStop(1, 'rgba(190,168,255,0)'); ctx.fillStyle = g; ctx.fillRect(p[0] - 30 * u, p[1] - 38 * u, 60 * u, 60 * u);
      ctx.fillStyle = '#4b3a78'; ctx.strokeStyle = '#efe6ff'; ctx.lineWidth = 1.6 * u; ctx.beginPath(); ctx.arc(p[0], p[1] - 8 * u, R, 0, TAU); ctx.fill(); ctx.stroke(); icon(ctx, 'mystery', p[0], p[1] - 8 * u, R);
      if (lod && !state.reducedMotion) for (let i = 0; i < 3; i++) { const a = t * 0.8 + i * 2.1; ctx.fillStyle = 'rgba(232,222,255,' + (0.5 + 0.4 * Math.sin(a * 3)).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(p[0] + Math.cos(a) * 19 * u, p[1] - 8 * u + Math.sin(a) * 8 * u, 1.7 * u, 0, TAU); ctx.fill(); }
    }
    for (const h of state.homes || []) { if (known(h.x, h.y) < 0.5) continue; const bob = state.reducedMotion ? 0 : Math.sin(t * 2.2 + h.x) * 3 * u, p = at(h.x, h.y, h.z || 1.9);
      pin(ctx, p[0], p[1] + bob, R * 0.92, HOME[h.kind] || HOME.news, dark); icon(ctx, HOME[h.kind] ? h.kind : 'note', p[0], p[1] + bob - R * 1.93, R * 0.92); }
    ctx.restore();
  }
  const api = { draw, along, lodOf, HOME };
  root.EFExplore = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
