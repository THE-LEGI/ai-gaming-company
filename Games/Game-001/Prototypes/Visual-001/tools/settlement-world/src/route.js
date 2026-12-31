// Endless Factory - settlements in the real country: how one gets from a place to the ways that are there. Works on the ground of ground.js.
//   from(g, x, y, { kind, blocked, bridge })   kind 'foot' (to any path or road) or 'cart' (to a road, gentler slopes)
//   blocked(k): squares taken by buildings that are not part of the country. bridge: true lets the way cross water; each crossing is reported as a new bridge.
// Answer: null (cannot be reached) or { kind, length, pts, meets: [x, y], bridges: [{ a, b, length }], grade }. Lengths in tiles.
(function (root) {
  'use strict';
  const req = (n, f) => root[n] || require(f), Gr = req('EFWorldGround', './ground.js'), SQ = Math.SQRT2, IS = Gr.IS;
  // a heap of [cost, square]; equal cost: the lower square first, so that the answer never depends on the order things were put in
  function heap() { const c = [], v = [], less = (a, b) => c[a] < c[b] || c[a] === c[b] && v[a] < v[b], swap = (a, b) => { const p = c[a], q = v[a]; c[a] = c[b]; v[a] = v[b]; c[b] = p; v[b] = q; }; return { get size() { return c.length; }, push(k, n) { c.push(k); v.push(n); let i = c.length - 1; while (i && less(i, (i - 1) >> 1)) { swap(i, (i - 1) >> 1); i = (i - 1) >> 1; } }, pop() { const r = [c[0], v[0]], k = c.pop(), n = v.pop(); if (c.length) { c[0] = k; v[0] = n; let i = 0; for (;;) { let m = 2 * i + 1; if (m >= c.length) break; if (m + 1 < c.length && less(m + 1, m)) m++; if (!less(m, i)) break; swap(m, i); i = m; } } return r; } }; }
  const RULE = { foot: { way: 1, lay: Gr.LAY.walk, steep: 4 }, cart: { way: 2, lay: Gr.LAY.cart, steep: 10 } };
  // The country's own paths may lead through a waiting place of the carriers or up to a door: people use them there, carts do not.
  // price of one tile of new way over a square, or -1. Slopes cost, so that a way winds around a hill rather than over it.
  function price(g, k, r, o) { if (g.wet[k]) return o.bridge && !g.deck[k] && !(g.code[k] === IS.WORKS) ? 9 : g.deck[k] && g.way[k] ? 1 : -1; const c = g.code[k]; if (c === IS.WORKS && g.way[k] < r.way || c === IS.BUILDING || g.solid[k] && (!g.way[k] || g.solid[k] === 2 && g.way[k] < 2) || c === IS.OUT && !g.way[k] || o.blocked && o.blocked(k)) return -1; if (g.way[k]) return 1; if (g.lie[k] > r.lay) return -1; return 1 + r.steep * g.lie[k] + (c === IS.WATER ? 1.5 : 0) + (c === IS.LANDMARK ? 2 : 0) + (g.wood[k] ? 0.3 : 0) + (c === IS.FIELD ? 0.4 : 0); }
  // work space, kept between questions: a square belongs to the present question if its mark is the present number
  let W = null, turn = 0; const space = n => { if (!W || W.n < n) { W = { n, cost: new Float64Array(n), prev: new Int32Array(n), mark: new Uint32Array(n), done: new Uint32Array(n) }; turn = 0; } turn++; return W; };
  function from(g, x, y, o) { o = o || {}; const r = RULE[o.kind || 'foot'], s = g.idx(x, y); if (s < 0 || price(g, s, r, o) < 0) return null; const { cost, prev, mark, done } = space(g.N), t = turn, h = heap(), nx = g.nx, most = o.most || 1e9; mark[s] = t; cost[s] = 0; prev[s] = -1; h.push(0, s);
    while (h.size) { const [c, k] = h.pop(); if (done[k] === t) continue; done[k] = t; if (c > most) return null; if (g.network[k] >= r.way && !(o.blocked && o.blocked(k))) return answer(g, k, prev, o, r);
      const i = k % nx; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const n = k + dj * nx + di; if (i + di < 0 || i + di >= nx || n < 0 || n >= g.N || done[n] === t) continue; const p = price(g, n, r, o); if (p < 0) continue; if (di && dj && (price(g, k + di, r, o) < 0 || price(g, k + dj * nx, r, o) < 0)) continue; const q = c + p * Gr.STEP * (di && dj ? SQ : 1); if (mark[n] !== t || q < cost[n] - 1e-9) { mark[n] = t; cost[n] = q; prev[n] = k; h.push(q, n); } } }
    return null; }
  function answer(g, k, prev, o, r) { const ks = [k]; while (prev[k] >= 0) { k = prev[k]; ks.push(k); } ks.reverse(); const all = ks.map(g.mid), len = p => p.reduce((n, q, i) => i ? n + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, 0); let grade = 0; for (let i = 4; i < ks.length; i++) if (!g.wet[ks[i]] && !g.wet[ks[i - 4]]) { const a = all[i - 4], b = all[i]; grade = Math.max(grade, Math.abs(g.height(b[0], b[1]) - g.height(a[0], a[1])) / Math.hypot(b[0] - a[0], b[1] - a[1])); }
    const bridges = []; for (let i = 0; i < ks.length; i++) if (g.wet[ks[i]] && !g.deck[ks[i]]) { let j = i; while (j + 1 < ks.length && g.wet[ks[j + 1]] && !g.deck[ks[j + 1]]) j++; const a = all[Math.max(0, i - 1)], b = all[Math.min(all.length - 1, j + 1)]; bridges.push({ a, b, length: round(Math.hypot(b[0] - a[0], b[1] - a[1])) }); i = j; }
    const pts = all.filter((p, i) => !i || i === all.length - 1 || (all[i + 1][0] - p[0]) * (p[1] - all[i - 1][1]) !== (all[i + 1][1] - p[1]) * (p[0] - all[i - 1][0])); return { kind: o.kind || 'foot', length: round(len(all)), pts, squares: ks, meets: all[all.length - 1], bridges, grade: round(grade) }; }
  const round = v => Math.round(v * 100) / 100;
  // shortest way over the ways that are there (and open ground, dearer) between two places: what somebody walks from one plot to the next
  function between(g, a, b, o) { const goal = g.idx(b[0], b[1]), net = Object.assign({}, g, { network: { } }), n = new Uint8Array(g.N); n[goal] = 2; net.network = n; return from(net, a[0], a[1], o); }
  const api = { from, between, heap, round };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFWorldRoute = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
