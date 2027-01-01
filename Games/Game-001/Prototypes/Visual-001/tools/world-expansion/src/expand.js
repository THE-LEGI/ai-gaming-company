// EFWorldExpansion: the country of the game in the middle, unchanged, and new ground around it. Pure data: nothing is drawn, no generator is run again.
//   const X = EFWorldExpansion.expand(site, { world, factor })   site: what the renderer gets for one country (site.js or renderer-adapter.js)
//   X.site        a site like the given one, factor times as wide and high; inside X.core every height, object and way is exactly the old one
//   X.chunk(i, j) the new things of one 32 x 32 piece of the world, independent of every other piece      X.chunks   the pieces that lie in the new frame
// Everything new is worked out from world coordinates and the identity of the world alone, so pieces fit each other in any order they are asked for.
(function (root) {
  'use strict';
  const CHUNK = 32, SCHEMA = 1, BLEND = 14, clamp = (v, a, b) => v < a ? a : v > b ? b : v, sm = q => { q = clamp(q, 0, 1); return q * q * (3 - 2 * q); };
  const seedOf = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
  const hash = (seed, a, b, k) => { let h = seed ^ Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(k | 0, 2246822519); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const noise = (seed, x, y, k) => { const i = Math.floor(x), j = Math.floor(y), u = sm(x - i), v = sm(y - j), a = hash(seed, i, j, k), b = hash(seed, i + 1, j, k), c = hash(seed, i, j + 1, k), d = hash(seed, i + 1, j + 1, k); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const seg = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1, t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / l, 0, 1); return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); };
  const lineDist = (x, y, pts) => { let d = 1e9; for (let i = 1; i < pts.length; i++) d = Math.min(d, seg(x, y, pts[i - 1], pts[i])); return d; };

  // the frame factor times as wide and high around the same middle, in design pixels, and the tiles that cover it
  function frame(rect, core, f) { const cx = (rect.x0 + rect.x1) / 2, cy = (rect.y0 + rect.y1) / 2, w = (rect.x1 - rect.x0) * f / 2, h = (rect.y1 - rect.y0) * f / 2, R = { x0: cx - w, x1: cx + w, y0: cy - h, y1: cy + h }, xs = [], ys = [];
    for (const X of [R.x0, R.x1]) for (const Y of [R.y0, R.y1]) { xs.push((X / 60 + Y / 30) / 2); ys.push((Y / 30 - X / 60) / 2); }
    return { rect: R, bounds: { x: [Math.min(core.x[0], Math.floor(Math.min(...xs)) - 7), Math.max(core.x[1], Math.ceil(Math.max(...xs)) + 7)], y: [Math.min(core.y[0], Math.floor(Math.min(...ys)) - 7), Math.max(core.y[1], Math.ceil(Math.max(...ys)) + 7)] } }; }

  function expand(site, o) {
    o = o || {}; const factor = o.factor || 2, world = o.world; if (!world) throw new Error('EFWorldExpansion: the identity of the world is needed'); if (!(factor >= 1 && factor <= 3)) throw new Error('EFWorldExpansion: factor 1 to 3');
    const seed = seedOf(world + '/x' + SCHEMA), L = site.land, core = { x: site.bounds.x.slice(), y: site.bounds.y.slice() }, F = frame(L.RECT, core, factor), bounds = F.bounds, RECT = F.rect, plan = L.plan || null;
    const inCore = (x, y) => x >= core.x[0] && x <= core.x[1] && y >= core.y[0] && y <= core.y[1], away = (x, y) => Math.hypot(Math.max(core.x[0] - x, 0, x - core.x[1]), Math.max(core.y[0] - y, 0, y - core.y[1]));
    const onScreen = (x, y, R, m) => { const X = (x - y) * 60, Y = (x + y) * 30; return X > R.x0 - m && X < R.x1 + m && Y > R.y0 - m && Y < R.y1 + m; };

    // ---- the river: where the old one ends, it goes on as a slow meander of the same width
    const R0 = site.river, lo = R0.x && plan ? core.x[0] : -1e9, hi = R0.x && plan ? core.x[1] : 1e9;
    const wander = (x, edge) => { const d = Math.abs(x - edge); return sm(d / 12) * 5 * (noise(seed, x / 17, 0.5, 1) - noise(seed, edge / 17, 0.5, 1)); };
    const rc = x => x < lo ? R0.c(lo) + wander(x, lo) : x > hi ? R0.c(hi) + wander(x, hi) : R0.c(x), half = x => R0.half(clamp(x, lo, hi));
    const river = Object.assign({}, R0, { c: rc, half, slope: x => (rc(x + 0.05) - rc(x - 0.05)) / 0.1, x: [bounds.x[0] - 4, bounds.x[1] + 4] });

    // ---- ways and streams that left the old picture go on in the same direction to the new edge
    const edgeT = (p, d) => { let t = 1e9; for (let k = 0; k < 2; k++) { const b = k ? bounds.y : bounds.x; if (d[k] > 1e-9) t = Math.min(t, (b[1] - p[k]) / d[k]); else if (d[k] < -1e-9) t = Math.min(t, (b[0] - p[k]) / d[k]); } return Math.max(0, t); };
    const goOn = pts => { let out = pts.map(p => p.slice()), grown = []; for (const end of [0, 1]) { const p = end ? out[out.length - 1] : out[0]; if (onScreen(p[0], p[1], L.RECT, -20)) continue; let q = null; for (let i = 1; i < out.length; i++) { const r = end ? out[out.length - 1 - i] : out[i]; if (Math.hypot(p[0] - r[0], p[1] - r[1]) > 2) { q = r; break; } } if (!q) continue;
          let d = [p[0] - q[0], p[1] - q[1]]; const l = Math.hypot(d[0], d[1]); d = [d[0] / l, d[1] / l]; const T = edgeT(p, d), add = []; for (let t = 4; t < T + 4; t += 4) { const u = Math.min(t, T); add.push([p[0] + d[0] * u, p[1] + d[1] * u].concat(p.length > 2 ? [p[2]] : [])); }
          if (!add.length) continue; grown.push([p, add[add.length - 1]]); out = end ? out.concat(add) : add.reverse().concat(out); } return { pts: out, grown }; };
    const newWays = [], longer = r => { const g = goOn(r.pts); for (const s of g.grown) newWays.push({ id: r.id, w: r.w, a: s[0], b: s[1] }); return g.grown.length ? Object.assign({}, r, { pts: g.pts }) : r; };
    const made = new Map(), road = r => { if (!made.has(r)) made.set(r, longer(r)); return made.get(r); }, roads = site.roads.map(road), landRoads = (L.roads || []).map(road);
    const newStreams = [], streams = plan ? plan.water.streams.map(s => { const g = goOn(s.pts); for (const q of g.grown) newStreams.push({ a: q[0], b: q[1], half: s.half, dry: s.dry, id: s.id }); return g.grown.length ? Object.assign({}, s, { pts: g.pts }) : s; }) : [];
    const newPlan = plan ? Object.assign({}, plan, { water: Object.assign({}, plan.water, { streams }) }) : undefined;

    // ---- the lay of the land: from the height at the old edge gradually into hills of its own; flat along river, streams and roads
    const z = R0.surface, far = (x, y) => 0.55 * noise(seed, x / 23, y / 23, 2) + 0.3 * noise(seed, x / 11, y / 11, 3) + 0.15 * noise(seed, x / 4.3, y / 4.3, 4);
    const amp = (() => { let a = [], n = 0; for (let x = core.x[0]; x <= core.x[1]; x += 2) a.push(Math.max(0, site.height(x, core.y[0])), Math.max(0, site.height(x, core.y[1]))); for (let y = core.y[0]; y <= core.y[1]; y += 2) a.push(Math.max(0, site.height(core.x[0], y)), Math.max(0, site.height(core.x[1], y))); a.sort((p, q) => p - q); return a[Math.floor(a.length * 0.8)] + 0.3; })();
    // a way or stream keeps the height it has where it leaves the old country and comes down slowly from there
    const into = p => [clamp(p[0], core.x[0], core.x[1]), clamp(p[1], core.y[0], core.y[1])];
    const runs = newWays.map(w => ({ a: w.a, b: w.b, keep: w.w / 2 + 0.4, ease: 2.5, at: into(w.a) })).concat(newStreams.map(w => ({ a: w.a, b: w.b, keep: w.half + 0.3, ease: 2, at: into(w.a) })));
    for (const r of runs) r.h = site.height(r.at[0], r.at[1]);
    // farther from its frame than keep + ease a way changes nothing (the square root below would say 1): most points need no such sum
    for (const r of runs) { const m = r.keep + r.ease; r.frame = [Math.min(r.a[0], r.b[0]) - m, Math.min(r.a[1], r.b[1]) - m, Math.max(r.a[0], r.b[0]) + m, Math.max(r.a[1], r.b[1]) + m]; }
    // the old height at a point of the border is asked for again by every point straight outside it: kept for the squares' corners and middles
    const rim = new Map(), edgeAt = (x, y) => { const i = x * 8, j = y * 8; if (i !== Math.floor(i) || j !== Math.floor(j)) return site.height(x, y); const k = i * 65536 + j; let v = rim.get(k); if (v === undefined) rim.set(k, v = site.height(x, y)); return v; };
    const outer = (x, y) => { const ex = clamp(x, core.x[0], core.x[1]), ey = clamp(y, core.y[0], core.y[1]), edge = edgeAt(ex, ey), d = away(x, y), s = sm(d / BLEND);
      let flat = 1, to = 0; for (const r of runs) { const b = r.frame; if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue; const f = sm((seg(x, y, r.a, r.b) - r.keep) / r.ease); if (f < flat) { flat = f; to = r.h * (1 - sm(Math.hypot(x - r.at[0], y - r.at[1]) / 24)); } }
      let h = to; if (flat) h += (edge * (1 - s) + amp * sm((far(x, y) - 0.3) / 0.5) * 1.3 * s - to) * flat;          // on a way itself the hills are not asked for
      const q = Math.abs(y - rc(x)) / (half(x) + 0.55); if (q < 1) h = Math.min(h, z - 0.3 * (1 - q * q)); else if (q < 2.2) h *= sm((q - 1) / 1.2);
      // none of this may make a step where the new land meets the old
      return edge + (h - edge) * sm(d / 4); };
    const height = (x, y) => inCore(x, y) ? site.height(x, y) : outer(x, y);
    const inRiver = (x, y, m) => Math.abs(y - rc(x)) < half(x) + (m || 0), inStream = (x, y, m) => newStreams.some(s => !s.dry && seg(x, y, s.a, s.b) < s.half + (m || 0)), inWater = (x, y, m) => L.inWater(x, y, m) || !inCore(x, y) && inStream(x, y, m);

    // ---- what grows and lies there: the same kinds and the same density as in the old country, in the same sort of place (by the water, on a slope, flat)
    const kind = (x, y, h) => Math.abs(y - rc(x)) - half(x) < 6 ? 'water' : h > 0.7 ? 'slope' : 'flat';
    const LISTS = ['trees', 'shrubs', 'rocks', 'tufts'], stock = {}, total = { water: 0, slope: 0, flat: 0 };
    for (let x = core.x[0]; x < core.x[1]; x++) for (let y = core.y[0]; y < core.y[1]; y++) { if (site.roadDist && site.roadDist(x + 0.5, y + 0.5) < 1) continue; if (inRiver(x + 0.5, y + 0.5, 0.4)) continue; total[kind(x + 0.5, y + 0.5, site.height(x + 0.5, y + 0.5))]++; }
    for (const n of LISTS) { stock[n] = { water: [], slope: [], flat: [] }; for (const t of site[n] || []) stock[n][kind(t.x, t.y, site.height(t.x, t.y))].push(t); }
    const ways = roads.concat(landRoads), closed = (x, y) => ways.some(r => lineDist(x, y, r.pts) < r.w / 2 + 0.7) || inRiver(x, y, 0.5) || inStream(x, y, 0.4);
    const cache = new Map();
    function chunk(i, j) { const key = i + ',' + j; if (cache.has(key)) return cache.get(key); const out = { id: world + '/chunk:' + i + ':' + j, i, j, box: [i * CHUNK, j * CHUNK, (i + 1) * CHUNK, (j + 1) * CHUNK] }; for (const n of LISTS) out[n] = [];
      for (let gx = i * CHUNK; gx < (i + 1) * CHUNK; gx++) for (let gy = j * CHUNK; gy < (j + 1) * CHUNK; gy++) { const cx = gx + 0.5, cy = gy + 0.5; if (inCore(cx, cy)) continue; const k = kind(cx, cy, outer(cx, cy));
        for (let l = 0; l < LISTS.length; l++) { const n = LISTS[l], pool = stock[n][k]; if (!pool.length || !total[k]) continue; const dens = pool.length / total[k];
          // trees stand in woods and clearings, not evenly: a second, wider noise decides where
          const patch = n === 'trees' ? (noise(seed, cx / 9, cy / 9, 5) > 0.52 ? 1.9 : 0.25) : 1; let want = dens * patch;
          for (let c = 0; want > 0 && c < 3; c++, want -= 1) { if (hash(seed, gx, gy, 10 + 7 * l + c) >= Math.min(1, want)) continue; const x = gx + hash(seed, gx, gy, 40 + 7 * l + c), y = gy + hash(seed, gx, gy, 70 + 7 * l + c); if (inCore(x, y) || closed(x, y)) continue; const t = pool[Math.floor(hash(seed, gx, gy, 100 + 7 * l + c) * pool.length)]; out[n].push(Object.assign({}, t, { x, y, z: outer(x, y) })); } } }
      cache.set(key, out); return out; }
    const chunks = []; for (let i = Math.floor(bounds.x[0] / CHUNK); i <= Math.floor((bounds.x[1] - 1) / CHUNK); i++) for (let j = Math.floor(bounds.y[0] / CHUNK); j <= Math.floor((bounds.y[1] - 1) / CHUNK); j++) { const box = [i * CHUNK, j * CHUNK, (i + 1) * CHUNK, (j + 1) * CHUNK], cs = [[box[0], box[1]], [box[2], box[1]], [box[0], box[3]], [box[2], box[3]]], Xs = cs.map(p => (p[0] - p[1]) * 60), Ys = cs.map(p => (p[0] + p[1]) * 30); if (Math.max(...Xs) > RECT.x0 && Math.min(...Xs) < RECT.x1 && Math.max(...Ys) > RECT.y0 - 300 && Math.min(...Ys) < RECT.y1 + 300) chunks.push([i, j]); }
    // the whole new country as the renderer wants it: lists. Built once, when first asked.
    let whole = null; function full() { if (whole) return whole; const add = {}; for (const n of LISTS) add[n] = []; for (const [i, j] of chunks) { const c = chunk(i, j); for (const n of LISTS) for (const t of c[n]) if (onScreen(t.x, t.y, RECT, 300)) add[n].push(t); }
      const inside = (x, y, m) => onScreen(x, y, RECT, m), land = Object.assign({}, L, { RECT, inside, inWater, roads: landRoads }, newPlan ? { plan: newPlan } : {});
      whole = Object.assign({}, site, { bounds: { x: bounds.x.slice(), y: bounds.y.slice() }, height, river, roads, inRiver, land }, Object.fromEntries(LISTS.map(n => [n, (site[n] || []).concat(add[n])]))); return whole; }
    return { schema: SCHEMA, world, id: world + '+x' + factor, factor, core: { bounds: core, rect: L.RECT }, bounds, rect: RECT, CHUNK, chunk, chunks, inCore, height, river, ways: newWays, streams: newStreams, get site() { return full(); } };
  }
  const api = { expand, frame, CHUNK, SCHEMA };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFWorldExpansion = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
