// EFLOD (ALPHA 09B): how much detail does an object get, is it in view, how far is a change. Knows nothing of the canvas, the page or the game; runs in Node as well.
//   const lod = EFLOD.create({ quality, reducedMotion, now })
//   lod.update({ sc, ox, oy }, { w, h, density }, { now })     once per frame: camera (design pixel -> picture), size of the picture
//   lod.evaluate(object, rect, { kind, weight })               -> state { id, px, detail 0..4, tier 0..4, fine, close, presence 0..1, progress, hz }
//   lod.weights(px, kind, density)                             the same weights without memory: for pictures that are kept (same size = same picture)
//   lod.visible(rect, { kind, shadow, extra })  lod.detail(object)  lod.transition(object)  lod.release(object)  lod.stats()  lod.dispose()
//   EFLOD.index(cell)                                          grid over the ground: what lies in a rectangle, in the order it was put in
'use strict';
(function (root) {
  const PR = root.EFLODProfiles || (typeof require !== 'undefined' ? require('./profiles.js') : null), clamp = (v, a, b) => v < a ? a : v > b ? b : v, sm = q => { q = clamp(q, 0, 1); return q * q * (3 - 2 * q); };
  // weight of a feature whose range is [from, to]: even steps of the logarithm of the size, because every doubling on the screen looks equally large
  const band = (px, r) => !r ? 1 : px <= r[0] ? 0 : px >= r[1] ? 1 : sm(Math.log(px / r[0]) / Math.log(r[1] / r[0]));
  const level = (px, t) => { if (px <= t[0] / 2) return 0; for (let i = 0; i < t.length; i++) if (px < t[i]) { const lo = i ? t[i - 1] : t[0] / 2; return i + Math.log(px / lo) / Math.log(t[i] / lo); } return t.length; };       // 0..4, continuous
  // finer glass shows the same thing smaller to the eye, but more sharply: half of the density counts
  const size = (px, density) => px / Math.sqrt(Math.max(1, density || 1));
  function weights(px, kind, density, bias, weight) { const p = PR.PROFILES[kind] || PR.PROFILES.terrain, s = size(px, density) * (weight || p.weight) * (bias || 1); return { fine: band(s, p.fine), close: band(s, p.close), presence: band(s, p.presence) }; }

  function create(o) { o = o || {}; const clock = o.now || (() => (typeof performance !== 'undefined' ? performance.now() : Date.now())), S = new Map(), ids = new WeakMap(), MOST = o.most || 4000, HOLD = 60, PLAY = o.hysteresis == null ? 0.14 : o.hysteresis;
    let cam = { sc: 1, ox: 0, oy: 0 }, view = { w: 1, h: 1, density: 1 }, now = 0, tick = 0, quality = o.quality || 'STANDARD', bias = 1, serial = 0, speed = 0, lastSc = 0, lastAt = 0; const st = { evaluated: 0, visible: 0, skipped: 0, changes: 0, swept: 0 }; let reduced = !!o.reducedMotion;
    const Z = () => PR.QUALITY[quality] || PR.QUALITY.STANDARD, idOf = q => { if (q === null || typeof q !== 'object') return q; if (q.id !== undefined && q.id !== null) return q.id; let i = ids.get(q); if (!i) ids.set(q, i = 'lod#' + ++serial); return i; };
    const api = {
      update(camera, viewport, perf) { const t = perf && perf.now != null ? perf.now : clock(); if (lastSc && t > lastAt) { const v = Math.abs(Math.log(camera.sc / lastSc)) / ((t - lastAt) / 1000); speed += (v - speed) * clamp((t - lastAt) / 80, 0, 1); } lastSc = camera.sc; lastAt = now = t; cam = { sc: camera.sc, ox: camera.ox || 0, oy: camera.oy || 0 }; if (viewport) view = { w: viewport.w, h: viewport.h, density: viewport.density || 1 }; st.evaluated = st.visible = st.skipped = 0;
        if ((++tick & 127) === 0 || S.size > MOST) { const old = S.size > MOST ? 0 : 600; for (const [k, e] of S) if (tick - e.seen > old) { S.delete(k); st.swept++; } } },
      evaluate(object, rect, q) { q = q || {}; st.evaluated++; const id = idOf(object), kind = q.kind || PR.kindOf(object && object.type), p = PR.PROFILES[kind] || PR.PROFILES.terrain, h = q.height || rect[3] - rect[1], px = h * cam.sc, w = q.weight || p.weight, s = size(px, view.density) * w * Z().bias * bias, d = level(s, p.tiers); let e = S.get(id);
        const near = Math.min(4, Math.floor(d));
        if (!e) S.set(id, e = { id, kind, tier: near, from: near, at: -1e9, want: near, since: now, seen: tick });       // seen for the first time: no change to show
        // up at the border, down only a little below it; and never while the picture runs through several borders in a quick pinch: it waits until the size has held for a moment
        const goal = d >= e.tier + 1 ? near : d < e.tier - PLAY ? near : e.tier; if (goal !== e.want) { e.want = goal; e.since = now; } if (e.want !== e.tier && (now - e.since >= HOLD || speed < 0.6)) { e.from = e.tier; e.tier = e.want; e.at = now; st.changes++; }
        e.seen = tick; e.px = px; e.detail = d; e.fine = band(s, p.fine); e.close = band(s, p.close); e.presence = band(s, p.presence); e.progress = api.transition(id); e.hz = !p.hz ? 0 : Math.round(p.hz[0] + (p.hz[1] - p.hz[0]) * clamp(d / 2, 0, 1)); return e; },
      weights: (px, kind, density, weight) => weights(px, kind, density, Z().bias * bias, weight),
      visible(r, q) { q = q || {}; const p = PR.PROFILES[q.kind] || null, m = p ? p.margin : null, side = (q.extra || 0) + (m ? m.sway + m.motion : 0), up = side + (m ? m.smoke : 0), sh = m && q.shadow !== false ? m.shadow : 0, s = cam.sc, ok = cam.ox + (r[2] + side + sh) * s > 0 && cam.ox + (r[0] - side - sh) * s < view.w && cam.oy + (r[3] + side + sh * 0.5) * s > 0 && cam.oy + (r[1] - up - sh * 0.5) * s < view.h; ok ? st.visible++ : st.skipped++; return ok; },
      detail: q => { const e = S.get(idOf(q)); return e ? e.detail : null; }, tier: q => { const e = S.get(idOf(q)); return e ? e.tier : null; },
      transition(q) { const e = S.get(idOf(q)); if (!e) return 1; const ms = reduced ? 0 : Z().fade; return ms <= 0 ? 1 : clamp((now - e.at) / ms, 0, 1); },
      // time for a decorative movement that is renewed only hz times a second. It is cut from the running time, so nothing is ever reset or falls behind by more than one step.
      clock: (t, hz) => !hz || hz >= 60 ? t : Math.floor(t * hz) / hz,
      release: q => S.delete(idOf(q)), stats: () => Object.assign({ kept: S.size, quality, bias, speed: +speed.toFixed(3) }, st), dispose() { S.clear(); }, idOf,
      get quality() { return quality; }, set quality(v) { if (PR.QUALITY[v]) quality = v; }, get bias() { return bias; }, set bias(v) { bias = clamp(v, 0.3, 2); }, get reducedMotion() { return reduced; }, set reducedMotion(v) { reduced = !!v; }, get speed() { return speed; }, get profile() { return Z(); }
    }; return api; }

  function index(cell) { cell = cell || 512; const M = new Map(), all = [], key = (x, y) => x * 65536 + y, each = (r, f) => { for (let y = Math.floor(r[1] / cell); y <= Math.floor(r[3] / cell); y++) for (let x = Math.floor(r[0] / cell); x <= Math.floor(r[2] / cell); x++) f(key(x + 2048, y + 2048)); }; let mark = 0;
    return { add(item, r) { const e = { i: all.length, item, r, m: 0 }; all.push(e); each(r, k => { let l = M.get(k); if (!l) M.set(k, l = []); l.push(e); }); }, query(r) { const out = []; mark++; each(r, k => { const l = M.get(k); if (l) for (const e of l) if (e.m !== mark) { e.m = mark; if (e.r[0] < r[2] && e.r[2] > r[0] && e.r[1] < r[3] && e.r[3] > r[1]) out.push(e); } }); return out.sort((a, b) => a.i - b.i).map(e => e.item); }, get size() { return all.length; } }; }
  const out = { create, index, weights, band, size }; if (typeof module !== 'undefined' && module.exports) module.exports = out; else root.EFLOD = out;
})(typeof globalThis !== 'undefined' ? globalThis : this);
