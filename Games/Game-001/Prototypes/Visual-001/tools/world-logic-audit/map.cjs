// Diagnostic top views (not game pictures): every finding marked on the world it was measured in.
'use strict';
const path = require('path'), { chromium } = require('playwright'), A = require('./audit.cjs');
const COL = { 'tree in power line': '#ff2d2d', 'power line near or in the ground': '#ff9d00', 'tree in field': '#d000ff', 'bush in field': '#d000ff', 'way ends nowhere': '#00e5ff', 'dry ground below the water level': '#0051ff' };
function svg(W) { const b = W.bounds, s = 10, w = (b.x[1] - b.x[0]) * s, h = (b.y[1] - b.y[0]) * s, X = x => ((x - b.x[0]) * s).toFixed(1), Y = y => ((y - b.y[0]) * s).toFixed(1), r = A.audit(W);
  const out = ['<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '"><rect width="100%" height="100%" fill="#9db77a"/>'];
  if (W.inWater) for (let x = b.x[0]; x < b.x[1]; x += 0.5) for (let y = b.y[0]; y < b.y[1]; y += 0.5) if (W.inWater(x, y, 0)) out.push('<rect x="' + X(x) + '" y="' + Y(y) + '" width="5" height="5" fill="#5d90b8"/>');
  for (const f of W.fields) out.push('<rect x="' + X(f.x) + '" y="' + Y(f.y) + '" width="' + f.w * s + '" height="' + f.d * s + '" transform="rotate(' + (f.a || 0) * 180 / Math.PI + ' ' + X(f.x) + ' ' + Y(f.y) + ')" fill="#d9c56a"/>');
  for (const rd of W.roads) out.push('<polyline fill="none" stroke="#5c5347" stroke-width="' + rd.w * s + '" points="' + rd.pts.map(p => X(p[0]) + ',' + Y(p[1])).join(' ') + '"/>');
  for (const t of W.trees) out.push('<circle cx="' + X(t.x) + '" cy="' + Y(t.y) + '" r="2.4" fill="#2f5d3a"/>');
  for (const o of W.objects) if (['house', 'church', 'barn', 'cabin'].includes(o.type)) out.push('<rect x="' + (X(o.x) - 8) + '" y="' + (Y(o.y) - 7) + '" width="16" height="14" fill="#a3412f"/>');
  const P = W.poles.map(p => Array.isArray(p) ? p : [p.x, p.y]); out.push('<polyline fill="none" stroke="#111" stroke-width="1.5" points="' + P.map(p => X(p[0]) + ',' + Y(p[1])).join(' ') + '"/>');
  for (const f of r.findings) if (COL[f.check]) out.push('<circle cx="' + X(f.x) + '" cy="' + Y(f.y) + '" r="8" fill="none" stroke="' + COL[f.check] + '" stroke-width="2.5"/>');
  Object.entries(COL).forEach(([k, c], i) => out.push('<circle cx="12" cy="' + (14 + i * 18) + '" r="6" fill="none" stroke="' + c + '" stroke-width="3"/><text x="24" y="' + (19 + i * 18) + '" font="" font-family="sans-serif" font-size="13">' + k + '</text>'));
  out.push('<text x="8" y="' + (h - 8) + '" font-family="sans-serif" font-size="14">' + W.id + '</text></svg>'); return { text: out.join('').replace(' font=""', ''), w, h }; }
(async () => { const br = await chromium.launch(), p = await br.newPage();
  for (const [name, W] of [['original-lowland', A.fromSite('lowland', 1000)], ['generated-alpine-11', A.fromPlan('alpine', 11)], ['generated-arid-12', A.fromPlan('arid', 12)]]) { const m = svg(W); await p.setViewportSize({ width: Math.round(m.w), height: Math.round(m.h) }); await p.setContent('<body style="margin:0">' + m.text); await p.screenshot({ path: path.join(__dirname, 'evidence', 'map-' + name + '.png') }); }
  await br.close(); })();
