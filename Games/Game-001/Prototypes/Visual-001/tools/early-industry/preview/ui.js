// Preview controller of ALPHA 10A. A temporary stand-in for the game: it supplies production seconds, mode, stock and stage to the
// three buildings and shows them in the unchanged world renderer and landscape. The other buildings of the works run as they are.
'use strict';
(() => {
  const $ = id => document.getElementById(id), SPEC = EFEISpec, hash = Object.fromEntries(location.hash.slice(1).split('&').filter(Boolean).map(p => p.split('=')));
  const PLOTS = { forestry: { x: 4.2, y: 13.5 }, sawmill: { x: 11.3, y: 14.2 }, quarry: { x: 18.4, y: 13.5 } };
  const TIMES = { tag: 11, abend: 20.6, nacht: 23.5 }, NAMES = { all: 'Alle drei', forestry: 'Forstbetrieb', sawmill: 'Sägewerk', quarry: 'Steinbruch' };
  const MODES = { running: 'Läuft', idle: 'Leerlauf', shortage: 'Material fehlt', blocked: 'Ausgang voll', paused: 'Pause' };
  const narrow = () => innerWidth < innerHeight;
  const ui = { b: hash.b || (narrow() ? 'forestry' : 'all'), s: +(hash.s || 1), m: hash.m || 'running', t: hash.t || 'tag', w: hash.w || 'klar', r: hash.r || 'alpine', roof: hash.roof || 'auto', rm: hash.rm === '1' || (hash.rm !== '0' && matchMedia('(prefers-reduced-motion: reduce)').matches), speed: +(hash.speed || 1), diag: hash.diag === '1' };
  const manual = hash.manual === '1'; if (hash.ui === '0') document.body.classList.add('shot');
  const cv = $('cv'); let S, site, env, people, R, cam, acc = 0, last = 0, keys = '';
  // b=scale: the size reference plot with the door demonstration instead of the three buildings
  const SCALE = hash.b === 'scale' && window.EFEIScaleScene, specOf = o => SPEC.BUILDINGS[o.ei.type] || EFEIScaleScene.spec;
  const objs = SCALE ? [EFEIScaleScene.object({ x: 10.5, y: 13.6, region: ui.r })] : SPEC.IDS.map(type => EFEI.object(type, Object.assign({ id: 'ei.' + type + '.preview', stage: ui.s, region: ui.r, access: { x: PLOTS[type].x + SPEC.BUILDINGS[type].footprint.w + 0.25, y: 12.65 } }, PLOTS[type])));
  if (hash.work !== undefined) for (const o of objs) o.ei.work = +hash.work;
  EFEI.register(); if (SCALE) { EFEIScaleScene.register(); ui.b = 'all'; objs[0].ei.diag = ui.diag; }
  // keep the three plots and their access strips free of the shared trees and decorations: only in this picture, nothing shared is changed
  // trees reach a few tiles up the screen, so the ground in front of the plots (towards +x/+y) is cleared further than behind them
  const taken = (x, y, m, n) => objs.some(o => { const f = specOf(o).footprint; return x > o.x - 0.9 && x < o.x + f.w + m && y > 12.7 && y < o.y + f.d + n; });

  function setup() {
    if (R && R.land) R.land.dispose(); EFEI.dispose();
    S = EFSim.create({ stages: [2, 2, 2], speed: 1, trucks: true, ore: true, stop: false, seed: 7 });
    site = EFSite.create(S.D, { biome: ui.r, seed: 1000, land: true });
    site.trees = site.trees.filter(t => !taken(t.x, t.y, 3.6, 3.6));
    site.land.objects = site.land.objects.filter(o => !taken(o.x, o.y, 1.4, 1.2)).concat(hash.empty === '1' ? [] : objs);       // empty=1: for measuring the picture without the three buildings
    env = EFEnv.create({ lat: S.D.site.lat, lon: S.D.site.lon, tz: S.D.site.tz, climate: ui.r, seed: 1000, start: [2026, 6, 21, 11], rate: 1, preset: ui.w });
    weather(); people = EFPeople.create(site, S);
    R = EFWorld.create(cv, { sim: S, site, env, people, design: EFDesign, draw: EFDraw, quality: 'STANDARD', ui: { forceReveal: null, view: viewOf(), diag: false, reduceMotion: ui.rm, calm: false, groundOnly: false, frame: 'A', look: null, box: null, faults: null } });
    R.fit(); cam = EFCamera.create({ w: cv.width, h: cv.height, reduceMotion: ui.rm, px: cv.width / (cv.getBoundingClientRect().width || 1) }); cam.region = null; R.setCam(cam.get(), null);
    for (let i = 0; i < 240; i++) S.step(); people.step(2, env); env.step(0, S.t); keys = '';
  }
  function weather() { env.setClock(TIMES[ui.t]); env.setPreset(ui.w, true); if (ui.w === 'schnee') env.snowCover = 0.8; env.step(0, S.t); }
  // centre and width of the shown part of the world, so that the chosen building (or all three) fits the canvas
  function viewOf() {
    const rect = cv.getBoundingClientRect(), aspect = (rect.width || 1) / (rect.height || 1), list = ui.b === 'all' ? objs : objs.filter(o => o.ei.type === ui.b);
    const xs = [], ys = [];
    for (const o of list) { const sp = specOf(o), f = sp.footprint; for (const a of [0, f.w]) for (const b of [0, f.d]) for (const z of [0, sp.height * 0.85]) { xs.push(o.x + a - o.y - b); ys.push((o.x + a + o.y + b) / 2 - z * 73.485 / 60); } }
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    const tight = aspect < 0.8 ? 0.96 : 1.08, width = Math.max((x1 - x0) * tight, (y1 - y0 + 0.6) * aspect);
    return [my + mx / 2, my - mx / 2, 0, width];
  }
  function frameView() { R.ui.view = viewOf(); R.fit(); cam.resize(cv.width, cv.height, cv.width / (cv.getBoundingClientRect().width || 1)); cam.reset(); cam.anim = null; cam.place([cv.width / 2, cv.height / 2], 1); R.setCam(cam.get(), null); }

  function supply(dt) {
    for (const o of objs) { const e = o.ei; if (SCALE) { e.work += dt; continue; }
      e.mode = ui.m; e.reducedMotion = ui.rm; e.stock = ui.m === 'blocked' ? { input: 0.6, output: 1 } : ui.m === 'shortage' ? { input: 0, output: 0.3 } : { input: 0.6, output: 0.4 }; if (hash.in !== undefined) e.stock.input = +hash.in; if (hash.out !== undefined) e.stock.output = +hash.out; e.stand = ui.m === 'shortage' && e.type === 'forestry' ? 0.45 : 1;
      e.inspect = ui.roof === 'auf' ? 1 : ui.roof === 'zu' ? 0 : EFEIProcess.sm((cam.z - 1.48) / 0.25);
      EFEI.step(o, dt * ui.speed); }
    const k = (SCALE ? "scale" : objs.map(EFEI.staticKey).join()) + '|' + Math.round((env.snowCover || 0) * 4); if (k !== keys) { if (keys) R.land.invalidate(); keys = k; }
  }
  function advance(dt) {
    S.opt.stop = !!env.hazard.hold; acc += dt; let k = 0; const evs = []; while (acc >= S.DT && k < 40) { S.step(); for (const e of S.ev) if (evs.length < 60) evs.push(e); acc -= S.DT; k++; } if (k === 40) acc = 0; S.frameEv = evs;
    people.step(dt, env); env.step(dt, S.t); Object.assign(S.env, { simSeconds: S.t, wind: env.wind.vec, ambient: env.temperature, rain: env.precip.type === 'rain' ? env.precip.rate : 0, snow: env.snowCover, wetness: env.wetness, cloud: env.cloud, dark: env.dark });
    supply(dt); cam.step(dt); R.setCam(cam.get(), cam.target()); picture(dt);
  }
  function picture(dt) { R.frame(dt); if (ui.diag && !SCALE) diagnostics(); hud(); }
  let hudN = 0;
  function hud() { if (SCALE) { $('status').textContent = 'Maßstabs-Referenz'; return; } if (!manual && hudN++ % 12) return; const list = ui.b === 'all' ? objs : objs.filter(o => o.ei.type === ui.b);
    $('status').textContent = list.map(o => { const s = EFEI.state(o, null), q = EFEI.status(o); const WAIT = { paused: 'Pause (steht)', finishing: MODES[ui.m] + ' – Arbeitsgang läuft zu Ende', idle: 'Leerlauf (steht)', waiting_input: 'Wartet auf Material', waiting_output: 'Lager voll – wartet', waiting_supported: 'Lager voll – Material liegt sicher, wartet' }; return NAMES[o.ei.type] + ': ' + (q === 'running' ? s.phase : WAIT[q]); }).join('  ·  ') + '  ·  Zoom ' + Math.round(cam.z * 100) + ' %';
    if (ui.diag) { const st = EFEI.stats(); $('numbers').textContent = 'Zeichnen Median ' + pct(R.stats.drawMs, 0.5).toFixed(1) + ' ms, p95 ' + pct(R.stats.drawMs, 0.95).toFixed(1) + ' ms · ' + cv.width + '×' + cv.height + ' px · gehaltene Bildteile ' + st.keptPictures + ' (' + (st.keptBytes / 1048576).toFixed(1) + ' MB)'; } else $('numbers').textContent = ''; }
  const pct = (a, p) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };

  // diagnostic drawing, never part of the game picture: footprints, solid volumes, movement envelopes, ports, access
  function diagnostics() {
    const g = cv.getContext('2d'), P = p => R.P(p), k = Math.max(0.8, cv.width / 900);
    const path = (pts, close) => { g.beginPath(); pts.forEach((p, i) => { const q = P(p); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); if (close) g.closePath(); g.stroke(); };
    const label = (p, text, color) => { const q = P(p); g.font = '600 ' + Math.round(10 * k) + 'px system-ui'; const w = g.measureText(text).width; g.fillStyle = 'rgba(14,18,24,.82)'; g.fillRect(q[0] - w / 2 - 3, q[1] - 7 * k, w + 6, 13 * k); g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, q[0], q[1]); };
    g.save(); g.lineJoin = 'round';
    for (const o of objs) { if (ui.b !== 'all' && o.ei.type !== ui.b) continue; const sp = SPEC.BUILDINGS[o.ei.type], at = (a, b, z) => [o.x + a, o.y + b, z || 0], f = sp.footprint;
      g.setLineDash([]); g.strokeStyle = '#ffe066'; g.lineWidth = 2 * k; path([at(0, 0), at(f.w, 0), at(f.w, f.d), at(0, f.d)], true);
      const wire = (bx, color, dash) => { g.strokeStyle = color; g.setLineDash(dash); g.lineWidth = 1.2 * k; const c = z => [at(bx.a0, bx.b0, z), at(bx.a1, bx.b0, z), at(bx.a1, bx.b1, z), at(bx.a0, bx.b1, z)]; path(c(0), true); path(c(bx.h), true); c(0).forEach((p, i) => path([p, c(bx.h)[i]])); };
      for (const n in sp.solids) wire(sp.solids[n], '#ff6b6b', []);
      for (const n in sp.envelopes) wire(sp.envelopes[n], '#66d9ff', [5 * k, 4 * k]);
      g.setLineDash([2 * k, 3 * k]); g.strokeStyle = '#b2f2bb'; path([at(sp.access.lane.b === undefined ? 0 : 0, sp.access.lane.b), at(f.w, sp.access.lane.b)]); g.setLineDash([]);
      const port = { materialIn: 'Eingang', materialOut: 'Ausgang', storage: 'Lager', inputStore: 'Stammlager', loading: 'Verladen', waste: 'Abraum' };
      let i = 0; for (const n in sp.ports) { if (n === 'loading') continue; const p = sp.ports[n].at, q = P(at(p[0], p[1])); g.fillStyle = '#b2f2bb'; g.beginPath(); g.arc(q[0], q[1], 4 * k, 0, 7); g.fill(); label(at(p[0], p[1], 0.12 + (i++ % 2) * 0.22), port[n] || n, '#d3f9d8'); }
      for (const e of sp.entrances) label(at(e.at[0], e.at[1], 0.1), 'Zugang', '#ffd8a8');
      label(at(f.w / 2, f.d / 2, sp.height + 0.45), sp.de + ' · ' + f.w + '×' + f.d + ' Felder', '#ffffff'); }
    g.restore();
  }

  // ---- controls
  function group(host, options, get, set) { const box = document.createElement('span'); box.className = 'grp'; for (const [label, value] of options) { const b = document.createElement('button'); b.textContent = label; b.dataset.v = value; b.onclick = () => { set(value); mark(); }; box.appendChild(b); } $(host).appendChild(box); groups.push([box, get]); }
  const groups = []; function mark() { for (const [box, get] of groups) for (const b of box.children) b.classList.toggle('on', b.dataset.v === String(get())); }
  function apply(p) {
    let again = false, view = false;
    for (const key in p) { if (ui[key] === p[key]) continue; const v = p[key];
      if (key === 'r') { ui.r = v; for (const o of objs) o.ei.region = v; again = true; }
      else if (key === 's') { ui.s = +v; for (const o of objs) EFEI.setStage(o, +v); }
      else if (key === 't' || key === 'w') { ui[key] = v; weather(); R.land.invalidate(); }
      else if (key === 'b') { ui.b = v; view = true; }
      else if (key === 'rm') { ui.rm = v === true || v === 'true' || v === '1'; R.ui.reduceMotion = ui.rm; R.land.invalidate(); }
      else ui[key] = v; }
    if (again) setup(); if (view || again) frameView(); mark(); if (manual) { supply(0); picture(0); }
  }
  group('gBuild', Object.entries(NAMES).map(([v, l]) => [l, v]), () => ui.b, v => apply({ b: v }));
  group('gStage', [['Stufe 1', 1], ['Stufe 2', 2], ['Stufe 3', 3]], () => ui.s, v => apply({ s: v }));
  group('gMode', Object.entries(MODES).map(([v, l]) => [l, v]), () => ui.m, v => apply({ m: v }));
  group('gSpeed', [['1×', 1], ['3×', 3]], () => ui.speed, v => apply({ speed: v }));
  group('gTime', [['Tag', 'tag'], ['Abend', 'abend'], ['Nacht', 'nacht']], () => ui.t, v => apply({ t: v }));
  group('gWeather', [['Klar', 'klar'], ['Regen', 'regen'], ['Schnee', 'schnee']], () => ui.w, v => apply({ w: v }));
  group('gRegion', [['Alpin', 'alpine'], ['Tiefland', 'lowland'], ['Trocken', 'arid']], () => ui.r, v => apply({ r: v }));
  group('gRoof', [['Dach: Auto', 'auto'], ['offen', 'auf'], ['zu', 'zu']], () => ui.roof, v => apply({ roof: v }));
  group('gCalm', [['Bewegung: voll', false], ['reduziert', true]], () => ui.rm, v => apply({ rm: v }));
  group('gDiag', [['Diagnose aus', false], ['Grundflächen & Anschlüsse', true]], () => ui.diag, v => { ui.diag = v; });
  $('zPlus').onclick = () => cam.zoomBy(1.3); $('zMinus').onclick = () => cam.zoomBy(1 / 1.3); $('zHome').onclick = () => cam.reset();
  $('toggle').onclick = () => { document.body.classList.toggle('closed'); requestAnimationFrame(frameView); };
  const xy = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  cv.addEventListener('pointerdown', e => { const p = xy(e); if (cam.down(e.pointerId, p[0], p[1], performance.now())) try { cv.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); });
  cv.addEventListener('pointermove', e => { const p = xy(e); if (cam.move(e.pointerId, p[0], p[1], performance.now())) e.preventDefault(); });
  cv.addEventListener('pointerup', e => { const p = xy(e); cam.up(e.pointerId, p[0], p[1], performance.now()); });
  cv.addEventListener('pointercancel', e => cam.cancel(e.pointerId, performance.now()));
  cv.addEventListener('wheel', e => { e.preventDefault(); const p = xy(e), c = cam.get(), z = Math.min(3, Math.max(1, c.z * Math.exp(-e.deltaY * 0.0015))), b = cam.toBase(p[0], p[1]); cam.anim = null; cam.animateTo({ z, tx: p[0] - b[0] * z, ty: p[1] - b[1] * z }, 0); }, { passive: false });
  let resizing = 0; addEventListener('resize', () => { clearTimeout(resizing); resizing = setTimeout(() => { frameView(); if (manual) picture(0); }, 120); });
  function tick(now) { requestAnimationFrame(tick); if (document.hidden || manual) { last = 0; return; } const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60; last = now; advance(dt); }

  if (narrow() || hash.ui === '0') document.body.classList.add('closed');
  setup(); frameView(); mark();
  if (hash.z) { cam.place([cv.width / 2, cv.height / 2], +hash.z); }
  // test equipment: fixed steps instead of the display clock
  window.EFEIPreview = { ui, objs, apply, frameView, get R() { return R; }, get cam() { return cam; }, get env() { return env; }, get site() { return site; }, setup,
    step(dt, n) { for (let i = 0; i < (n || 1); i++) advance(dt); }, draw() { supply(0); picture(0); },
    setWork(w) { for (const o of objs) o.ei.work = typeof w === 'object' ? (w[o.ei.type] === undefined ? o.ei.work : w[o.ei.type]) : w; supply(0); picture(0); },
    zoom(z, at) { const o = at && objs.find(q => q.ei.type === at.type); cam.anim = null; if (o) { const p = R.P([o.x + at.a, o.y + at.b, at.z || 0]), c = cam.get(), b = cam.toBase(p[0], p[1]); cam.animateTo({ z, tx: cv.width / 2 - b[0] * z, ty: cv.height / 2 - b[1] * z }, 0); void c; } else cam.place([cv.width / 2, cv.height / 2], z); cam.step(0); R.setCam(cam.get(), null); supply(0); picture(0); } };
  if (manual) { advance(1 / 60); advance(1 / 60); } else requestAnimationFrame(tick);
})();
