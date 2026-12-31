// ALPHA 10F-A study controller, loaded after the game's page controller. It drives the unchanged game page in fixed or display steps
// and switches only camera distance, vegetation, time of day, game interface and running. Nothing of the simulation is restarted by a switch.
(function begin() {
  'use strict';
  // the page decodes its pictures before it starts
  if (!window.EFWorldPage) { setTimeout(begin, 30); return; }
  const P = window.EFWorldPage, V = window.VSStudy, hash = Object.fromEntries(location.hash.slice(1).split('&').filter(Boolean).map(p => p.split('=')));
  const CAMS = { A: 1, B: 0.85, C: 0.7, D: 0.55, E: 0.4, F: 2, G: 3 }, TIMES = { day: 11, night: 23.5 };
  const ui = { cam: CAMS[hash.cam] ? hash.cam : innerWidth < 380 ? 'B' : 'C', veg: ['A', 'B', 'C'].includes(hash.veg) ? hash.veg : 'B',       // the recommended direction of 10F.1
    t: TIMES[hash.t] ? hash.t : 'day', hud: hash.hud === '0' ? 0 : 1, run: hash.run === '0' ? 0 : 1, quarry: V.quarry, night: hash.night === 'old' ? 'old' : 'new', logic: hash.logic === 'old' ? 'old' : 'new' };
  const cv = document.getElementById('cv'), R = () => P.R; let site = V.base.site, last = 0, key = '';
  // the page asks its camera for the view in every step: the study answers with the chosen distance around the centre of the screen
  // `ref` is the framing of the game at its normal start. It is kept, so the distances stay exact whatever the renderer frames later.
  let ref = Object.assign({}, R().base);
  const view = () => { const z = CAMS[ui.cam], b = R().base, k = ref.sc * z / b.sc; return { z: k, tx: z * ref.ox + (1 - z) * cv.width / 2 - b.ox * k, ty: z * ref.oy + (1 - z) * cv.height / 2 - b.oy * k }; };
  P.cam.enabled = false; P.cam.get = view; P.cam.target = () => null; P.cam.step = () => false;
  function camera() { R().setCam(view(), null); }
  // The reference view is computed from the game's own country. Only then is the drawable country opened upwards and downwards,
  // far enough for the widest distance; the reference view itself does not move.
  const rect = () => R().land.RECT, own = Object.assign({}, rect()), WIDE = { y0: own.y0 - 2000, y1: own.y1 + 2000 };
  function widen() { Object.assign(rect(), WIDE); R().setSite(site); }
  function refit() { Object.assign(rect(), own); R().fit(); ref = Object.assign({}, R().base); widen(); }
  function supply(dt) {
    for (const o of V.objs) { const e = o.ei; e.mode = ui.run ? 'running' : 'paused'; e.stock = { input: 0.6, output: 0.4 }; e.inspect = 0; EFEI.step(o, dt); }
    const k = V.objs.map(EFEI.staticKey).join(); if (k !== key) { if (key) R().land.invalidate(); key = k; } }
  function picture(dt) { camera(); supply(ui.run ? dt : 0); P.frame(ui.run ? dt : 0); }
  // the whole picture anew, finished before it is shown
  function still() { camera(); supply(0); P.frame(0); R().ensureGround(true); R().draw(0); }
  function vegetation() {
    const B = V.base, land = B.site, free = (x, y) => !land.land.blocked(x, y) && land.roadDist(x, y) > 0.5 && !VSVegetation.hidden(B.keep, x, y, 0.6) && !B.keep.some(k => x > k[0] && x < k[2] && y > k[1] && y < k[3]);
    const v = VSVegetation.vary(ui.veg, { trees: B.trees, shrubs: B.shrubs, keep: B.keep, free, height: land.height, water: (x, y) => land.land.inWater(x, y, 0) });
    // 10F.1: the planting rules of the audit (fields and the wire kept free) and two more flower meadows by the works
    if (ui.logic === 'new') { const poles = land.props.powerPoles; v.trees = VSRules.keepGreen(v.trees, land.fields, poles, land.height); v.shrubs = VSRules.keepGreen(v.shrubs, land.fields, poles, land.height); }
    const L = land.land; meadows = meadows || L.meadows.slice(); L.meadows.length = 0; L.meadows.push(...meadows, ...(ui.logic === 'new' ? [[0.5, 15.5, 2.6, 1.6], [27.5, 20.5, 2.8, 1.7], [1.5, 21.5, 2.2, 1.4]] : []));
    site = Object.assign(Object.create(Object.getPrototypeOf(land)), land, { trees: v.trees, shrubs: v.shrubs }); R().setSite(site); }
  let meadows = null;
  // the night of 10F.1: a little more and cooler sky light, so that ground, roads and water stay readable; calmer halos
  window.VSNight = (k, env) => { if (ui.night !== 'new') return; const n = env.dark; if (n <= 0) return; k.amb += 0.2 * n; k.ambC = [k.ambC[0] * (1 + 0.04 * n), k.ambC[1] * (1 + 0.2 * n), k.ambC[2] * (1 + 0.3 * n)]; };
  const glow = () => { window.VSGlow = ui.night === 'new' && ui.t === 'night' ? 0.72 : 1; };
  // the game writes its clock line only every 15th step: take 15 standing steps so that the line shows the new time at once
  // another quarry: only that one object changes; the other buildings, the plant and the people stay as they are
  function quarry() { const next = V.quarries[ui.quarry], old = V.objs[2]; next.ei.work = old.ei.work; V.objs[2] = next; const list = V.base.site.land.objects; list[list.indexOf(old)] = next; R().setSite(site); }
  function time() { glow(); P.env.setClock(TIMES[ui.t]); P.env.step(0, P.S.t); R().land.invalidate(); for (let i = 0; i < 15; i++) P.frame(0); }
  function chrome() { document.body.classList.toggle('obs', !ui.hud); }
  function set(p) {
    for (const k in p) { if (ui[k] === p[k]) continue; ui[k] = p[k]; if (k === 'veg' || k === 'logic') vegetation(); else if (k === 't' || k === 'night') time(); else if (k === 'quarry') quarry(); else if (k === 'hud') chrome(); }
    mark(); still(); }
  // the camera of the study: what it shows and how large an adult is in it
  function measure() { const r = cv.getBoundingClientRect(), dpr = cv.width / r.width, z = CAMS[ui.cam], sc = ref.sc * z, adult = EFEIScale.DIMS.adult;
    return { cam: ui.cam, z, css: [r.width, r.height], canvas: [cv.width, cv.height], screenWidthM: cv.width / (sc * 60 * Math.SQRT2) * 2, groundDepthM: cv.height / (sc * 30 * Math.SQRT2) * 2, adultCssPx: adult * 73.485 * sc / dpr, adultM: adult * 2, trees: site.trees.length, shrubs: (site.shrubs || []).length }; }
  // the pictures the landscape keeps (its own count; they are OffscreenCanvas tiles) and the pictures the three buildings keep
  function memory() { const m = R().land.memory(); return { tiles: m.tiles, canvases: m.canvases, bytes: m.megabytes * 1048576, buildings: EFEI.stats().keptBytes }; }

  const style = document.createElement('style');
  style.textContent = '#zoomInfo{display:none}#vs{position:fixed;left:6px;top:calc(56px + env(safe-area-inset-top));z-index:20;font:13px system-ui,sans-serif}#vs>button{min-height:40px;padding:0 12px}#vsp{margin-top:4px;background:#101a24f0;border:1px solid #6d8296;border-radius:10px;padding:8px;max-width:min(300px,calc(100vw - 80px))}#vsp div{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0;align-items:center}#vsp button{min-height:40px;min-width:40px;padding:0 8px}#vsp small{opacity:.85}#vs.shut #vsp{display:none}body.shot #vs{display:none}';
  document.head.appendChild(style);
  const box = document.createElement('div'); box.id = 'vs'; box.className = 'shut'; box.innerHTML = '<button id="vsb">Studie</button><div id="vsp"></div>'; document.body.appendChild(box);
  document.getElementById('vsb').onclick = () => box.classList.toggle('shut');
  const groups = [], panel = document.getElementById('vsp');
  function group(title, key, options) { const row = document.createElement('div'); row.innerHTML = '<small>' + title + '</small>'; for (const [label, value] of options) { const b = document.createElement('button'); b.textContent = label; b.dataset.k = key; b.dataset.v = value; b.onclick = () => set({ [key]: value }); row.appendChild(b); groups.push(b); } panel.appendChild(row); }
  function mark() { for (const b of groups) b.classList.toggle('on', String(ui[b.dataset.k]) === b.dataset.v); }
  group('Kamera', 'cam', Object.entries(CAMS).map(([k, z]) => [(z > 1 ? 'nah ' : '') + Math.round(z * 100) + ' %', k]));
  group('Natur', 'veg', [['A heute', 'A'], ['B gemischt', 'B'], ['C Miniaturwelt', 'C']]);
  group('Steinbruch', 'quarry', [['bisher', 'old'], ['Hang', 'hill'], ['Grube', 'pit']]);
  group('Zeit', 't', [['Tag', 'day'], ['Nacht', 'night']]);
  group('Nacht', 'night', [['bisher', 'old'], ['neu', 'new']]);
  group('Weltlogik', 'logic', [['bisher', 'old'], ['korrigiert', 'new']]);
  group('Oberfläche', 'hud', [['normal', 1], ['Vollbild', 0]]);
  group('Ablauf', 'run', [['läuft', 1], ['Pause', 0]]);
  const note = document.createElement('div'); note.innerHTML = '<small>Vergleichsstudie. Forst, Sägewerk und Steinbruch sind hier zur Ansicht aufgestellt, im Spiel werden sie noch nicht gebaut.</small>'; panel.appendChild(note);

  let resizing = 0; addEventListener('resize', () => { clearTimeout(resizing); resizing = setTimeout(() => { refit(); still(); }, 150); });
  function tick(now) { requestAnimationFrame(tick); if (document.hidden || window.VSHeld) { last = 0; return; } const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60; last = now; picture(dt); }
  // start: a settled plant, the same for every picture
  for (let i = 0; i < 2400; i++) P.S.step(); P.people.step(2, P.env); P.env.step(0, P.S.t);
  for (const o of V.objs) for (let i = 0; i < 260; i++) EFEI.step(o, 0.05);       // 13 s into the first cycle
  widen(); vegetation(); time();       // the planting rules apply to every nature variant chrome(); mark(); still();
  window.VSPage = { ui, set, measure, memory, still, step(dt, n) { for (let i = 0; i < n; i++) picture(dt); }, get site() { return site; } };
  requestAnimationFrame(tick);
})();
