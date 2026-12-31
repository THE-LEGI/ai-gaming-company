// EFLODAdapter (ALPHA 09B): puts EFLOD to work on the existing picture of the country without changing a file of it. For a page of its own (preview, tests).
// OFF unless somebody says otherwise. Two ways in, never both in one page:
//   EFLODAdapter.landView(view, K, I)         for a renderer that puts the view together itself (render.js of Alpha 08C): after EFProcGenAdapter.landView, before EFRegionalArt.landView.
//                                             Gives the view back untouched while EFLODAdapter.enabled is false, and when it is already there. view.dispose() takes it out again.
//   EFLODAdapter.install({ enabled: true })   for the page of Alpha 08D.1: after EFProcGenAdapter.install and BEFORE EFRegionalArt.install      -> function that takes everything out again
// Four hooks, each can be switched off by itself (EFLODAdapter.parts), read when a page is set up:
//   ground   kept pictures move softly from size to size (ground.js)          index    a tile asks a grid for what lies on it instead of going through the whole country
//   detail   every object decides by its own size on the screen what is drawn auto     the picture gets simpler when the page is slow for a while (only if asked for)
'use strict';
(function (root) {
  const V = 60 * Math.sqrt(1.5), LOD = root.EFLOD, PR = root.EFLODProfiles, api = { enabled: false, parts: { ground: true, index: true, detail: true }, auto: false, last: null };
  // height of a drawing in design pixels, from what the drawing itself goes by
  const LOW_ = { grass: 9, dryGrass: 10, reed: 24, crop: 14, railFence: 30, stoneWall: 26, hedge: 24, ditch: 16 };
  api.heightOf = (o, v) => { if (v.h) return v.h * V; if (LOW_[v.art]) return LOW_[v.art] * (v.size || 1); if (v.fit) { const A = (root.EFLandArt || {})[o.type], b = A && A.box ? A.box(o) : null; return b ? b[4] * V : 1.4 * V; } if (v.r) return v.r * 90; return 0.8 * V; };
  const COLOUR = { apple: 1, rowan: 1, alpenrose: 1, bloomBush: 1, palm: 1 };       // blossom and fruit give a thing its colour from afar: they stay longer than bark and single leaves
  // where between "nothing" and "full" an object takes the step: spread by its seed, so that a wood gets finer tree by tree and never all at once
  const step = (seed, k) => 0.25 + 0.5 * (((seed ^ k) >>> 0) * 2654435761 % 4294967296 / 4294967296);
  function dress(pen) { return function (c, K, o, v, opt) { const F = pen.call(this, c, K, o, v, opt), L = K.land && K.land.lod; if (!L || !L.on.detail) return F; const kind = PR.kindOf(v.art), w = L.lod.weights(api.heightOf(o, v) * F.s, kind, L.density(), v.bloom || COLOUR[v.art] ? 2.2 * PR.PROFILES[kind].weight : 0), sd = v.seed | 0; F.lod = w; F.fine = w.fine > step(sd, 0x51ed); F.close = F.fine && w.close > step(sd, 0x2f6b); return F; }; }

  function attach(view, K, I) { if (view.lod) return view; const on = Object.assign({}, api.parts), site = K.site, G = site.regional, lod = LOD.create({ quality: K.Q.level, reducedMotion: !!(K.ui.reduceMotion || K.ui.calm) }), st = { queries: 0, found: 0, all: 0, frames: 0 }, density = () => Math.min(K.Q.level === 'LOW' ? 1 : K.Q.level === 'HIGH' ? 2 : 1.5, root.devicePixelRatio || 1), auto = api.auto && root.EFLODAuto ? root.EFLODAuto.create({ target: K.Q.level === 'LOW' ? 33.4 : 16.7 }) : null, L = api.last = { view, K, lod, on, density, stats: st, auto, ground: null, limits: {} };
    // the part of the country the renderer is painting at this moment (a tile, or the whole view)
    const area = m => { const s = K.sc; return [-I.ox / s - m, -I.oy / s - m, (K.CW - I.ox) / s + m, (K.CH - I.oy) / s + m]; };
    if (on.index) { const things = L.things = view.things, grid = LOD.index(480); let top = 0; for (const a of things) { grid.add(a, a.r); top = Math.max(top, a.b[5] - a.b[4]); }
      let painting = false; const list = Array.prototype[Symbol.iterator], stand = view.standing;
      // the shadow of the highest thing says how far away something may stand and still reach into this tile. The rectangles of the regional drawings are larger than those of landart: margin 260.
      const near = () => { const f = I.shPt([0, 0, top]), dx = Math.abs((f[0] - f[1]) * 60), dy = Math.abs((f[0] + f[1]) * 30), r = area(260); r[0] -= dx; r[2] += dx; r[1] -= dy; r[3] += dy; const q = grid.query(r); st.queries++; st.found += q.length; st.all += things.length; return q; };
      Object.defineProperty(things, Symbol.iterator, { configurable: true, enumerable: false, writable: true, value: function () { return list.call(painting && lod_on() ? near() : this); } });
      view.standing = function* () { const it = stand.apply(this, arguments); for (;;) { let r; painting = true; try { r = it.next(); } finally { painting = false; } if (r.done) return; yield; } };
      if (G) { const cover = G.cover; let cg = null; L.cover = cover;       // the rectangles of the low growth are set by the regional view after this point: the grid is made when the first tile asks
        Object.defineProperty(G, 'cover', { configurable: true, enumerable: true, get: () => { if (!building || !lod_on()) return cover; if (!cg) { cg = LOD.index(480); for (const q of cover) cg.add(q, q.r); } const r = cg.query(area(1)); st.queries++; st.found += r.length; st.all += cover.length; return on.detail ? r.filter(q => q.v.art !== 'grass' && q.v.art !== 'dryGrass' || lod.weights(api.heightOf(q.o, q.v) * K.sc, 'grass', density()).presence > step(q.v.seed | 0, 0x77a1) - 0.25) : r; } }); } }
    let building = false; const lod_on = () => api.enabled, make = I.buildGround;
    I.buildGround = function* () { const it = make.apply(this, arguments); for (;;) { let r; building = true; try { r = it.next(); } finally { building = false; } if (r.done) return; yield; } };
    if (on.ground) { const g = L.ground = root.EFLODGround.create(view, K, I, { lod, key: () => 'lod' + lod.bias.toFixed(2), background: () => L.limits.background || 1 }), mem = view.memory; view.ensure = g.ensure; view.blit = g.blit; view.invalidate = g.invalidate; view.canvas = g.canvas; view.memory = g.memory; void mem; for (const k of ['tiles', 'shown', 'target', 'job']) Object.defineProperty(view, k, { configurable: true, enumerable: true, get: () => g[k] }); }
    let lastAt = 0; const ensure = view.ensure; view.ensure = sync => { const t = performance.now(); lod.quality = K.Q.level; lod.reducedMotion = !!(K.ui.reduceMotion || K.ui.calm); lod.update({ sc: K.sc, ox: I.ox, oy: I.oy }, { w: K.CW, h: K.CH, density: density() }, { now: t }); st.frames++;
      if (auto && !sync) { const work = K.stats.drawMs[K.stats.drawMs.length - 1] || 0; if (lastAt) { const was = auto.step; if (auto.push(t - lastAt, work, t) !== was) limit(auto.limits); } } lastAt = t; return ensure(sync); };
    // the limits of AUTO that this page can follow. Particles, reflections and cast shadows are painted by files that this branch must not touch: see INTEGRATION.md
    const wind = root.EFRegionalArt && root.EFRegionalArt.quality, full = api.wind = api.wind || (wind ? JSON.parse(JSON.stringify(wind)) : null);
    function limit(q) { L.limits = q; lod.bias = q.vegetation || 1; if (wind) for (const k in full) wind[k] = full[k].map(v => Math.round(v * (q.sway == null ? 1 : q.sway))); }
    L.limit = limit; limit({}); const pen = G && Object.getOwnPropertyDescriptor(G, 'cover');
    // gives everything back; a second time does nothing. What a newer view has put into the same country in the meantime stays.
    L.detach = () => { if (L.gone) return; L.gone = true; if (api.last === L) { limit({}); api.last = null; } lod.dispose(); if (L.ground) L.ground.dispose(); if (L.things) delete L.things[Symbol.iterator]; if (L.cover) { const d = Object.getOwnPropertyDescriptor(G, 'cover'); if (d && pen && d.get === pen.get) Object.defineProperty(G, 'cover', { configurable: true, enumerable: true, writable: true, value: L.cover }); } };
    if (L.ground) view.settled = L.ground.settled; const dispose = view.dispose; view.dispose = () => { L.detach(); if (dispose) dispose.call(view); }; view.lod = L; return view; }

  const dressed = () => { const kit = root.EFRegionalKit; if (kit && !kit.pen.lod) { const was = kit.pen, own = dress(was); own.lod = was; kit.pen = own; } };       // once per page; without a view of EFLOD it changes nothing
  api.landView = (view, K, I) => { if (!api.enabled) return view; dressed(); return attach(view, K, I); };
  api.install = o => { Object.assign(api, o || {}); const W = root.EFLandView, kit = root.EFRegionalKit, was = W.create; if (!api.enabled) return () => {}; dressed(); W.create = (K, I) => { const old = api.last, v = attach(was(K, I), K, I); if (old) old.detach(); return v; };
    return () => { W.create = was; if (kit && kit.pen.lod) kit.pen = kit.pen.lod; if (api.last) api.last.detach(); }; };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFLODAdapter = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
