// EFEI adapter: makes the three buildings part of the landscape of the existing world renderer, without changing it.
// It registers three kinds of landscape object in EFLandArt; landview.js then sorts, caches, repaints and lights them like its own.
// The host owns all state (o.ei): stage, supplied production seconds, mode, stock levels, inspection. Nothing here runs a clock.
'use strict';
(function (root) {
  const SPEC = root.EFEISpec, PR = root.EFEIProcess, Kit = root.EFEIKit, Common = root.EFEICommon, B = root.EFEIBuildings;
  const ROAD_EDGE = 12.65;       // world y of the south edge of the main road of the Alpha-07 country
  const GRASS = { alpine: [104, 130, 76], lowland: [112, 140, 72], arid: [172, 150, 104] };
  const cache = new Map(); let bytes = 0, builds = 0, cacheOn = true;
  const seedOf = id => { let h = 7; for (const ch of String(id)) h = (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0; return h % 9973; };

  function object(type, opt) {
    const spec = SPEC.BUILDINGS[type]; if (!spec) throw new Error('unknown building ' + type);
    return { type: 'ei_' + type, x: opt.x, y: opt.y, z: opt.z || 0, id: opt.id || 'ei.' + type + '.1',
      ei: { type, stage: opt.stage || 1, work: opt.work || 0, mode: 'running', stock: { input: 0.6, output: 0.4 }, stand: 1, inspect: 0, reducedMotion: false, region: opt.region || 'alpine' } };
  }
  // production seconds for this frame; mode as in the settlement/economy: running, idle, shortage, blocked, paused
  function step(o, dt) { const e = o.ei; e.work = PR.advance(e.type, e.stage, e.work, dt, e.mode); return e.work; }
  // stage changes keep the cycle number and the position inside the cycle
  function setStage(o, stage) { const e = o.ei, T0 = PR.cycleOf(e.type, e.stage); e.stage = Math.max(1, Math.min(SPEC.MAX_STAGE, stage | 0)); e.work = e.work / T0 * PR.cycleOf(e.type, e.stage); }
  const staticKey = o => o.ei.stage + '|' + o.ei.region;       // when this changes the host must call view.invalidate(): that part is kept in the ground tiles

  function details(o, K) {
    const e = o.ei, stage = e.stage, still = e.reducedMotion || (K.ui && (K.ui.reduceMotion || K.ui.calm));
    return { seed: seedOf(o.id), stage, region: e.region, pal: Kit.REGION[e.region] || Kit.REGION.alpine, grass: GRASS[e.region] || GRASS.alpine, toRoad: Math.max(0.4, o.y - ROAD_EDGE), lampK: K.dusk || 0, stand: e.stand === undefined ? 1 : e.stand, still,
      work: e.work, beat: e.work * 9,
      looks: [{ shirt: stage === 3 ? [222, 120, 46] : [168, 64, 50], legs: [70, 60, 58], hat: stage === 3 ? [232, 190, 60] : [98, 70, 46] }, { shirt: [62, 96, 132], legs: [94, 76, 58], hat: stage === 3 ? [232, 232, 226] : [168, 128, 72] }] };
  }
  function state(o, K) {
    const e = o.ei, still = e.reducedMotion || (K && K.ui && (K.ui.reduceMotion || K.ui.calm));
    return PR.at(e.type, e.stage, still && e.mode === 'running' ? PR.posed(e.type, e.stage, e.work) : e.work, e.stock);
  }
  // a part that does not move is painted once into its own small canvas and copied from there while nothing about it changes
  function kept(g, K, o, part, paint, alpha) {
    if (alpha < 0.02) return; const spec = SPEC.BUILDINGS[o.ei.type], at = [o.x, o.y, o.z || 0];
    const direct = () => { g.save(); g.globalAlpha *= alpha; paint(Kit.pen(K, g, at), details(o, K)); g.restore(); };
    if (!cacheOn || !root.OffscreenCanvas) return direct();
    const P0 = K.P(at), xs = [], ys = []; for (const a of [-0.3, spec.footprint.w + 0.3]) for (const b of [-0.1, spec.footprint.d + 0.3]) for (const z of [0, spec.height + 0.2]) { const q = K.P([o.x + a, o.y + b, (o.z || 0) + z]); xs.push(q[0]); ys.push(q[1]); }
    const x0 = Math.floor(Math.min(...xs)) - 2, y0 = Math.floor(Math.min(...ys)) - 2, w = Math.ceil(Math.max(...xs)) - x0 + 2, h = Math.ceil(Math.max(...ys)) - y0 + 2;
    if (w * h > 3.2e6) return direct();       // very close up: paint it, rather than keep a large picture
    const L = K.lightK, key = [o.ei.stage, o.ei.region, K.sc.toFixed(4), (K.dusk || 0).toFixed(2), L.amb.toFixed(2), L.sunI.toFixed(2), L.L[0].toFixed(2), L.ambC[2].toFixed(2), (K.env.snowCover || 0).toFixed(2), w, h].join('|'), id = o.id + '.' + part;
    let c = cache.get(id);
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
    if (type === 'sawmill') { M.behind(G, D, s); M.outside(G, D, s); kept(g, K, o, 'walls', (H, E) => M.walls(H, E), 1); M.live(G, D, s); kept(g, K, o, 'roof', (H, E) => M.roof(H, E), 1 - (o.ei.inspect || 0)); }
    else M.live(G, D, s, M.house && (() => kept(g, K, o, 'house', (H, E) => M.house(H, E), 1)));
    g.restore();
  }
  const local = (o, p) => [o.x + p[0], o.y + p[1], (o.z || 0) + p[2]];
  function register() {
    const A = root.EFLandArt = root.EFLandArt || {};
    for (const type of SPEC.IDS) { const spec = SPEC.BUILDINGS[type], w = spec.footprint.w, d = spec.footprint.d;
      A['ei_' + type] = { box: o => [o.x - 0.4, o.y - Math.max(0.4, o.y - ROAD_EDGE), o.x + w + 0.9, o.y + d + 0.35, spec.height], draw, live,
        liveBox: o => [o.x - 2.8, o.y, o.x + w + 2.8, o.y + d + 0.1, (o.z || 0) + 0.02, (o.z || 0) + spec.height],
        lights: o => B[type].lights({ stage: o.ei.stage, inspect: o.ei.inspect }).map(l => [local(o, l[0]), l[1], l[2], l[3] * (o.ei.mode === 'paused' ? 0.7 : 1)]) }; }
    return Object.keys(A).filter(k => k.startsWith('ei_'));
  }
  function dispose() { for (const c of cache.values()) c.cv.width = c.cv.height = 0; cache.clear(); bytes = 0; }
  const stats = () => ({ keptPictures: cache.size, keptBytes: bytes, builds });

  root.EFEI = { register, object, step, setStage, staticKey, state, dispose, stats, set cacheOn(v) { cacheOn = v; if (!v) dispose(); }, get cacheOn() { return cacheOn; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.EFEI;
})(typeof globalThis !== 'undefined' ? globalThis : this);
