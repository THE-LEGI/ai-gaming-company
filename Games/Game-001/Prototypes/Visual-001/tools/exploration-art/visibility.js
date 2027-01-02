// What is visible at each pixel: ground place (R, G) and height above ground (B). Built from the renderer's own terrain and its own
// drawing of every standing thing, in its depth order. Needs the hook EFMistScene (added to the demo page by build.cjs; for the game
// this is the integration request in README.md).
(function (root) {
  'use strict';
  const NATURE = ['oak', 'birch', 'fallenTree', 'reeds'];       // trees stay as silhouettes; bushes and loose stones could hint at resources
  const kept = {};       // the two working canvases, used again for every camera picture
  // build: the whole camera picture at once. steps: the same in pieces, each giving way after about `ms` milliseconds (yield), the
  // picture as the generator's last value. One build at a time: the working canvases are shared.
  function build(mist, w, h, view) { const it = steps(mist, w, h, view, Infinity); let r = it.next(); while (!r.done) r = it.next(); return r.value; }
  function* steps(mist, w, h, view, ms) {       // view: {sc, ox, oy} in buffer pixels
    const S = root.EFMistScene, site = S.site, Z = root.EFMist.Z_MAX, mk = name => { let c = kept[name]; if (!c) c = kept[name] = document.createElement('canvas'); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return c; };
    const G = mk('g'), g = G.getContext('2d', { willReadFrequently: true }), large = mk('t'), lg = large.getContext('2d');
    g.clearRect(0, 0, w, h); lg.setTransform(1, 0, 0, 1, 0, 0); lg.clearRect(0, 0, w, h);
    // queued drawing is forced out before the time is looked at, so it is counted in the piece that caused it
    let since = performance.now(); const spent = () => { if (ms === Infinity) return false; g.getImageData(0, 0, 1, 1); return performance.now() - since > ms; };
    const P = (x, y, z) => [(x - y) * 60 * view.sc + view.ox, (x + y) * 30 * view.sc - z * 73.485 * view.sc + view.oy];
    const path = (c, pts) => { c.beginPath(); pts.forEach((p, i) => { const q = P(p[0], p[1], p[2]); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.closePath(); };
    // the ground, back to front, cell by cell with its height
    const STEP = 0.5, cx = [], cy = []; for (const [px, py] of [[0, 0], [w, 0], [0, h], [w, h]]) for (const z of [0, 4]) { const u = (px - view.ox) / (60 * view.sc), v = (py - view.oy + z * 73.485 * view.sc) / (30 * view.sc); cx.push((u + v) / 2); cy.push((v - u) / 2); }
    const x0 = Math.floor(Math.min(...cx)), x1 = Math.ceil(Math.max(...cx)), y0 = Math.floor(Math.min(...cy)), y1 = Math.ceil(Math.max(...cy)), nx = Math.round((x1 - x0) / STEP), ny = Math.round((y1 - y0) / STEP);
    const H = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) H.push(Math.max(-0.4, site.height(x0 + i * STEP, y0 + j * STEP)));
    const frame = { x0, y0, x1, y1 };
    g.fillStyle = 'rgb(' + mist.code((x0 + x1) / 2, (y0 + y1) / 2, frame).join() + ',0)'; g.fillRect(0, 0, w, h); g.lineWidth = 1;
    for (let d = 0; d <= nx + ny; d++) { for (let i = Math.max(0, d - ny + 1); i < Math.min(nx, d + 1); i++) { const j = d - i; if (j >= ny) continue; const x = x0 + i * STEP, y = y0 + j * STEP, at = (a, b) => H[(j + b) * (nx + 1) + i + a];
      const p = P(x, y, at(0, 0)); if (p[0] < -40 * view.sc * 2 || p[0] > w + 80 * view.sc || p[1] < -200 * view.sc || p[1] > h + 200 * view.sc) continue;
      g.fillStyle = g.strokeStyle = 'rgb(' + mist.code(x + STEP / 2, y + STEP / 2, frame).join() + ',0)'; path(g, [[x, y, at(0, 0)], [x + STEP, y, at(1, 0)], [x + STEP, y + STEP, at(1, 1)], [x, y + STEP, at(0, 1)]]); g.fill(); g.stroke(); }
      if (!(d & 15) && spent()) { yield; since = performance.now(); } }
    // the cells are flat colours: soften their steps, so the border of the mist has none
    lg.drawImage(G, 0, 0); g.save(); g.filter = 'blur(' + Math.max(1, 20 * view.sc).toFixed(1) + 'px)'; g.drawImage(large, 0, 0); g.restore(); lg.clearRect(0, 0, w, h);
    // a thing: its silhouette, filled with its foot place and the height of each row above that foot
    const stamp = (bx, by, bz, rect, paint, soft) => { const [l, t, r, b] = rect; if (r < 0 || l > w || b < 0 || t > h) return;
      // a small working surface of its own size class: copying out of a surface as large as the picture costs a full copy for every thing
      const ix = Math.floor(l - 2), iy = Math.floor(t - 2), nw = Math.ceil(r + 2) - ix, nh = Math.ceil(b + 2) - iy, side = Math.max(nw, nh) <= 96 ? 96 : Math.max(nw, nh) <= 256 ? 256 : 0;
      let tmp = large; if (side) { tmp = kept[side]; if (!tmp) { tmp = kept[side] = document.createElement('canvas'); tmp.width = tmp.height = side; } }
      const tg = tmp.getContext('2d'), ox = side ? ix : 0, oy = side ? iy : 0; tg.setTransform(1, 0, 0, 1, 0, 0); tg.clearRect(ix - ox - 1, iy - oy - 1, nw + 2, nh + 2); tg.setTransform(1, 0, 0, 1, -ox, -oy); tg.save(); paint(tg); tg.restore();
      const c = mist.code(bx, by, frame), foot = P(bx, by, bz)[1], gr = tg.createLinearGradient(0, foot, 0, foot - Z * 73.485 * view.sc);
      gr.addColorStop(0, 'rgb(' + c.join() + ',0)'); gr.addColorStop(1, 'rgb(' + c.join() + ',255)');
      tg.save(); tg.globalCompositeOperation = 'source-in';
      tg.fillStyle = gr; tg.fillRect(l - 2, t - 2, r - l + 4, b - t + 4); tg.restore();
      const sx = Math.max(0, ix), sy = Math.max(0, iy), sw = Math.min(w, ix + nw) - sx, sh = Math.min(h, iy + nh) - sy; if (sw > 0 && sh > 0) { g.save(); if (soft) g.filter = 'blur(' + soft.toFixed(1) + 'px)'; g.drawImage(tmp, sx - ox, sy - oy, sw, sh, sx, sy, sw, sh); g.restore(); } };
    const rect = r => [r[0] * view.sc + view.ox, r[1] * view.sc + view.oy, r[2] * view.sc + view.ox, r[3] * view.sc + view.oy];       // r: source px from the origin
    // the renderer's picture settings are borrowed for one piece at a time and are back before it gives way
    for (let n = 0; n < S.things.length;) {
      S.within({ sc: view.sc, ox: view.ox, oy: view.oy, W: w, H: h }, () => {
        while (n < S.things.length) { const a = S.things[n++]; if (a.only || a.rail || (a.o && root.EFMistHide(a.o))) continue; const bx = (a.b[0] + a.b[2]) / 2, by = (a.b[1] + a.b[3]) / 2, bz = a.t ? a.t.z : a.o ? a.o.z || 0 : a.b[4];
          stamp(bx, by, bz, rect(a.r), c => { c.lineJoin = c.lineCap = 'round'; a.draw(c, S.pen); }); if (!(n & 7) && spent()) break; }
      });
      if (n < S.things.length) { yield; since = performance.now(); }
    }
    // the works are drawn by the game in passes of their own: their volumes are cut out as whole boxes
    const PR = root.EFProgress; for (const [ax, ay, bx, by, top] of PR ? PR.IDS.map(id => { const b = PR.BOX[id]; return [b.min[0], b.min[1], b.max[0], b.max[1], b.max[2]]; }) : []) {
      const pts = []; for (const x of [ax, bx]) for (const y of [ay, by]) for (const z of [0, top]) pts.push(P(x, y, z)); const hull = root.EFRegionalKit.hull(pts);
      stamp((ax + bx) / 2, (ay + by) / 2, 0, [Math.min(...hull.map(p => p[0])), Math.min(...hull.map(p => p[1])), Math.max(...hull.map(p => p[0])), Math.max(...hull.map(p => p[1]))], c => { c.beginPath(); hull.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); }, Math.max(2, 40 * view.sc)); }
    // The road bridge stands above the water and would otherwise carry the river's mist. The deck takes the mist of the road it belongs to:
    // from a known end it is clear over the water, and over its last half it fades into whatever lies at the other end, without a hard edge.
    const br = site.bridge; if (br) { const dx = br.b[0] - br.a[0], dy = br.b[1] - br.a[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, nx = -uy * (br.w / 2 + 0.1), ny = ux * (br.w / 2 + 0.1);
      const beyond = (p, s) => { for (let d = 0; d <= 3; d += 0.5) { const q = [p[0] + s * ux * d, p[1] + s * uy * d]; if (root.EFMistKnown && root.EFMistKnown(...q) >= 0.99) return q; } return null; };
      const ka = beyond(br.a, -1), kb = beyond(br.b, 1), rgb = p => 'rgb(' + mist.code(p[0], p[1], frame).join() + ',0)', ends = [P(br.a[0], br.a[1], br.z), P(br.b[0], br.b[1], br.z)];
      const gr = g.createLinearGradient(ends[0][0], ends[0][1], ends[1][0], ends[1][1]);
      if (ka && !kb) { gr.addColorStop(0.5, rgb(ka)); gr.addColorStop(1, rgb(br.b)); } else if (kb && !ka) { gr.addColorStop(0, rgb(br.a)); gr.addColorStop(0.5, rgb(kb)); } else { gr.addColorStop(0, rgb(ka || br.a)); gr.addColorStop(1, rgb(kb || br.b)); }
      const pts = []; for (const p of [br.a, br.b]) for (const s of [-1, 1]) for (const z of [br.z - 0.14, br.z + 0.22]) pts.push(P(p[0] + nx * s, p[1] + ny * s, z)); const hull = root.EFRegionalKit.hull(pts);
      g.fillStyle = gr; g.beginPath(); hull.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); }
    return { width: w, height: h, frame, data: g.getImageData(0, 0, w, h).data };
  }
  const api = { build, steps, NATURE }; root.EFMistVisibility = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
