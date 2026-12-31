// Generates everything in handover/ that follows from the geometry: GEOMETRY.json, ASSET_MANIFEST.json, the construction
// templates (SVG and transparent PNG) and the fixtures of the validator's self-test.   node tools/handover/build.js
'use strict';
const fs = require('fs'), path = require('path'), G = require('./geometry.js');
const ROOT = path.join(__dirname, '..', '..'), OUT = path.join(ROOT, 'handover'), T = path.join(OUT, 'templates');
const mk = d => fs.mkdirSync(d, { recursive: true });
const r1 = v => Math.round(v * 10) / 10;
const COL = { back: '#2f6fd6', front: '#e07a1f', 'back+front': '#8a4fd0' };
const TOL = {
  canvas: 'exact', anchorPx: 3, portPx: 3, edgeDeg: 1.5, edgeMinLen: 60, edgeShareMin: 0.85, envelopeMarginPx: 6, envelopeOutsideMax: 0.005,
  strayIslandMaxPx: 40, strayTotalMaxPx: 20, fringeMaxDelta: 40, maskOutsideMax: 0.005, seamRatioMax: 1.3, wheelCentrePx: 1.0, opaqueMinShare: 0.5
};

// ---- small geometry helpers (picture pixels)
function hull(pts) {
  pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  for (const p of pts) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of pts.slice().reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
const corners = (a, b) => [[a[0], a[1], a[2]], [b[0], a[1], a[2]], [b[0], b[1], a[2]], [a[0], b[1], a[2]], [a[0], a[1], b[2]], [b[0], a[1], b[2]], [b[0], b[1], b[2]], [a[0], b[1], b[2]]];
const frustum = f => { const q = (h, z) => [[f.c[0] - h, f.c[1] - h, z], [f.c[0] + h, f.c[1] - h, z], [f.c[0] + h, f.c[1] + h, z], [f.c[0] - h, f.c[1] + h, z]]; return q(f.base, f.z0).concat(q(f.top, f.z1)); };
function archPts(a) { const p = [[a.c[0] - a.w / 2, a.c[1], 0], [a.c[0] - a.w / 2, a.c[1], a.h - a.w / 2]]; for (let i = 0; i <= 12; i++) { const t = Math.PI - i * Math.PI / 12; p.push([a.c[0] + Math.cos(t) * a.w / 2, a.c[1], a.h - a.w / 2 + Math.sin(t) * a.w / 2]); } p.push([a.c[0] + a.w / 2, a.c[1], 0]); return p; }
// every straight edge of a volume, as pairs of points in tiles
function edges(v) {
  const E = [], box = c => [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(e => E.push([c[e[0]], c[e[1]]]));
  if (v.box) box(corners(v.box[0], v.box[1])); if (v.frustum) box(frustum(v.frustum));
  if (v.lines) v.lines.forEach(l => { for (let i = 1; i < l.length; i++) E.push([l[i - 1], l[i]]); });
  if (v.ridge) { E.push(v.ridge); const e = v.eaves; [[0, 1], [1, 2], [2, 3], [3, 0]].forEach(k => E.push([e[k[0]], e[k[1]]])); const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]); e.forEach(c => E.push([c, near(c, v.ridge[0]) < near(c, v.ridge[1]) ? v.ridge[0] : v.ridge[1]])); }
  return E;
}
function directions(b) {   // allowed directions of straight edges in the picture, degrees 0..180
  const set = new Set([26.6, 153.4, 90]);
  b.volumes.forEach(v => edges(v).forEach(e => { const p = G.px(e[0]), q = G.px(e[1]); if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 30) return; let a = Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI; a = ((a % 180) + 180) % 180; set.add(Math.round(a * 10) / 10); }));
  return [...set].sort((a, b) => a - b);
}
function discPts(c, R) { const p = []; for (let i = 0; i < 32; i++) { const a = i * Math.PI / 16; p.push(G.px([c[0] + Math.cos(a) * R, c[1], c[2] + Math.sin(a) * R])); } return p; }
function clearPoly(b, c) { if (c.box) return hull(corners(c.box[0], c.box[1]).map(p => G.px(p))); if (c.quad) return c.quad.map(p => G.px(p)); const s = b.ports[c.disc]; return discPts(s.at, s.radius); }
function envelopeHull(b) { let pts = corners(b.envelope.min, b.envelope.max); if (b.annex) pts = pts.concat(corners(b.annex.min, b.annex.max)); return hull(pts.map(p => G.px(p))); }

