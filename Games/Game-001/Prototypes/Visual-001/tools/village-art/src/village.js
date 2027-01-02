// Village art: registry of the buildings. A building is {box, height, plan(ctx), draw(G, ctx), move?(G, ctx)}:
//   draw: everything that stands still (kept in the renderer's ground tiles); move: only what moves or changes with the host's state.
// o.env (all supplied by the host, nothing is kept here): region, occupied 0..1, active, t, notify ('news'|'return'|'wish'), reducedMotion.
(function (root) {
  'use strict';
  const V = root.EFVillageKit || require('./kit.js'), Kit = root.EFEIKit || require('../../early-industry/src/kit.js');
  const TYPES = {};
  function add(type, def) { TYPES[type] = Object.assign({ phase: 1, box: [-1, -1, 1, 1], height: 2, cart: false, needs: null, occupants: 0 }, def); }
  const seedOf = id => { let h = 7; for (const ch of String(id)) h = (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0; return h % 9973; };
  function context(o) { const T = TYPES[o.type.slice(3)], e = o.env || {}, region = V.region(e.region), seed = seedOf(o.id);
    const ctx = { o, T, e, region, pal: V.REGION[region], seed, t: e.reducedMotion ? 0 : e.t || 0, occupied: e.occupied === undefined ? 1 : V.clamp(e.occupied, 0, 1), active: !!e.active };
    ctx.plan = T.plan ? T.plan(ctx) : {}; return ctx; }
  function object(type, opt) {
    if (!TYPES[type]) throw new Error('unknown village building ' + type);
    if (!opt || !opt.id) throw new Error('a building needs a stable id');
    return { type: 'vl_' + type, id: opt.id, x: opt.x || 0, y: opt.y || 0, z: opt.z || 0, axis: opt.axis === 'y' ? 'y' : 'x', env: Object.assign({}, opt.state, { region: V.region(opt.region) }) };
  }
  // footprint on the ground, as the parcel has it; axis 'y' mirrors the building (the rule of EFProcGenCatalog.box)
  function footprint(o) { const b = TYPES[o.type.slice(3)].box; return o.axis === 'y' ? [o.x + b[1], o.y + b[0], o.x + b[3], o.y + b[2]] : [o.x + b[0], o.y + b[1], o.x + b[2], o.y + b[3]]; }
  // the pen of this object; a mirrored building swaps a and b, which keeps the painting order (same depth a + b)
  function pen(K, c, o) {
    const G = penFor(K, c, o); G.drop = (a, b) => dropAt(o.env && o.env.base, a, b); return G;
  }
  function penFor(K, c, o) {
    if (o.axis !== 'y') return Kit.pen(K, c, [o.x, o.y, o.z]);
    const M = Object.create(K); Object.defineProperty(M, 'sc', { get: () => K.sc }); M.P = p => K.P([o.x + (p[1] - o.y), o.y + (p[0] - o.x), p[2]]); M.lit = (rgb, n) => K.lit(rgb, n && [n[1], n[0], n[2]]);
    return Kit.pen(M, c, [o.x, o.y, o.z]);
  }
  // ---- standing on real ground. The host owns the terrain and levels it (claude2); this only seats the drawing so that it neither
  // floats nor sinks on what is left over: z = the highest ground under the parcel, the foundation course reaches down to the rest.
  const DEEPEST = 0.3, GRID = 0.25;
  function dropAt(B, a, b) { if (!B) return 0; const i = Math.max(0, Math.min(B.nx - 1, Math.round((a - B.a0) / GRID))), j = Math.max(0, Math.min(B.ny - 1, Math.round((b - B.b0) / GRID))); return B.d[j * B.nx + i]; }
  function seat(o, height) {
    const box = TYPES[o.type.slice(3)].box, a0 = box[0] - 0.1, b0 = box[1] - 0.1, nx = Math.ceil((box[2] + 0.1 - a0) / GRID) + 1, ny = Math.ceil((box[3] + 0.1 - b0) / GRID) + 1, h = [];
    const at = (a, b) => o.axis === 'y' ? height(o.x + b, o.y + a) : height(o.x + a, o.y + b), clampA = a => V.clamp(a, box[0], box[2]), clampB = b => V.clamp(b, box[1], box[3]);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) h.push(at(clampA(a0 + i * GRID), clampB(b0 + j * GRID)));
    const z = Math.max(...h), fall = z - Math.min(...h);
    o.z = z; o.env.base = { a0, b0, nx, ny, d: h.map(v => +Math.min(DEEPEST, z - v).toFixed(3)) };
    return { z, fall: +fall.toFixed(3), needsLevelling: fall > DEEPEST };
  }
  const lightness = K => V.clamp((K.env.dark - 0.18) / 0.3, 0, 1);
  function paint(K, c, o) { const ctx = context(o), G = pen(K, c, o); c.save(); c.lineJoin = c.lineCap = 'round'; ctx.T.draw(G, ctx); c.restore(); }
  function paintLive(K, g, o) {
    const ctx = context(o), G = pen(K, g, o), dark = lightness(K), P = ctx.plan; g.save(); g.lineJoin = g.lineCap = 'round';
    // windows: as many are lit as the home is occupied; which ones stays the same for a building
    if (dark > 0) (P.windows || []).forEach((w, i) => { if (ctx.occupied > 0 && V.hash(ctx.seed, i + 60) < ctx.occupied * 0.9 + (i === 0 ? 1 : 0)) V.glass(G, w, dark); });
    for (const [i, p] of (P.smoke || []).entries()) V.smoke(G, p, ctx.t, ctx.T.occupants ? (ctx.occupied > 0 ? 1 : 0) : (ctx.active ? 1 : 0), ctx.seed + i);
    if (ctx.T.move) ctx.T.move(G, ctx);
    if (ctx.e.notify && P.notice) notice(G, K, P.notice, ctx.e.notify, ctx.e.reducedMotion ? 0 : ctx.t);
    g.restore();
  }
  const NOTICE = { news: [224, 158, 52], return: [84, 164, 104], wish: [88, 138, 204] };
  function notice(G, K, p, kind, t) { const c = G.c, q = G.px([p[0], p[1], p[2] + 0.06 * Math.sin(t * 2.2)]), r = Math.max(7, 13 * G.s), col = NOTICE[kind] || NOTICE.news;
    c.fillStyle = 'rgb(' + col.join() + ')'; c.strokeStyle = '#fff6e4'; c.lineWidth = Math.max(1, r * 0.17); c.beginPath(); c.moveTo(q[0], q[1]); c.bezierCurveTo(q[0] - r * 0.3, q[1] - r, q[0] - r, q[1] - r * 1.3, q[0] - r, q[1] - r * 2.1); c.arc(q[0], q[1] - r * 2.1, r, Math.PI, 0); c.bezierCurveTo(q[0] + r, q[1] - r * 1.3, q[0] + r * 0.3, q[1] - r, q[0], q[1]); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#fff6e4'; const y = q[1] - r * 2.1; c.beginPath(); if (kind === 'return') { c.moveTo(q[0] - r * 0.55, y); c.lineTo(q[0] + r * 0.1, y - r * 0.5); c.lineTo(q[0] + r * 0.1, y + r * 0.5); c.closePath(); c.fill(); c.fillRect(q[0], y - r * 0.17, r * 0.55, r * 0.34); }
    else if (kind === 'wish') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? 0.26 : 0.62; c[i ? 'lineTo' : 'moveTo'](q[0] + Math.cos(a) * k * r, y + Math.sin(a) * k * r); } c.fill(); }
    else { c.moveTo(q[0] - r * 0.55, y); c.lineTo(q[0], y - r * 0.55); c.lineTo(q[0] + r * 0.55, y); c.lineTo(q[0] + r * 0.38, y); c.lineTo(q[0] + r * 0.38, y + r * 0.48); c.lineTo(q[0] - r * 0.38, y + r * 0.48); c.lineTo(q[0] - r * 0.38, y); c.closePath(); c.fill(); } }
  function lights(o) { const ctx = context(o), dark = ctx.occupied > 0 || ctx.active, mirror = p => o.axis === 'y' ? [o.x + p[1], o.y + p[0], o.z + p[2]] : [o.x + p[0], o.y + p[1], o.z + p[2]];
    return dark ? (ctx.plan.lamps || []).map(p => [mirror(p), 1.1, '#ffbe6e', 0.62]) : []; }
  // shoreline buildings, local [a, b], as settlement-world 10G.3 (EFWorldSites.SHORE) has them. wet: water of the kind everywhere;
  // dry: foundation, never water; walk: the way from the door, dry. Between dry and wet lies the shoreline: either.
  const SHORE = { fishing_hut: { wet: [[-0.34, 0.24, 0.8, 1]], dry: [[-1, -1, 1, -0.3], [-0.92, -0.3, 0.34, 0]], walk: [[-0.06, -0.08], [-0.06, 0.04], [-1, 0.04]] },
    // mill: 10G.3 asks for water along the whole side (a 0.5..1.3, b -1.3..1.3), which no bank of the test world gives; here: under the wheel
    watermill: { wet: [[0.67, -0.8, 0.97, 0.8]], dry: [[-1.3, -1.3, 0.4, 1.3]], walk: [[-0.72, 0.75], [-0.72, 1.3]] } };
  const samples = r => { const out = [], nx = Math.max(1, Math.ceil((r[2] - r[0]) / 0.25)), ny = Math.max(1, Math.ceil((r[3] - r[1]) / 0.25)); for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) out.push([r[0] + (r[2] - r[0]) * i / nx, r[1] + (r[3] - r[1]) * j / ny]); return out; };
  // other shores, without any made water. lake: the jetty above. short: the water begins farther out, the boat lies along the bank.
  // river: the same short landing in running water. store: no water within reach, a net store with drying racks and no boat.
  const LANDING = { wet: [[-0.5, 0.66, 0.8, 1]], dry: SHORE.fishing_hut.dry, walk: SHORE.fishing_hut.walk };
  const HUTS = { lake: Object.assign({ needs: 'still' }, SHORE.fishing_hut), short: Object.assign({ needs: 'still' }, LANDING), river: Object.assign({ needs: 'flowing' }, LANDING),
    store: { needs: null, wet: [], dry: SHORE.fishing_hut.dry.concat([[-0.34, 0.24, 0.8, 1]]), walk: SHORE.fishing_hut.walk } };
  const shoreOf = o => o.type === 'vl_fishing_hut' ? HUTS[o.env && o.env.shore] || HUTS.lake : SHORE[o.type.slice(3)];
  // the fishing hut that suits this ground, without moving it: the first variant and turning that passes the check
  function fit(o, world) { for (const shore of ['lake', 'short', 'river', 'store']) for (const axis of ['x', 'y']) {
      const t = Object.assign({}, o, { axis, env: Object.assign({}, o.env, { shore }) }); if (!check(t, { water: world.water }).length) return { shore, axis }; }
    return null; }
  // what the parcel and the world must offer; water(x, y) -> 'flowing' | 'still' | null
  function check(o, world) {
    const T = TYPES[o.type.slice(3)], ctx = context(o), out = [], P = ctx.plan, f = footprint(o);
    const at = p => o.axis === 'y' ? [o.x + p[1], o.y + p[0]] : [o.x + p[0], o.y + p[1]];
    const S = shoreOf(o), need = S && S.needs !== undefined ? S.needs : T.needs, water = p => world && world.water ? world.water(...at(p)) : null;
    if (S) { const name = o.type.slice(3);
      if (!S.wet.every(r => samples(r).every(p => water(p) === need))) out.push(name + ' needs ' + need + ' water under its whole ' + (name === 'watermill' ? 'wheel side' : 'jetty'));
      if (S.dry.some(r => samples(r).some(water))) out.push(name + ' foundation stands in water');
      if (S.walk.some((p, i) => i && samples([0, 0, 1, 0]).some(([k]) => water([S.walk[i - 1][0] + (p[0] - S.walk[i - 1][0]) * k, S.walk[i - 1][1] + (p[1] - S.walk[i - 1][1]) * k])))) out.push(name + ' way to the door runs through water'); }
    for (const other of (world && world.others) || []) { if (other === o) continue; const g = footprint(other); if (f[0] < g[2] - 1e-6 && g[0] < f[2] - 1e-6 && f[1] < g[3] - 1e-6 && g[1] < f[3] - 1e-6) out.push('overlaps ' + other.id); }
    if (world && world.height) { const h = [[f[0], f[1]], [f[2], f[1]], [f[0], f[3]], [f[2], f[3]]].filter(p => !(world.water && world.water(p[0], p[1]))).map(p => world.height(p[0], p[1])); if (h.length && Math.max(...h) - Math.min(...h) > 0.15) out.push('ground not level: ' + (Math.max(...h) - Math.min(...h)).toFixed(2) + ' tiles'); }
    // no part of the parcel on a road (roadDist: distance to the nearest road edge, below 0 on it)
    if (world && world.roadDist) { let on = false; for (let x = f[0]; x <= f[2] + 1e-6 && !on; x += (f[2] - f[0]) / 8) for (let y = f[1]; y <= f[3] + 1e-6; y += (f[3] - f[1]) / 8) if (world.roadDist(x, y) < -0.05) { on = true; break; } if (on) out.push('parcel lies on a road'); }
    return out;
  }
  // The renderer repaints what stands in front of a moving thing in every picture, so the standing picture of each building is
  // kept as a sprite. Key: building, scale, sub-pixel position, snow, and the light in coarse steps (the sun moves all the time).
  const kept = new Map(), BUDGET = 4e6, LARGEST = 1.5e6; let used = 0, hits = 0, misses = 0;
  function sprite(K, c, o) {
    const L = K.lightK; if (typeof OffscreenCanvas === 'undefined' || !c.drawImage || !L || !L.L) return false;
    const T = TYPES[o.type.slice(3)], f = footprint(o), z = o.z || 0, sx = -L.L[0] / L.lz * T.height, sy = -L.L[1] / L.lz * T.height, m = 40 * K.sc + 4;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of [[f[0], f[1]], [f[2], f[1]], [f[0], f[3]], [f[2], f[3]]]) for (const p of [[x, y, z - 0.4 - DEEPEST], [x, y, z + T.height + 0.2], L.shadowA > 0.02 ? [x + sx, y + sy, z] : [x, y, z]]) { const q = K.P(p); x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); }
    const at = K.P([o.x, o.y, z]), ax = Math.floor(at[0]), ay = Math.floor(at[1]), dx = ax - Math.ceil(at[0] - x0 + m), dy = ay - Math.ceil(at[1] - y0 + m), W = Math.ceil(x1 + m) - dx + 1, H = Math.ceil(y1 + m) - dy + 1;
    if (!(W > 0 && H > 0) || W * H > LARGEST) return false;
    const light = n => K.lit([200, 150, 100], n).map(v => Math.round(v / 3)).join();
    const key = [o.id, o.type, o.axis, o.x, o.y, z, o.env.region, o.env.growth, o.env.shore, o.env.rail && [!!o.env.rail.west, !!o.env.rail.east], o.env.base && o.env.base.d.join(), K.sc.toFixed(4), (at[0] - ax).toFixed(1), (at[1] - ay).toFixed(1), light([1, 0, 0]), light([0, 0, 1]), K.env.dark.toFixed(1), (K.env.snowCover || 0).toFixed(1), (L.shadowA || 0).toFixed(1), Math.round(sx * 5), Math.round(sy * 5)].join('|');
    let s = kept.get(key);
    if (s) { hits++; kept.delete(key); kept.set(key, s); }
    else { misses++; s = new OffscreenCanvas(W, H); const M = Object.create(K); Object.defineProperty(M, 'sc', { get: () => K.sc }); M.P = p => { const q = K.P(p); return [q[0] - dx, q[1] - dy]; };
      paint(M, s.getContext('2d'), o); s.ox = dx - ax; s.oy = dy - ay; kept.set(key, s); used += W * H;
      for (const [k, v] of kept) { if (used <= BUDGET || k === key) break; used -= v.width * v.height; kept.delete(k); v.width = v.height = 0; } }
    c.drawImage(s, ax + s.ox, ay + s.oy); return true;
  }
  const memory = () => ({ sprites: kept.size, megabytes: +(used * 4 / 1048576).toFixed(1), hits, misses });
  function register() {
    const A = root.EFLandArt = root.EFLandArt || {};
    for (const [type, T] of Object.entries(TYPES)) A['vl_' + type] = {
      box: o => { const f = footprint(o); return [f[0], f[1], f[2], f[3], T.height]; },
      draw: (c, o, K) => { if (!(K && K.contact && K.snow === true) && !sprite(K, c, o)) paint(K, c, o); },
      live: (g, o, K) => paintLive(K, g, o),
      liveBox: o => { const f = footprint(o), m = 0.4 + (T.reach || 0); return [f[0] - m, f[1] - m, f[2] + m, f[3] + m, (o.z || 0) - 0.6, (o.z || 0) + T.height + 1.4]; },
      lights };
    return Object.keys(TYPES);
  }
  const record = type => { const T = TYPES[type], o = object(type, { id: 'record.' + type }), P = context(o).plan;
    return { type, phase: T.phase, footprint: T.box, height: T.height, provisionalHeight: T.provisionalHeight, cartAccess: T.cart, needsWater: T.needs, occupants: T.occupants,
      entrances: (P.doors || []).map(d => ({ at: V.on(d.s, d.c, d.u, d.z || 0).map(v => +v.toFixed(2)), widthM: +((d.w || V.DOOR_W) * 2).toFixed(2), heightM: +((d.h || V.DOOR) * 2).toFixed(2) })),
      windows: (P.windows || []).length, animated: T.animated || [], airReach: T.reach || 0 }; };
  const api = { SHORE, HUTS, fit, seat, DEEPEST, memory, add, object, footprint, context, check, paint, paintLive, lights, register, record, seedOf, TYPES };
  root.EFVillage = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
