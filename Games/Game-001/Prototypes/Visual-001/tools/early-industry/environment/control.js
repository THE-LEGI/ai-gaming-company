// Demonstration controller: supplies the state (time, activity) and the camera. The game's simulation is only looked at.
(function begin() {
  'use strict';
  if (!window.EFWorldPage) return void setTimeout(begin, 30);
  const P = window.EFWorldPage, S = window.ENVScene, cv = document.getElementById('cv'), R = () => P.R;
  // views: centre [x, y] on the ground and the distance relative to the game's start view
  const VIEWS = { all: [15.5, 19, 1.3], wells: [12.2, 15.6, 1.95], stages: [16.5, 19.3, 1.7], water: [10.2, 23.4, 2.8], harvest: [15.2, 23.4, 2.8], works: [22, 23.4, 2.3] };
  const ref = Object.assign({}, R().base); let view = VIEWS[S.hash.view] ? S.hash.view : 'all', time = 0, last = 0;
  P.cam.enabled = false; P.cam.target = () => null; P.cam.step = () => false;
  P.cam.get = () => { const v = VIEWS[view], b = R().base, z = v[2] * ref.sc / b.sc, px = (v[0] - v[1]) * 60 * b.sc + b.ox, py = (v[0] + v[1]) * 30 * b.sc + b.oy; return { z, tx: cv.width / 2 - px * z, ty: cv.height / 2 - py * z }; };
  const supply = () => { for (const o of S.objs) o.env.t = time; };
  function still() { supply(); R().setCam(P.cam.get(), null); P.frame(0); R().ensureGround(true); R().draw(0); }
  function set(p) { if (p.view) view = p.view; if (p.time !== undefined) time = p.time;
    if (p.t) { P.env.setClock(p.t === 'night' ? 23.5 : 11); P.env.step(0, P.S.t); R().land.invalidate(); for (let i = 0; i < 15; i++) P.frame(0); } still(); }
  // the night accepted with 10F.1 (visual-study): cooler, a little more sky light
  window.ENVNight = (k, env) => { const n = env.dark; if (n <= 0) return; k.amb += 0.2 * n; k.ambC = [k.ambC[0] * (1 + 0.04 * n), k.ambC[1] * (1 + 0.2 * n), k.ambC[2] * (1 + 0.3 * n)]; };
  const bar = document.createElement('div'); bar.id = 'envbar'; bar.style.cssText = 'position:fixed;left:6px;top:calc(56px + env(safe-area-inset-top));z-index:20;display:flex;flex-wrap:wrap;gap:4px;max-width:95vw';
  for (const [label, p] of [['Alles', { view: 'all' }], ['Brunnen', { view: 'wells' }], ['Baumstufen', { view: 'stages' }], ['Bewässerung', { view: 'water' }], ['Ernte', { view: 'harvest' }], ['Erdbau', { view: 'works' }], ['Tag', { t: 'day' }], ['Nacht', { t: 'night' }]]) { const b = document.createElement('button'); b.textContent = label; b.style.minHeight = '40px'; b.onclick = () => set(p); bar.appendChild(b); }
  document.body.appendChild(bar);
  set({ t: S.hash.t === 'night' ? 'night' : 'day' });
  window.ENVPage = { set, still, frame(dt) { time += dt; supply(); R().setCam(P.cam.get(), null); P.frame(dt); }, views: Object.keys(VIEWS) };
  requestAnimationFrame(function tick(now) { requestAnimationFrame(tick); if (window.ENVHeld || document.hidden) { last = 0; return; } window.ENVPage.frame(last ? Math.min(0.1, (now - last) / 1000) : 1 / 60); last = now; });
})();
