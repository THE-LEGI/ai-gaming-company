// TEST ONLY: object-name overlay of the registry (registry/, docs/OBJECT_REGISTRY.md). Off unless the address carries #ids=...;
// when off this file creates nothing: no element, no listener, no timer, and the frame loop of the page never calls it.
//   ids=1      automatic: assemblies below 150 % zoom, every registered object on screen above
//   ids=asm    assemblies only        ids=all   everything        ids=M,D   systems by their letter (see registry/INDEX.de.md)
//   idf=<text> only records whose ID or owner ID contains the text (for example idf=asm.bankgate)
// It only READS window.EFWorldPage (S, R.P, cam) in its own animation frame and never calls a method that changes camera, simulation
// or renderer. Taps are observed passively (no preventDefault, no stopPropagation), so the page receives every input as before.
// Positions: the anchor of the record in world tiles at the simulation time of the frame, through the renderer's own projection R.P.
'use strict';
(function () {
  const hash = Object.fromEntries(location.hash.slice(1).split('&').filter(Boolean).map(s => s.split('=').map(decodeURIComponent)));
  if (!hash.ids || hash.ids === '0' || !window.EFRegistryPack) return;
  const O = window.EFOverlay = { ready: false, shown: [], selected: null, draws: 0, taps: 0, error: null };
  const COL = ['#ffd23f', '#7fd4ff', '#9be37a', '#d9a6ff', '#ff9d6b', '#b8c2cc', '#ffffff'];
  let T = null, cv = null, g = null, info = null; const fns = new Map();
  const fn = e => fns.get(e) || fns.set(e, new Function('D', 'S', 'site', 'people', 'top', 'return (' + e + ')')).get(e), top = b => [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, b.max[2]];
  // pose of a point of a moving body of the level-40 mine (local tiles at the rest pose of the model -> local tiles now)
  function pose(p, body, st, D) { const T = D.tip, PM = D.plots.mine, r = T_rest; let x = p[0], y = p[1], z = p[2];
    const turn = (px, pz, a) => { const lx = x - px, lz = z - pz; x = px + lx * Math.cos(a) + lz * Math.sin(a); z = pz - lx * Math.sin(a) + lz * Math.cos(a); };
    switch (body) {
      case 'cage': z += st.cageZ - r.cageZ; break; case 'counter': z += st.counterZ - r.counterBase; break;
      case 'tub': case 'door': x += st.tubX - r.tubX; z += st.tubZ - r.tubZ; turn(st.tubX + T.tubL / 2 + 0.005, st.tubZ, st.tilt); break;
      case 'cradle': turn(T.pivot[0] - PM[0], T.pivot[1], st.tilt); break;
      case 'gate': y -= st.gate * D.hopM.gate.stroke; break;
      case 'bankgate': { const h = [T.bankGate.hinge[0] - PM[0], T.bankGate.hinge[1] - PM[1]], a = st.bankGate * Math.PI / 2, dx = x - h[0], dy = y - h[1]; x = h[0] + dx * Math.cos(a) + dy * Math.sin(a); y = h[1] - dx * Math.sin(a) + dy * Math.cos(a); break; }
      case 'ram_head': case 'pawl': x += st.ram - r.ram; break; case 'ram_tube': x += Math.min(Math.max(st.ram - r.ram, 0), T.ram.tube); break;
      case 'keps_n': x -= (1 - st.keps) * D.hoist.keps.stroke; break; case 'keps_p': x += (1 - st.keps) * D.hoist.keps.stroke; break;
    } return [x + PM[0], y + PM[1], z]; }
  let T_rest = null;
  function points(W) { const S = W.S, D = S.D, m = S.mine, PM = D.plots.mine, out = [], z = W.cam ? W.cam.z : 1, mode = hash.ids, sys = /^[A-Z](,[A-Z])*$/.test(mode) ? mode.split(',') : null;
    const st = { cageZ: S.cageFloor(), counterZ: S.counterPose().z, tubX: m.tubX - PM[0], tubZ: S.tubPose().pz, tilt: m.tilt, gate: m.gate, bankGate: m.bankGate, keps: m.keps, ram: m.ram - PM[0] }, on = {};
    for (const k of Object.keys(T.when)) on[k] = !!new Function('D', 'return (' + T.when[k] + ')')(D);
    for (const it of T.items) { if (on[it[7]] === false) continue; if (sys ? !sys.includes(it[7]) : mode === 'asm' ? it[4] !== 0 : mode === 'all' ? false : z < 1.5 && it[4] !== 0) continue;
      if (hash.idf && it[1].indexOf(hash.idf) < 0 && it[8].indexOf(hash.idf) < 0) continue;
      let p; const a = it[6]; if (a.m) { p = pose(a.m, a.b, st, D); if (p[2] < -0.05 && a.b) continue; } else { try { p = fn(a.e)(D, S, W.site, W.people, top); } catch (e) { continue; } }
      const q = W.R.P(p); if (!(q[0] > -20 && q[0] < cv.width + 20 && q[1] > -20 && q[1] < cv.height + 20)) continue; out.push({ it, p, x: q[0], y: q[1] }); }
    return out; }
  function draw() { const W = window.EFWorldPage; if (!W || !T) return; const base = document.getElementById('cv'); if (cv.width !== base.width || cv.height !== base.height) { cv.width = base.width; cv.height = base.height; }
    const k = cv.width / (base.getBoundingClientRect().width || cv.width), list = points(W), boxes = [], fs = Math.round(11 * k); g.clearRect(0, 0, cv.width, cv.height); g.font = '600 ' + fs + 'px system-ui,Arial,sans-serif'; g.textBaseline = 'middle';
    list.sort((a, b) => a.it[4] - b.it[4] || a.y - b.y);
    for (const o of list) { const sel = O.selected === o.it[1], r = (sel ? 6 : 3.5) * k; g.fillStyle = '#000'; g.beginPath(); g.arc(o.x, o.y, r + 1.5 * k, 0, 7); g.fill(); g.fillStyle = sel ? '#ff4fd8' : COL[o.it[4]]; g.beginPath(); g.arc(o.x, o.y, r, 0, 7); g.fill(); }
    for (const o of list) { const sel = O.selected === o.it[1], full = o.it[0] + ' ' + o.it[2], short = o.it[0]; o.label = null;
      for (const t of sel ? [full] : [full, short]) { const w = g.measureText(t).width + 8 * k, h = fs + 6 * k; let ok = false, bx = 0, by = 0;
        for (const [dx, dy] of [[6 * k, -h / 2], [-w - 6 * k, -h / 2], [-w / 2, -h - 6 * k], [-w / 2, 6 * k]]) { bx = o.x + dx; by = o.y + dy; if (sel || !boxes.some(b => bx < b[0] + b[2] && bx + w > b[0] && by < b[1] + b[3] && by + h > b[1])) { ok = true; break; } }
        if (!ok) continue; boxes.push([bx, by, w, h]); g.fillStyle = sel ? 'rgba(90,10,70,.92)' : 'rgba(8,14,20,.78)'; g.fillRect(bx, by, w, h); g.fillStyle = sel ? '#fff' : COL[o.it[4]]; g.fillText(t, bx + 4 * k, by + h / 2 + k * 0.5); o.label = t; break; } }
    O.shown = list.map(o => ({ nr: o.it[0], id: o.it[1], de: o.it[2], x: o.x, y: o.y, world: o.p, label: o.label })); O.draws++; O.simTime = W.S.t; }
  function select(id) { O.selected = id; const it = id && T.items.find(i => i[1] === id); if (!it) { info.style.display = 'none'; return null; }
    const own = T.items.find(i => i[1] === it[8]); info.style.display = 'block'; info.textContent = it[0] + '  ' + it[2] + '\n' + it[1] + '\n' + it[3] + '\n' + T.classes[it[4]] + ' · Status: ' + T.status[it[5]] + (it[8] ? '\ngehört zu: ' + (own ? own[0] + ' ' + own[2] : it[8]) : ''); return it; }
  O.select = select; O.draw = draw; O.hit = (x, y) => { const k = cv.width / (cv.getBoundingClientRect().width || cv.width); let best = null, bd = 26 * k; for (const o of O.shown) { const d = Math.hypot(o.x - x, o.y - y); if (d < bd) { bd = d; best = o; } } return best; };
  function start() {
    cv = document.createElement('canvas'); cv.id = 'idsLayer'; cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:5'; g = cv.getContext('2d');
    info = document.createElement('div'); info.id = 'idsInfo'; info.style.cssText = 'position:fixed;left:8px;top:calc(58px + env(safe-area-inset-top));max-width:78%;padding:8px 10px;border-radius:10px;background:#101a24f2;border:1px solid #ff4fd8;color:#fff;font:13px/1.35 system-ui,Arial,sans-serif;white-space:pre-wrap;pointer-events:none;z-index:6;display:none';
    document.body.appendChild(cv); document.body.appendChild(info);
    let down = null; const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
    addEventListener('pointerdown', e => { down = e.isPrimary ? { x: e.clientX, y: e.clientY, t: performance.now(), on: e.target && e.target.id === 'cv' } : null; }, { capture: true, passive: true });
    addEventListener('pointerup', e => { if (!down || !e.isPrimary) return; const d = down; down = null; if (!d.on || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8 || performance.now() - d.t > 400) return; const p = at(e), h = O.hit(p[0], p[1]); O.taps++; select(h ? h.id : null); }, { capture: true, passive: true });
    const loop = () => { requestAnimationFrame(loop); if (!document.hidden) { try { draw(); } catch (e) { O.error = String(e); } } }; requestAnimationFrame(loop); O.ready = true; }
  const bin = atob(window.EFRegistryPack), bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  if (typeof DecompressionStream === 'undefined') { O.error = 'DecompressionStream missing'; return; }
  new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).json().then(t => { T = t; T_rest = t.rest; O.table = t; if (document.body) start(); else addEventListener('DOMContentLoaded', start); }, e => { O.error = String(e); });
})();
