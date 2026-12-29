// TASK-002a: rendered visibility of the set-down on the carrier.
// For both stacks, at 250 % and 300 %, every 1/60 s from the final approach to the early lift of the empty tongs, two targets are counted:
//   side - the road-side (camera-facing) long face of the lowest ingot of the stack, without its two notch recesses (the toes mate there)
//   toe  - the two toes of the road-side jaw
// visible   = pixels of the NORMAL view that change when the target alone is filled with a marker colour (so every part, person, prop, light
//             or effect that the normal drawing puts in front of the target counts as cover; the order is the real one)
// reference = pixels that change in the same way when only the part that carries the target is drawn, same pose, camera and resolution (for the toe this is its
//             own jaw, because the toe is welded to the foot of the arm; that face is not a free surface)
// A sample whose target touches the edge of the picture is rejected. Desktop headless browser; not a phone.
'use strict';
const path = require('path'), ROOT = path.join(__dirname, '..');
const OPT = { stages: [2, 2, 2], speed: 1, trucks: true, ore: true, stop: false, seed: 7 }, FRAME = [14.7, 9.9, 0.5];
// carrier layouts for the study: both places moved d towards the tail, the stop moved d forward (crane targets unchanged), flanking posts, hinges and latch moved with the places
function shifted(d) { if (!d) return null; delete globalThis.EF_TRUCK_FIX; const T = require(path.join(ROOT, 'tools/handover/mech/design.js')).design(2, 2, 2).truck, rear = Math.max(-1.47, +(-0.84 - d).toFixed(3)), tail = rear - (-1.45) >= 0.15;
  const posts = (tail ? [[-1.45, -1, 0.34], [-1.45, 1, 0.34]] : []).concat([[rear, -1, 0.34], [-d, -1, 0.62], [rear, 1, 0.58], [-d, 1, 0.34], [+(0.74 - d).toFixed(3), 1, 0.62]]);
  return { places: [-0.42, 0.42].map(x => +(x - d).toFixed(3)), stopX: T.stopX - 0.5 + d, posts, bars: [{ hinge: [rear, 0.57], z: 0.515, stow: 0 }, { hinge: [+(0.74 - d).toFixed(3), 0.57], z: 0.555, stow: Math.PI }], latch: [-d, -0.57] }; }
// the carrier as it was before TASK-002a (commit ed337bb): places, stop, posts and bars; drawn by the current code
function previous() { delete globalThis.EF_TRUCK_FIX; const T = require(path.join(ROOT, 'tools/handover/mech/design.js')).design(2, 2, 2).truck;
  return { places: [-0.42, 0.42], stopX: T.stopX - 0.5, posts: [[-1.45, -1, 0.34], [-0.84, -1, 0.34], [0, -1, 0.62], [-1.45, 1, 0.34], [-0.84, 1, 0.58], [0, 1, 0.34], [0.74, 1, 0.62]], bars: [{ hinge: [-0.84, 0.57], z: 0.515, stow: 0 }, { hinge: [0.74, 0.57], z: 0.555, stow: Math.PI }], latch: [0, -0.57] }; }
// time at which the crane starts to carry the first stack to the carrier, from a plain run of the simulation with the same layout
function startTime(fix, opt) { if (fix) globalThis.EF_TRUCK_FIX = fix; else delete globalThis.EF_TRUCK_FIX; const Sim = require(path.join(ROOT, 'tools/handover/mech/sim.js')), S = Sim.create(Object.assign({}, OPT, opt || {})); delete globalThis.EF_TRUCK_FIX;
  for (let i = 0; i < 900 * 120; i++) { S.step(); const J = S.crane.job; if (J && J.kind === 'load' && S.crane.ph === 'toDst') return Math.floor(S.t); } throw new Error('no loading job found'); }