// ---- SVG
const P = pts => pts.map(p => r1(p[0]) + ',' + r1(p[1])).join(' ');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
function svgWrap(w, h, body, dark) { return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="Arial, Helvetica, sans-serif">\n<defs><pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="#e0202a" stroke-width="2"/></pattern><pattern id="snow" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.4" fill="#1aa3c8"/></pattern><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#0a8a3a"/></marker></defs>\n${body}\n</svg>\n`; }
function grid(x0, y0, x1, y1, col) { let s = ''; for (let x = Math.ceil(x0); x <= x1; x++) s += `<polyline points="${P([G.px([x, y0, 0]), G.px([x, y1, 0])])}"/>`; for (let y = Math.ceil(y0); y <= y1; y++) s += `<polyline points="${P([G.px([x0, y, 0]), G.px([x1, y, 0])])}"/>`; return `<g fill="none" stroke="${col || '#7d8894'}" stroke-width="1" opacity=".55">${s}</g>`; }
function volumeSvg(v, solid) {
  const col = solid ? null : COL[v.layer] || '#555', st = solid ? `stroke="#2a2f36"` : `stroke="${col}"`, sw = ` stroke-width="${solid ? 2 : 2.5}"`; let s = '';
  const face = (pts, k) => `<polygon points="${P(pts.map(p => G.px(p)))}" fill="${solid ? ['#c9ced4', '#8e959d', '#aab0b7'][k] : col}" fill-opacity="${solid ? 1 : [0.16, 0.08, 0.12][k]}" ${st}${sw} stroke-linejoin="round"/>`;
  const hexa = c => { s += face([c[0], c[1], c[5], c[4]], 1) + face([c[0], c[3], c[7], c[4]], 1); s += face([c[1], c[2], c[6], c[5]], 1) + face([c[3], c[2], c[6], c[7]], 2) + face([c[4], c[5], c[6], c[7]], 0); };
  if (v.box) hexa(corners(v.box[0], v.box[1]));
  if (v.frustum) { const c = frustum(v.frustum); if (solid) hexa(c); else { [[0, 4], [1, 5], [2, 6], [3, 7]].forEach(e => s += `<polyline points="${P([G.px(c[e[0]]), G.px(c[e[1]])])}" fill="none" ${st} stroke-width="5"/>`); s += `<polygon points="${P(c.slice(0, 4).map(p => G.px(p)))}" fill="none" ${st}${sw} stroke-dasharray="6 4"/><polygon points="${P(c.slice(4).map(p => G.px(p)))}" fill="${col}" fill-opacity=".12" ${st}${sw}/>`; } }
  if (v.lines) v.lines.forEach(l => s += `<polyline points="${P(l.map(p => G.px(p)))}" fill="none" ${st} stroke-width="${solid ? 9 : 5}" stroke-linecap="round"/>`);
  if (v.ridge) { const e = v.eaves, a = v.ridge[0], b = v.ridge[1], alongX = a[1] === b[1];
    if (alongX) s += face([e[0], e[1], b, a], 0) + face([e[1], e[2], b], 1) + face([e[3], e[2], b, a], 0); else s += face([e[0], e[3], b, a], 0) + face([e[3], e[2], b], 2) + face([e[1], e[2], b, a], 0); }
  if (v.arch) s += `<polygon points="${P(archPts(v.arch).map(p => G.px(p)))}" fill="${solid ? '#3b2a22' : '#ff8a1f'}" fill-opacity="${solid ? 1 : 0.25}" ${st}${sw}/>`;
  return s;
}
function buildingSvg(b, stage, mode) {   // mode: template (with text), guide (lines only), masks
  const k = stage.n, f = b.footprint, a = b.annex, body = [];
  body.push(grid(Math.min(0, a ? a.min[0] : 0), 0, Math.max(f[0], a ? a.max[0] : 0), Math.max(f[1], a ? a.max[1] : 0)));
  body.push(`<polygon points="${P([[0, 0, 0], [f[0], 0, 0], [f[0], f[1], 0], [0, f[1], 0]].map(p => G.px(p)))}" fill="none" stroke="#111" stroke-width="3"/>`);
  if (a) body.push(`<polygon points="${P([[a.min[0], a.min[1], 0], [a.max[0], a.min[1], 0], [a.max[0], a.max[1], 0], [a.min[0], a.max[1], 0]].map(p => G.px(p)))}" fill="none" stroke="#111" stroke-width="2" stroke-dasharray="10 5"/>`);
  body.push(`<polygon points="${P(envelopeHull(b))}" fill="none" stroke="#c2188f" stroke-width="2" stroke-dasharray="14 6"/>`);
  if (mode === 'masks') {
    b.volumes.forEach(v => { if (v.box && v.box[1][2] > 0.3) { const c = corners(v.box[0], v.box[1]); body.push(`<polygon points="${P(c.slice(4).map(p => G.px(p)))}" fill="url(#snow)" stroke="#1aa3c8" stroke-width="2"/>`); }
      if (v.ridge) { const e = v.eaves, p = v.ridge[0], q = v.ridge[1], alongX = p[1] === q[1]; (alongX ? [[e[0], e[1], q, p], [e[3], e[2], q, p]] : [[e[0], e[3], q, p], [e[1], e[2], q, p]]).forEach(s => body.push(`<polygon points="${P(s.map(x => G.px(x)))}" fill="url(#snow)" stroke="#1aa3c8" stroke-width="2"/>`)); }
      if (v.box && v.box[1][2] >= 1.1 && /body|hall|house/.test(v.id)) { const c0 = v.box[0], c1 = v.box[1]; [[[c1[0], c0[1], 0.5], [c1[0], c1[1], 0.5], [c1[0], c1[1], 1.1], [c1[0], c0[1], 1.1]], [[c0[0], c1[1], 0.5], [c1[0], c1[1], 0.5], [c1[0], c1[1], 1.1], [c0[0], c1[1], 1.1]]].forEach(s => body.push(`<polygon points="${P(s.map(x => G.px(x)))}" fill="#f5c400" fill-opacity=".35" stroke="#b08d00" stroke-width="2"/>`)); }
      if (v.arch) body.push(`<polygon points="${P(archPts(v.arch).map(p => G.px(p)))}" fill="#ff5a00" fill-opacity=".55" stroke="#b83a00" stroke-width="2"/>`);
      if (v.id === 'runner') body.push(`<polyline points="${P(v.lines[0].map(p => G.px(p)))}" fill="none" stroke="#ff2a00" stroke-width="8"/>`);
      if (v.id === 'floor') body.push(`<polygon points="${P([[0.5, 2.2, 0.02], [4.5, 2.2, 0.02], [4.5, 5, 0.02], [0.5, 5, 0.02]].map(p => G.px(p)))}" fill="#19a05a" fill-opacity=".35" stroke="#0e7a42" stroke-width="2"/>`); });
  } else {
    b.volumes.forEach(v => body.push(volumeSvg(v)));
    (b.clear || []).forEach(c => body.push(`<polygon points="${P(clearPoly(b, c))}" fill="url(#hatch)" fill-opacity=".55" stroke="#e0202a" stroke-width="1.5"/>`));
    b.moving.forEach(m => { if (m.path) body.push(`<polyline points="${P(m.path.map(p => G.px(p)))}" fill="none" stroke="#0a8a3a" stroke-width="3" stroke-dasharray="9 5" marker-end="url(#arr)"/>`); if (m.pivot) { const q = G.px(m.pivot); body.push(`<circle cx="${q[0]}" cy="${q[1]}" r="9" fill="none" stroke="#0a8a3a" stroke-width="3"/><circle cx="${q[0]}" cy="${q[1]}" r="2.5" fill="#0a8a3a"/>`); } });
    Object.keys(b.ports).forEach(n => { const p = b.ports[n]; if (p.radius) body.push(`<polygon points="${P(discPts(p.at, p.radius))}" fill="#f5c400" fill-opacity=".25" stroke="#a88600" stroke-width="2"/>`); });
    Object.keys(b.ports).forEach((n, i) => { const q = G.px(b.ports[n].at); body.push(`<g stroke="#d0021b" stroke-width="2" fill="none"><circle cx="${q[0]}" cy="${q[1]}" r="6"/><path d="M${q[0] - 11},${q[1]} h22 M${q[0]},${q[1] - 11} v22"/></g>` + (mode === 'template' ? `<text x="${q[0] + 9}" y="${q[1] - 8}" font-size="15" font-weight="bold" fill="#d0021b" stroke="#fff" stroke-width="3" paint-order="stroke">${i + 1}</text>` : '')); });
  }
  const an = G.ANCHOR; body.push(`<g stroke="#111" stroke-width="2"><path d="M${an[0] - 14},${an[1]} h28 M${an[0]},${an[1] - 14} v28"/></g>`);
  if (mode !== 'guide') {
    const t = [], Y0 = 856, line = (s, w) => t.push(`<text x="12" y="${Y0 + t.length * 16}" font-size="${w ? 14 : 12}" ${w ? 'font-weight="bold"' : ''} fill="#111">${esc(s)}</text>`);
    line(`${b.title} - stage ${k} (from level ${stage.level}) - ${mode === 'masks' ? 'MASK GUIDE' : 'CONSTRUCTION TEMPLATE'}`, 1);
    line(`Canvas 1024 x 1024 px, transparent. Plot corner (black cross) at pixel (${an[0]}, ${an[1]}).`);
    line(`1 tile = 2 m = 120 x 60 px on the ground, 73.485 px in height.`);
    line(`Edges along x: 26.565 deg down to the right. Along y: 26.565 deg down to the left.`);
    line(`Sun at the left and high: tops brightest, faces to the lower left`);
    line(`medium, faces to the lower right darkest.`);
    if (mode === 'masks') { line(`Dotted blue = upward faces (snow mask). Yellow = window band (lights).`); line(`Orange = fire. Red = runner. Green = stock area.`); }
    else { line(`Blue = back layer, orange = front layer, violet = split between both.`); line(`Magenta dashes = envelope (nothing outside). Red hatching = keep open.`); line(`Green dashes = movement paths. Red crosses = connection places (right).`);
      Object.keys(b.ports).forEach((n, i) => { const q = G.px(b.ports[n].at); t.push(`<text x="560" y="${Y0 + i * 16}" font-size="12" fill="#111">${i + 1}  ${esc(n)}  pixel (${q[0]}, ${q[1]})  tiles (${b.ports[n].at.map(v => +v.toFixed(3)).join(', ')})</text>`); }); }
    body.push(t.join('\n'));
  }
  return svgWrap(1024, 1024, body.join('\n'));
}
function partSvg(p, withText) {
  const [w, h] = p.canvas, a = p.anchor, body = [], off = q => [q[0] - G.ANCHOR[0] + a[0], q[1] - G.ANCHOR[1] + a[1]], px = q => off(G.px(q));
  if (/FACE-ON/.test(p.view)) { body.push(`<circle cx="${a[0]}" cy="${a[1]}" r="${w / 2 - 4}" fill="#f5c400" fill-opacity=".2" stroke="#111" stroke-width="2"/><circle cx="${a[0]}" cy="${a[1]}" r="14" fill="none" stroke="#111" stroke-width="2"/>`); for (let i = 0; i < 6; i++) { const t = i * Math.PI / 3; body.push(`<line x1="${a[0]}" y1="${a[1]}" x2="${r1(a[0] + Math.cos(t) * (w / 2 - 4))}" y2="${r1(a[1] + Math.sin(t) * (w / 2 - 4))}" stroke="#111" stroke-width="1.5" stroke-dasharray="5 4"/>`); } }
  else { const cells = /sheet of (\d+)/.exec(p.view), n = cells ? +cells[1] : 1, cw = w / n;
    for (let i = 0; i < n; i++) { const s = p.size, sh = q => { const r = px(q); return [r[0] + i * cw, r[1]]; }, c = corners([-s[0] / 2, -s[1] / 2, 0], [s[0] / 2, s[1] / 2, s[2]]).map(sh), F = (ix, o) => `<polygon points="${P(ix.map(j => c[j]))}" fill="#2f6fd6" fill-opacity="${o}" stroke="#2f6fd6" stroke-width="1.5"/>`;
      body.push(F([1, 2, 6, 5], 0.08) + F([3, 2, 6, 7], 0.14) + F([4, 5, 6, 7], 0.2)); body.push(`<path d="M${a[0] + i * cw - 6},${a[1]} h12 M${a[0] + i * cw},${a[1] - 6} v12" stroke="#d0021b" stroke-width="1.5"/>`); if (n > 1) body.push(`<rect x="${i * cw}" y="0" width="${cw}" height="${h}" fill="none" stroke="#7d8894" stroke-dasharray="4 3"/>`); } }
  body.push(`<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" fill="none" stroke="#c2188f" stroke-dasharray="8 5"/>`);
  if (withText) body.push(`<text x="4" y="11" font-size="9" fill="#111">${esc(p.file)} ${w}x${h} anchor (${a})</text>`);
  return svgWrap(w, h, body.join('\n'));
}
function siteSvg() {
  const W = 2000, H = 1380, A = [1000, 230], keep = G.ANCHOR.slice(); G.ANCHOR[0] = A[0]; G.ANCHOR[1] = A[1];
  const body = [grid(0, -1, 20, 14, '#9aa3ad')], L = G.LAYOUT;
  const shift = (o, fn) => { const k = G.px; return fn(); };
  for (const n of ['mine', 'furnace', 'depot']) { const b = G.buildings[n](2), o = L.plots[n], mv = p => [p[0] + o[0], p[1] + o[1], p[2] || 0];
    const moved = v => { const c = JSON.parse(JSON.stringify(v)); const m = q => mv(q); if (c.box) c.box = c.box.map(m); if (c.frustum) c.frustum.c = [c.frustum.c[0] + o[0], c.frustum.c[1] + o[1]]; if (c.lines) c.lines = c.lines.map(l => l.map(m)); if (c.ridge) { c.ridge = c.ridge.map(m); c.eaves = c.eaves.map(m); } if (c.arch) c.arch.c = [c.arch.c[0] + o[0], c.arch.c[1] + o[1]]; return c; };
    body.push(`<polygon points="${P([[0, 0], [b.footprint[0], 0], [b.footprint[0], b.footprint[1]], [0, b.footprint[1]]].map(p => G.px(mv(p))))}" fill="#000" fill-opacity=".05" stroke="#111" stroke-width="3"/>`);
    b.volumes.forEach(v => body.push(volumeSvg(moved(v))));
    b.moving.forEach(m => { if (m.path && m.id !== 'truck') body.push(`<polyline points="${P(m.path.map(p => G.px(mv(p))))}" fill="none" stroke="#0a8a3a" stroke-width="3" stroke-dasharray="9 5" marker-end="url(#arr)"/>`); });
    const q = G.px(mv([0, 0, 0])); body.push(`<text x="${q[0]}" y="${q[1] - 10}" font-size="20" font-weight="bold" text-anchor="middle" fill="#111" stroke="#fff" stroke-width="4" paint-order="stroke">${n} plot (${o})</text>`); }
  const ln = (a, b, c, w, t) => { const p = G.px(a), q = G.px(b); body.push(`<polyline points="${P([p, q])}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" opacity=".8"/><text x="${(p[0] + q[0]) / 2}" y="${(p[1] + q[1]) / 2 - 12}" font-size="17" font-weight="bold" text-anchor="middle" fill="${c}" stroke="#fff" stroke-width="4" paint-order="stroke">${t}</text>`); };
  ln(L.lines.belt.from, L.lines.belt.to, '#7a4a12', 10, 'conveyor (4.62,4.3,0.46) to (7.25,4.3,0.95)'); ln(L.lines.caster.from, L.lines.caster.to, '#d03a00', 10, 'pig casting machine x 9.0, y 5.55 to 9.05, z 1.05'); ln(L.lines.table.from, L.lines.table.to, '#555', 10, 'roller table y 9.69, z 0.18, x 9.0 to 13.5');
  ln([0, L.lines.road.y, 0], [20, L.lines.road.y, 0], '#333', 22, 'road y 10.5'); ln([0, L.lines.rail.y, 0], [20, L.lines.rail.y, 0], '#6b4f2a', 8, 'railway y 12.1');
  body.push(`<text x="20" y="34" font-size="24" font-weight="bold">Endless Factory - site plan, stage 3 (level 40). World coordinates in tiles; 1 tile = 120 x 60 px here = 2 m.</text><text x="20" y="62" font-size="18">x runs to the lower right, y to the lower left, z up. Grid lines every tile, from x 0..20 and y -1..14. Game scale: this picture / 3.</text>`);
  for (let x = 0; x <= 20; x += 2) { const q = G.px([x, -1, 0]); body.push(`<text x="${q[0] + 6}" y="${q[1] - 6}" font-size="14" fill="#555">x${x}</text>`); } for (let y = 0; y <= 14; y += 2) { const q = G.px([0, y, 0]); body.push(`<text x="${q[0] - 30}" y="${q[1]}" font-size="14" fill="#555">y${y}</text>`); }
  const out = svgWrap(W, H, body.join('\n')); G.ANCHOR[0] = keep[0]; G.ANCHOR[1] = keep[1]; return out;
}
function scaleSvg() {
  const W = 1600, H = 620, keep = G.ANCHOR.slice(), body = [], items = [['worker', 0.3, 0.3, 0.875], ['door', 0.5, 0.05, 1.05], ['railing', 1, 0.03, 0.55], ['cage', 0.6, 0.6, 0.9], ['sheave', 0.9, 0.08, 0.9], ['tub', 0.45, 0.3, 0.3], ['ingot', 0.5, 0.25, 0.12], ['ore lump', 0.21, 0.21, 0.21], ['belt 1 tile', 1, 0.5, 0.1], ['truck', 3, 1.2, 1.4], ['wall, 1 storey', 2, 0.15, 1.5]];
  let x = 100; items.forEach(it => { G.ANCHOR[0] = x + it[2] * 60; G.ANCHOR[1] = 430; const c = corners([0, 0, 0], [it[1], it[2], it[3]]).map(p => G.px(p)), F = (ix, o) => `<polygon points="${P(ix.map(j => c[j]))}" fill="#2f6fd6" fill-opacity="${o}" stroke="#2f6fd6" stroke-width="2"/>`;
    body.push(grid(0, 0, Math.ceil(it[1]), Math.ceil(it[2])) + F([1, 2, 6, 5], 0.1) + F([3, 2, 6, 7], 0.18) + F([4, 5, 6, 7], 0.26)); const wpx = (it[1] + it[2]) * 60;
    body.push(`<text x="${x + wpx / 2 - 10}" y="520" font-size="15" font-weight="bold" text-anchor="middle">${it[0]}</text><text x="${x + wpx / 2 - 10}" y="540" font-size="13" text-anchor="middle">${it[1]} x ${it[2]} x ${it[3]} tiles</text><text x="${x + wpx / 2 - 10}" y="557" font-size="13" text-anchor="middle">${it[1] * 2} x ${it[2] * 2} x ${r1(it[3] * 2)} m</text><text x="${x + wpx / 2 - 10}" y="574" font-size="13" text-anchor="middle">height ${Math.round(it[3] * G.ZPX)} px</text>`); x += wpx + 70; });
  body.push(`<text x="20" y="32" font-size="22" font-weight="bold">Scale chart: 1 tile = 2 m = 120 x 60 px on the ground, 73.485 px in height (source pictures; the game shows them at 1/3).</text>`);
  G.ANCHOR[0] = keep[0]; G.ANCHOR[1] = keep[1]; return svgWrap(W, H, body.join('\n'));
}
// Flat solid pictures of a template: fixtures for the self-test of the validator only. Never loaded by the game.
function fixtureSvg(b, layer, bad) { if (layer === 'mask') { const body = ['<rect width="1024" height="1024" fill="#000"/>']; b.volumes.forEach(v => { if (v.box) body.push(`<polygon points="${P(corners(v.box[0], v.box[1]).slice(4).map(p => G.px(p)))}" fill="#fff"/>`); }); return svgWrap(1024, 1024, body.join('\n')); }
  const body = []; b.volumes.forEach(v => { const both = v.layer === 'back+front'; if (v.layer === layer || (both && layer === 'back')) body.push(volumeSvg(v, true)); }); return svgWrap(1024, 1024, bad ? `<g transform="translate(150,-60) skewY(-5)">${body.join('\n')}</g>` : body.join('\n')); }

// ---- JSON
function geometryJson() {
  const out = {
    about: 'Endless Factory - permanent geometry of the factory scene. Generated by tools/handover/build.js from tools/handover/geometry.js. Do not edit by hand.',
    version: '004.0', units: { tile: '1 tile = 2 metres', angle: 'degrees', picture: 'pixels of the source pictures; the game draws them at 1/3 (design pixels) times the device scale' },
    projection: {
      name: '2:1 dimetric (orthographic camera, turned 45 degrees about the vertical axis, looking down 30 degrees)',
      axes: { x: 'to the lower right of the screen', y: 'to the lower left of the screen', z: 'up' },
      tilePx: G.TILE, heightPxPerTile: +G.ZPX.toFixed(3), edgeAngleDeg: 26.565,
      formula: 'px = anchorX + (x - y) * 60 ; py = anchorY + (x + y) * 30 - z * 73.485',
      inverseOnGround: 'x = ((py - anchorY) / 30 + (px - anchorX) / 60) / 2 ; y = ((py - anchorY) / 30 - (px - anchorX) / 60) / 2',
      blenderCamera: { type: 'ORTHO', elevationDeg: 30, azimuth: 'looking along (-1, -1, 0) in game axes, i.e. from the +x +y side', orthoScale: 'canvasPx / 120 * sqrt(2) when 1 Blender unit = 1 tile (1024 px: 12.068)', workingExample: 'tools/blender/mine_s3.py (complete level-40 mine, all passes)' },
      buildingCanvas: G.CANVAS, buildingAnchor: G.ANCHOR, anchorMeaning: 'the pixel of the plot corner (local x 0, y 0, z 0)', gameScale: '1 design pixel = 3 picture pixels',
      wheelTransform: 'face-on wheel picture 256 px, rim radius 124 px, wheel radius R tiles: translate(axle); transform(60*R/124, 30*R/124, 0, 73.485*R/124, 0, 0); rotate(angle); drawImage(wheel, -128, -128). All values in picture pixels; multiply by the scale once.',
      light: { sun: 'at the left of the screen and high; world direction towards the sun about (-0.55, +0.45, +0.70)', shade: { top: 1.0, 'faces towards +y (lower left)': 0.82, 'faces towards +x (lower right)': 0.62 }, shadows: 'not painted on the ground; the game draws them' }
    },
    stages: G.STAGES.map(s => ({ stage: s.n, fromLevel: s.level, toLevel: s.n < 5 ? G.STAGES[s.n].level - 1 : 'open (later stages every 20 levels follow the same rules)' })),
    world: { plots: G.LAYOUT.plots, lines: G.LAYOUT.lines, note: 'plot + local coordinate = world coordinate' },
    tolerances: TOL, buildings: {}, parts: G.PARTS, scale: G.SCALE.map(s => ({ object: s[0], real: s[1], tiles: s[2], pixels: Math.round(s[2] * (/tall|high|diameter/.test(s[1]) ? G.ZPX : 120)) }))
  };
  for (const n of Object.keys(G.buildings)) { out.buildings[n] = { stages: {} };
    G.STAGES.forEach((s, k) => { const b = G.buildings[n](k), ports = {}, o = G.LAYOUT.plots[n];
      Object.keys(b.ports).forEach(p => ports[p] = Object.assign({ tiles: b.ports[p].at, pixel: G.px(b.ports[p].at), world: b.ports[p].at.map((v, i) => +(v + (i < 2 ? o[i] : 0)).toFixed(3)) }, b.ports[p].radius ? { radiusTiles: b.ports[p].radius, radiusPx: [r1(b.ports[p].radius * 60 * Math.SQRT2 / Math.SQRT2), r1(b.ports[p].radius * G.ZPX)] } : {}, { note: b.ports[p].note }));
      out.buildings[n].title = b.title; out.buildings[n].plot = o;
      out.buildings[n].stages[s.n] = { fromLevel: s.level, files: files(n, s.n, b), footprintTiles: b.footprint, annexTiles: b.annex || null, envelopeTiles: b.envelope, envelopePolygonPx: envelopeHull(b).map(p => p.map(r1)),
        volumes: b.volumes.map(v => Object.assign({}, v)), ports, moving: b.moving.map(m => Object.assign({}, m, m.path ? { pathPx: m.path.map(p => G.px(p)) } : {}, m.pivot ? { pivotPx: G.px(m.pivot) } : {})),
        keepOpen: (b.clear || []).map(c => ({ id: c.id, layer: c.layer, maxCover: c.maxCover, polygonPx: clearPoly(b, c).map(p => p.map(r1)), note: c.note })), allowedEdgeDirectionsDeg: directions(b), masks: b.masks, base3d: b.base3d || null }; }); }
  return out;
}
function files(n, k, b) { const f = { back: `${n}_s${k}_back.png`, front: `${n}_s${k}_front.png`, ports: `${n}_s${k}_ports.json` }; b.masks.forEach(m => f['mask_' + m] = `${n}_s${k}_mask_${m}.png`); return f; }
function manifest(geo) {
  // step = step of ASSET_ORDER.md in which the file is due. The validator is run with --step N and reports files of a later step as "not due".
  const list = [], why = { back: 'everything behind the moving parts: floors, rear walls, rear legs, interiors', front: 'everything in front of the moving parts: front legs and bracing, near walls and rims, roofs over openings',
    mask_lights: 'white where window panes and lamps are, black elsewhere', mask_snow: 'white on every surface that faces up (roofs, decks, tops of walls and pipes)', mask_gloss: 'white on surfaces that shine when wet (roofs, metal), grey levels allowed',
    mask_fire: 'white where the fire inside the arch may be drawn', mask_runner: 'white inside the runner channel where molten metal flows', mask_stock: 'white on the floor area seen through the opening where stock may be drawn', ports: 'JSON with the pixel position of every connection place as painted' };
  const A = {
    layer: ['canvas exactly 1024 x 1024, 8-bit RGBA, straight alpha', 'plot corner on pixel (512, 440) within 3 px', 'every connection place within 3 px of GEOMETRY.json', 'at least 85 % of the long straight edges within 1.5 degrees of an allowed direction', 'at most 0.5 % of the painted pixels outside the envelope (+6 px)', 'every keep-open zone covered by no more than its maxCover', 'no stray pixel groups, no light or dark fringe', 'no moving part, no wheel, no rope, no fire, no smoke, no snow, no ground shadow painted in', 'back + front together leave no one-pixel slits'],
    mask: ['canvas exactly 1024 x 1024, 8-bit grey, no alpha', 'at most 0.5 % of the white pixels outside the painted building', 'pixel-exact on the final layers (re-rendered or re-drawn if the artistic refinement moved an edge by more than 1 px)'],
    ports: ['one [x, y] pixel pair for every port of GEOMETRY.json', 'each within 3 px of the calculated position'],
    part: ['canvas and anchor exactly as listed', 'fits the blue box of its template within 3 px', 'transparent background, straight alpha, no fringe', 'light from the left and high as in ART_DIRECTION.md', 'no ground shadow'],
    ground: ['512 x 512 RGB', 'step across both joins at most 1.3 times a normal step', 'no blurred border band', 'large-area brightness variation between 2 and 14 of 255', 'mean saturation at most 140 of 255'] };
  for (const n of Object.keys(geo.buildings)) for (const k of Object.keys(geo.buildings[n].stages)) { const s = geo.buildings[n].stages[k], b3 = s.base3d;
    Object.keys(s.files).forEach(key => { const isMask = key.startsWith('mask'), isPorts = key === 'ports', step = +k !== 3 ? 4 : isMask ? 3 : n === 'mine' ? 1 : 2;
      list.push({ file: `buildings/${n}/${s.files[key]}`, kind: key, building: n, stage: +k, fromLevel: s.fromLevel, step, canvas: isPorts ? null : G.CANVAS, anchor: isPorts ? null : G.ANCHOR,
        format: isPorts ? 'JSON: { "portName": [x, y], ... } for every port of GEOMETRY.json' : isMask ? 'PNG, 8-bit grey without alpha, same canvas, pixel-exact on the layers' : 'PNG, 8-bit RGBA, straight alpha, sRGB, no premultiplied colour, no drop shadow on the ground',
        content: why[key], madeBy: isPorts ? 'Claude (calculated; written next to the 3D base render)' : isMask ? 'Claude (rendered from the 3D base model; ChatGPT reports where the refinement moved an edge)' : 'Claude (3D base render) + ChatGPT (artistic refinement on top of it, pixel-registered)',
        base3d: b3 ? `${b3}/${s.files[key].replace('mask_', 'mask_')}` : null, base3dStatus: b3 ? 'delivered with Prototype 004' : 'not built yet (only the level-40 mine exists; the others follow after its review)',
        template: `templates/${n}/${n}_s${k}_${isMask ? 'masks' : 'template'}.png`, acceptance: isPorts ? A.ports : isMask ? A.mask : A.layer, status: 'missing' }); }); }
  G.PARTS.forEach(p => list.push({ file: `parts/${p.file}`, kind: 'part', step: p.step, canvas: p.canvas, anchor: p.anchor, sizeTiles: p.size, format: /mask/.test(p.file) ? 'PNG, 8-bit grey without alpha' : 'PNG, 8-bit RGBA, straight alpha, sRGB', content: p.view, use: p.use || null, note: p.note || null, madeBy: p.by,
    base3d: p.base3d || null, template: `templates/parts/${p.template || p.file.replace('.png', '_template.png')}`, acceptance: A.part.concat(p.accept || []), status: 'missing' }));
  [['ground/ground_yard_stone.png', 'paving of the yard seen from straight above (the game projects it): irregular slabs, no light from one side, repeats without a visible join in both directions'], ['ground/ground_grass.png', 'grass from straight above, saturation at most 130 of 255, visible variation, repeats without a join'], ['ground/ground_patches.png', 'sheet of 8 transparent patches 256 px (worn grass, gravel, oil stain, puddle bed, tyre track, ore dust, ash, cracks), each fading out to transparent at its border']].forEach((g, i) =>
    list.push({ file: g[0], kind: i < 2 ? 'ground tile' : 'ground patches', step: 2, canvas: i < 2 ? [512, 512] : [2048, 256], anchor: i < 2 ? [0, 0] : [128, 128], format: i < 2 ? 'PNG, 8-bit RGB, no alpha' : 'PNG, 8-bit RGBA', content: g[1], madeBy: 'ChatGPT', template: null, templateNote: i < 2 ? 'none needed: a plain square seen from straight above; any 512 x 512 canvas' : 'none needed: 8 cells of 256 px, each patch centred in its cell',
      acceptance: i < 2 ? A.ground : ['2048 x 256 RGBA, 8 cells of 256 px', 'every patch fades to alpha 0 at least 8 px before its cell border', 'seen from straight above, no light from one side'], status: i < 2 ? 'S3 v2 version exists but fails (visible join / flat colour)' : 'missing' }));
  const miss = list.filter(f => !f.file || !f.canvas && f.kind !== 'ports' || !f.acceptance || !f.acceptance.length || (f.template === undefined)); if (miss.length) throw new Error('manifest entry incomplete: ' + miss.map(f => f.file).join(', '));
  return { about: 'Every picture file the factory scene needs. Generated by tools/handover/build.js.', version: '004.0',
    naming: '<building>_s<stage>_<layer or mask>.png ; stage 1..5 = from level 1, 20, 40, 60, 80', drawOrder: ['ground', '<building>_back', 'moving parts and material (drawn by the game)', '<building>_front', 'effects: fire, smoke, light, snow, rain (drawn by the game through the masks)'],
    pipeline: 'B (owner decision of Prototype 004): Claude builds geometrically exact 3D base models and renders layers, parts, masks and reference passes with the exact camera; ChatGPT refines them artistically on top, keeping every edge in place; Claude validates and integrates.',
    steps: { 1: 'level-40 mine: layers, ports file, its movable parts', 2: 'rest of the chain at level 40 and the ground', 3: 'masks of level 40', 4: 'other stages', 5: 'workers and props', rule: 'validate_assets.py --step N treats every file of a later step as "not due" (reported as SKIPPED, never as FAIL). Step 1 therefore needs NO masks; that was a contradiction in Prototype 003 and is resolved here.' },
    responsibilities: { Claude: 'mechanical design, 3D base models, exact renders, all masks and ports files, animation of every moving part, ropes, material flow, fire, smoke, weather, light, shadows; validation of every delivery; integration into the prototype', ChatGPT: 'artistic refinement of the base renders (materials, wear, detail, colour), review of the look; paints the files that have no 3D base (ground, small parts) on their templates', Owner: 'approves the look on Galaxy A52 5G / A54 5G' },
    mustStaySeparate: ['wheels (wheel_face.png), never painted into the mine', 'cage, tub, counterweight, drum, tippler cradle, gate plate, crane bridge, trolley, tongs, truck body and wheels, moulds, ingots, ore lumps, buckets, pulleys, sprockets', 'belt surface, idlers, table rollers, ropes, chains (drawn by the game so that they move)', 'fire, smoke, molten metal, snow, rain, window light (drawn by the game; only masks are delivered)', 'shadows on the ground'],
    acceptanceByKind: A, tolerances: TOL, counts: { files: list.length, buildingFiles: list.filter(f => f.building).length, parts: G.PARTS.length },
    currentAssets: { package: 'S3 v2 (current-assets/S3-v2)', status: 'TEMPORARY - NOT APPROVED - painted before these templates existed; fails registration and several checks (see KNOWN_ISSUES.md)' }, files: list };
}

// The runtime pack of the rebuilt level-40 mine (handover/3d/mine_s3/runtime) goes into the world page itself: the five pictures as data
// URLs and the manifest without the fields the renderer does not read (texts, statistics, outlines of the swept volumes).
// ALPHA 08A: with looks (only the page of --world) also the fixed building of the other looks, handover/3d/mine_s3/looks/<machines>/, by stage index.
function minePack(looks) { const dir = path.join(OUT, '3d', 'mine_s3', 'runtime'), man = JSON.parse(fs.readFileSync(path.join(dir, 'mine_s3_runtime.json'), 'utf8')), files = {};
  for (const k of Object.keys(man.files)) files[k] = 'data:image/webp;base64,' + fs.readFileSync(path.join(dir, man.files[k].file)).toString('base64');
  for (const k of ['units', 'projection', 'state', 'kinematics', 'sizes_bytes', 'render', 'keep_open', 'hose_note', 'frame_step_deg', 'look']) delete man[k];
  const strip = o => { if (Array.isArray(o)) { o.forEach(strip); return; } if (o && typeof o === 'object') for (const k of Object.keys(o)) { if (['footprint_px', 'bbox_px', 'note', 'what', 'size_px', 'insitu_pixels', 'centre_px', 'axle', 'thickness_note', 'end_note', 'anchor_tiles', 'channels', 'bytes'].includes(k) || (k === 'px' && o.tiles) || (k === 'rot' && typeof o[k] === 'string')) delete o[k]; else strip(o[k]); } }; strip(man);
  const round = o => { if (Array.isArray(o)) return o.map(round); if (o && typeof o === 'object') { const r = {}; for (const k of Object.keys(o)) r[k] = round(o[k]); return r; } return typeof o === 'number' ? +o.toFixed(5) : o; };
  const base = 'window.EFMinePackSrc = ' + JSON.stringify({ man: round(man), files }) + ';'; if (!looks) return base;
  const out = {}, at = path.join(OUT, '3d', 'mine_s3', 'looks'), place = e => ({ rect: e.rect, offset_px: e.offset_px });
  for (const n of [1, 20, 60, 80]) { const f = path.join(at, String(n), 'look.json'); if (!fs.existsSync(f)) continue; const m = JSON.parse(fs.readFileSync(f, 'utf8')), pics = {}, fronts = {}, sizes = {};
    for (const k of Object.keys(m.files)) { pics[k] = 'data:image/webp;base64,' + fs.readFileSync(path.join(at, String(n), m.files[k].file)).toString('base64'); sizes[k] = { size: m.files[k].size, scale: m.files[k].scale, offset_px: m.files[k].offset_px }; } for (const k of Object.keys(m.fronts)) fronts[k] = place(m.fronts[k]);
    out[m.stage] = { man: round({ files: sizes, fronts, open: m.open && place(m.open), hulls: m.hulls, tone: m.tone, lightColour: m.lightColour, lamps: m.lamps }), files: pics }; }
  return base + '\nif (window.EFMine3D) window.EFMineLooksSrc = EFMine3D.open(' + JSON.stringify(out) + ');'; }
// TASK-003a registry hook: the test-only object overlay (world/overlay.js) and the compact table of the object registry (deflated, base64).
// The table is generated here from registry/ so the page can never carry a stale copy.
function overlayPack() { const reg = require('../registry/build.js').run(path.join(__dirname, '..', '..', 'registry')); if (reg.B.errors.length) console.warn('object registry: ' + reg.B.errors.length + ' validation errors (node tools/registry/build.js --check)');
  return 'window.EFRegistryPack = "' + require('node:zlib').deflateRawSync(reg.out['overlay.json'], { level: 9 }).toString('base64') + '";\n' + fs.readFileSync(path.join(__dirname, 'world', 'overlay.js'), 'utf8'); }

// ALPHA 07: only the page of the world, from the sources as they are now, with the wide country (world/land.js, landview.js, landart/*.js), into a
// file of its own. The delivered handover/world-preview.html is not touched by this.   node tools/handover/build.js --world <file>
function worldPage(file) { const mech = f => fs.readFileSync(path.join(__dirname, 'mech', f), 'utf8'), world = f => fs.readFileSync(path.join(__dirname, 'world', f), 'utf8'), art = fs.readdirSync(path.join(__dirname, 'world', 'landart')).filter(f => f.endsWith('.js')).sort().map(f => world('landart/' + f)).join('\n');
  // ALPHA 08A: the looks of the buildings by machine count (rules, lists of parts, pictures); they wake up with ui.look
  const looks = [world('progress.js'), world('smelter/vessel.js'), world('smelter/hall.js')].concat(fs.readdirSync(path.join(__dirname, 'world', 'shell')).filter(f => f.endsWith('.js')).sort((a, b) => /parts/.test(b) - /parts/.test(a) || (a < b ? -1 : 1)).map(f => world('shell/' + f)), world('shell.js')).join('\n');
  // ALPHA 08C: generated countries and their regional art, in the order procgen/INTEGRATION.md and regionalart/INTEGRATION.md name, then (ALPHA 09A, lod/INTEGRATION.md) the soft level of detail, off when loaded, then the choice between them
  const countries = ['core', 'catalog', 'biomes', 'factory-contract', 'generator', 'validate', 'procgen', 'renderer-adapter'].map(f => 'procgen/' + f).concat(['variants', 'kit', 'plants', 'buildings', 'finds', 'regionalart'].map(f => 'regionalart/' + f), ['profiles', 'lod', 'auto', 'ground', 'adapter'].map(f => 'lod/' + f), 'landscape').map(f => world(f + '.js')).join('\n');
  const fill = { DESIGN: mech('design.js') + '\n' + mech('loadbay.js'), SIM: mech('smelter.js') + '\n' + mech('sim.js'), MONITOR: mech('monitor.js'), DRAW: mech('draw.js'), ENV: world('env.js'), SITE: world('land.js') + '\n' + world('site.js') + '\n' + countries, PEOPLE: world('people.js'), CAMERA: world('camera.js'), RENDER: world('render.js') + '\n' + art + '\n' + world('landview.js') + '\n' + world('bay.js') + '\n' + world('mine3d.js'), SCENE: world('growth.js') + '\n' + looks + '\n' + world('scene.js'), AUDIO: world('audio.js'), MINEPACK: minePack(true), OVERLAY: overlayPack() };
  fs.writeFileSync(file, world('page.src.html').replace(/\/\*([A-Z]+)\*\//g, (m, k) => fill[k] === undefined ? m : fill[k])); }

async function main() {
  if (process.argv[2] === '--world') return worldPage(process.argv[3]);
  mk(T); { const mech = f => fs.readFileSync(path.join(__dirname, 'mech', f), 'utf8'); fs.writeFileSync(path.join(OUT, 'mechanism-preview.html'), mech('view.src.html').replace('/*DESIGN*/', () => mech('design.js') + '\n' + mech('loadbay.js')).replace('/*DRAW*/', () => mech('draw.js')).replace('/*SIM*/', () => mech('smelter.js') + '\n' + mech('sim.js')).replace('/*MONITOR*/', () => mech('monitor.js')));
    const world = f => fs.readFileSync(path.join(__dirname, 'world', f), 'utf8'), fill = { DESIGN: mech('design.js') + '\n' + mech('loadbay.js'), SIM: mech('smelter.js') + '\n' + mech('sim.js'), MONITOR: mech('monitor.js'), DRAW: mech('draw.js'), ENV: world('env.js'), SITE: world('site.js'), PEOPLE: world('people.js'), CAMERA: world('camera.js'), RENDER: world('render.js') + '\n' + world('bay.js') + '\n' + world('mine3d.js'), SCENE: world('growth.js') + '\n' + world('scene.js'), AUDIO: world('audio.js'), MINEPACK: minePack() };
    fs.writeFileSync(path.join(OUT, 'world-preview.html'), world('page.src.html').replace(/\/\*([A-Z]+)\*\//g, (m, k) => fill[k] === undefined ? m : fill[k]));
    require('./world/harness.js')(path.join(OUT, 'screens-harness.html')); }
  const geo = geometryJson(); fs.writeFileSync(path.join(OUT, 'GEOMETRY.json'), JSON.stringify(geo, null, 1)); fs.writeFileSync(path.join(OUT, 'ASSET_MANIFEST.json'), JSON.stringify(manifest(geo), null, 1));
  const jobs = [], add = (dir, name, svg) => { mk(path.join(T, dir)); fs.writeFileSync(path.join(T, dir, name + '.svg'), svg); jobs.push([path.join(T, dir, name), svg]); };
  for (const n of Object.keys(G.buildings)) G.STAGES.forEach((s, k) => { const b = G.buildings[n](k); for (const m of ['template', 'guide', 'masks']) add(n, `${n}_s${s.n}_${m}`, buildingSvg(b, s, m)); });
  G.PARTS.forEach(p => { if (!p.template) add('parts', p.file.replace('.png', '_template'), partSvg(p, false)); });
  add('site', 'site-plan', siteSvg()); add('site', 'scale-chart', scaleSvg());
  const fx = path.join(OUT, 'tools', 'selftest'); mk(fx); const b = G.buildings.mine(2);
  for (const kind of ['good', 'bad']) { mk(path.join(fx, kind)); for (const l of ['back', 'front']) jobs.push([path.join(fx, kind, `mine_s3_${l}`), fixtureSvg(b, l, kind === 'bad')]);
    for (const m of b.masks) jobs.push([path.join(fx, kind, `mine_s3_mask_${m}`), fixtureSvg(b, 'mask'), true]);
    const ports = {}; Object.keys(b.ports).forEach(p => ports[p] = G.px(b.ports[p].at).map((v, i) => v + (kind === 'bad' && p === 'outlet' ? 9 : 0))); fs.writeFileSync(path.join(fx, kind, 'mine_s3_ports.json'), JSON.stringify(ports, null, 1)); }
  fs.writeFileSync(path.join(fx, 'README.md'), '# Self-test fixtures\n\nFlat grey test pictures made from the mine template (stage 3). They exist only to test `validate_assets.py` and are never loaded by the game.\n`good/` must pass every check. `bad/` is shifted, sheared and has one wrong connection place: it must fail.\n\n    python3 validate_assets.py --selftest --out /tmp/selftest\n');
  { const f = path.join(OUT, 'world-preview.html'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('/*OVERLAY*/', () => overlayPack())); }       // TASK-003a registry hook
  if (process.argv.includes('--no-png')) return console.log('svg only', jobs.length);
  const { chromium } = require('playwright'), br = await chromium.launch(), pg = await br.newPage();
  for (const [file, svg, opaque] of jobs) { const m = /width="(\d+)" height="(\d+)"/.exec(svg); await pg.setViewportSize({ width: +m[1], height: +m[2] }); await pg.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`); await pg.screenshot({ path: file + '.png', omitBackground: !opaque, clip: { x: 0, y: 0, width: +m[1], height: +m[2] } }); }
  await br.close(); console.log('written', jobs.length, 'pictures');
}
main().catch(e => { console.error(e); process.exit(1); });
