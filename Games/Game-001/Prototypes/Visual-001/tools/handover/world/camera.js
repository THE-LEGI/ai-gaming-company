// Camera and inspection controller: zoom 100-300 % and panning on top of the fixed 2:1 view, driven by pointers, buttons or code.
// Pure logic without DOM, so it runs in tests as it runs in the page. Units are canvas pixels; the camera maps a point b of the
// 100 % picture to the screen point b * z + t.
'use strict';
(function (root) {
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = q => q < 0.5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2, sm = q => { q = clamp(q, 0, 1); return q * q * (3 - 2 * q); };
  // open0/open1 apply to the backlash-filtered zoom: zooming in, the fade runs from 150 % to 175 %; zooming out, from 171 % to 146 %
  const T = { open0: 1.48, open1: 1.73, backlash: 0.02, cutUp: 1.65, cutDown: 1.55, tapMs: 300, doubleMs: 330, doublePx: 36, slopPx: 6, overZoom: 0.15 };
  function create(o) {
    o = Object.assign({ w: 100, h: 100, min: 1, max: 3, reduceMotion: false, px: 1 }, o || {});       // px: canvas pixels per CSS pixel
    const C = { z: 1, tx: 0, ty: 0, w: o.w, h: o.h, min: o.min, max: o.max, reduceMotion: o.reduceMotion, px: o.px, anim: null, ret: null, focused: null, blockUntil: 0, gesture: null, onTap: null, onDoubleTap: null, T,
      moves: 0, focal: null, zEff: 1, reveal: 0, mode: 'exterior', enabled: true };
    const fingers = new Map(); let single = null, lastTap = null, origin = null;
    const limit = (c, soft) => { const z = clamp(c.z, C.min, C.max + (soft ? T.overZoom : 0)); return { z, tx: clamp(c.tx, C.w * (1 - z), 0), ty: clamp(c.ty, C.h * (1 - z), 0) }; };
    const set = c => { if (c.z !== C.z || c.tx !== C.tx || c.ty !== C.ty) C.moves++; C.z = c.z; C.tx = c.tx; C.ty = c.ty; };
    C.get = () => ({ z: C.z, tx: C.tx, ty: C.ty });
    C.target = () => C.anim ? C.anim.to : null;
    C.toBase = (x, y) => [(x - C.tx) / C.z, (y - C.ty) / C.z];       // screen point -> point of the 100 % picture
    // the camera that shows base point b at screen point s with zoom z
    const about = (b, s, z, soft) => limit({ z, tx: s[0] - b[0] * z, ty: s[1] - b[1] * z }, soft);
    C.animateTo = (c, dur) => { c = limit(c); if (C.reduceMotion || !dur) { C.anim = null; set(c); return; } C.anim = { from: C.get(), to: c, t: 0, dur }; };
    C.zoomBy = (f, x, y) => { const s = [x === undefined ? C.w / 2 : x, y === undefined ? C.h / 2 : y], from = C.anim ? C.anim.to : C.get(), b = [(s[0] - from.tx) / from.z, (s[1] - from.ty) / from.z]; C.animateTo(about(b, s, clamp(from.z * f, C.min, C.max)), 0.2); if (clamp(from.z * f, C.min, C.max) <= C.min + 1e-6) { C.ret = null; C.focused = null; } };
    C.reset = () => { C.ret = null; C.focused = null; C.animateTo({ z: C.min, tx: 0, ty: 0 }, 0.35); };
    // focus: bring base point b to the middle of the screen at zoom z; the camera from before is kept for the way back
    C.focus = (id, b, z) => { if (!C.ret) C.ret = C.anim ? C.anim.from : C.get(); C.focused = id; C.animateTo(about(b, [C.w / 2, C.h / 2], z), 0.4); };
    C.back = () => { const r = C.ret || { z: C.min, tx: 0, ty: 0 }; C.ret = null; C.focused = null; C.animateTo(r, 0.4); };
    C.place = (b, z) => { C.anim = null; set(about(b, [C.w / 2, C.h / 2], clamp(z, C.min, C.max))); };       // put base point b in the middle at once
    C.resize = (w, h, px) => { const b = C.toBase(C.w / 2, C.h / 2), kx = w / C.w, ky = h / C.h; fingers.clear(); C.gesture = null; single = null; C.anim = null; if (C.ret) C.ret = { z: C.ret.z, tx: C.ret.tx * kx, ty: C.ret.ty * ky }; C.w = w; C.h = h; if (px) C.px = px; set(about([b[0] * kx, b[1] * ky], [w / 2, h / 2], clamp(C.z, C.min, C.max))); };
    const mid = () => { const v = [...fingers.values()], a = v[0], b = v[1] || a; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(8 * C.px, Math.hypot(a.x - b.x, a.y - b.y)) }; };
    const rebase = () => { const m = mid(); origin = { m, b: C.toBase(m.x, m.y), z: C.z }; C.focal = fingers.size === 2 ? [m.x, m.y] : null; };       // focal: the point between two fingers, null otherwise
    // ---- pointers. At most two fingers count; any further finger is ignored and does not disturb the two.
    C.down = (id, x, y, t) => { if (!C.enabled || fingers.size >= 2) return false; C.anim = null; fingers.set(id, { x, y }); rebase(); single = fingers.size === 1 ? { x, y, t, id } : null; if (fingers.size === 2) lastTap = null; C.gesture = fingers.size === 2 ? 'pinch' : 'touch'; return true; };
    C.move = (id, x, y) => { const f = fingers.get(id); if (!f) return false;
      if (single && Math.hypot(x - single.x, y - single.y) < T.slopPx * C.px) return true; if (single) { single = null; f.x = x; f.y = y; rebase(); if (fingers.size === 1) C.gesture = 'pan'; return true; }       // the slop is not jumped: movement starts from here
      f.x = x; f.y = y; const m = mid(); if (fingers.size === 2) C.focal = [m.x, m.y];
      if (fingers.size === 2) { let z = origin.z * m.d / origin.m.d; if (z > C.max) z = C.max + (1 - Math.exp(-(z - C.max) / 0.6)) * T.overZoom; const c = about(origin.b, [m.x, m.y], Math.max(C.min, z), true); set(c); C.gesture = 'pinch'; if (z <= C.min) rebase(); C.blockUntil = Infinity; }
      else if (C.z > C.min + 1e-6) { const c = about(origin.b, [m.x, m.y], C.z, true); const hitX = c.tx !== m.x - origin.b[0] * C.z, hitY = c.ty !== m.y - origin.b[1] * C.z; set(c); if (hitX || hitY) rebase(); C.gesture = 'pan'; C.blockUntil = Infinity; }       // at the edge the picture stops and follows again at once when the finger turns back
      if (C.z <= C.min + 1e-6 && fingers.size === 2) { C.ret = null; C.focused = null; }
      return true; };
    const finish = t => { C.gesture = null; C.focal = null; if (C.blockUntil === Infinity) C.blockUntil = t + 400; if (C.z > C.max) C.animateTo({ z: C.max, tx: C.tx, ty: C.ty }, 0.18) || 0; if (C.z > C.max && !C.anim) { const b = C.toBase(C.w / 2, C.h / 2); set(about(b, [C.w / 2, C.h / 2], C.max)); } };
    C.up = (id, x, y, t) => { if (!fingers.has(id)) return false; fingers.delete(id);
      if (fingers.size) { rebase(); C.gesture = 'pan'; single = null; return true; }       // one finger left after a pinch: go on panning from where it is, without a jump
      const s = single; single = null;
      if (s && s.id === id && t - s.t < T.tapMs) { if (lastTap && t - lastTap.t < T.doubleMs && Math.hypot(s.x - lastTap.x, s.y - lastTap.y) < T.doublePx * C.px) { lastTap = null; C.blockUntil = t + 400; C.gesture = null; if (C.onDoubleTap) C.onDoubleTap(s.x, s.y); return true; } lastTap = { x: s.x, y: s.y, t }; C.gesture = null; if (C.onTap) C.onTap(s.x, s.y); return true; }
      lastTap = null; finish(t); return true; };
    C.cancel = (id, t) => { if (!fingers.has(id)) return false; fingers.delete(id); single = null; lastTap = null; if (fingers.size) rebase(); else finish(t === undefined ? 0 : t); return true; };
    C.cancelAll = t => { fingers.clear(); single = null; lastTap = null; finish(t === undefined ? 0 : t); };
    C.fingers = () => fingers.size;
    // ---- time: animations, and the roof/wall transition value from the zoom with hysteresis
    C.step = dt => { if (C.anim) { const a = C.anim; a.t += dt; const q = ease(clamp(a.t / a.dur, 0, 1)), L = (u, v) => u + (v - u) * q; set({ z: L(a.from.z, a.to.z), tx: L(a.from.tx, a.to.tx), ty: L(a.from.ty, a.to.ty) }); if (a.t >= a.dur) { set(a.to); C.anim = null; } }
      // backlash filter: the value that drives the transition follows the zoom only after it has moved by more than the play, so finger tremor at a threshold cannot flicker
      if (C.z > C.zEff + T.backlash) C.zEff = C.z - T.backlash; else if (C.z < C.zEff - T.backlash) C.zEff = C.z + T.backlash; if (C.z <= C.min + 1e-6) C.zEff = C.min;
      if (C.reduceMotion) { if (C.reveal < 1 && C.z >= T.cutUp) C.reveal = 1; else if (C.reveal > 0 && C.z <= T.cutDown) C.reveal = 0; }       // reduced motion: one cut with a wide dead band instead of a fade
      else C.reveal = sm((C.zEff - T.open0) / (T.open1 - T.open0));
      C.mode = C.reveal <= 0 ? 'exterior' : C.reveal >= 1 ? 'interior' : 'transition'; return C; };
    return C;
  }
  const api = { create, T };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFCamera = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
