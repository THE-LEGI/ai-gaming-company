// ALPHA 11C.1 ground mist. Low mist that lies on the terrain in world space. For every screen pixel the host's renderer tells once
// per camera position WHAT is visible there (ground place and height above ground); the mist is then computed per frame from that.
// So crowns and roofs stand out of it, nearer things hide farther mist, and nothing is drawn as a cloud in front of the world.
// No game state, no clock: explored areas, time, darkness and style are supplied.
(function (root) {
  'use strict';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const hash = (a, b, s) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function noise(x, y, s) { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j); return lerp(lerp(hash(i, j, s), hash(i + 1, j, s), u), lerp(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v) * 2 - 1; }
  const wobble = (x, y, s) => noise(x / 5, y / 5, s) * 1.9 + noise(x / 1.9, y / 1.9, s + 1) * 0.8 + noise(x / 0.8, y / 0.8, s + 2) * 0.25;
  const SOFT = 3;       // width of the transition, tiles
  // distance from a place to the walked part of a route
  function toRoute(x, y, way, progress) {
    let total = 0; const len = []; for (let i = 1; i < way.length; i++) { len.push(Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1])); total += len[i - 1]; }
    let left = clamp(progress, 0, 1) * total, best = Infinity;
    for (let i = 0; i < len.length && left > 0; i++) { const a = way[i], b = way[i + 1], cut = Math.min(1, left / (len[i] || 1)); left -= len[i];
      const dx = (b[0] - a[0]) * cut, dy = (b[1] - a[1]) * cut, l2 = dx * dx + dy * dy, t = l2 ? clamp(((x - a[0]) * dx + (y - a[1]) * dy) / l2, 0, 1) : 0;
      best = Math.min(best, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t)); }
    return best;
  }
  // signed distance (tiles) to the border of a land shape of whole tiles, positive inside, looked for up to REACH away
  const REACH = 4;
  function inland(x, y, at) {
    const inside = at(x, y), i0 = Math.floor(x), j0 = Math.floor(y); let best = REACH;
    for (let j = j0 - REACH; j <= j0 + REACH; j++) for (let i = i0 - REACH; i <= i0 + REACH; i++) { const dx = Math.max(i - x, 0, x - i - 1), dy = Math.max(j - y, 0, y - j - 1), d = Math.hypot(dx, dy); if (d < best && at(i + 0.5, j + 0.5) !== inside) best = d; }
    return inside ? best : -best;
  }
  // areas: {x, y, r, progress?} an explored (or opening) place; {way, r, progress} what a group has seen along its route so far;
  // {land, at(x, y)} explored squares as one shape, so neighbours leave no seam (cells.js).
  // 0 unexplored .. 1 explored
  function knowledge(x, y, areas, seed, w) {
    let k = 0; if (w === undefined) w = wobble(x, y, seed || 1);
    for (const a of areas) {
      let v;
      if (a.at) v = smooth((inland(x, y, a.at) + w * 0.6) / SOFT + 0.5);
      else if (a.way) v = a.progress > 0 ? smooth((a.r + w * 0.6 - toRoute(x, y, a.way, a.progress)) / SOFT + 0.5) : 0;
      else { const p = a.progress === undefined ? 1 : clamp(a.progress, 0, 1); if (p <= 0) continue; v = smooth((a.r * (0.2 + 0.8 * smooth(p)) + w * Math.min(1, a.r / 5) - Math.hypot(x - a.x, y - a.y)) / SOFT + 0.5) * Math.min(1, p * 2); }
      if (v > k) k = v; if (k >= 1) break;
    }
    return k;
  }

  // top: height (tiles, 1 = 2 m) at which the mist has thinned out; cover: its strength on the ground; rest: veil left above top
  const STYLES = {
    A: { name: 'Leichter Morgennebel', cover: 0.46, top: 0.65, rest: 0, grain: 0.45 },
    B: { name: 'Bodennebel', cover: 0.76, top: 1.15, rest: 0.02, grain: 0.36 },
    C: { name: 'Dichter Nebel', cover: 0.96, top: 2.0, rest: 0.12, grain: 0.2 }
  };
  const DAY = [226, 218, 200], NIGHT = [74, 90, 118];
  // D, the owner's decision after 11C.1: one mist whose strength follows the distance to explored land (world tiles, never the zoom):
  // A at the border, B over ordinary unknown land, C far away. Its own darker warm grey by day, deeper blue-grey by night.
  STYLES.D = { name: 'Dynamischer Nebel', dynamic: true, day: [188, 182, 170], night: [58, 72, 102] };
  const NEAR = [2, 9], FAR = [14, 28];
  const STEPS = 4, TABLE = Array.from({ length: FAR[1] * STEPS + 1 }, (_, i) => { const d = i / STEPS, a = smooth((d - NEAR[0]) / (NEAR[1] - NEAR[0])), c = smooth((d - FAR[0]) / (FAR[1] - FAR[0])), o = {};
    for (const k of ['cover', 'top', 'rest', 'grain']) o[k] = lerp(lerp(STYLES.A[k], STYLES.B[k], a), STYLES.C[k], c); return o; });        // quarter-tile steps
  const byDistance = d => TABLE[Math.min(TABLE.length - 1, d * STEPS + 0.5 | 0)];
  const Z_MAX = 4;       // height code: blue channel 0..255 = 0..Z_MAX tiles

  function create(opt) {
    const B = opt.bounds, seed = opt.seed || 1, PER = 2, nx = Math.ceil((B.x1 - B.x0) * PER) + 1, ny = Math.ceil((B.y1 - B.y0) * PER) + 1;
    const K = new Float32Array(nx * ny), W = new Float32Array(nx * ny), LOW = new Float32Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = B.x0 + i / PER, y = B.y0 + j / PER, n = j * nx + i; W[n] = wobble(x, y, seed);
      LOW[n] = 1 - 0.28 * smooth((opt.height ? Math.max(0, opt.height(x, y)) : 0) / 2.2); }       // mist pools in low ground, thins on the hills
    // D only: denser among trees, by water and in hollows, thinner on high open ground; 0.78 .. 1.22
    const LOCAL = new Float32Array(nx * ny), DIST = new Float32Array(nx * ny), spread = (list, reach) => { const G = new Float32Array(nx * ny), n = Math.ceil(reach * PER);
      for (const [x, y] of list) { const ci = Math.round((x - B.x0) * PER), cj = Math.round((y - B.y0) * PER); for (let j = Math.max(0, cj - n); j <= Math.min(ny - 1, cj + n); j++) for (let i = Math.max(0, ci - n); i <= Math.min(nx - 1, ci + n); i++) { const v = 1 - Math.hypot(i - ci, j - cj) / (reach * PER); if (v > 0) G[j * nx + i] += v; } } return G; };
    const wet = []; if (opt.water) for (let j = 0; j < ny; j += 2) for (let i = 0; i < nx; i += 2) if (opt.water(B.x0 + i / PER, B.y0 + j / PER)) wet.push([B.x0 + i / PER, B.y0 + j / PER]);
    const TREES = spread((opt.trees || []).map(t => [t.x, t.y]), 2.5), WET = spread(wet, 3.5);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const n = j * nx + i, h = opt.height ? opt.height(B.x0 + i / PER, B.y0 + j / PER) : 0;
      LOCAL[n] = clamp(1 + 0.18 * clamp(TREES[n] / 1.5, 0, 1) + 0.16 * clamp(WET[n] / 2, 0, 1) + 0.1 * smooth(-h / 0.4) - 0.22 * smooth(h / 2.2), 0.78, 1.22); }
    // distance (tiles) to the nearest explored place: two passes over the grid
    function distances() { const D1 = 1 / PER, D2 = Math.SQRT2 / PER; for (let n = 0; n < K.length; n++) DIST[n] = K[n] > 0.5 ? 0 : 1e4;
      const take = (n, m, d) => { if (DIST[m] + d < DIST[n]) DIST[n] = DIST[m] + d; };
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const n = j * nx + i; if (i) take(n, n - 1, D1); if (j) { take(n, n - nx, D1); if (i) take(n, n - nx - 1, D2); if (i < nx - 1) take(n, n - nx + 1, D2); } }
      for (let j = ny - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) { const n = j * nx + i; if (i < nx - 1) take(n, n + 1, D1); if (j < ny - 1) { take(n, n + nx, D1); if (i < nx - 1) take(n, n + nx + 1, D2); if (i) take(n, n + nx - 1, D2); } } }
    // irregular density: a wrapping tile of noise, 8 samples per tile
    const T = 256, N = new Float32Array(T * T); const wrap = (x, y, p, s) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j), h = (a, b) => hash(((a % p) + p) % p, ((b % p) + p) % p, s); return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), v) * 2 - 1; };
    for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) N[j * T + i] = wrap(i / 32, j / 32, 8, seed + 9) * 0.65 + wrap(i / 13, j / 13, Math.round(T / 13), seed + 10) * 0.25 + wrap(i / 4, j / 4, 64, seed + 11) * 0.1;
    let key = null, grids = 0, out = null;
    // the land shape is costly and seldom changes: it is kept; circles and routes are laid over it inside their own reach only
    const BASE = new Float32Array(nx * ny); let baseKey = null, bases = 0;
    const reachOf = a => { const m = (a.r || 0) + 5, pts = a.way || [[a.x, a.y]], xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return [Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) + m, Math.max(...ys) + m]; };
    function prepare(areas) { const k = JSON.stringify(areas); if (k === key) return; key = k; grids++;
      const lands = areas.filter(a => a.at), bk = JSON.stringify(lands.map(a => a.land));
      if (bk !== baseKey) { baseKey = bk; bases++; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) BASE[j * nx + i] = lands.length ? knowledge(B.x0 + i / PER, B.y0 + j / PER, lands, seed, W[j * nx + i]) : 0; }
      K.set(BASE);
      // what a group only sees in passing (sight) clears the mist but does not move the distance bands
      const lay = passing => { for (const a of areas) { if (a.at || !!a.sight !== passing) continue; const [x0, y0, x1, y1] = reachOf(a), list = [a];
        for (let j = Math.max(0, Math.floor((y0 - B.y0) * PER)); j <= Math.min(ny - 1, Math.ceil((y1 - B.y0) * PER)); j++) for (let i = Math.max(0, Math.floor((x0 - B.x0) * PER)); i <= Math.min(nx - 1, Math.ceil((x1 - B.x0) * PER)); i++) { const n = j * nx + i; if (K[n] >= 1) continue; const v = knowledge(B.x0 + i / PER, B.y0 + j / PER, list, seed, W[n]); if (v > K[n]) K[n] = v; } } };
      lay(false); distances(); lay(true); }
    const sample = (G, x, y) => { const u = clamp((x - B.x0) * PER, 0, nx - 1.001), v = clamp((y - B.y0) * PER, 0, ny - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, n = j * nx + i; return lerp(lerp(G[n], G[n + 1], a), lerp(G[n + nx], G[n + nx + 1], a), b); };
    const grain = (u, v) => { const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, x0 = i & 255, x1 = (i + 1) & 255, y0 = (j & 255) * T, y1 = ((j + 1) & 255) * T; return lerp(lerp(N[y0 + x0], N[y0 + x1], a), lerp(N[y1 + x0], N[y1 + x1], a), b); };
    // strength of the mist 0..1 at ground place x, y, z tiles above the ground, at time t
    function density(x, y, z, style, t) {
      let S = STYLES[style] || STYLES.B; const known = sample(K, x, y); if (known >= 0.999) return 0;
      let local;
      if (S.dynamic) { const u = clamp((x - B.x0) * PER, 0, nx - 1.001), v = clamp((y - B.y0) * PER, 0, ny - 1.001), i = u | 0, j = v | 0, m = (v - j > 0.5 ? j + 1 : j) * nx + (u - i > 0.5 ? i + 1 : i); local = LOCAL[m]; S = byDistance(DIST[m]); }      // both change slowly: nearest grid point
      else local = sample(LOW, x, y);
      // drift runs along x - y: on the screen that is horizontal
      const d = t * 0.22, n = grain((x - d) * 8, (y + d) * 8), n2 = grain((x + d * 0.6) * 3 + 37, (y - d * 0.6) * 3 + 91);
      const ground = smooth((1 - known) * (1 + 0.35 * n2)), high = 1 - smooth((z - S.top * 0.12) / (S.top * (0.9 + 0.35 * n)));
      return clamp(S.cover * ground * (S.rest + (1 - S.rest) * high) * (1 + S.grain * (n + 0.5 * n2)) * local, 0, ground > 0 ? 0.97 : 0);
    }
    // buf: RGBA of the visibility picture (R, G: ground place inside bounds, B: height). Writes the mist picture into dst (RGBA).
    let list = null, listBuf = null, listKey = '';
    // the pixels that can carry mist at all: known ground never does. Kept until the picture or the knowledge changes.
    function misted(buf, F, sx, sy) { const k = key + F.x0 + ',' + F.y0 + ',' + F.x1 + ',' + F.y1; if (buf === listBuf && k === listKey) return list; listBuf = buf; listKey = k;
      const at = new Uint32Array(buf.length >> 2); let n = 0; for (let i = 0; i < buf.length; i += 4) if (sample(K, F.x0 + buf[i] * sx, F.y0 + buf[i + 1] * sy) < 0.999) at[n++] = i; return list = at.subarray(0, n); }
    function shade(buf, dst, state, frame) {
      prepare(state.areas); const t = state.reducedMotion ? 0 : state.t || 0, dark = clamp(state.dark || 0, 0, 1), style = state.style;
      const day = (STYLES[style] || STYLES.B).day || DAY, night = (STYLES[style] || STYLES.B).night || NIGHT;
      const r = lerp(day[0], night[0], dark), g = lerp(day[1], night[1], dark), b = lerp(day[2], night[2], dark), F = frame || B, sx = (F.x1 - F.x0) / 255, sy = (F.y1 - F.y0) / 255;
      for (let i = 0; i < buf.length; i += 4) { dst[i] = r; dst[i + 1] = g; dst[i + 2] = b; dst[i + 3] = 0; }
      const at = misted(buf, F, sx, sy); for (let n = 0; n < at.length; n++) { const i = at[n]; dst[i + 3] = density(F.x0 + buf[i] * sx, F.y0 + buf[i + 1] * sy, buf[i + 2] / 255 * Z_MAX, style, t) * 255; }
      return at.length;
    }
    // The mist drifts 0.22 tiles a second: working it out 15 times a second moves it by under half a picture point each time. In between the
    // kept mist picture is laid on again. A new camera picture, new knowledge, style or light renew it at once.
    const RATE = 15; let shades = 0;
    function draw(ctx, buffer, state, w, h) {
      if (!out || out.width !== buffer.width || out.height !== buffer.height) { out = document.createElement('canvas'); out.width = buffer.width; out.height = buffer.height; out.img = out.getContext('2d').createImageData(out.width, out.height); out.of = null; }
      const what = [JSON.stringify(state.areas), state.style, state.dark || 0, state.reducedMotion ? 'still' : Math.floor((state.t || 0) * RATE)].join();
      if (out.of !== buffer || out.what !== what) { out.of = buffer; out.what = what; shades++; out.empty = !shade(buffer.data, out.img.data, state, buffer.frame); out.getContext('2d').putImageData(out.img, 0, 0); }
      if (out.empty) return;       // nothing unknown in view: nothing to lay over it
      ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'low';       // bilinear: half the cost, the mist has no fine detail
      ctx.drawImage(out, 0, 0, w, h); ctx.restore();
    }
    // the ground place as two bytes, within the frame of one visibility picture (a small frame: fine steps)
    const code = (x, y, f) => { f = f || B; return [Math.round(clamp((x - f.x0) / (f.x1 - f.x0), 0, 1) * 255), Math.round(clamp((y - f.y0) / (f.y1 - f.y0), 0, 1) * 255)]; };
    return { draw, shade, density, distance: (x, y, areas) => { prepare(areas); return sample(DIST, x, y); }, local: (x, y) => sample(LOCAL, x, y), code, knowledge: (x, y, state) => knowledge(x, y, state.areas, seed), grids: () => grids, bases: () => bases, shades: () => shades, bounds: B };
  }
  const api = { create, knowledge, toRoute, STYLES, Z_MAX, DAY, NIGHT };
  root.EFMist = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
