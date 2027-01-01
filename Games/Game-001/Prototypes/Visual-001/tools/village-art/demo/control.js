// Demonstration controller (German): camera, day and night, region, occupancy, activity, notifications, reduced motion.
(function begin() {
  'use strict';
  if (!window.EFWorldPage) return void setTimeout(begin, 30);
  const P = window.EFWorldPage, S = window.VillageScene, cv = document.getElementById('cv'), R = () => P.R;
  const NAMES = { timber_house: 'Holzhaus', house: 'Wohnhaus', brick_house: 'Backsteinhaus', apartment: 'Mietshaus', farm: 'Bauernhof', bakery: 'Bäckerei', watermill: 'Wassermühle', fishing_hut: 'Fischerhütte', garden: 'Garten', grain_field: 'Getreidefeld', windmill: 'Windmühle', warehouse: 'Lagerhaus', granary: 'Kornspeicher', station: 'Bahnhof', tower: 'Aussichtsturm' };
  const calmDefault = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ref = Object.assign({}, R().base); let view = S.views[S.hash.view] || S.views.village || S.views.gallery, center = view.slice(0, 2), zoom = view[2], time = 0, last = 0, calm = calmDefault, active = true, occupied = 1;
  P.cam.enabled = false; P.cam.target = () => null; P.cam.step = () => false;
  // the camera never looks past the painted land (design pixels: x = (x - y) * 60, y = (x + y) * 30)
  const held = () => { const L = S.site.land.RECT, least = Math.max(cv.width / (L.x1 - L.x0), cv.height / (L.y1 - L.y0)) / ref.sc, s = ref.sc * Math.max(zoom, least), w = cv.width / 2 / s, h = cv.height / 2 / s, lim = (v, a, b) => Math.min(b, Math.max(a, v));
    const X = lim((center[0] - center[1]) * 60, L.x0 + w, L.x1 - w), Y = lim((center[0] + center[1]) * 30, L.y0 + h, L.y1 - h); return { s, X, Y }; };
  P.cam.get = () => { const b = R().base, c = held(), z = c.s / b.sc, px = c.X * b.sc + b.ox, py = c.Y * b.sc + b.oy; return { z, tx: cv.width / 2 - px * z, ty: cv.height / 2 - py * z }; };
  const supply = () => { for (const o of S.objs) { o.env.t = time; o.env.reducedMotion = calm; } };
  function still() { supply(); R().setCam(P.cam.get(), null); P.frame(0); R().ensureGround(true); R().draw(0); }
  // the single buildings stand in their own layout; changing layout or region loads the page anew
  const go = next => { location.hash = Object.entries(Object.assign({}, S.hash, next)).map(p => p.join('=')).join('&'); location.reload(); };
  function set(p) {
    if (p.view) { view = S.views[p.view] || view; center = view.slice(0, 2); zoom = p.zoom || view[2]; }
    if (p.time !== undefined) time = p.time;
    if (p.calm !== undefined) calm = p.calm;
    if (p.active !== undefined) { active = p.active; for (const o of S.objs) o.env.active = active; }
    if (p.occupied !== undefined) { occupied = p.occupied; for (const o of S.objs) o.env.occupied = occupied; }
    if (p.t) { P.env.setClock(p.t === 'night' ? 23 : 11); P.env.step(0, P.S.t); R().land.invalidate(); for (let i = 0; i < 12; i++) P.frame(0); }
    label(); still();
  }
  const bar = document.createElement('div'); bar.id = 'vbar'; bar.style.cssText = 'position:fixed;left:6px;top:calc(56px + env(safe-area-inset-top));z-index:20;display:flex;flex-wrap:wrap;gap:4px;max-width:96vw';
  const btn = (text, fn) => { const b = document.createElement('button'); b.textContent = text; b.style.minHeight = '40px'; b.onclick = fn; bar.appendChild(b); return b; };
  const pickers = document.createElement('select'); pickers.style.minHeight = '40px'; pickers.appendChild(new Option('Gebäude ansehen …', ''));
  for (const type of window.VillageGallery) if (EFVillage.TYPES[type]) pickers.appendChild(new Option(NAMES[type], type)); pickers.onchange = () => { if (!pickers.value) return; const wet = window.VillageWet[pickers.value], v = wet || 'g_' + pickers.value; if (wet && S.views[v]) set({ view: v }); else go({ layout: 'single', view: v }); }; bar.appendChild(pickers);
  for (const [text, v] of [['Dorf', 'village'], ['Straße', 'street'], ['Speicher', 'depot'], ['Felder', 'farm'], ['Mühle', 'mill'], ['Bahnhof', 'station'], ['Ufer', 'shore'], ['Alle', 'gallery'], ['Weit', 'far']]) btn(text, () => { if (S.views[v]) set({ view: v }); else go({ layout: v === 'gallery' ? 'gallery' : 'world', view: v }); });
  btn('+', () => { zoom *= 1.35; still(); }); btn('−', () => { zoom /= 1.35; still(); });
  btn('Tag / Nacht', () => { night = !night; set({ t: night ? 'night' : 'day' }); });
  const region = document.createElement('select'); region.style.minHeight = '40px'; for (const [k, n] of [['alpine', 'Bergland'], ['lowland', 'Tiefland'], ['arid', 'Trockenland']]) region.appendChild(new Option(n, k, false, k === S.biome)); region.onchange = () => go({ biome: region.value }); bar.appendChild(region);
  const occ = btn('', () => set({ occupied: occupied === 1 ? 0.4 : occupied === 0.4 ? 0 : 1 })), act = btn('', () => set({ active: !active })), mot = btn('', () => set({ calm: !calm }));
  function label() { occ.textContent = 'Bewohnt: ' + (occupied === 1 ? 'voll' : occupied ? 'teils' : 'leer'); act.textContent = 'Arbeit: ' + (active ? 'läuft' : 'ruht'); mot.textContent = 'Weniger Bewegung: ' + (calm ? 'an' : 'aus'); }
  document.body.appendChild(bar);
  let night = S.hash.t === 'night', drag = null; cv.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; }); addEventListener('pointerup', () => { drag = null; }); addEventListener('pointercancel', () => { drag = null; });
  addEventListener('pointermove', e => { if (!drag) return; const k = cv.width / cv.getBoundingClientRect().width / (R().base.sc * P.cam.get().z), dx = (e.clientX - drag[0]) * k / 60, dy = (e.clientY - drag[1]) * k / 30; drag = [e.clientX, e.clientY]; center = [center[0] - (dx + dy) / 2, center[1] - (dy - dx) / 2]; });
  set({ t: night ? 'night' : 'day' });
  window.VillagePage = { set, still, views: Object.keys(S.views), frame(dt) { time += dt; supply(); R().setCam(P.cam.get(), null); P.frame(dt); } };
  requestAnimationFrame(function tick(now) { requestAnimationFrame(tick); if (window.VillageHeld || document.hidden) { last = 0; return; } window.VillagePage.frame(last ? Math.min(0.1, (now - last) / 1000) : 1 / 60); last = now; });
})();
