// ALPHA 10F-A study: three vegetation states over the same ground. Pure and deterministic: the same input gives the same trees.
// A: the trees and shrubs of the game, unchanged. B: mixed ages in stands, larger mature trees, more shrubs.
// C: tall closed forest with natural clearings. Heights in tiles (1 tile = 2 m): conifers up to about 11 m, broadleaved up to about 9 m.
(function (root) {
  'use strict';
  const hash = (a, b, c) => { let h = Math.imul((a * 8191) | 0, 374761393) ^ Math.imul((b * 8191) | 0, 668265263) ^ Math.imul(c | 0, 2246822519); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const sm = t => t * t * (3 - 2 * t);
  const noise = (x, y, size, salt) => { const u = x / size, v = y / size, i = Math.floor(u), j = Math.floor(v), a = sm(u - i), b = sm(v - j), at = (p, q) => hash(p, q, salt); return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; };
  // ages: [share of the trees up to here, lowest height, height range]; conifers / broadleaved
  const AGES = {
    B: { young: [0.7, 0.7], middle: [1.4, 1.0], mature: [2.6, 1.3] },
    C: { young: [0.9, 1.0], middle: [2.0, 1.4], mature: [3.6, 1.9] } };
  const heightOf = (mode, t, stand, r) => { const age = stand > 0.6 ? (r < 0.65 ? 'mature' : r < 0.9 ? 'middle' : 'young') : stand > 0.4 ? (r < 0.2 ? 'mature' : r < 0.75 ? 'middle' : 'young') : (r < 0.55 ? 'young' : r < 0.95 ? 'middle' : 'mature');
    const a = AGES[mode][age], h = a[0] + a[1] * hash(t.x, t.y, 7); return t.kind === 'broadleaf' ? h * 0.82 : h; };
  // a tree stands in front of a kept rectangle when its picture reaches up over it (projection: a height s hides what lies 1.2247 s further back)
  const hidden = (keep, x, y, h, water) => { for (let d = 0.25; d <= h * 1.2247; d += 0.25) if (water && water(x - d, y - d)) return true; else for (const k of keep) if (x - d > k[0] && x - d < k[2] && y - d > k[1] && y - d < k[3]) return true; return false; };
  // only growth beyond the old height is held back, so that a study tree never covers more of a building or of the water than needed
  const fit = (keep, x, y, h, old, water) => { let v = h; while (v > old && hidden(keep, x, y, v, water)) v -= 0.2; return v > old && !hidden(keep, x, y, v, water) ? v : Math.min(h, old); };

  // input: { trees, shrubs, keep: [[x0, y0, x1, y1]], water(x, y), free(x, y), height(x, y) }
  function vary(mode, input) {
    if (mode === 'A') return { trees: input.trees, shrubs: input.shrubs };
    const C = mode === 'C', trees = [], shrubs = input.shrubs.slice(), keep = input.keep;
    const put = (t, stand, r) => { const h = fit(keep, t.x, t.y, heightOf(mode, t, stand, r), t.h, input.water); trees.push(Object.assign({}, t, { h })); };
    for (const t of input.trees) {
      const stand = noise(t.x, t.y, 5, 11), clearing = noise(t.x, t.y, 6.5, 23);
      if (C && clearing < 0.3) { if (hash(t.x, t.y, 3) < 0.3) shrubs.push({ x: t.x, y: t.y, z: t.z, r: 0.12 + 0.16 * hash(t.x, t.y, 4), s: hash(t.x, t.y, 5) }); continue; }
      put(t, stand, hash(t.x, t.y, 1));
      // undergrowth, and in the dense stands of C further trees beside the existing ones
      for (let j = 0; j < 2; j++) { if (hash(t.x, t.y, 31 + j) > (C ? 0.3 : 0.25)) continue; const x = t.x + (hash(t.x, t.y, 41 + j) - 0.5) * 1.6, y = t.y + (hash(t.x, t.y, 51 + j) - 0.5) * 1.6; if (input.free(x, y)) shrubs.push({ x, y, z: input.height(x, y), r: 0.14 + 0.24 * hash(t.x, t.y, 61 + j), s: hash(t.x, t.y, 71 + j) }); }
      if (C && stand > 0.45) for (let j = 0; j < 2; j++) { if (hash(t.x, t.y, 81 + j) > 0.6) continue; const x = t.x + (hash(t.x, t.y, 83 + j) - 0.5) * 1.8, y = t.y + (hash(t.x, t.y, 85 + j) - 0.5) * 1.8; if (!input.free(x, y)) continue;
        const n = { x, y, z: input.height(x, y), h: 0.6, kind: t.kind, s: hash(t.x, t.y, 87 + j), age: hash(t.x, t.y, 89 + j) }; n.h = fit(keep, x, y, heightOf(mode, n, stand, hash(x, y, 1)), 0.6, input.water); if (!hidden(keep, x, y, n.h, input.water)) trees.push(n); } }
    return { trees, shrubs };
  }
  const api = { vary, hidden, noise };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.VSVegetation = api;
})(this);
