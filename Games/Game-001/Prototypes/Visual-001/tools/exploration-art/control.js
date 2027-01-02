// Demonstration controller: supplies the state (what is explored, time, night) and the camera. Invented example data; the game's
// simulation is only looked at.
(function begin() {
  'use strict';
  if (!window.EFWorldPage) return void setTimeout(begin, 30);
  const P = window.EFWorldPage, S = window.FOGScene, cv = document.getElementById('cv'), R = () => P.R;
  const over = document.createElement('canvas'); over.id = 'fog'; cv.after(over); const ctx = over.getContext('2d');
  const explored = () => [{ x: 14, y: -12, r: 9 }, { x: 10, y: 4, r: 13 }, { x: 22, y: 5, r: 7 }];
  const ROUTE = [[10, 8], [6, 15], [3, 19], [-1, 23], [1, 31]];
    const data = { areas: explored(), style: ['A', 'B', 'C', 'D'].includes(S.hash.style) ? S.hash.style : 'D', t: 0, dark: 0, reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    groups: [{ id: 'exp.1', way: ROUTE, progress: 0.38, size: 3 }, { id: 'exp.2', way: [[25, 6], [33, 10], [38, 18]], progress: 0.62, size: 2, returning: true }],
    discoveries: [{ id: 'd.1', x: 22, y: 9, kind: 'resource', fresh: true }, { id: 'd.2', x: 17, y: -15, kind: 'settlement' }, { id: 'd.3', x: 1, y: 22, kind: 'note' }],
    mysteries: [{ id: 'm.1', x: 14, y: 27 }, { id: 'm.2', x: -12, y: 2 }],
    homes: [{ id: 'h.1', x: 19, y: -12, kind: 'news' }, { id: 'h.2', x: 13, y: -12.6, kind: 'return' }, { id: 'h.3', x: 16, y: -12.5, kind: 'wish' }] };
  const fog = EFMist.create({ bounds: { x0: -34, y0: -38, x1: 58, y1: 54 }, seed: 11, height: S.site.height, trees: S.site.trees, water: (x, y) => S.site.land.inWater(x, y) });
  // what the routes have opened; the first group's way is explored as far as it has walked (reveal overrides it in the demo)
  const areas = p => explored().concat([{ way: ROUTE, r: 3.2, progress: p }]);
  data.areas = areas(0.38); window.EFMistKnown = (x, y) => fog.knowledge(x, y, data);
  // 'Gebiete': the real squares of claude2's geography. Built land is reported by the host: here the works and the village road.
  const boxes = EFProgress.IDS.map(id => EFProgress.BOX[id]), works = [Math.floor(Math.min(...boxes.map(b => b.min[0]))) - 2, Math.floor(Math.min(...boxes.map(b => b.min[1]))) - 2, Math.ceil(Math.max(...boxes.map(b => b.max[0]))) + 2, Math.ceil(Math.max(...boxes.map(b => b.max[1]))) + 2];
  const VILLAGE = [6, -22, 24, -6];       // where the demo's village stands
  const real = EFMistCells.land(window.EFMistGeo, [works, VILLAGE]), GEO = window.EFMistGeo, targets = GEO.areas.filter(a => a.state === 'unknown' && ['g:0:1', 'g:2:1', 'g:1:-1', 'g:-1:0'].includes(a.id)).slice(0, 2);
  const journeys = targets.map((a, i) => ({ id: 'exp.' + i, way: real.route(a.id), progress: i ? 0.7 : 0.45, size: 3 - i })).filter(j => j.way);
  let cells = S.hash.land === '1';
  // the walking group sees a few tiles around itself; that clears mist there and forgets it again, and reveals nothing hidden
  // its place in steps of half a tile, so that the knowledge is not worked out again every frame
  const seen = g => { const at = EFExplore.along(g.way, g.progress); return { x: Math.round(at.x * 2) / 2, y: Math.round(at.y * 2) / 2, r: 2.4, sight: true }; };
  function realData() { data.areas = [real.shape].concat(journeys.map(seen)); data.groups = journeys; data.discoveries = []; data.mysteries = []; data.homes = [];
    window.EFMistKnown = (x, y) => real.known(x, y) ? 1 : 0; }
  if (cells) realData();
  const VIEWS = { far: [9, 8, 0.6], industry: [10, 8, 1.15], forest: [5, 18, 1.8], river: [-5, -3, 1.4], village: [22, -10, 1.7], near: [5, 16, 3] };
  const ref = Object.assign({}, R().base); let view = VIEWS[S.hash.view] || VIEWS.industry, center = view.slice(0, 2), zoom = view[2], reveal = null, march = !S.hash.hold, last = 0;
  P.cam.enabled = false; P.cam.target = () => null; P.cam.step = () => false;
  // the camera never looks past the painted land (design pixels: x = (x - y) * 60, y = (x + y) * 30): beyond it old picture strips stay
  P.cam.get = () => { const b = R().base, L = S.site.land.RECT, s = Math.max(zoom * ref.sc, cv.width / (L.x1 - L.x0), cv.height / (L.y1 - L.y0)), w = cv.width / 2 / s, h = cv.height / 2 / s, lim = (v, a, c) => Math.min(c, Math.max(a, v));
    const z = s / b.sc, px = lim((center[0] - center[1]) * 60, L.x0 + w, L.x1 - w) * b.sc + b.ox, py = lim((center[0] + center[1]) * 30, L.y0 + h, L.y1 - h) * b.sc + b.oy; return { z, tx: cv.width / 2 - px * z, ty: cv.height / 2 - py * z }; };
  let buffer = null, bufferKey = '', seenKey = '', seenAt = 0, built = null, job = null;
  const SLICE = 8;       // ms a new camera picture may take out of each picture shown
  function paint(force) {
    const r = cv.getBoundingClientRect(); if (over.width !== cv.width || over.height !== cv.height) { over.width = cv.width; over.height = cv.height; }
    Object.assign(over.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', pointerEvents: 'none' });
    const b = R().base, c = P.cam.get(), view = { sc: b.sc, ox: b.ox, oy: b.oy, z: c.z, tx: c.tx, ty: c.ty }, dpr = cv.width / r.width, f = 2 * dpr;       // the visibility picture: half a CSS pixel grid
    const known = (x, y) => fog.knowledge(x, y, data);
    // what is hidden is looked up again only when the knowledge has changed, not in every picture
    const knows = (cells ? 'c' : 'a') + JSON.stringify(data.areas), bridge = S.site.bridge && [S.site.bridge.a, S.site.bridge.b].map(q => window.EFMistAt(q[0], q[1] - 1) && window.EFMistAt(q[0], q[1] + 1)).join();
    if (knows !== paint.knows && R().land && window.EFMistScene) { paint.knows = knows; const lost = list => (list || []).filter(q => window.EFMistAt(q.x, q.y)).length; paint.count = window.EFMistScene.things.filter(a => a.o && window.EFMistHide(a.o)).length + ',' + lost(S.site.rocks) + ',' + lost(S.site.shrubs); }
    const hidden = paint.count || '0';
    if (hidden !== paint.hidden) { paint.hidden = hidden; R().land.invalidate(); }       // something was found or hidden again: repaint the kept pictures
    const key = [cv.width, cv.height, c.z.toFixed(4), c.tx.toFixed(1), c.ty.toFixed(1), b.sc, hidden, bridge].join();
    if (key !== seenKey) { seenKey = key; seenAt = performance.now(); }
    // building the visibility picture costs far more than a frame: while the camera moves, the last one is shifted and scaled
    // the new picture is made in pieces while the last one stays on screen, shifted and scaled; a camera that moves on drops it.
    // The first picture and still() are made at once. Nothing hidden can show meanwhile: unknown things are not drawn at all.
    if (job && (job.key !== key || force)) job = null;
    if (key !== bufferKey && !job && (force || !buffer || performance.now() - seenAt > 140)) job = { key, ms: 0, built: { sc: b.sc * c.z, ox: b.ox * c.z + c.tx, oy: b.oy * c.z + c.ty },
      steps: EFMistVisibility.steps(fog, Math.ceil(cv.width / f), Math.ceil(cv.height / f), { sc: b.sc * c.z / f, ox: (b.ox * c.z + c.tx) / f, oy: (b.oy * c.z + c.ty) / f }, force || !buffer ? Infinity : SLICE) };
    if (job) { const t0 = performance.now(); let r = job.steps.next(); while (!r.done && (force || !buffer)) r = job.steps.next(); job.ms += performance.now() - t0;
      if (r.done) { buffer = r.value; built = job.built; bufferKey = job.key; paint.buildMs = job.ms; job = null; } }
    ctx.clearRect(0, 0, over.width, over.height);
    { const k = b.sc * c.z / built.sc; ctx.save(); ctx.translate(b.ox * c.z + c.tx - built.ox * k, b.oy * c.z + c.ty - built.oy * k); ctx.scale(k, k); fog.draw(ctx, buffer, data, cv.width, cv.height); ctx.restore(); } EFExplore.draw(ctx, view, data, known, dpr);
  }
  function frame(dt) {
    data.t += dt;
    if (cells) { if (march && !data.reducedMotion) for (const g of journeys) g.progress = (g.progress + dt / 60) % 1; data.areas = [real.shape].concat(journeys.map(seen)); }
    if (reveal !== null) { reveal = Math.min(1, reveal + dt / 9); data.areas = areas(reveal); data.groups[0].progress = reveal; }
    if (reveal === null && march && !data.reducedMotion) for (const g of data.groups.slice(1)) g.progress = (g.progress + dt / 45) % 1;
    R().setCam(P.cam.get(), null); P.frame(dt); paint();
  }
  function still() { R().setCam(P.cam.get(), null); P.frame(0); R().ensureGround(true); R().draw(0); paint(true); }
  function set(p) {
    if (p.view) { view = VIEWS[p.view]; center = view.slice(0, 2); zoom = view[2]; }
    if (p.land !== undefined && p.land !== cells) { cells = p.land; if (cells) realData(); else location.reload(); R().land.invalidate(); }
    if (p.center) { center = p.center.slice(); zoom = p.zoom || zoom; }
    if (p.style) data.style = p.style; if (p.time !== undefined) data.t = p.time; if (p.calm !== undefined) data.reducedMotion = p.calm;
    if (p.reveal !== undefined) { reveal = p.reveal; data.areas = areas(reveal === null ? 0.38 : reveal); data.groups[0].progress = reveal === null ? 0.38 : reveal; }
    if (p.t) { data.dark = p.t === 'night' ? 1 : 0; P.env.setClock(p.t === 'night' ? 23.5 : 11); P.env.step(0, P.S.t); R().land.invalidate(); for (let i = 0; i < 15; i++) P.frame(0); }
    label(); still();
  }
  const bar = document.createElement('div'); bar.id = 'fogbar'; bar.style.cssText = 'position:fixed;left:6px;top:calc(56px + env(safe-area-inset-top));z-index:20;display:flex;flex-wrap:wrap;gap:4px;max-width:96vw';
  const btn = (text, fn) => { const b = document.createElement('button'); b.textContent = text; b.style.minHeight = '40px'; b.onclick = fn; bar.appendChild(b); return b; };
  const styleBtns = ['D', 'A', 'B', 'C'].map(k => btn(k + ': ' + EFMist.STYLES[k].name, () => set({ style: k })));
  btn('Route erkunden', () => { center = [4, 18]; zoom = 1.5; reveal = 0.2; });
  btn('Zurücksetzen', () => set({ reveal: null, view: 'industry' }));
  for (const [text, v] of [['Weit', 'far'], ['Werk', 'industry'], ['Wald', 'forest'], ['Fluss', 'river'], ['Dorf', 'village'], ['Nah', 'near']]) btn(text, () => set({ view: v }));
  btn('Gebiete', () => set({ land: !cells }));
  btn('Tag / Nacht', () => set({ t: data.dark ? 'day' : 'night' }));
  const calm = btn('', () => set({ calm: !data.reducedMotion }));
  function label() { styleBtns.forEach((b, i) => b.style.outline = 'DABC'[i] === data.style ? '3px solid #ffd27a' : 'none'); calm.textContent = 'Weniger Bewegung: ' + (data.reducedMotion ? 'an' : 'aus'); }
  document.body.appendChild(bar);
  let drag = null; cv.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; });
  addEventListener('pointerup', () => { drag = null; }); addEventListener('pointercancel', () => { drag = null; });
  addEventListener('pointermove', e => { if (!drag) return; const k = cv.width / cv.getBoundingClientRect().width / (R().base.sc * P.cam.get().z), dx = (e.clientX - drag[0]) * k / 60, dy = (e.clientY - drag[1]) * k / 30; drag = [e.clientX, e.clientY]; center = [center[0] - (dx + dy) / 2, center[1] - (dy - dx) / 2]; });
  set({ t: S.hash.t === 'night' ? 'night' : 'day' });
  window.FOGPage = { set, move: (c, z) => { center = c.slice(); zoom = z || zoom; R().setCam(P.cam.get(), null); }, still, frame, data, fog, paint, real, journeys, works, stats: () => ({ building: !!job, buildMs: paint.buildMs, buffer: [buffer.width, buffer.height], shades: fog.shades() }), buffer: () => buffer };
  requestAnimationFrame(function tick(now) { requestAnimationFrame(tick); if (window.FOGHeld || document.hidden) { last = 0; return; } frame(last ? Math.min(0.1, (now - last) / 1000) : 1 / 60); last = now; });
})();
