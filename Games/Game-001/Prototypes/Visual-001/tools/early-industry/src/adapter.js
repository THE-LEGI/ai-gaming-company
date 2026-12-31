// EFEI adapter: makes the three buildings part of the landscape of the existing world renderer, without changing it.
// It registers three kinds of landscape object in EFLandArt; landview.js then sorts, caches, repaints and lights them like its own.
// The host owns all state (o.ei): stage, supplied production seconds, mode, stock levels, inspection. Nothing here runs a clock.
'use strict';
(function (root) {
  const SPEC = root.EFEISpec, PR = root.EFEIProcess, Kit = root.EFEIKit, Common = root.EFEICommon, B = root.EFEIBuildings;
  // The track from the plot to the road is the host's: the module never invents one (no fallback).
  // o.ei.access: { path: [[x, y], ...] } world points, drawn exactly as given; or { x, y }, one world point, joined by an L from
  // the east end of the front lane (first along y, then along x); false or not set: no track. Returns local points or null.
  const accessOf = o => { const a = o.ei.access, S = SPEC.BUILDINGS[o.ei.type], ok = q => q && isFinite(q[0]) && isFinite(q[1]);
    if (!a) return null;
    if (a.path) return a.path.length > 1 && a.path.every(ok) ? a.path.map(q => [q[0] - o.x, q[1] - o.y]) : null;
    if (!isFinite(a.x) || !isFinite(a.y)) return null;
    const x = S.footprint.w + 0.25, p = [a.x - o.x, a.y - o.y], pts = [[x, S.access.lane.b], [x, p[1]]]; if (Math.abs(p[0] - x) > 0.05) pts.push(p); return pts; };
  const GRASS = { alpine: [104, 130, 76], lowland: [112, 140, 72], arid: [172, 150, 104] };
  const CACHE_LIMIT = 48e6;
  const cache = new Map(); let bytes = 0, builds = 0, cacheOn = true;
  const seedOf = id => { let h = 7; for (const ch of String(id)) h = (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0; return h % 9973; };

  function object(type, opt) {
    const spec = SPEC.BUILDINGS[type]; if (!spec) throw new Error('unknown building ' + type);
    return { type: 'ei_' + type, x: opt.x, y: opt.y, z: opt.z || 0, id: opt.id || 'ei.' + type + '.1',
      ei: { type, access: opt.access, variant: type === 'quarry' ? opt.variant || null : null, orders: {}, stage: opt.stage || 1, work: opt.work || 0, mode: 'running', stock: { input: 0.6, output: 0.4 }, stand: 1, inspect: 0, reducedMotion: false, region: opt.region || 'alpine' } };
  }
  // production seconds for this frame; mode as in the settlement/economy: running, idle, shortage, blocked, paused
  const modeOf = o => PR.effectiveMode(o.ei.type, o.ei.mode, o.ei.stock, o.ei.orders);
  function step(o, dt) { const e = o.ei; e.work = PR.advance(e.type, e.stage, e.work, dt, modeOf(o)); return e.work; }
  const status = o => PR.status(o.ei.type, o.ei.stage, o.ei.work, modeOf(o));
  // stage changes keep the cycle number and the position inside the cycle
  function setStage(o, stage) { const e = o.ei, T0 = PR.cycleOf(e.type, e.stage); e.stage = Math.max(1, Math.min(SPEC.MAX_STAGE, stage | 0)); e.work = e.work / T0 * PR.cycleOf(e.type, e.stage); }
  const staticKey = o => o.ei.stage + '|' + (o.ei.variant || '') + '|' + o.ei.region + '|' + JSON.stringify(accessOf(o));       // when this changes the host must call view.invalidate(): that part is kept in the ground tiles

  // who works here: clothes say the trade, body and face differ between the buildings
  const TRADE = { forestry: [{ shirt: [168, 64, 50], legs: [70, 60, 58] }, { shirt: [78, 108, 76], legs: [94, 76, 58] }], sawmill: [{ shirt: [62, 96, 132], legs: [74, 66, 62], apron: [150, 108, 66] }, { shirt: [150, 120, 84], legs: [94, 76, 58] }], quarry: [{ shirt: [128, 120, 112], legs: [84, 72, 60], apron: [112, 78, 52] }, { shirt: [62, 96, 132], legs: [70, 62, 56] }] };
  const looksOf = (type, stage) => TRADE[type].map((t, i) => Object.assign({}, root.EFEIScale.PEOPLE[(SPEC.IDS.indexOf(type) + i * 1 + (type === 'quarry' ? 1 : 0)) % 4], t, stage === 3 ? { vest: [226, 134, 46], hat: i ? [232, 232, 226] : [232, 190, 60] } : { hat: i ? [168, 128, 72] : [98, 70, 46] }));
  function details(o, K) {
    const e = o.ei, stage = e.stage, still = e.reducedMotion || (K.ui && (K.ui.reduceMotion || K.ui.calm));
    return { seed: seedOf(o.id), stage, variant: e.variant, region: e.region, pal: Kit.REGION[e.region] || Kit.REGION.alpine, grass: GRASS[e.region] || GRASS.alpine, link: accessOf(o), lampK: K.dusk || 0, stand: e.stand === undefined ? 1 : e.stand, still,
      work: e.work, beat: e.work * 9,
      looks: looksOf(o.ei.type, stage) };
  }
  function state(o, K) {
    const e = o.ei, still = e.reducedMotion || (K && K.ui && (K.ui.reduceMotion || K.ui.calm));
    const m = modeOf(o), held = m !== 'running' && m !== 'paused' && PR.atRest(e.type, e.stage, e.work, m);
    return PR.at(e.type, e.stage, still && m === 'running' ? PR.posed(e.type, e.stage, e.work) : e.work, e.stock, e.variant === 'pit' ? Object.assign({ back: PR.VARIANTS.pit.back }, e.orders) : e.orders, held);
  }
  // a part that does not move is painted once into its own small canvas and copied from there while nothing about it changes
  function kept(g, K, o, part, paint, alpha, bounds, extra) {       // bounds [a0, b0, z0, a1, b1, z1]: a smaller piece of the plot; extra: what it shows
    if (alpha < 0.02) return; const spec = SPEC.BUILDINGS[o.ei.type], at = [o.x, o.y, o.z || 0];
    const direct = () => { g.save(); g.globalAlpha *= alpha; paint(Kit.pen(K, g, at), details(o, K)); g.restore(); };
    if (!cacheOn || !root.OffscreenCanvas) return direct();
    const P0 = K.P(at), xs = [], ys = []; const bx = bounds || [-0.3, -0.1, 0, spec.footprint.w + 0.3, spec.footprint.d + 0.3, spec.height + 0.2]; for (const a of [bx[0], bx[3]]) for (const b of [bx[1], bx[4]]) for (const z of [bx[2], bx[5]]) { const q = K.P([o.x + a, o.y + b, (o.z || 0) + z]); xs.push(q[0]); ys.push(q[1]); }
    const x0 = Math.floor(Math.min(...xs)) - 2, y0 = Math.floor(Math.min(...ys)) - 2, w = Math.ceil(Math.max(...xs)) - x0 + 2, h = Math.ceil(Math.max(...ys)) - y0 + 2;
    if (w * h > 3.2e6) return direct();       // very close up: paint it, rather than keep a large picture
    // a piece that lies outside the screen is neither painted nor kept
    if (g.getTransform && g.canvas) { const T = g.getTransform(), X = [], Y = []; for (const [u, v] of [[x0, y0], [x0 + w, y0], [x0, y0 + h], [x0 + w, y0 + h]]) { X.push(T.a * u + T.c * v + T.e); Y.push(T.b * u + T.d * v + T.f); }
      if (Math.max(...X) < 0 || Math.max(...Y) < 0 || Math.min(...X) > g.canvas.width || Math.min(...Y) > g.canvas.height) return; }
    const L = K.lightK, key = [o.ei.stage, o.ei.region, K.sc.toFixed(4), (K.dusk || 0).toFixed(2), L.amb.toFixed(2), L.sunI.toFixed(2), L.L[0].toFixed(2), L.ambC[2].toFixed(2), (K.env.snowCover || 0).toFixed(2), w, h, extra || ''].join('|'), id = o.id + '.' + part;
    let c = cache.get(id);
    if (!c && bytes + w * h * 4 > CACHE_LIMIT) return direct();       // the kept pictures stay within a fixed amount of memory
    if (!c || c.key !== key) { if (c) { bytes -= c.cv.width * c.cv.height * 4; } const cv = c ? c.cv : new root.OffscreenCanvas(1, 1); cv.width = w; cv.height = h; const x = cv.getContext('2d'); x.setTransform(1, 0, 0, 1, -x0, -y0); x.lineJoin = x.lineCap = 'round'; paint(Kit.pen(K, x, at), details(o, K)); c = { cv, key, dx: x0 - P0[0], dy: y0 - P0[1] }; cache.set(id, c); bytes += w * h * 4; builds++; }
    g.save(); g.globalAlpha *= alpha; g.drawImage(c.cv, Math.round(P0[0] + c.dx), Math.round(P0[1] + c.dy)); g.restore();
  }
  function draw(c, o, k) {
    if (Object.prototype.hasOwnProperty.call(k, 'contact')) return;       // the pass that only cuts the snow out: the plot keeps its snow
    const spec = SPEC.BUILDINGS[o.ei.type], D = details(o, k), G = Kit.pen(k, c, [o.x, o.y, o.z || 0]);
    Common.ground(G, D, spec, D.pal); B[o.ei.type].back(G, D);
  }
  function live(g, o, K) {
    const type = o.ei.type, D = details(o, K), s = state(o, K), at = [o.x, o.y, o.z || 0], G = Kit.pen(K, g, at), M = B[type];
    g.save(); g.lineJoin = g.lineCap = 'round';
    D.keep = (name, bounds, extra, paint) => kept(g, K, o, name, paint, 1, bounds, extra);       // pieces that rarely change are painted once
    if (type === 'sawmill') { M.behind(G, D, s); M.outside(G, D, s); kept(g, K, o, 'walls', (H, E) => M.walls(H, E), 1); M.live(G, D, s); kept(g, K, o, 'roof', (H, E) => M.roof(H, E), 1 - (o.ei.inspect || 0)); }
    else M.live(G, D, s, M.house && (() => kept(g, K, o, 'house', (H, E) => M.house(H, E), 1)));
    g.restore();
  }
  const local = (o, p) => [o.x + p[0], o.y + p[1], (o.z || 0) + p[2]];
  function register() {
    const A = root.EFLandArt = root.EFLandArt || {};
    for (const type of SPEC.IDS) { const spec = SPEC.BUILDINGS[type], w = spec.footprint.w, d = spec.footprint.d;
      // a quarry's own terrain reaches beyond the plot: the picture's boxes reach with it
      const V = PR.VARIANTS, more = o => o.ei.variant === 'hill' ? { a0: V.hill.side, a1: V.hill.side, b0: V.hill.back, h: 0.6 } : o.ei.variant === 'pit' ? { a0: -V.pit.ramp, a1: 0, b0: 0, h: 0 } : { a0: 0, a1: 0, b0: 0, h: 0 };
      A['ei_' + type] = { box: o => { const m = more(o), l = accessOf(o) || [], xs = l.map(q => q[0]), ys = l.map(q => q[1]); return [o.x + Math.min(-0.4 - m.a0, ...xs.map(v => v - 0.4)), o.y + Math.min(-0.4 - m.b0, ...ys.map(v => v - 0.4)), o.x + Math.max(w + 0.9 + m.a1, ...xs.map(v => v + 0.4)), o.y + Math.max(d + 0.35, ...ys.map(v => v + 0.4)), spec.height + m.h]; }, draw, live,
        liveBox: o => [o.x - 1.6, o.y, o.x + w + 2.5, o.y + d + 0.1, (o.z || 0) + 0.02, (o.z || 0) + spec.height],
        lights: o => B[type].lights({ stage: o.ei.stage, inspect: o.ei.inspect }).map(l => [local(o, l[0]), l[1], l[2], l[3] * (o.ei.mode === 'paused' ? 0.7 : 1)]) }; }
    return Object.keys(A).filter(k => k.startsWith('ei_'));
  }
  function dispose() { for (const c of cache.values()) c.cv.width = c.cv.height = 0; cache.clear(); bytes = 0; }
  const stats = () => ({ keptPictures: cache.size, keptBytes: bytes, builds });

  root.EFEI = { register, object, step, status, setStage, staticKey, state, dispose, stats, set cacheOn(v) { cacheOn = v; if (!v) dispose(); }, get cacheOn() { return cacheOn; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.EFEI;
})(typeof globalThis !== 'undefined' ? globalThis : this);
