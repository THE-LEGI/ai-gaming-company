// Tools of the world generator (ALPHA 08B): arithmetic that gives the same bits everywhere, named random streams, noise, geometry, a spatial
// store for obstacles and a bounded shortest-path search. No DOM, no game state, no clock, no Math.random.
//
// Why own sine and arc tangent: ECMAScript leaves the last bits of Math.sin, Math.cos, Math.atan2, Math.hypot, Math.pow and Math.exp to the
// engine. Two phones could then grow two slightly different worlds from one seed. Only + - * / Math.sqrt, Math.floor and Math.imul are used here;
// they are exact in every engine. tests/plan.check.cjs scans the sources for the others.
'use strict';
(function (root) {
  const PI = 3.141592653589793, TAU = 6.283185307179586;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sm = q => { q = clamp(q, 0, 1); return q * q * (3 - 2 * q); };
  const r3 = v => Math.round(v * 1000) / 1000 + 0, hyp = (x, y) => Math.sqrt(x * x + y * y);       // + 0: never a negative zero, JSON would lose it
  // ---- sine, cosine (range reduction in two steps, then the usual minimax polynomials) and arc tangent
  const kSin = r => { const z = r * r; return r + r * z * (-1.66666666666666324348e-1 + z * (8.33333333332248946124e-3 + z * (-1.98412698298579493134e-4 + z * (2.75573137070700676789e-6 + z * (-2.50507602534068634195e-8 + z * 1.58969099521155010221e-10))))); };
  const kCos = r => { const z = r * r; return 1 - z / 2 + z * z * (4.16666666666666019037e-2 + z * (-1.38888888888741095749e-3 + z * (2.48015872894767294178e-5 + z * (-2.75573143513906633035e-7 + z * (2.08757232129817482790e-9 + z * -1.13596475577881948265e-11))))); };
  const quarter = (x, add) => { const k = Math.floor(x / 1.5707963267948966 + 0.5), r = (x - k * 1.57079632673412561417) - k * 6.07710050650619224932e-11, q = (((k + add) % 4) + 4) % 4; return q === 0 ? kSin(r) : q === 1 ? kCos(r) : q === 2 ? -kSin(r) : -kCos(r); };
  const sin = x => quarter(x, 0), cos = x => quarter(x, 1);
  // |t| <= 1: halve the angle twice, then the series
  const atan1 = t => { for (let i = 0; i < 2; i++) t = t / (1 + Math.sqrt(1 + t * t)); const z = t * t; let s = 0; for (let k = 21; k >= 1; k -= 2) s = (((k >> 1) & 1) ? -1 : 1) / k + z * s; return 4 * t * s; };
  const atan2 = (y, x) => { if (x === 0 && y === 0) return 0; const ax = Math.abs(x), ay = Math.abs(y); let a = ay <= ax ? atan1(ay / ax) : PI / 2 - atan1(ax / ay); if (x < 0) a = PI - a; return y < 0 ? -a : a; };

  // ---- seeds and streams. A stream is named, so a new consumer (more vegetation, a new landmark) gets its own and disturbs no other.
  const fmix = h => { h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return (h ^ (h >>> 16)) >>> 0; };
  const hashText = (text, seed) => { let h = (0x811c9dc5 ^ (seed || 0)) >>> 0; for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); h = Math.imul(h ^ (c & 255), 0x01000193); h = Math.imul(h ^ (c >>> 8), 0x01000193); } return fmix(h); };
  const subSeed = (seed, name) => fmix((seed ^ hashText(name)) >>> 0);
  function stream(seed, name) { let a = subSeed(seed, name) | 0;
    const next = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    return { next, range: (lo, hi) => lo + (hi - lo) * next(), int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)), chance: p => next() < p, pick: l => l[Math.floor(next() * l.length)],
      shuffle(l) { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t; } return l; } }; }
  // a random number that belongs to a place, not to an order: cell (x, y), channel k
  const cell = (seed, x, y, k) => fmix((seed ^ Math.imul(x | 0, 0x9e3779b1) ^ Math.imul(y | 0, 0x85ebca77) ^ Math.imul((k | 0) + 1, 0xc2b2ae3d)) >>> 0) / 4294967296;
  const noise = (seed, x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = sm(x - xi), fy = sm(y - yi); return lerp(lerp(cell(seed, xi, yi, 0), cell(seed, xi + 1, yi, 0), fx), lerp(cell(seed, xi, yi + 1, 0), cell(seed, xi + 1, yi + 1, 0), fx), fy); };
  const fbm = (seed, x, y) => 0.55 * noise(seed, x, y) + 0.3 * noise(seed + 1, x * 2.1, y * 2.1) + 0.15 * noise(seed + 2, x * 4.3, y * 4.3);

  // ---- geometry in tiles
  const inPoly = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
  const nearSeg = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return { x: a[0] + t * dx, y: a[1] + t * dy, t }; };
  const distSeg = (x, y, a, b) => { const q = nearSeg(x, y, a, b); return hyp(x - q.x, y - q.y); };
  // a stretch that lies farther off in x or y alone than what is found already cannot be the nearest: not worked out (same result, far less work)
  const distLine = (x, y, pts) => { let d = 1e9; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], far = d + 1e-6; if ((a[0] - x > far && b[0] - x > far) || (x - a[0] > far && x - b[0] > far) || (a[1] - y > far && b[1] - y > far) || (y - a[1] > far && y - b[1] > far)) continue; d = Math.min(d, distSeg(x, y, a, b)); } return d; };
  // nearest place on a line: distance, index of the segment, the point itself and the length up to it
  const nearLine = (x, y, pts) => { let best = { d: 1e9, i: 1, x: pts[0][0], y: pts[0][1], s: 0 }, s = 0; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], q = nearSeg(x, y, a, b), d = hyp(x - q.x, y - q.y), l = hyp(b[0] - a[0], b[1] - a[1]); if (d < best.d) best = { d, i, x: q.x, y: q.y, s: s + l * q.t }; s += l; } return best; };
  const distPoly = (x, y, p) => { let d = 1e9; for (let i = 0, j = p.length - 1; i < p.length; j = i++) d = Math.min(d, distSeg(x, y, p[j], p[i])); return inPoly(p, x, y) ? -d : d; };       // negative inside
  const distBox = (x, y, b) => { const dx = Math.max(b[0] - x, x - b[2]), dy = Math.max(b[1] - y, y - b[3]); return dx > 0 || dy > 0 ? hyp(Math.max(dx, 0), Math.max(dy, 0)) : Math.max(dx, dy); };
  const boxes = (a, b, m) => a[0] - m < b[2] && a[2] + m > b[0] && a[1] - m < b[3] && a[3] + m > b[1];       // closer than m to each other
  const length = pts => { let s = 0; for (let i = 1; i < pts.length; i++) s += hyp(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return s; };
  // points along a line at a distance of about `step`, always with its own corners
  const walk = (pts, step) => { const out = []; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(hyp(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } if (pts.length) out.push(pts[pts.length - 1].slice(0, 2)); return out; };
  // a soft curve through the points, `n` pieces per section
  const curve = (p, n) => { const out = []; for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < n; k++) { const t = k / n, a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], f = j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); out.push([f(0), f(1)]); } out.push(p[p.length - 1].slice(0, 2)); return out; };
  // radius of a lake in the direction `a`, as a share of its half axes: a circle with a few soft bays
  const lakeRadius = (lake, a) => { let r = 1; for (const h of lake.bays) r += h[1] * sin(h[0] * a + h[2]); return r; };
  const lakeQ = (lake, x, y) => { const dx = (x - lake.x) / lake.a, dy = (y - lake.y) / lake.b; return hyp(dx, dy) / lakeRadius(lake, atan2(dy, dx)); };       // 1 on the shore, less inside
  const lakeShore = (lake, k, n) => { const p = []; n = n || 48; for (let i = 0; i < n; i++) { const a = i / n * TAU, r = lakeRadius(lake, a) * k; p.push([lake.x + cos(a) * lake.a * r, lake.y + sin(a) * lake.b * r]); } return p; };
  // [node distance] table line {x0, step, v}: value at x, straight between the nodes
  const table = (t, x) => { const q = clamp((x - t.x0) / t.step, 0, t.v.length - 1), i = Math.min(t.v.length - 2, Math.floor(q)); return t.v[i] + (t.v[i + 1] - t.v[i]) * (q - i); };

  // ---- store of obstacles in squares of 3 tiles. Each entry: a line piece, a box or a polygon with a tag. gap() is the free distance to the nearest one.
  function space(size) { const S = size || 3, map = new Map(), key = (i, j) => (i + 512) * 2048 + j + 512; let n = 0;
    const put = (e, x0, y0, x1, y1) => { e.n = n++; for (let i = Math.floor(x0 / S); i <= Math.floor(x1 / S); i++) for (let j = Math.floor(y0 / S); j <= Math.floor(y1 / S); j++) { const k = key(i, j); let l = map.get(k); if (!l) map.set(k, l = []); l.push(e); } };
    const dist = (e, x, y) => e.k === 0 ? distSeg(x, y, e.a, e.b) - e.w : e.k === 1 ? distBox(x, y, e.b) : distPoly(x, y, e.p);
    return {
      // take back everything entered since mark()
      mark: () => n, undo(m) { for (const l of map.values()) while (l.length && l[l.length - 1].n >= m) l.pop(); n = m; },
      line(pts, half, tag, o) { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; put({ k: 0, a, b, w: half, tag, o }, Math.min(a[0], b[0]) - half, Math.min(a[1], b[1]) - half, Math.max(a[0], b[0]) + half, Math.max(a[1], b[1]) + half); } },
      box(b, tag, o) { put({ k: 1, b, tag, o }, b[0], b[1], b[2], b[3]); },
      poly(p, tag, o) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const q of p) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); } put({ k: 2, p, tag, o }, x0, y0, x1, y1); },
      // distance to the nearest entry whose tag is in the bit mask, at most r
      gap(x, y, r, mask) { let d = r; const i0 = Math.floor((x - r) / S), i1 = Math.floor((x + r) / S), j0 = Math.floor((y - r) / S), j1 = Math.floor((y + r) / S); for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const l = map.get(key(i, j)); if (l) for (const e of l) if (e.tag & mask) { const q = dist(e, x, y); if (q < d) d = q; } } return d; },
      // the entry itself
      hit(x, y, r, mask) { let d = r, best = null; const i0 = Math.floor((x - r) / S), i1 = Math.floor((x + r) / S), j0 = Math.floor((y - r) / S), j1 = Math.floor((y + r) / S); for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const l = map.get(key(i, j)); if (l) for (const e of l) if (e.tag & mask) { const q = dist(e, x, y); if (q < d) { d = q; best = e; } } } return best; } }; }

  // ---- cheapest way over a grid of nx * ny nodes. cost(i) > 0 per unit of length, Infinity: closed. goal(i): arrived. Each node is settled once,
  // so the search always ends. Equal costs are taken in the order of the node number, so the way does not depend on the engine.
  function route(nx, ny, start, cost, goal, limit) { const N = nx * ny, best = new Float64Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), done = new Uint8Array(N), heap = []; let settled = 0;
    const less = (a, b) => a[0] < b[0] || a[0] === b[0] && a[1] < b[1];
    const push = e => { let i = heap.length; heap.push(e); while (i > 0) { const p = (i - 1) >> 1; if (!less(heap[i], heap[p])) break; const t = heap[i]; heap[i] = heap[p]; heap[p] = t; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && less(heap[l], heap[m])) m = l; if (r < heap.length && less(heap[r], heap[m])) m = r; if (m === i) break; const t = heap[i]; heap[i] = heap[m]; heap[m] = t; i = m; } } return top; };
    for (const s of start) { best[s] = 0; push([0, s]); }
    while (heap.length) { const e = pop(), i = e[1]; if (done[i]) continue; done[i] = 1; if (goal(i)) { const way = [i]; let j = i; while (from[j] >= 0) { j = from[j]; way.push(j); } return { way: way.reverse(), cost: e[0], settled }; } if (++settled > (limit || N)) return null;
      const x = i % nx, y = (i - x) / nx, ci = cost(i); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= nx || Y >= ny) continue; const j = Y * nx + X; if (done[j]) continue; const cj = cost(j); if (cj === Infinity) continue; const c = e[0] + (dx && dy ? 1.4142135623730951 : 1) * ((ci === Infinity ? cj : ci) + cj) / 2; if (c < best[j]) { best[j] = c; from[j] = i; push([c, j]); } } }
    return null; }

  const api = { PI, TAU, clamp, lerp, sm, r3, hyp, sin, cos, atan2, hashText, subSeed, stream, cell, noise, fbm, inPoly, nearSeg, distSeg, distLine, nearLine, distPoly, distBox, boxes, length, walk, curve, lakeRadius, lakeQ, lakeShore, table, space, route };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFProcGenCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
