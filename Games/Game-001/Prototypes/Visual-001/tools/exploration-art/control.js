// Demonstration controller: supplies the state (what is explored, time, night) and the camera. Invented example data; the game's
// simulation is only looked at.
(function begin() {
  'use strict';
  if (!window.EFWorldPage) return void setTimeout(begin, 30);
  const P = window.EFWorldPage, S = window.FOGScene, cv = document.getElementById('cv'), R = () => P.R;
  const over = document.createElement('canvas'); over.id = 'fog'; cv.after(over); const ctx = over.getContext('2d');
  const explored = () => [{ x: 14, y: -12, r: 10 }, { x: 10, y: 3, r: 12 }, { x: 24, y: 5, r: 8 }];
  const NEW = { x: 0, y: 20, r: 9 };
  const data = { areas: explored(), style: ['A', 'B', 'C'].includes(S.hash.style) ? S.hash.style : 'C', t: 0, dark: 0, reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    groups: [{ id: 'exp.1', way: [[10, 8], [6, 15], [3, 19], [-1, 23], [1, 31]], progress: 0.38, size: 3 }, { id: 'exp.2', way: [[25, 6], [33, 10], [38, 18]], progress: 0.62, size: 2, returning: true }],
    discoveries: [{ id: 'd.1', x: 22, y: 9, kind: 'resource', fresh: true }, { id: 'd.2', x: 17, y: -15, kind: 'settlement' }, { id: 'd.3', x: 1, y: 22, kind: 'note' }],
    mysteries: [{ id: 'm.1', x: 14, y: 27 }, { id: 'm.2', x: -12, y: 2 }],
    homes: [{ id: 'h.1', x: 19, y: -12, kind: 'news' }, { id: 'h.2', x: 13, y: -12.6, kind: 'return' }, { id: 'h.3', x: 16, y: -12.5, kind: 'wish' }] };
  const fog = EFFog.create({ bounds: { x0: -40, y0: -45, x1: 70, y1: 65 }, seed: 11 });
  const VIEWS = { far: [10, 6, 0.55], mid: [11, 5, 0.95], edge: [6, 13, 1.7], near: [4.5, 16, 3.2], homes: [16, -11, 2.3], secret: [11, 24, 1.8] };
  const ref = Object.assign({}, R().base); let view = VIEWS[S.hash.view] || VIEWS.mid, center = view.slice(0, 2), zoom = view[2], reveal = null, march = !S.hash.hold, last = 0;
  P.cam.enabled = false; P.cam.target = () => null; P.cam.step = () => false;
  P.cam.get = () => { const b = R().base, z = zoom * ref.sc / b.sc, px = (center[0] - center[1]) * 60 * b.sc + b.ox, py = (center[0] + center[1]) * 30 * b.sc + b.oy; return { z, tx: cv.width / 2 - px * z, ty: cv.height / 2 - py * z }; };
  const projection = () => { const b = R().base, c = P.cam.get(); return { sc: b.sc, ox: b.ox, oy: b.oy, z: c.z, tx: c.tx, ty: c.ty, w: cv.width, h: cv.height }; };
  function paint() {
    const r = cv.getBoundingClientRect(); if (over.width !== cv.width || over.height !== cv.height) { over.width = cv.width; over.height = cv.height; }
    Object.assign(over.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', pointerEvents: 'none' });
    const v = projection(), dpr = cv.width / r.width; ctx.clearRect(0, 0, over.width, over.height);
    fog.draw(ctx, v, data); EFExplore.draw(ctx, v, data, (x, y) => fog.knowledge(x, y, data), dpr);
  }
  function frame(dt) {
    data.t += dt;
    if (reveal !== null) { reveal = Math.min(1, reveal + dt / 4); data.areas = explored().concat([Object.assign({ progress: reveal }, NEW)]); }
    if (march && !data.reducedMotion) for (const g of data.groups) g.progress = (g.progress + dt / 45) % 1;
    R().setCam(P.cam.get(), null); P.frame(dt); paint();
  }
  function still() { R().setCam(P.cam.get(), null); P.frame(0); R().ensureGround(true); R().draw(0); paint(); }
  function set(p) {
    if (p.view) { view = VIEWS[p.view]; center = view.slice(0, 2); zoom = view[2]; }
    if (p.style) data.style = p.style; if (p.time !== undefined) data.t = p.time; if (p.calm !== undefined) data.reducedMotion = p.calm;
    if (p.reveal !== undefined) { reveal = p.reveal; data.areas = reveal === null ? explored() : explored().concat([Object.assign({ progress: reveal }, NEW)]); }
    if (p.t) { data.dark = p.t === 'night' ? 1 : 0; P.env.setClock(p.t === 'night' ? 23.5 : 11); P.env.step(0, P.S.t); R().land.invalidate(); for (let i = 0; i < 15; i++) P.frame(0); }
    label(); still();
  }
  const bar = document.createElement('div'); bar.id = 'fogbar'; bar.style.cssText = 'position:fixed;left:6px;top:calc(56px + env(safe-area-inset-top));z-index:20;display:flex;flex-wrap:wrap;gap:4px;max-width:96vw';
  const btn = (text, fn) => { const b = document.createElement('button'); b.textContent = text; b.style.minHeight = '40px'; b.onclick = fn; bar.appendChild(b); return b; };
  const styleBtns = ['A', 'B', 'C'].map(k => btn(k + ': ' + EFFog.STYLES[k].name, () => set({ style: k })));
  btn('Gebiet entdecken', () => { reveal = 0; center = [2, 18]; zoom = 1.5; });
  btn('Zurücksetzen', () => set({ reveal: null, view: 'mid' }));
  for (const [text, v] of [['Weit', 'far'], ['Mittel', 'mid'], ['Nah', 'near'], ['Dorf', 'homes'], ['Geheimnis', 'secret']]) btn(text, () => set({ view: v }));
  btn('Tag / Nacht', () => set({ t: data.dark ? 'day' : 'night' }));
  const calm = btn('', () => set({ calm: !data.reducedMotion }));
  function label() { styleBtns.forEach((b, i) => b.style.outline = 'ABC'[i] === data.style ? '3px solid #ffd27a' : 'none'); calm.textContent = 'Weniger Bewegung: ' + (data.reducedMotion ? 'an' : 'aus'); }
  document.body.appendChild(bar);
  let drag = null; cv.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; });
  addEventListener('pointerup', () => { drag = null; }); addEventListener('pointercancel', () => { drag = null; });
  addEventListener('pointermove', e => { if (!drag) return; const k = cv.width / cv.getBoundingClientRect().width / (R().base.sc * P.cam.get().z), dx = (e.clientX - drag[0]) * k / 60, dy = (e.clientY - drag[1]) * k / 30; drag = [e.clientX, e.clientY]; center = [center[0] - (dx + dy) / 2, center[1] - (dy - dx) / 2]; });
  set({ t: S.hash.t === 'night' ? 'night' : 'day' });
  window.FOGPage = { set, still, frame, data, fog, paint };
  requestAnimationFrame(function tick(now) { requestAnimationFrame(tick); if (window.FOGHeld || document.hidden) { last = 0; return; } frame(last ? Math.min(0.1, (now - last) / 1000) : 1 / 60); last = now; });
})();