// runs in the page
function inPage(cfg) { const E = EFWorldPage, R = E.R, S = E.S, LB = EFLoadBay, D = S.D, I = D.ING, cv = document.querySelector('canvas'), g = cv.getContext('2d'), W = cv.width, H = cv.height, ui = R.ui, out = [], noise = [];
  E.still(); E.cam.place(R.P(cfg.frame), cfg.zoom); for (let k = 0; k < 20; k++) E.frame(1e-7);
  const rect = pts => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of pts) { const q = R.P(p); x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); } x0 = Math.floor(x0) - 6; y0 = Math.floor(y0) - 6; x1 = Math.ceil(x1) + 6; y1 = Math.ceil(y1) + 6; return { x: x0, y: y0, w: x1 - x0, h: y1 - y0, clip: x0 < 0 || y0 < 0 || x1 > W || y1 > H }; };
  const corners = b => { const a = []; for (let i = 0; i < 8; i++) a.push([i & 1 ? b[3] : b[0], i & 2 ? b[4] : b[1], i & 4 ? b[5] : b[2]]); return a; };
  const grab = r => g.getImageData(r.x, r.y, r.w, r.h).data, draw = (mark, only, diag) => { ui.bayMark = mark; ui.bayOnly = only; ui.bayDiag = diag; R.draw(0); ui.bayMark = null; ui.bayOnly = null; ui.bayDiag = false; };
  const diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) > 10 || Math.abs(a[i + 1] - b[i + 1]) > 10 || Math.abs(a[i + 2] - b[i + 2]) > 10) n++; return n; }, magenta = a => { let n = 0; for (let i = 0; i < a.length; i += 4) if (a[i] > 200 && a[i + 1] < 60 && a[i + 2] > 200) n++; return n; };
  const one = (r, mark, only) => { if (r.clip) return [0, 0, 1]; draw(null, null, false); const a = grab(r); draw(mark, null, false); const b = grab(r); draw(null, only, true); const c0 = grab(r); draw(mark, only, true); const c = grab(r); return [diff(a, b), diff(c0, c), 0]; };
  let steps = 0, z0 = null, seen = {}, lastPlace = -1;
  while (steps < cfg.maxSteps) { const cr = S.crane, J = cr.job; let want = false, inSide = false, inToe = false, gap = null, rise = null;
    if (J && J.kind === 'load') { const low = J.ids[0]; gap = low.p[2] - I.h / 2 - S.truck.bedZ(); lastPlace = J.place;
      if (cr.ph !== 'retract') z0 = null; else if (z0 === null) z0 = cr.claw()[2]; rise = z0 === null ? 0 : cr.claw()[2] - z0;
      inSide = (cr.ph === 'lowerDst' && gap <= I.h) || cr.ph === 'transfer' || cr.ph === 'open'; inToe = cr.ph === 'open' || (cr.ph === 'retract' && rise <= I.h); want = inSide || inToe; }
    else if (lastPlace === 1 && seen[1]) break;
    if (!want) { S.step(); steps++; continue; }
    E.frame(1 / 60); steps += 2; const c2 = S.crane, J2 = c2.job; if (!J2 || J2.kind !== 'load') continue; const low = J2.ids[0], k = J2.place; seen[k] = 1;
    const rec = { k: k + 1, t: +S.t.toFixed(3), ph: c2.ph, gap: +(low.p[2] - I.h / 2 - S.truck.bedZ()).toFixed(4), grip: +c2.grip.toFixed(2), rise: +(z0 === null ? 0 : c2.claw()[2] - z0).toFixed(4) };
    if (inSide) rec.side = one(rect(corners([low.p[0] - I.lx / 2, low.p[1] - I.ly / 2, low.p[2] - I.h / 2, low.p[0] + I.lx / 2, low.p[1] + I.ly / 2, low.p[2] + I.h / 2])), { side: low.id }, { it: low.id });
    if (inToe) { const pts = []; for (const q of LB.solids(S)) if (q.grp === 'tong' && q.jaw > 0) for (const p of corners(q.b)) pts.push(p); rec.toe = one(rect(pts), { toe: true }, { jaw: true }); }
    if (noise.length < 6 && (rec.side || rec.toe)) { const r = rect(corners([low.p[0] - 0.6, low.p[1] - 0.6, low.p[2] - 0.3, low.p[0] + 0.6, low.p[1] + 0.6, low.p[2] + 0.6])); if (!r.clip) { draw(null, null, false); const a = grab(r); draw(null, null, false); noise.push(diff(a, grab(r))); } }
    out.push(rec); }
  draw(null, null, false); return { out, noise, px: R.P([1, 0, 0])[0] - R.P([0, 0, 0])[0], canvas: [W, H], end: S.t }; }
// measure one page: returns { zoom: { samples, noise } }
async function measure(browser, html, o) { o = o || {}; const res = {}, t0 = startTime(o.fix, o.opt);
  for (const zoom of o.zooms || [2.5, 3]) { const p = await browser.newPage({ viewport: o.viewport || { width: 412, height: 915 }, deviceScaleFactor: o.dpr || 3 }), errs = []; p.on('pageerror', e => errs.push(e.message));
    if (o.fix) await p.addInitScript(f => { globalThis.EF_TRUCK_FIX = f; }, o.fix);
    await p.goto('file://' + html + '#manual=1&calm=1&q=' + (o.q || 'STANDARD') + '&t=' + t0 + (o.hash ? '&' + o.hash : '')); await p.waitForFunction(() => window.EFWorldPage, null, { timeout: 180000 });
    const r = await p.evaluate(inPage, { frame: o.frame || FRAME, zoom, maxSteps: 60 * 120 }); await p.close(); if (errs.length) throw new Error('page error: ' + errs[0]); res[zoom] = r; }
  return res; }
// summary of one target over its window: worst and mean share, the worst sample, counts
function summary(samples, key, k, filter) { const a = samples.filter(s => s.k === k && s[key] && (!filter || filter(s))); if (!a.length) return { n: 0, min: 0, mean: 0, clipped: 0, worst: null };
  let min = 2, sum = 0, worst = null, clipped = 0, n = 0; for (const s of a) { const [num, den, clip] = s[key]; if (clip || den < 1) { clipped++; continue; } const f = num / den; n++; sum += f; if (f < min) { min = f; worst = s; } }
  return { n, min: n ? min : 0, mean: n ? sum / n : 0, clipped, worst, minDen: Math.min.apply(null, a.filter(s => !s[key][2]).map(s => s[key][1])) }; }
module.exports = { shifted, previous, startTime, measure, summary, inPage, OPT, FRAME };
