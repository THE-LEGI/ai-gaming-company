// World view, the mine of levels 40 to 59 (stage index 2): drawn from the runtime pack of the rebuilt 3D model
// (handover/3d/mine_s3/runtime). This is the Canvas 2D port of the reference compositor tools/blender/compose_check.py (class
// Compositor): the manifest's `recipe` is drawn strictly in order; sprites slide, tilting parts use their frame sets with the
// residual affine turn, turning parts are face-on textures placed by one transform, occluder layers ("front") are drawn where the
// recipe says. Ropes, rope turns on the drum, hoses, sight-glass teeth, ore and the belt are drawn here from the helpers of the
// simulation at the recipe's `call` steps. Nothing in this file has a clock: every value comes from S.mine and the S.* helpers.
//
// Registration: a point (x, y) of the 1024 canvas of the model (1x pixels) lies at  q + ((x, y) - anchor_px) * sc  with
// q = P(plot corner of the mine) and sc the world scale, so camera, zoom and shake are the ones of the rest of the scene.
'use strict';
(function (root) {
  const ZPX = 60 * Math.sqrt(1.5), TAU = Math.PI * 2, VIEW = [0.612, 0.612, 0.5];
  const mk = (w, h) => typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ENGINE = { coupling: 1, shoe_n: 1, shoe_p: 1, rope1a: 1, rope2a: 1, drum: 1, brake_disc: 1 };       // occluder layers in front of the winding engine: ghosted in the inspection view
  const BLEED = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];

  // ---------------------------------------------------------------- one-time preparation of the pack (shared by every renderer of the page)
  function prepare(pack) {
    if (pack.prep) return pack.prep;
    const man = pack.man, img = pack.img, SC = man.scale, prep = { canvases: [], bytes: 0 };
    const keep = (c, name) => { prep.canvases.push({ name, w: c.width, h: c.height }); prep.bytes += c.width * c.height * 4; return c; };
    // 1 occluder atlas: the pack carries faint outlines (alpha 8 to 64 of 255, one pixel wide) along the outline of every swept volume, also
    //   where no structure is; they would draw thin ghost lines over the moving parts and the ground. A pixel is kept only when a solid pixel
    //   (alpha >= 200) lies within two pixels of it, so the soft edges of real structure stay as they are. Done once.
    { const f = man.files.fronts.size, W = f[0], Hh = f[1], c = keep(mk(W, Hh), 'fronts (cleaned)'), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img.fronts, 0, 0); const d = x.getImageData(0, 0, W, Hh), a = d.data, N = W * Hh, so = new Uint8Array(N), hz = new Uint8Array(N); let n = 0;
      for (let i = 0; i < N; i++) so[i] = a[i * 4 + 3] >= 200 ? 1 : 0;
      for (let y = 0; y < Hh; y++) { const o = y * W; for (let xx = 0; xx < W; xx++) hz[o + xx] = so[o + xx] | (xx > 0 && so[o + xx - 1]) | (xx > 1 && so[o + xx - 2]) | (xx < W - 1 && so[o + xx + 1]) | (xx < W - 2 && so[o + xx + 2]); }
      for (let y = 0; y < Hh; y++) for (let xx = 0; xx < W; xx++) { const i = y * W + xx; if (!a[i * 4 + 3]) continue; if (!(hz[i] | (y > 0 && hz[i - W]) | (y > 1 && hz[i - 2 * W]) | (y < Hh - 1 && hz[i + W]) | (y < Hh - 2 && hz[i + 2 * W]))) { a[i * 4 + 3] = 0; n++; } }
      x.putImageData(d, 0, 0); prep.fronts = c; prep.cleaned = n; }
    // 2 masks (1x): R snow, G gloss, B lights -> three overlays, white with the mask as alpha
    { const f = man.files.masks.size, s = mk(f[0], f[1]), x = s.getContext('2d', { willReadFrequently: true }); x.drawImage(img.masks, 0, 0); const src = x.getImageData(0, 0, f[0], f[1]).data;
      prep.mask = ['snow', 'gloss', 'lights'].map((name, ch) => { const c = keep(mk(f[0], f[1]), 'mask ' + name), cx = c.getContext('2d'), d = cx.createImageData(f[0], f[1]), a = d.data; for (let i = 0; i < src.length; i += 4) { a[i] = a[i + 1] = a[i + 2] = 255; a[i + 3] = src[i + ch]; } cx.putImageData(d, 0, 0); return c; }); }
    // 3 outline of the fixed building for selection and camera focus: convex hulls of three parts of its silhouette, in 1x pixels
    { const f = man.files.static, w = Math.ceil(f.size[0] / SC), h = Math.ceil(f.size[1] / SC), s = mk(w, h), x = s.getContext('2d', { willReadFrequently: true }); x.drawImage(img.static, 0, 0, f.size[0] / SC, f.size[1] / SC); const a = x.getImageData(0, 0, w, h).data, parts = [[], [], []], splitX = 392 - f.offset_px[0], splitY = 430 - f.offset_px[1];
      for (let y = 0; y < h; y += 2) { const runs = [[1e9, -1], [1e9, -1]]; for (let xx = 0; xx < w; xx++) if (a[(y * w + xx) * 4 + 3] > 128) { const r = runs[xx < splitX ? 0 : 1]; if (xx < r[0]) r[0] = xx; r[1] = xx; }
        if (runs[0][1] >= 0) parts[0].push([runs[0][0], y], [runs[0][1] + 1, y]); if (runs[1][1] >= 0) parts[y < splitY ? 1 : 2].push([runs[1][0], y], [runs[1][1] + 1, y]); }
      prep.hulls = parts.map(p => hull(p).map(q => [q[0] + f.offset_px[0], q[1] + f.offset_px[1]])); }
    // 4 atlas of the face-on textures with their gains: one slot per texture instance and plane; the door of the tub in seven steps of its gain table
    { const slots = {}; let x = 0, hmax = 0; const add = (key, tex, gain) => { const r = man.textures[tex].rect; slots[key] = { x, y: 0, w: r[2], h: r[3], src: r, gain }; x += r[2] + 2; hmax = Math.max(hmax, r[3]); };
      for (const k of Object.keys(man.texture_instances)) { const ti = man.texture_instances[k]; if (ti.alternative_to) continue;
        if (ti.angle) { (ti.also_at_y || []).forEach((yy, i) => add(k + '@' + i, ti.texture, ti.also_gain)); add(k, ti.texture, ti.gain); }
        else { const tb = ti.gain_by_world_angle, lo = tb[0][0], hi = tb[tb.length - 1][0]; for (let i = 0; i < 7; i++) { const w = lo + (hi - lo) * i / 6; let j = 1; while (j < tb.length - 1 && w > tb[j][0]) j++; const t = Math.min(1, Math.max(0, (w - tb[j - 1][0]) / (tb[j][0] - tb[j - 1][0]))); add(k + '#' + i, ti.texture, tb[j - 1][1].map((v, c) => v + (tb[j][1][c] - v) * t)); } prep.doorRange = [lo, hi]; } }
      prep.slots = slots; prep.texSize = [x, hmax]; }
    prep.images = ['static', 'fronts', 'parts', 'masks', 'ground'].map(k => ({ name: k, w: img[k].naturalWidth, h: img[k].naturalHeight })); prep.imageBytes = prep.images.reduce((s, i) => s + i.w * i.h * 4, 0);
    return (pack.prep = prep);
  }
  function hull(pts) { pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = []; for (const p of pts) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); } for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); } return lo.slice(0, -1).concat(up.slice(0, -1)); }

  function create(K, pack) {
    const man = pack.man, img = pack.img, prep = prepare(pack), SC = man.scale, AX = man.anchor_px[0], AY = man.anchor_px[1], g = K.g, env = K.env, num = man.numbers, clamp = K.clamp;
    const stats = { ms: [], builds: 0, buildMs: 0, frames: 0 }, caches = {};       // caches[level]: graded copies of the pages, level = pixels per 1x pixel (1 or 2)
    let rec = null, base = [1, 0, 0], st = null, lastStage = -1;
    const RF = () => K.ui.faults || {};

    // ---------------------------------------------------------------- light: the pack is graded with the light of the scene
    // lit([255,255,255], null) is the factor every other building face without a normal gets; the pack was rendered in full daylight, so the
    // factor is taken relative to clear noon and never above 1. Buckets of 1/32 keep the cached copies for many frames.
    const NOON = [1.138, 1.158, 1.184];
    function lightKey() { const f = K.lit([1, 1, 1], null), t = f.map((v, i) => Math.round(clamp(v / NOON[i], 0.05, 1) * 32)), on = env.dark > 0.3 && !RF().noLights;
      return { tint: t.map(v => v / 32), snow: Math.round(clamp(env.snowCover, 0, 1) * 8) / 8, wet: Math.round(clamp(env.wetness, 0, 1) * 4) / 4, lights: on ? Math.round(env.dark * 4) / 4 : 0, sky: K.lightK.sky.map(v => Math.round(v / 16) * 16) }; }
    const rgb = c => 'rgb(' + c.map(v => Math.round(clamp(v, 0, 1) * 255)).join(',') + ')';
    // Graded copy of a rectangle of a page: the picture is first spread by one pixel under itself (so that edge pixels are multiplied with
    // their own colour and get no light or dark fringe), then the overlays are laid on, the whole is multiplied with the light, and the
    // alpha of the picture is put back.
    function grade(cx, src, sr, dr, colour, overlays) {
      cx.save(); cx.beginPath(); cx.rect(dr[0], dr[1], dr[2], dr[3]); cx.clip(); cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1; cx.clearRect(dr[0], dr[1], dr[2], dr[3]);
      for (const o of BLEED) cx.drawImage(src, sr[0], sr[1], sr[2], sr[3], dr[0] + o[0], dr[1] + o[1], dr[2], dr[3]); cx.drawImage(src, sr[0], sr[1], sr[2], sr[3], dr[0], dr[1], dr[2], dr[3]);
      if (overlays) overlays(cx);
      cx.globalCompositeOperation = 'multiply'; cx.globalAlpha = 1; cx.fillStyle = rgb(colour); cx.fillRect(dr[0], dr[1], dr[2], dr[3]);
      cx.globalCompositeOperation = 'destination-in'; cx.drawImage(src, sr[0], sr[1], sr[2], sr[3], dr[0], dr[1], dr[2], dr[3]); cx.restore(); }
    function build(level, key) { const t0 = performance.now(), s = level / SC, c = caches[level] || (caches[level] = {}), mo = man.files.masks.offset_px, ms = man.files.masks.size, tint = key.tint;
      // every page is painted on a fresh canvas and then frozen into a bitmap: drawing from a canvas that was painted on again is slow in the
      // browser (it copies the source), drawing from a bitmap is not. The bitmap of the previous light is released.
      const work = {}, page = (name, w, h) => { work[name] = mk(Math.ceil(w * s), Math.ceil(h * s)); return work[name].getContext('2d'); };
      // the masks belong to the fixed building: (ox, oy) is the place of the building's 1x canvas origin on the page, in pixels of the page
      const over = (cx, ox, oy) => { const put = (i, a, col) => { if (a < 0.01) return; cx.globalCompositeOperation = 'source-atop'; cx.globalAlpha = a; if (col) { const t = tmp(ms[0], ms[1]), tx = t.getContext('2d'); tx.globalCompositeOperation = 'copy'; tx.drawImage(prep.mask[i], 0, 0); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = col; tx.fillRect(0, 0, ms[0], ms[1]); cx.drawImage(t, ox + mo[0] * level, oy + mo[1] * level, ms[0] * level, ms[1] * level); } else cx.drawImage(prep.mask[i], ox + mo[0] * level, oy + mo[1] * level, ms[0] * level, ms[1] * level); cx.globalAlpha = 1; };
        put(1, 0.3 * key.wet, 'rgb(' + key.sky.join(',') + ')'); put(0, clamp(key.snow * 1.05, 0, 0.94), 'rgb(240,246,250)'); };
      const lightsOn = (cx, ox, oy) => { if (!key.lights) return; const t = tmp(ms[0], ms[1]), tx = t.getContext('2d'); tx.globalCompositeOperation = 'copy'; tx.drawImage(prep.mask[2], 0, 0); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = 'rgb(255,226,160)'; tx.fillRect(0, 0, ms[0], ms[1]); cx.save(); cx.globalCompositeOperation = 'source-atop'; cx.globalAlpha = clamp(0.35 + 0.65 * key.lights, 0, 1); cx.drawImage(t, ox + mo[0] * level, oy + mo[1] * level, ms[0] * level, ms[1] * level); cx.restore(); };
      { const f = man.files.static, cx = page('static', f.size[0], f.size[1]), ox = -f.offset_px[0] * level, oy = -f.offset_px[1] * level; grade(cx, img.static, [0, 0, f.size[0], f.size[1]], [0, 0, f.size[0] * s, f.size[1] * s], tint, x => over(x, ox, oy)); lightsOn(cx, ox, oy); }
      { const f = man.files.fronts, cx = page('fronts', f.size[0], f.size[1]);
        for (const k of Object.keys(man.fronts)) { const e = man.fronts[k], r = e.rect, d = [r[0] * s, r[1] * s, r[2] * s, r[3] * s], ox = d[0] - e.offset_px[0] * level, oy = d[1] - e.offset_px[1] * level; grade(cx, prep.fronts, r, d, tint, x => over(x, ox, oy)); cx.save(); cx.beginPath(); cx.rect(d[0], d[1], d[2], d[3]); cx.clip(); lightsOn(cx, ox, oy); cx.restore(); } }
      { const f = man.files.parts, cx = page('parts', f.size[0], f.size[1]); grade(cx, img.parts, [0, 0, f.size[0], f.size[1]], [0, 0, f.size[0] * s, f.size[1] * s], tint); }
      { const cx = page('tex', prep.texSize[0], prep.texSize[1]); for (const k of Object.keys(prep.slots)) { const q = prep.slots[k]; grade(cx, img.parts, q.src, [q.x * s, q.y * s, q.w * s, q.h * s], q.gain.map((v, i) => v * tint[i])); } }
      // The atlas pages are cut into one bitmap per picture. A frame then refers only to the pictures it really draws: the browser's canvas
      // starts rasterising in the middle of a frame once the frame refers to more than a certain amount of picture memory, and one draw from
      // an atlas counts the whole atlas (measured: 10 ms instead of 2.5 ms per frame with the mine almost off the canvas).
      const freeze = cv => cv.transferToImageBitmap ? cv.transferToImageBitmap() : cv, cutAll = (name, rects) => { const old = c[name]; if (old && old.cuts) for (const k of Object.keys(old.cuts)) if (old.cuts[k].b.close) old.cuts[k].b.close();
        const cuts = {}; let bytes = 0; for (const r of rects) { const key = r.join(); if (cuts[key]) continue; const x0 = Math.floor(r[0] * s), y0 = Math.floor(r[1] * s), w = Math.max(1, Math.ceil((r[0] + r[2]) * s) - x0), h = Math.max(1, Math.ceil((r[1] + r[3]) * s) - y0), cv = mk(w, h); cv.getContext('2d').drawImage(work[name], -x0, -y0); cuts[key] = { b: freeze(cv), x: x0, y: y0 }; bytes += w * h * 4; }
        c[name] = { cuts, bytes, n: Object.keys(cuts).length }; };
      if (c.static && c.static.close) c.static.close(); c.static = freeze(work.static);
      cutAll('fronts', Object.keys(man.fronts).map(k => man.fronts[k].rect));
      { const rs = []; for (const k of Object.keys(man.sprites)) rs.push(man.sprites[k].rect); for (const k of Object.keys(man.framesets)) for (const f of man.framesets[k].frames) rs.push(f.rect); for (const f of man.coupling.frames) rs.push(f.rect); rs.push(man.coupling.blurred.rect); cutAll('parts', rs); }
      cutAll('tex', Object.keys(prep.slots).map(k => { const q = prep.slots[k]; return [q.x, q.y, q.w, q.h]; }));
      c.key = JSON.stringify(key); c.s = s; stats.builds++; stats.buildMs = performance.now() - t0; return c; }
    let scratch = null; const tmp = (w, h) => { if (!scratch || scratch.width !== w || scratch.height !== h) scratch = mk(w, h); return scratch; };
    function pages() { const level = K.sc <= 0.8 ? 1 : 2, key = lightKey(), c = caches[level]; return c && c.key === JSON.stringify(key) ? c : build(level, key); }

    // ---------------------------------------------------------------- state of the simulation in the manifest's variables (local tiles)
    function state() { const S = K.S, D = K.D, m = S.mine, PM = D.plots.mine, wh = {}; for (const w of S.wheels()) wh[w.name] = w.a; const sg = RF().wrongRotation ? -1 : 1;
      return { cageZ: S.cageFloor(), ropeZ: m.z, counterZ: S.counterPose().z, tubX: m.tubX - PM[0], tubZ: S.tubPose().pz, tilt: m.tilt, door: m.door, gate: m.gate, bankGate: m.bankGate, keps: m.keps, brake: m.brake, ram: m.ram - PM[0], pawl: m.pawl,
        drumA: wh.drum, sheave1A: wh.sheave1 * sg, sheave2A: wh.sheave2 * sg, motorA: wh.motor, gearMidA: wh.gearMid, couplingBlur: Math.abs(m.zV) / D.hoist.drumR * D.hoist.gear > 20 }; }
    const when = w => { for (const q of w) { const v = st[q.var]; if (('ge' in q && !(v >= q.ge)) || ('lt' in q && !(v < q.lt))) return false; } return true; };
    // projection of local tiles to 1x pixels of the model canvas, and of those to the screen
    const px = p => [AX + 60 * (p[0] - p[1]), AY + 30 * (p[0] + p[1]) - ZPX * p[2]];
    const scr = q => [base[1] + q[0] * base[0], base[2] + q[1] * base[0]];
    const tubPivot = () => [st.tubX + num.tubL / 2 + num.tub_pivot_dx, num.cage_y, st.tubZ];
    const rodEye = th => { const p = num.tippler_pivot, e = num.rod_eye, c = Math.cos(th), s = Math.sin(th); return [p[0] + e[0] * c + e[1] * s, p[1], p[2] - e[0] * s + e[1] * c]; };
    const cylAngle = th => { const e = rodEye(th), c = num.cyl_base; return Math.atan2(e[2] - c[2], e[0] - c[0]); };

    // ---------------------------------------------------------------- drawing of pack layers (transform: 1x pixels of the model canvas)
    const toPack = () => g.setTransform(base[0], 0, 0, base[0], base[1], base[2]), toScreen = () => g.setTransform(1, 0, 0, 1, 0, 0);
    let PG = null;
    // Culling: a picture whose place lies outside the canvas is not sent to the canvas at all (the browser would clip it, but only after
    // the work of setting it up); allOff = the whole building with its shaft and ropes is outside. xf = a further transform is active.
    let allOff = false, xf = false; const offScreen = (x, y, w, h) => { const sc = base[0], X = base[1] + x * sc, Y = base[2] + y * sc; return X > g.canvas.width || Y > g.canvas.height || X + w * sc < 0 || Y + h * sc < 0; };
    const blit = (page, r, x, y) => { if (allOff || (!xf && offScreen(x, y, r[2] / SC, r[3] / SC))) { rec.drawn.culled++; return; } const s = PG.s, q = page.cuts[r.join()], sx = r[0] * s - q.x, sy = r[1] * s - q.y;
      if (!xf) {      // only the part of the picture that lies on the canvas (1 px of margin for the filter)
        const sc = base[0], w = r[2] / SC, h = r[3] / SC, x0 = Math.max(x, Math.floor(-base[1] / sc) - 1), y0 = Math.max(y, Math.floor(-base[2] / sc) - 1), x1 = Math.min(x + w, Math.ceil((g.canvas.width - base[1]) / sc) + 1), y1 = Math.min(y + h, Math.ceil((g.canvas.height - base[2]) / sc) + 1);
        if (x1 - x0 < w || y1 - y0 < h) { if (x1 <= x0 || y1 <= y0) { rec.drawn.culled++; return; } g.drawImage(q.b, sx + (x0 - x) * SC * s, sy + (y0 - y) * SC * s, (x1 - x0) * SC * s, (y1 - y0) * SC * s, x0, y0, x1 - x0, y1 - y0); return; } }
      g.drawImage(q.b, sx, sy, r[2] * s, r[3] * s, x, y, r[2] / SC, r[3] / SC); };
    function sprite(k, e) { const mo = e.motion; let dx = 0, dy = 0; if (mo.type === 'slide') { let v = st[mo.var] - mo.ref; if ('max' in mo) v = Math.min(v, mo.max); const a = mo.axis, d0 = a[0] * mo.k * v, d1 = a[1] * mo.k * v, d2 = a[2] * mo.k * v; dx = 60 * (d0 - d1); dy = 30 * (d0 + d1) - ZPX * d2; }
      blit(PG.parts, e.rect, e.offset_px[0] + dx, e.offset_px[1] + dy); rec.at[k] = [e.offset_px[0] + dx + e.anchor.px_in_sprite[0], e.offset_px[1] + dy + e.anchor.px_in_sprite[1]]; }
    function tiltFrame(k, fs) { const tdeg = st.tilt * 180 / Math.PI; let fr = fs.frames[0]; for (const f of fs.frames) if (Math.abs(f.tilt_deg - tdeg) < Math.abs(fr.tilt_deg - tdeg)) fr = f;
      let now, rot; if (fs.anchor === 'tub_pivot') { now = tubPivot(); rot = -st.tilt; } else if (fs.anchor === 'tippler_pivot') { now = num.tippler_pivot; rot = -st.tilt; } else if (fs.anchor === 'cyl_base') { now = num.cyl_base; rot = cylAngle(st.tilt) - cylAngle(0); } else { now = rodEye(st.tilt); rot = cylAngle(st.tilt) - cylAngle(0); }
      // residual turn about the anchor in the x-z plane, seen in the projection: (U, V) -> (dx, dz) -> turned -> (U', V')
      const p = px(now), a = fr.anchor_px_in_sprite, dl = rot - fr.rot, c = Math.cos(dl), s = Math.sin(dl), L = (U, V) => { const dx = U / 60, dz = (30 * dx - V) / ZPX, x = c * dx - s * dz, z = s * dx + c * dz; return [60 * x, 30 * x - ZPX * z]; }, e0 = L(1, 0), e1 = L(0, 1);
      g.save(); g.transform(e0[0], e0[1], e1[0], e1[1], p[0] - e0[0] * a[0] - e1[0] * a[1], p[1] - e0[1] * a[0] - e1[1] * a[1]); xf = true; blit(PG.parts, fr.rect, 0, 0); xf = false; g.restore(); rec.at[k] = p; rec.frame[k] = fr.tilt_deg; }
    function gateFrame(k, fs) { let fr = fs.frames[0]; for (const f of fs.frames) if (Math.abs(f.value - st[fs.by]) < Math.abs(fr.value - st[fs.by])) fr = f; blit(PG.parts, fr.rect, fr.offset_px[0], fr.offset_px[1]); rec.at[k] = [fr.offset_px[0] + fr.anchor_px_in_sprite[0], fr.offset_px[1] + fr.anchor_px_in_sprite[1]]; rec.frame[k] = fr.value; }
    const slot = (key, w, h) => { if (allOff) { rec.drawn.culled++; return; } const q = prep.slots[key], s = PG.s, cq = PG.tex.cuts[[q.x, q.y, q.w, q.h].join()]; g.drawImage(cq.b, q.x * s - cq.x, q.y * s - cq.y, q.w * s, q.h * s, 0, 0, w, h); };
    function texture(k, ti) { const tx = man.textures[ti.texture], t = tx.tiles_per_texel, w = tx.rect[2], h = tx.rect[3];
      if (ti.angle) { const a = st[ti.angle], ca = Math.cos(a), sa = Math.sin(a), cu = tx.centre_texel[0], cv = tx.centre_texel[1], L = [60 * t * ca, 60 * t * sa, t * (30 * ca - ZPX * sa), t * (30 * sa + ZPX * ca)], ys = (ti.also_at_y || []).concat([ti.centre_tiles[1]]);
        ys.forEach((y, i) => { const p = px([ti.centre_tiles[0], y, ti.centre_tiles[2]]); g.save(); g.transform(L[0], L[2], L[1], L[3], p[0] - L[0] * cu - L[1] * cv, p[1] - L[2] * cu - L[3] * cv); slot(i < ys.length - 1 ? k + '@' + i : k, w, h); g.restore(); if (i === ys.length - 1) { rec.at[k] = px([ti.centre_tiles[0], (ys[0] + y) / 2, ti.centre_tiles[2]]); rec.angle[k] = a; } }); return; }
      // end door of the tub: a flat leaf hanging from a hinge along y on the tub
      const pv = tubPivot(), tl = st.tilt, lx = num.door_hinge[0], lz = num.door_hinge[1], hinge = [pv[0] + lx * Math.cos(tl) + lz * Math.sin(tl), pv[1], pv[2] - lx * Math.sin(tl) + lz * Math.cos(tl)], w_ = st.door - tl, p = px(hinge), L = [-60 * t, 60 * t * Math.sin(w_), 30 * t, t * (30 * Math.sin(w_) + ZPX * Math.cos(w_))], hu = ti.hinge_texel[0], hv = ti.hinge_texel[1];
      const i = Math.round(clamp((w_ - prep.doorRange[0]) / (prep.doorRange[1] - prep.doorRange[0]), 0, 1) * 6); g.save(); g.transform(L[0], L[2], L[1], L[3], p[0] - L[0] * hu - L[1] * hv, p[1] - L[2] * hu - L[3] * hv); slot(k + '#' + i, w, h); g.restore(); rec.at[k] = p; rec.angle[k] = w_; }
    function layer(k) {
      if (k === 'static') { const f = man.files.static; if (allOff) { rec.drawn.culled++; return; } g.drawImage(PG.static, f.offset_px[0], f.offset_px[1], f.size[0] / SC, f.size[1] / SC); toScreen(); sight(); toPack(); return; }
      if (k === 'coupling') { const c = man.coupling, fr = c.frames, ph = (((st[c.angle] % c.period) + c.period) % c.period) / c.period * fr.length; blit(PG.parts, st.couplingBlur ? c.blurred.rect : fr[Math.round(ph) % fr.length].rect, c.offset_px[0], c.offset_px[1]); return; }
      if (man.sprites[k]) return sprite(k, man.sprites[k]);
      if (man.framesets[k]) return man.framesets[k].by === 'tilt' ? tiltFrame(k, man.framesets[k]) : gateFrame(k, man.framesets[k]);
      if (man.texture_instances[k]) return texture(k, man.texture_instances[k]);
      throw new Error('mine pack: the recipe names an unknown layer: ' + k); }
    const clipPath = name => { g.beginPath(); man.clips[name].polygon_px.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.clip(); };

    // ---------------------------------------------------------------- what the game draws itself (transform: screen; world tiles through K.P)
    const mark = () => K.ui.mineMark;       // test view: ropes and hoses in flat marker colours
    function strand(pts, w, rgbc, markC) { const wpx = Math.max(1, w * 60 * K.sc); if (mark()) { K.line(g, pts, markC, Math.max(1, wpx)); return; }
      if (wpx > 2.4) K.line(g, pts, K.css(K.lit(rgbc.map(v => v * 0.4), null)), wpx + 1.2); K.line(g, pts, K.css(K.lit(rgbc, null)), wpx); if (wpx > 3.2) K.line(g, pts.map(p => [p[0], p[1], p[2] + w * 0.25]), K.css(K.lit(rgbc.map(v => v * 1.25 + 12), K.NZ), 0.6), Math.max(1, wpx * 0.3)); }
    const ROPE = [170, 166, 152], HOSE = [40, 42, 46];
    // geometry of both ropes for this frame, from S.drumRope(): the path is one chain  fixed end .. wraps .. leaving point -> touch point -> arc -> down to the rope end
    function ropePaths() { const S = K.S, H = K.D.hoist, DRP = S.drumRope(), out = [];
      for (const r of DRP.ropes) { const sh = r.k ? H.sheave2 : H.sheave1, a0 = Math.atan2(r.sheave[2] - sh[2], r.sheave[0] - sh[0]), arc = [], n = 16; for (let i = 0; i <= n; i++) { const a = a0 * (1 - i / n); arc.push([sh[0] + H.sheaveR * Math.cos(a), sh[1], sh[2] + H.sheaveR * Math.sin(a)]); }
        arc[0] = r.sheave.slice(); arc[n] = r.top.slice(); out.push({ r, span: [r.drum.slice(), r.sheave.slice()], arc, hang: [r.top.slice(), r.end.slice()] }); }
      return out; }
    // is a point hidden by the barrel of the drum between its own plane and the middle flange? (rope 1 leaves the drum on the side away from the camera)
    function behindBarrel(p, y1) { const H = K.D.hoist, R = H.drumR - H.rope.d / 2, ox = p[0] - H.drum[0], oz = p[2] - H.drum[2], a = VIEW[0] * VIEW[0] + VIEW[2] * VIEW[2], b = 2 * (ox * VIEW[0] + oz * VIEW[2]), c = ox * ox + oz * oz - R * R, d = b * b - 4 * a * c; if (d <= 0) return false; const s = (-b + Math.sqrt(d)) / (2 * a), s0 = Math.max(0, (-b - Math.sqrt(d)) / (2 * a)); return s > 1e-6 && p[1] + VIEW[1] * s0 < y1; }
    function wraps(k) { const H = K.D.hoist, rp = rec.ropePaths[k], r = rp.r, n = Math.ceil(r.wraps * 24), runs = []; let cur = null; const pts = [];
      for (let i = 0; i <= n; i++) { const u = r.wraps * TAU * i / n, a = r.a + r.dir * u, p = [H.drum[0] + H.drumR * Math.cos(a), r.yLeave + r.side * H.rope.pitch * u / TAU, H.drum[2] + H.drumR * Math.sin(a)]; pts.push(p); if (VIEW[0] * Math.cos(a) + VIEW[2] * Math.sin(a) > -0.08) { if (!cur) runs.push(cur = []); cur.push(p); } else cur = null; }
      rp.wraps = pts; const w = Math.max(1, H.rope.d * 60 * K.sc); g.beginPath(); for (const run of runs) run.forEach((p, i) => { const q = K.P(p); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.lineWidth = w; g.strokeStyle = mark() ? '#ff00ff' : K.css(K.lit(ROPE.map(v => v * 0.86), null)); g.stroke(); rec.drawn.ropes++; }
    function ropeSpan(k) { const rp = rec.ropePaths[k], H = K.D.hoist; let a = rp.span[0]; const b = rp.span[1];
      if (k === 0) { let lo = 0; for (let i = 0; i <= 40; i++) { const t = i / 40 * 0.2, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; if (behindBarrel(p, H.drum[1])) lo = (i + 1) / 40 * 0.2; } rp.hidden = lo; a = [a[0] + (b[0] - a[0]) * lo, a[1] + (b[1] - a[1]) * lo, a[2] + (b[2] - a[2]) * lo]; }
      strand([a, b], H.rope.d, ROPE, '#ff00ff'); rec.drawn.ropes++; }
    const ropeArc = k => { strand(rec.ropePaths[k].arc, K.D.hoist.rope.d, ROPE, '#ff00ff'); rec.drawn.ropes++; };
    const ropeHang = k => { strand(rec.ropePaths[k].hang, K.D.hoist.rope.d, ROPE, '#ff00ff'); rec.drawn.ropes++; };
    function hoses() { const hs = K.S.hoses(), w = 2 * K.D.tip.hoseR; rec.hoses = hs.map(h => ({ from: h.pts[0], port: h.pts[h.pts.length - 1], n: h.pts.length })); for (const h of hs) strand(h.pts, w, HOSE, '#00ffff'); }
    // sight glass on the gear casing: the teeth of the intermediate wheel pass under the pane (the pane itself is in the fixed building)
    function sight() { const sgl = man.sight_glass, PM = K.D.plots.mine, cs = sgl.corners.map(c => c.tiles), wc = sgl.wheel_centre.tiles, a0 = st.gearMidA, n = sgl.teeth, R = sgl.wheel_radius, zt = cs[0][2], W = p => K.P([p[0] + PM[0], p[1] + PM[1], p[2]]);
      g.save(); g.beginPath(); cs.forEach((c, i) => { const q = W(c); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath(); g.clip(); g.fillStyle = mark() ? '#000' : 'rgba(10,14,18,.55)'; g.fill();
      const y0 = Math.min(cs[0][1], cs[2][1]), y1 = Math.max(cs[0][1], cs[2][1]), tw = Math.max(1, R * TAU / n * 0.45 * 60 * K.sc); rec.teeth = [];
      for (let i = 0; i < n; i++) { const a = ((a0 + i * TAU / n) % TAU + TAU) % TAU; if (a < 0.6 || a > Math.PI - 0.6) continue; const x = wc[0] + R * Math.cos(a), k = Math.sin(a), p0 = W([x, y0, zt]), p1 = W([x, y1, zt]); g.strokeStyle = mark() ? '#ffff00' : K.css(K.lit([170, 176, 180].map(v => v * (0.25 + 0.75 * (k - 0.56) / 0.44)), null)); g.lineWidth = tw; g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.stroke(); rec.teeth.push(x + PM[0]); }
      g.restore(); }
    const byDepth = (a, b) => (a.p[0] + a.p[1] + a.p[2] * 0.01) - (b.p[0] + b.p[1] + b.p[2] * 0.01);
    function lumps(list, tag, count) { const pen = K.DR.pen; for (const it of list.slice().sort(byDepth)) { if (it.p[2] > -0.05) pen.lump(it); if (count) rec.items.push({ id: it.id, at: tag }); } }
    // conveyor inside the plot: the shared belt drawing plus the furniture of this stage (stringers, return idlers, take-up, tail guard, scraper)
    const STEEL = [58, 66, 74], GUARD = [198, 152, 60];
    function belt(o) { const S = K.S, D = K.D, B = D.belt, y = D.YA, w = B.width / 2, bp = (s, up, oy) => { const q = S.beltPoint(s, up); q[1] = y + oy; return q; }, lw = v => Math.max(1, v * K.sc), steel = K.css(K.lit(STEEL, null)), guard = K.css(K.lit(GUARD, null)), wh = {}; for (const q of S.wheels()) wh[q.name] = q;
      const rI = 0.035, retUp = s => -2 * B.pulleyR - 0.03 * Math.sin(Math.PI * s / B.len), idl = [0.22, 0.5, 0.78].map(f => f * B.len), frameUp = -B.pulleyR, fz = 0;
      // behind the belt: far stringer, hangers and return idlers (they turn against the carrying idlers: the return strand runs back on top of them)
      const stringer = oy => K.line(g, [bp(0, frameUp, oy), bp(B.len, frameUp, oy)], steel, lw(2.6));
      stringer(-w - 0.03);
      for (const s of idl) { const c = bp(s, retUp(s) - rI, 0); for (const oy of [-w - 0.03, w + 0.03]) K.line(g, [bp(s, frameUp, oy), [c[0], y + oy, c[2]]], steel, lw(1.6)); K.line(g, [[c[0], y - w - 0.03, c[2]], [c[0], y + w + 0.03, c[2]]], K.css(K.lit([84, 86, 92], null)), Math.max(1, rI * 2 * 60 * K.sc * 0.8)); }
      // carrying and return strand as surfaces (the shared drawing gives their edges, joints and wheels)
      { const top = [], bot = [], rt = [], rb = [], rub = K.css(K.lit([46, 47, 50], K.NZ)), rub2 = K.css(K.lit([36, 37, 40], null)); for (let i = 0; i <= 24; i++) { const s = B.len * i / 24; top.push(bp(s, S.sag(s), -w)); bot.push(bp(s, S.sag(s), w)); rt.push(bp(s, retUp(s), -w)); rb.push(bp(s, retUp(s), w)); } K.poly(g, rt.concat(rb.reverse()), rub2); K.poly(g, top.concat(bot.reverse()), rub); }
      // the shared drawing also draws two free-standing skirt lines at the loading point; at this stage the loading spoon of the model stands there
      { const pen = K.DR.pen, L0 = pen.L, A = S.beltPoint(0, 0); pen.L = (pts, c, ww, cl) => { if (c === K.DR.C.C1 && pts.length === 2 && Math.abs(pts[0][0] - A[0]) < 1e-9) return; L0(pts, c, ww, cl); }; try { o.drawBelt(); } finally { pen.L = L0; } }
      // in front: near stringer, idler ends, take-up screws at the tail pulley, tail guard, scraper under the head pulley
      stringer(w + 0.03); const ia = wh.idler0 ? -wh.idler0.a * B.idlerR / rI : 0;
      for (const s of idl) { const c = bp(s, retUp(s) - rI, w + 0.03); K.DR.pen.wheel(c, rI, ia, 'y', '#f2c14e', 2, 0.6); }
      { const c0 = bp(0, -B.pulleyR, 0), c1 = bp(0.34, -B.pulleyR, 0); for (const oy of [-w - 0.05, w + 0.05]) { K.line(g, [[c0[0], y + oy, c0[2]], [c1[0], y + oy, c1[2]]], K.css(K.lit([150, 152, 150], null)), lw(1.4)); K.sbox(g, [c1[0] - 0.025, y + oy - 0.02, c1[2] - 0.04], [c1[0] + 0.025, y + oy + 0.02, c1[2] + 0.04], STEEL); K.sbox(g, [c0[0] - 0.04, y + oy - 0.02, c0[2] - 0.04], [c0[0] + 0.04, y + oy + 0.02, c0[2] + 0.04], [84, 86, 92]); }
        const arc = []; for (let i = 0; i <= 8; i++) { const a = B.angle + Math.PI / 2 + i / 8 * Math.PI; arc.push([c0[0] + (B.pulleyR + 0.045) * Math.cos(a), y + w + 0.06, c0[2] + (B.pulleyR + 0.045) * Math.sin(a)]); } K.line(g, arc, guard, lw(1.8)); }
      { const cE = bp(B.len, -B.pulleyR, 0), a = B.angle - Math.PI * 0.62, tip = [cE[0] + (B.pulleyR + 0.012) * Math.cos(a), cE[2] + (B.pulleyR + 0.012) * Math.sin(a)], arm = bp(B.len - 0.26, frameUp, 0), wt = [tip[0] - 0.1 * Math.cos(a) - 0.12, tip[1] - 0.1 * Math.sin(a) - 0.02];
        K.line(g, [[tip[0], y - w, tip[1]], [tip[0], y + w, tip[1]]], K.css(K.lit([30, 30, 32], null)), lw(2.2)); for (const oy of [-w - 0.03, w + 0.03]) K.line(g, [[tip[0], y + oy, tip[1]], [arm[0], y + oy, arm[2]]], steel, lw(1.6)); K.line(g, [[tip[0], y + w + 0.03, tip[1]], [wt[0], y + w + 0.03, wt[1]]], steel, lw(1.4)); K.sbox(g, [wt[0] - 0.035, y + w + 0.01, wt[1] - 0.035], [wt[0] + 0.035, y + w + 0.05, wt[1] + 0.035], [84, 86, 92]); void fz; }
      lumps(S.items.filter(i => i.owner === 'belt'), 'belt', true); }
    function call(name, o) { const S = K.S, D = K.D, split = D.hopM.c[0] + 0.6;
      switch (name) {
        case 'wraps1': return wraps(0); case 'wraps2': return wraps(1); case 'rope1_span': return ropeSpan(0); case 'rope2_span': return ropeSpan(1); case 'rope1_arc': return ropeArc(0); case 'rope2_arc': return ropeArc(1); case 'rope1_hang': return ropeHang(0); case 'rope2_hang': return ropeHang(1);
        case 'hoses': return hoses();
        case 'ore_in_tub': { const first = !rec.tubDone; rec.tubDone = true; return lumps(S.mine.tub, 'tub', first); }
        case 'ore_flight': lumps(S.items.filter(i => i.owner === 'flight' && i.kind === 'ore' && i.dest !== 'F' && i.p[0] < split), 'flight', true); if (o.dust) o.dust('flight'); return;
        case 'ore_hopper': lumps(S.items.filter(i => i.owner === 'hopM'), 'hopper', true); if (o.dust) o.dust('hopM'); return;
        case 'ore_spoon': lumps(S.items.filter(i => i.owner === 'flight' && i.kind === 'ore' && i.dest === 'F' && i.p[0] < split), 'spoon', true); if (o.dust) o.dust('spoon'); return;
        case 'belt': return belt(o);
        default: throw new Error('mine pack: the recipe calls an unknown drawing: ' + name); } }

    // ---------------------------------------------------------------- the frame
    function begin() { const PM = K.D.plots.mine, q = K.P([PM[0], PM[1], 0]), sc = K.sc, dr = RF().drift ? 4 : 0; base = [sc, q[0] - AX * sc + dr * sc, q[1] - AY * sc]; if (K.D.stages[0] !== lastStage) { lastStage = K.D.stages[0]; rec = null; } }
    // shadow and contact shading of the fixed building on the ground (under everything)
    function ground() { begin(); const f = man.files.ground, k = K.lightK; g.save(); toPack(); g.globalAlpha = clamp(0.2 + 1.1 * k.shadowA, 0.2, 0.62) * (1 - 0.5 * env.dark); if (!offScreen(f.offset_px[0], f.offset_px[1], f.size[0], f.size[1])) g.drawImage(img.ground, f.offset_px[0], f.offset_px[1], f.size[0], f.size[1]); g.restore(); }
    function draw(o) { const t0 = performance.now(); begin(); PG = pages(); st = state(); const noFront = RF().noFront, reveal = o.reveal || 0;
      rec = { base: base.slice(), sc: K.sc, at: {}, frame: {}, angle: {}, items: [], hoses: [], drawn: { draw: 0, front: 0, call: 0, skipped: 0, clipped: 0, ropes: 0, culled: 0 }, st, tubDone: false, ropePaths: ropePaths(), level: PG.s * SC };
      { const f = man.files.static, m = 160; allOff = offScreen(f.offset_px[0] - m, f.offset_px[1] - m, f.size[0] / SC + 2 * m, f.size[1] / SC + 2 * m); }
      g.save(); toPack(); g.globalAlpha = 1; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = K.ui.mineSmooth || 'low';
      for (const step of man.recipe) {
        if (step.when && !when(step.when)) { rec.drawn.skipped++; continue; }
        if (step.front !== undefined) { if (noFront) continue; const e = man.fronts[step.front]; if (reveal > 0 && ENGINE[step.front]) g.globalAlpha = 1 - 0.82 * reveal; blit(PG.fronts, e.rect, e.offset_px[0], e.offset_px[1]); g.globalAlpha = 1; rec.drawn.front++; continue; }
        if (step.clip) { g.save(); clipPath(step.clip); rec.drawn.clipped++; }
        if (step.call !== undefined) { toScreen(); call(step.call, o); toPack(); rec.drawn.call++; } else { layer(step.draw); rec.drawn.draw++; }
        if (step.clip) g.restore();
      }
      g.restore(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.lineJoin = g.lineCap = 'round';
      // lamps of the building at night (additive, through the scene's glow queue)
      if (env.dark > 0.3 && !RF().noLights) { const PM = K.D.plots.mine; for (const l of man.lamps) K.glow([l.tiles[0] + PM[0], l.tiles[1] + PM[1], l.tiles[2]], /window/.test(l.name) ? 0.7 : 0.5, 'rgb(255,214,140)', (/window/.test(l.name) ? 0.25 : 0.6) * env.dark); }
      stats.frames++; stats.ms.push(performance.now() - t0); if (stats.ms.length > 600) stats.ms.shift(); }
    const lamps = () => { const PM = K.D.plots.mine; return man.lamps.filter(l => !/window/.test(l.name)).map(l => [l.tiles[0] + PM[0], l.tiles[1] + PM[1], l.tiles[2]]); };
    // outline pieces for selection and focus: world points on the ground plane whose projection is the outline of the building
    function pieces() { const PM = K.D.plots.mine, out = []; ['wall', 'structure', 'machine'].forEach((part, i) => { const h = prep.hulls[i]; if (h.length > 2) out.push({ part, pts: h.map(q => { const u = (q[0] - AX) / 60, v = (q[1] - AY) / 30; return [(u + v) / 2 + PM[0], (v - u) / 2 + PM[1], 0]; }) }); }); return out; }

    // ---------------------------------------------------------------- probe for the tests: where things were drawn in the last frame, and where the simulation says they are
    function probe() { if (!rec || K.D.stages[0] !== 2) return null; const S = K.S, D = K.D, H = D.hoist, T = D.tip, m = S.mine, cssK = (K.g.canvas.getBoundingClientRect ? K.g.canvas.getBoundingClientRect().width : K.CW) / K.CW || 1, PM = D.plots.mine;
      const dS = q => { const p = [rec.base[1] + q[0] * rec.base[0], rec.base[2] + q[1] * rec.base[0]]; return [p[0] * cssK, p[1] * cssK]; }, eS = p => { const q = K.P(p); return [q[0] * cssK, q[1] * cssK]; }, loc = p => [p[0] + PM[0], p[1] + PM[1], p[2]];
      const drawn = {}, expected = {}, put = (k, d, e) => { if (d) { drawn[k] = d; expected[k] = e; } }, at = rec.at, fr = rec.frame;
      const tp = S.tubPose(), cp = S.cylinderPose(), gp = S.bankGatePose(), rp = S.ramPose(), cw = S.counterPose(), wh = {}; for (const w of S.wheels()) wh[w.name] = w;
      put('cage', at.cage_back && dS(at.cage_back), eS([H.cage.x, H.cage.y, S.cageFloor()]));
      put('counterweight', at.counter && dS(at.counter), eS([cw.x, cw.y, cw.z]));
      put('tubPivot', at.tub_back && dS(at.tub_back), eS([tp.px, D.YA, tp.pz]));
      put('ramHead', at.ram_head && dS(at.ram_head), eS([m.ram, T.ram.y, T.ram.z]));
      put('cylinderBase', at.cyl_barrel && dS(at.cyl_barrel), eS(cp.base)); put('cylinderEye', at.cyl_rod && dS(at.cyl_rod), eS(cp.eye));
      put('cradlePivot', at.cradle && dS(at.cradle), eS([T.pivot[0], D.YA, T.pivot[1]]));
      put('bankGateHinge', at.bankgate && dS(at.bankgate), eS([gp.hinge[0], gp.hinge[1], H.cage.zBank]));
      if (at.bankgate) { const a = fr.bankgate * Math.PI / 2, hg = man.ports.bankgate_hinge.tiles, z = (T.bankGate.z[0] + T.bankGate.z[1]) / 2; put('bankGateTip', dS(px([hg[0] + T.bankGate.len * Math.sin(a), hg[1] + T.bankGate.len * Math.cos(a), z])), eS([gp.tip[0], gp.tip[1], z])); }
      put('sheave1', at.sheave1_spokes && dS(at.sheave1_spokes), eS([H.sheave1[0], H.sheave1[1], H.sheave1[2]])); put('sheave2', at.sheave2_spokes && dS(at.sheave2_spokes), eS([H.sheave2[0], H.sheave2[1], H.sheave2[2]]));
      put('drum', at.drum_face1 && dS(at.drum_face1), eS([H.drum[0], man.texture_instances.drum_face1.centre_tiles[1] + PM[1], H.drum[2]]));
      put('brakeDisc', at.brake_disc && dS(at.brake_disc), eS(H.brake)); put('gatePlate', at.gate_plate && dS(at.gate_plate), eS([D.hopM.c[0], D.YA - D.hopM.gate.stroke * m.gate, D.hopM.z0]));
      for (const sg of [['keps_n', 0], ['keps_p', 1]]) { const kp = S.kepsPose()[sg[1]]; put(sg[0] + 'Tip', at[sg[0]] && dS(at[sg[0]]), eS(kp.tip)); }
      // ropes and hoses: the drawn chains (screen), and the points of the parts they must meet
      const ropes = rec.ropePaths.map((q, k) => { const hangerDrawn = k === 0 ? (at.cage_back ? dS([at.cage_back[0], at.cage_back[1] - ZPX * (H.cage.h + H.rope.hanger)]) : null) : (at.counter ? dS([at.counter[0], at.counter[1] - ZPX * cw.h]) : null);
        return { k, wraps: q.r.wraps, leaving: eS(q.r.drum), touch: eS(q.r.sheave), top: eS(q.r.top), end: eS(q.r.end), hidden: q.hidden || 0, span: q.span.map(eS), arc: q.arc.map(eS), hang: q.hang.map(eS), wrapStart: q.wraps ? eS(q.wraps[0]) : null, wrapEnd: q.wraps ? eS(q.wraps[q.wraps.length - 1]) : null, anchor: eS([H.drum[0] + H.drumR * Math.cos(q.r.a + q.r.dir * q.r.wraps * TAU), q.r.yAnchor, H.drum[2] + H.drumR * Math.sin(q.r.a + q.r.dir * q.r.wraps * TAU)]),
          expectedEnd: k === 0 ? eS([H.cage.x, H.cage.y, S.cageFloor() + H.cage.h + H.rope.hanger]) : eS([cw.x, cw.y, cw.top]), partDrawn: hangerDrawn, sheaveCentreDrawn: dS(at[k ? 'sheave2_spokes' : 'sheave1_spokes'] || [0, 0]), drumCentreDrawn: dS(px([man.ropes.drum.centre.tiles[0], q.r.yLeave - PM[1], man.ropes.drum.centre.tiles[2]])) }; });
      const hs = S.hoses().map((h, i) => { const mh = man.hoses[i], pa = cylAngle(st.tilt), ca = Math.cos(pa), sa = Math.sin(pa), hp = T.hosePort, b = num.cyl_base, port = [b[0] + ca * mh.port_along_barrel - sa * hp[1], b[1] + hp[0], b[2] + sa * mh.port_along_barrel + ca * hp[1]];
        return { from: eS(h.pts[0]), port: eS(h.pts[h.pts.length - 1]), pts: h.pts.map(eS), fittingDrawn: dS(px(mh.fixed_fitting.tiles)), portDrawn: dS(px(port)), len: h.len, chord: h.chord }; });
      return { stage: D.stages[0], sc: rec.sc, cssPerCanvas: cssK, level: rec.level, drawn, expected, angles: { sheave1: rec.angle.sheave1_spokes, sheave2: rec.angle.sheave2_spokes, drum: rec.angle.drum_face1, brake: rec.angle.brake_face, door: rec.angle.tub_door, expected: { sheave1: wh.sheave1.a, sheave2: wh.sheave2.a, drum: wh.drum.a, brake: wh.brake.a, door: m.door - m.tilt } },
        frames: Object.assign({}, rec.frame), ropes, hoses: hs, teeth: rec.teeth || [], items: rec.items.slice(), layers: Object.assign({}, rec.drawn), caches: cacheInfo(), state: Object.assign({}, rec.st) }; }
    function cacheInfo() { const list = []; let bytes = 0; for (const l of Object.keys(caches)) for (const k of ['static', 'fronts', 'parts', 'tex']) { const c = caches[l][k]; if (c && c.cuts) { list.push({ level: +l, name: k, pictures: c.n, bytes: c.bytes }); bytes += c.bytes; } else if (c) { list.push({ level: +l, name: k, w: c.width, h: c.height }); bytes += c.width * c.height * 4; } } if (scratch) { list.push({ level: 0, name: 'scratch', w: scratch.width, h: scratch.height }); bytes += scratch.width * scratch.height * 4; }
      return { graded: list, gradedBytes: bytes, prepared: prep.canvases, preparedBytes: prep.bytes, images: prep.images, imageBytes: prep.imageBytes, builds: stats.builds, lastBuildMs: stats.buildMs, cleanedOutlinePixels: prep.cleaned }; }
    return { draw, ground, pieces, probe, lamps, stats, cacheInfo, man };
  }
  const api = { create, prepare };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFMine3D = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
