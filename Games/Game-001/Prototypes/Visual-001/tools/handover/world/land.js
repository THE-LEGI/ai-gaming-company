// The country around the works (ALPHA 07). Pure plan without drawing: size of the world, terrain shape, lake and brook, lanes and paths, village, farm,
// cabin, landmarks, animals and the routes of the vehicles, all in the tiles of the site plan. site.js reads it when it is asked for (opt.land);
// without that nothing here runs and the site is the one of before. Drawn by landview.js. check() tests the plan (tree in a road, house in the river, ...).
'use strict';
(function (root) {
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, sm = q => { q = clamp(q, 0, 1); return q * q * (3 - 2 * q); };
  // The central picture is what a 412 x 915 phone shows of the works at 100 %: 18.8 tiles wide. The world is 120 % + 100 % + 120 % of that wide and as
  // high as before. u = x - y runs to the right on the screen, v = x + y downwards.
  const REF = { w: 18.8 * 60, h: 18.8 * 60 * 915 / 412, X: 216, Y: 474, side: 1.2 }, WIDTH = REF.w * (1 + 2 * REF.side);
  const RECT = { x0: REF.X - WIDTH / 2, x1: REF.X + WIDTH / 2, y0: REF.Y - REF.h / 2, y1: REF.Y + REF.h / 2 };       // in design pixels of the projection at scale 1
  const inside = (x, y, m) => { const X = (x - y) * 60, Y = (x + y) * 30; return X > RECT.x0 - m && X < RECT.x1 + m && Y > RECT.y0 - m && Y < RECT.y1 + m; };
  const LAKE = { x: 0, y: 19.8, a: 3.4, b: 2.45, z: -0.16 };
  const bump = (x, y, cx, cy, rx, ry) => sm((1.5 - Math.hypot((x - cx) / rx, (y - cy) / ry)) / 0.5);       // 1 inside, 0 from 1.5 radii on

  // c: { river, bxAt, bridge, TK, seed, tools: { hash2, fbm, distLine, inPoly }, faults }
  function plan(c) {
    const { hash2, fbm, distLine, inPoly } = c.tools, F = c.faults || {}, seed = c.seed;
    // ---- water of the left side: a forest lake and the brook that leaves it to the west
    const lakeR = a => 1 + 0.09 * Math.sin(2 * a + 1) + 0.06 * Math.sin(3 * a + 0.4) + 0.03 * Math.sin(5 * a);
    const lakeQ = (x, y) => { const dx = (x - LAKE.x) / LAKE.a, dy = (y - LAKE.y) / LAKE.b; return Math.hypot(dx, dy) / lakeR(Math.atan2(dy, dx)); };       // 1 on the shore
    const shore = k => { const p = []; for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2, r = lakeR(a) * k; p.push([LAKE.x + Math.cos(a) * LAKE.a * r, LAKE.y + Math.sin(a) * LAKE.b * r]); } return p; };
    const brook = { pts: [[-2.7, 19.5], [-4.2, 19.15], [-5.6, 18.75], [-6.9, 19.0], [-8.4, 18.85], [-9.8, 18.1], [-11.4, 17.9], [-13.2, 17.3], [-15.5, 17.2]], half: 0.3, z: LAKE.z };
    // the shore never lies farther out than 1.18 (lakeR): beyond that the angle need not be worked out
    const lakeNear = (x, y, t) => { const dx = (x - LAKE.x) / LAKE.a, dy = (y - LAKE.y) / LAKE.b; return dx * dx + dy * dy < 1.4 * t * t; };
    const inWater = (x, y, m) => { m = m || 0; return c.river.in(x, y, m) || lakeNear(x, y, 1 + m / LAKE.b) && lakeQ(x, y) < 1 + m / LAKE.b || distLine(x, y, brook.pts) < brook.half + m; };
    // ---- lanes and paths
    const bx = c.bxAt, roads = [
      { id: 'village', pts: [[bx(-10) - 0.1, -10], [19.6, -10.35], [17.2, -10.5], [14.9, -10.35], [12.6, -10.9], [10.9, -12.0], [9.9, -13.4]], w: 0.85, kind: 'gravel' },
      { id: 'farm', pts: [[bx(4.6) + 0.1, 4.6], [24.4, 5.0], [26.6, 5.1], [28.9, 4.95], [31.3, 4.6], [33.2, 4.55]], w: 0.75, kind: 'gravel' }];
    const paths = [
      { id: 'lakePath', pts: [[-7.1, 13.0], [-7.2, 14.4], [-6.7, 16.2], [-6.35, 17.6], [-6.3, 18.3], [-6.2, 19.55], [-5.6, 20.9], [-4.4, 22.4], [-2.6, 23.9], [-0.4, 25.0], [1.8, 25.3], [3.9, 26.3], [5.6, 27.9], [7.6, 28.5], [9.6, 28.6], [10.9, 28.9]], w: 0.34 },
      { id: 'woodPath', pts: [[-3.2, 11.5], [-3.6, 10.2], [-4.9, 8.6], [-5.6, 6.8], [-7.0, 5.9], [-8.6, 5.6]], w: 0.3 },
      { id: 'riverPath', pts: [[22.75, -1.5], [24.6, -2.35], [27.2, -2.75], [29.6, -2.15], [32.2, -2.55], [34.6, -3.65], [37.2, -4.3]], w: 0.32 },
      { id: 'bankPath', pts: [[bx(-7.6) - 0.55, -7.6], [19.6, -7.35], [17.6, -7.35], [15.4, -6.6], [13.2, -5.85], [11.3, -5.45], [9.4, -5.75]], w: 0.32 },
      { id: 'churchPath', pts: [[10.4, -12.7], [9.6, -12.2], [8.9, -11.2]], w: 0.42 }];
    const footbridge = { a: [-6.33, 18.1], b: [-6.22, 19.75] };
    // ---- terrain: the slope behind the river is gentler where the village stands, the lake lies in a hollow, the windmill on a knoll
    const height = (x, y, h) => {
      h *= 1 - 0.86 * bump(x, y, 14.8, -12.4, 9.8, 6.4);
      const q = lakeQ(x, y); if (q < 2.6) h *= sm((q - 1.25) / 1.35);
      h *= 1 - 0.9 * sm((2.9 - Math.hypot((x - 0.9) / 2.7, (y - 24.3) / 1.7)) / 1.9);       // level ground at the cabin, with a rim soft enough for the path
      h += 0.42 * bump(x, y, 34.9, 3.1, 2.6, 2.6) * (inWater(x, y, 0.6) ? 0 : 1);
      if (q < 1.22) h = Math.min(h, LAKE.z - 0.25 * (1 - q)); else { const d = distLine(x, y, brook.pts); if (d < brook.half + 0.25) h = Math.min(h, LAKE.z - 0.08); else if (d < 1.2) h *= sm((d - 0.45) / 0.75); }
      return h; };
    // ---- objects: [type, x, y, own values]. Order does not matter, the picture sorts them by depth.
    const objects = [], add = (type, x, y, o) => { objects.push(Object.assign({ type, x, y, s: hash2(seed + 501, Math.round(x * 10), Math.round(y * 10)) }, o)); };
    // the village: houses on both sides of the lane, the church above its end
    [[19.0, -12.45, 'x', 0.12], [16.1, -12.6, 'x', 0.55], [13.2, -13.1, 'x', 0.33], [11.9, -8.6, 'x', 0.62], [23.75, -9.4, 'y', 0.42], [17.7, -15.2, 'x', 0.9], [14.6, -15.9, 'y', 0.2], [11.5, -15.9, 'y', 0.8]].forEach(h => add('house', h[0], h[1], { axis: h[2], s: h[3] }));
    add('church', 7.9, -12.6, { s: 0.3 }); add('well', 16.55, -9.45, { s: 0.4 }); add('bench', 16.55, -8.65, { s: 0.2 });
    [[20.3, -10.95], [17.7, -11.1], [14.3, -11.15], [11.15, -11.15], [20.6, -8.1]].forEach(p => add('streetLamp', p[0], p[1]));
    add('signpost', 20.6, -9.35, { s: 0.3 }); add('mailbox', 17.75, -9.8);
    // the farm on the right: house, barn, pasture, windmill
    add('house', 25.2, 3.35, { axis: 'x', s: 0.71 }); add('barn', 29.9, 2.9, { s: 0.4 }); add('windmill', 34.9, 3.0, { s: 0.5 }); add('tractor', 27.3, 3.7, { h: 1.35, s: 0.3 });
    const pasture = [[23.9, 6.6], [29.2, 6.6], [29.2, 10.2], [23.9, 10.2], [23.9, 6.6]]; add('fence', 26.5, 10.2, { kind: 'rail', pts: pasture.slice(2, 4) }); add('fence', 26.5, 6.6, { kind: 'rail', pts: pasture.slice(0, 2) }); add('fence', 29.2, 8.4, { kind: 'rail', pts: pasture.slice(1, 3) }); add('fence', 23.9, 8.4, { kind: 'rail', pts: pasture.slice(3, 5) });
    [[25.0, 8.0, 0.6], [26.3, 9.2, 2.4], [27.6, 7.7, 4.0], [28.2, 9.1, 5.5], [25.3, 9.4, 1.2]].forEach(p => add('sheep', p[0], p[1], { h: p[2] }));
    [[31.9, 9.4], [33.4, 10.3], [35.3, 9.5], [33.9, 8.5]].forEach(p => add('haybale', p[0], p[1])); add('scarecrow', 33.0, 6.75); add('bench', 29.9, -1.65, { s: 0.7 }); add('oak', 25.7, -0.7, { h: 2.5, s: 0.3 }); add('duck', 27.3, c.river.c(27.3) - 0.1, { n: 3, z: c.river.surface });
    // the lake, the cabin and the lookout on the left
    add('cabin', 1.35, 23.75, { s: 0.4 }); add('jetty', -1.35, 21.6, { a: [-1.5, 22.65], b: [-1.2, 20.75] }); add('rowboat', -0.62, 20.95, { h: 1.35, z: LAKE.z, tie: [-1.15, 21.1, 0.02] }); add('fisher', -1.2, 20.95, { h: -1.4, z: LAKE.z + 0.12, seat: 0 });
    add('campfire', -0.9, 24.15, { s: 0.6 }); add('footbridge', -6.27, 18.9, footbridge); add('lookout', 11.9, 29.2, { s: 0.5 }); add('signpost', -6.55, 13.75, { s: 0.8 }); add('bench', 3.95, 21.3, { s: 0.45 });
    add('deer', -9.3, 3.1, { h: 0.5, antlers: true }); add('deer', -7.7, 3.9, { h: 2.6 }); add('deer', -8.5, 4.5, { h: 1.2, small: true }); add('fallenTree', -11.0, 4.6); add('oak', -6.2, 1.9, { h: 2.4, s: 0.8 }); add('boulders', -11.2, 2.2, { r: 0.55 }); add('boulders', 4.4, 18.2, { r: 0.5 }); add('boulders', 13.6, 27.2, { r: 0.6 });
    add('birds', -9.5, 12.5, { n: 6, r: 5, z: 2.6 }); add('birds', 26, -5, { n: 5, r: 4.5, z: 3 });
    add('signpost', -4.3, 13.35, { s: 0.15 }); add('bench', 8.95, -6.3, { s: 0.3 });       // holding place of the carriers on the west road
    [[2.2, 17.0], [-3.4, 16.8], [4.5, 23.5], [6.8, 26.2], [10.3, 25.6], [32.0, -0.8], [20.6, -13.6], [10.2, -9.2]].forEach(p => add('birch', p[0], p[1]));
    [[17.9, -13.55], [14.6, -13.95], [20.1, -8.3], [13.9, -7.9], [27.6, 2.6], [24.4, 2.7], [2.9, 22.9]].forEach(p => add('bush', p[0], p[1]));
    // orchard below the main road
    const orchard = { x0: 24.6, y0: 14.7, nx: 5, ny: 3, dx: 1.25, dy: 1.2 }; const orchardTrees = []; for (let i = 0; i < orchard.nx; i++) for (let j = 0; j < orchard.ny; j++) orchardTrees.push([orchard.x0 + i * orchard.dx, orchard.y0 + j * orchard.dy]);
    if (F.houseInRiver) add('house', 12, c.river.c(12), { axis: 'x' });
    if (F.houseOnLane) add('house', 17.2, -10.5, { axis: 'x' });
    const flying = { birds: 1 }, afloat = { duck: 1, rowboat: 1, jetty: 1, footbridge: 1, fisher: 1 }, SIZE = { house: [1.1, 0.95], church: [1.3, 2.1], barn: [1.6, 1.2], windmill: [0.95, 0.95], cabin: [1.25, 1.05], lookout: [0.75, 0.75], well: [0.4, 0.4], tractor: [0.8, 0.8], oak: [0.3, 0.3], campfire: [0.5, 0.5], streetLamp: [0.06, 0.06], mailbox: [0.06, 0.06], signpost: [0.06, 0.06], birch: [0.08, 0.08] };
    const half = o => { const q = SIZE[o.type] || [0.25, 0.25]; return o.type === 'house' && o.axis === 'y' ? [q[1], q[0]] : q; };
    const places = objects.filter(o => !flying[o.type] && o.type !== 'fence').map(o => { const q = half(o); return [o.x - q[0], o.y - q[1], o.x + q[0], o.y + q[1]]; });
    // ---- where nothing may grow, and what no tree may hide
    const clearing = (x, y) => Math.hypot((x + 8.6) / 3.1, (y - 3.8) / 2.3), rows = roads.concat(paths);
    const power = c.powerPoles;       // [x, y] of the overland line, which crosses the whole world
    const blocked = (x, y, m) => { m = m || 0; if (inWater(x, y, 0.3 + m)) return true; for (const r of rows) if (distLine(x, y, r.pts) < r.w / 2 + 0.25 + m) return true; for (const b of places) if (x > b[0] - 0.35 - m && x < b[2] + 0.35 + m && y > b[1] - 0.35 - m && y < b[3] + 0.35 + m) return true;
      if (clearing(x, y) < 1) return true; if (x > 23.4 && x < 36.6 && y > 6.1 && y < 11.2) return true; if (x > 24 && x < 30.6 && y > 14.1 && y < 17.9) return true; if (Math.abs(y - 1) < 1.4 && distLine(x, y, power) < 0.7) return true; return false; };
    const box = b => [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]], ring = (pts, w) => { const a = [], b = []; for (let i = 0; i < pts.length; i++) { const p = pts[Math.max(0, i - 1)], q = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l * w, ny = (q[0] - p[0]) / l * w; a.push([pts[i][0] + nx, pts[i][1] + ny]); b.push([pts[i][0] - nx, pts[i][1] - ny]); } return a.concat(b.reverse()); };
    const keep = [shore(0.95), box([23.9, 6.6, 29.2, 10.2]), box([-11.2, 2.2, -6.4, 5.2])].concat(roads.map(r => ring(r.pts, r.w / 2)), [ring(brook.pts, brook.half)], places.map(box), [box([-9.4, 11.6, -2.6, 13.6])], c.branch ? [ring(c.branch, 0.6)] : []).map(p => ({ p, x0: Math.min(...p.map(q => q[0])), x1: Math.max(...p.map(q => q[0])), y0: Math.min(...p.map(q => q[1])), y1: Math.max(...p.map(q => q[1])) }));
    const hides = (x, y, h) => { for (let d = 0.25; d <= h * 1.2247; d += 0.25) for (const k of keep) { const X = x - d, Y = y - d; if (X > k.x0 && X < k.x1 && Y > k.y0 && Y < k.y1 && inPoly(k.p, X, Y)) return true; } return false; };
    // ---- how thick the woods stand and how old they are: [factor on the density, factor on the height]. Quiet meadows on purpose.
    const cover = (x, y) => { const u = x - y, n = fbm(seed + 41, x / 6, y / 6), wood = sm((n - 0.41) / 0.18); let k = 0.13 + (y > 14 ? 0.95 : 1.25) * wood, big = 0.85 + 0.75 * wood;
      if (u < -5) { k *= 1.2; big *= 1.1; }
      for (const m of [[5.2, 23.2, 4.2, 3.2], [16.5, -11.5, 8.6, 5.0], [30.5, 1.5, 8.5, 4.6], [28, 14.5, 6.5, 2.6], [11.6, 29.0, 3.0, 2.4], [15.5, 31.5, 3.2, 2.4], [22.5, 24, 3.4, 2.0], [38, 14.5, 4, 2.2], [-15, 8.5, 2.6, 2.2]]) k *= 1 - 0.93 * bump(x, y, m[0], m[1], m[2], m[3]);
      return [k, big]; };
    const meadows = [[5.2, 23.2, 4.2, 3.2], [-8.6, 3.8, 2.7, 1.9], [30.5, 0.6, 5, 1.6], [38, 14.5, 4, 2.2], [14.6, -8.3, 2.4, 0.8], [15.5, 31.5, 3.0, 2.0], [22.5, 24, 3.2, 1.7], [-15, 8.5, 2.6, 2.2], [15.5, 15.6, 3.2, 1.3]];       // flowers
    const fields = [{ x: 31.0, y: 6.1, w: 4.4, d: 1.7, a: 0.02, crop: 0 }, { x: 24.4, y: 1.4, w: 2.4, d: 0.9, a: 0, crop: 1 }, { x: 36.9, y: 5.6, w: 3.2, d: 3.4, a: 0.1, crop: 2 }];
    // ---- a delivery van between the village and the world outside: village lane, branch road, junction, main road to the east
    const van = { pts: [[14.9, -10.35], [17.2, -10.5], [19.6, -10.35], [bx(-10) - 0.35, -10.05], [bx(-9.4), -9.4]] }; for (let y = -8.5; y <= 10.5; y += 1) van.pts.push([bx(y), y]); van.pts.push([bx(11) + 0.12, 11.2], [bx(11) + 0.75, 11.95], [23.4, 12.2]); for (let x = 25; x <= 52; x += 3) van.pts.push([x, 12.2]);
    van.back = []; for (let y = -21; y <= -10.8; y += 1) van.back.push([bx(y), y]); van.back.push([bx(-10) - 0.35, -10.2], [19.6, -10.35], [17.2, -10.5], [14.9, -10.35]);
    const L = { REF, RECT, inside, lake: { q: lakeQ, shore, z: LAKE.z, c: [LAKE.x, LAKE.y] }, brook, roads, paths, footbridge, height, objects, places, blocked, hides, cover, meadows, fields, orchardTrees, van, inWater, clearing, half };
    L.check = site => { const out = [], bad = (rule, text) => out.push({ rule, text }), at = o => o.type + ' at ' + o.x.toFixed(1) + ' / ' + o.y.toFixed(1);
      for (const o of objects) { if (flying[o.type]) continue; if (!inside(o.x, o.y, SIZE[o.type] ? -(half(o)[0] + half(o)[1]) * 60 : 0)) bad('outside the world', at(o)); if (o.type === 'fence') continue; const q = half(o), cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(k => [o.x + k[0] * q[0], o.y + k[1] * q[1]]);
        if (!afloat[o.type]) for (const p of cs) if (inWater(p[0], p[1], 0.05)) { bad('object in water', at(o)); break; }
        if (!afloat[o.type] && o.type !== 'signpost') for (const p of cs.concat([[o.x, o.y]])) if (site.roadDist(p[0], p[1]) < 0.04) { bad('object on a road', at(o)); break; }
        const hs = cs.map(p => site.height(p[0], p[1])); if ((o.type === 'house' || o.type === 'church' || o.type === 'barn' || o.type === 'cabin') && Math.max(...hs) - Math.min(...hs) > 0.55) bad('building on a slope', at(o) + ' ' + (Math.max(...hs) - Math.min(...hs)).toFixed(2)); }
      for (let i = 0; i < places.length; i++) for (let j = 0; j < i; j++) { const a = places[i], b = places[j], solid = k => SIZE[objects.filter(o => !flying[o.type] && o.type !== 'fence')[k].type]; if (solid(i) && solid(j) && a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]) bad('objects inside each other', i + ' and ' + j); }
      for (const r of roads.concat(paths)) for (let i = 1; i < r.pts.length; i++) for (let t = 0; t <= 1; t += 0.1) { const x = r.pts[i - 1][0] + (r.pts[i][0] - r.pts[i - 1][0]) * t, y = r.pts[i - 1][1] + (r.pts[i][1] - r.pts[i - 1][1]) * t; if (inWater(x, y, r.w / 2) && !(Math.abs(y - (footbridge.a[1] + footbridge.b[1]) / 2) < 0.85 && Math.abs(x + 6.3) < 0.6)) { bad('water over road', r.id + ' at ' + x.toFixed(1) + ' / ' + y.toFixed(1)); break; } }
      for (const t of site.trees) for (const b of places) if (t.x > b[0] - 0.05 && t.x < b[2] + 0.05 && t.y > b[1] - 0.05 && t.y < b[3] + 0.05) bad('tree in a building', t.x.toFixed(1) + ' / ' + t.y.toFixed(1));
      for (const t of site.trees) if (lakeQ(t.x, t.y) < 1.02 || distLine(t.x, t.y, brook.pts) < brook.half) bad('tree in the lake', t.x.toFixed(1) + ' / ' + t.y.toFixed(1));
      for (const p of [footbridge.a, footbridge.b]) if (distLine(p[0], p[1], brook.pts) < brook.half + 0.15) bad('bridge abutments', 'the footbridge ends in the brook');
      // the terrain must reach beyond every edge of the world, also where the ground is raised
      for (let k = 0; k <= 40; k++) for (const e of [[RECT.x0 + (RECT.x1 - RECT.x0) * k / 40, RECT.y1], [RECT.x0 + (RECT.x1 - RECT.x0) * k / 40, RECT.y0], [RECT.x0, RECT.y0 + (RECT.y1 - RECT.y0) * k / 40], [RECT.x1, RECT.y0 + (RECT.y1 - RECT.y0) * k / 40]]) { let ok = false; for (let z = 0; z < 9 && !ok; z += 0.5) { const u = e[0] / 60, v = (e[1] + z * 73.485) / 30, x = (u + v) / 2, y = (v - u) / 2; if (x > site.bounds.x[0] && x < site.bounds.x[1] && y > site.bounds.y[0] && y < site.bounds.y[1] && site.height(x, y) <= z + 0.5) ok = true; } if (!ok) bad('world edge without ground', e.map(Math.round).join(' / ')); }
      return out; };
    return L; }
  const api = { plan, REF, RECT, inside };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFLand = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
