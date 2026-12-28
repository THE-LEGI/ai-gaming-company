// runs inside the page: compares the flat-colour test view with the solid that geometry says is visible at each sample point
module.exports = function orderCheck(opt) {
  const E = EFWorldPage, R = E.R, S = E.S, LB = EFLoadBay, CLS = R.bay.CLS; R.ui.bayDiag = true; R.ui.faults = opt.faults || {}; R.draw(0);
  const cv = document.querySelector('canvas'), W = cv.width, H = cv.height, img = cv.getContext('2d').getImageData(0, 0, W, H).data; R.ui.bayDiag = false; R.ui.faults = {};
  const o = R.P([0, 0, 0]), ex = R.P([1, 0, 0]), kx = ex[0] - o[0], ky = ex[1] - o[1];
  const list = LB.solids(S).filter(q => q.grp !== 'hall' && q.grp !== 'table' && !(q.it && q.it.owner === 'table' && !R.bay.inBay(q.it)));
  const cls = q => q.it ? 'i' + q.it.id : q.grp === 'runway' ? 'runway' : q.grp === 'crane' ? 'crane' : q.grp === 'bar' ? 'bar' : q.grp === 'tong' ? (q.jaw ? (q.toe ? 'toe' : 'jaw') + (q.jaw < 0 ? 'Hall' : 'Road') : 'frame') : q.id === 'bed' ? 'bed' : q.id === 'cab' ? 'cab' : q.id === 'heat shield' ? 'shield' : q.id === 'wheel' ? 'wheel' : q.post ? 'post' : null;
  const known = { runway: 1, crane: 1, bar: 1, frame: 1, jawHall: 1, jawRoad: 1, toeHall: 1, toeRoad: 1, bed: 1, cab: 1, shield: 1, wheel: 1, post: 1 };
  const seen = (x, y) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return undefined; const i = (y * W + x) * 4, r = img[i], g_ = img[i + 1], b = img[i + 2]; if (r === 250) return 'i' + (g_ << 8 | b); if (b === 90 && (r - 20) % 12 === 0 && g_ === 100 + ((r - 20) / 12 * 37 + 11) % 97) return CLS[(r - 20) / 12]; if (r === 0 && g_ === 0 && b === 0) return 'none'; return undefined; };
  const want = (x, y) => { const a = (x - o[0]) / kx, b = (y - o[1]) / ky, h = LB.rayHit(list, [(a + b) / 2, (b - a) / 2]); return h ? cls(h) : 'none'; };
  const ok = c => c === 'none' || known[c] || (c && c[0] === 'i');
  let n = 0, bad = 0; const pairs = {}, step = opt.step || 3, box = opt.box.map(p => R.P(p)), x0 = Math.min.apply(null, box.map(p => p[0])), x1 = Math.max.apply(null, box.map(p => p[0])), y0 = Math.min.apply(null, box.map(p => p[1])), y1 = Math.max.apply(null, box.map(p => p[1]));
  for (let y = Math.max(0, y0); y < Math.min(H, y1); y += step) for (let x = Math.max(0, x0); x < Math.min(W, x1); x += step) { const s = seen(x, y), w = want(x, y); if (!ok(s) || !ok(w)) continue; if (s === 'none' && w === 'none') continue; n++; if (s === w) continue;
    let near = false; for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2], [2, 2], [-2, -2], [2, -2], [-2, 2], [4, 0], [-4, 0], [0, 4], [0, -4]]) if (seen(x + dx, y + dy) === w || want(x + dx, y + dy) === s) { near = true; break; }
    if (!near) { bad++; const k = 'drawn ' + s + ' / expected ' + w; pairs[k.replace(/i\d+/g, 'ingot')] = (pairs[k.replace(/i\d+/g, 'ingot')] || 0) + 1; } }
  return { n, bad, pct: n ? 100 * bad / n : 0, top: Object.entries(pairs).sort((a, b) => b[1] - a[1]).slice(0, 6), t: S.t, ph: S.crane.ph, cycles: R.bay.stats.cycles };
};
