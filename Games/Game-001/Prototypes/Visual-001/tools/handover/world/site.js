// Site plan of one factory site: terrain, river, roads, yard surfaces, drainage, props, vegetation and walking routes, all in the world
// coordinates of the mechanical design (tiles; 1 tile = 2 m; +x east, -y north). Everything is generated from the design, a biome and a
// seed, so equal site and seed give equal topography. check() tests the plan (water over road, trees in the truck path, ...).
'use strict';
(function (root) {
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, sm = q => { q = clamp(q, 0, 1); return q * q * (3 - 2 * q); };
  const hash2 = (seed, x, y) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 2147483647)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const noise = (seed, x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = sm(x - xi), fy = sm(y - yi); return (hash2(seed, xi, yi) * (1 - fx) + hash2(seed, xi + 1, yi) * fx) * (1 - fy) + (hash2(seed, xi, yi + 1) * (1 - fx) + hash2(seed, xi + 1, yi + 1) * fx) * fy; };
  const fbm = (seed, x, y) => 0.55 * noise(seed, x, y) + 0.3 * noise(seed + 1, x * 2.1, y * 2.1) + 0.15 * noise(seed + 2, x * 4.3, y * 4.3);
  const inPoly = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
  const distSeg = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); };
  const distLine = (x, y, pts) => { let d = 1e9; for (let i = 1; i < pts.length; i++) d = Math.min(d, distSeg(x, y, pts[i - 1], pts[i])); return d; };
  // Biome types. Three are built and tested; the others reuse the nearest built one until they are designed (tested: false).
  const BIOME = {
    alpine: { tested: true, climate: 'alpine', hillN: 6.0, hillS: 2.4, riverW: 1.05, grass: [92, 124, 74], dry: [128, 126, 84], rock: [118, 116, 110], soil: [112, 96, 72], forest: 0.62, trees: { pine: 0.6, spruce: 0.25, broadleaf: 0.15 }, water: [38, 108, 118], shrubs: 0.3, reeds: 0.5, fields: 0.25 },
    lowland: { tested: true, climate: 'lowland', hillN: 1.2, hillS: 0.6, riverW: 1.6, grass: [96, 132, 70], dry: [132, 136, 86], rock: [110, 108, 100], soil: [104, 90, 66], forest: 0.38, trees: { pine: 0.1, spruce: 0.05, broadleaf: 0.85 }, water: [52, 104, 104], shrubs: 0.5, reeds: 0.95, fields: 0.6 },
    arid: { tested: true, climate: 'arid', hillN: 3.2, hillS: 1.4, riverW: 0.55, grass: [158, 142, 96], dry: [176, 150, 104], rock: [150, 118, 92], soil: [150, 122, 88], forest: 0.07, trees: { pine: 0.15, spruce: 0, broadleaf: 0.85 }, water: [70, 122, 112], shrubs: 0.55, reeds: 0.1, fields: 0.03, seasonalBed: true },
    boreal: { tested: false, like: 'alpine' }, coast: { tested: false, like: 'lowland' }, steppe: { tested: false, like: 'arid' }, highland: { tested: false, like: 'alpine' }, delta: { tested: false, like: 'lowland' } };
  // 32 candidate regions (configurable; the brief asks for 20 to 40). Names describe landscape, not countries.
  const REGIONS = [['Alpental', 'alpine', 47.4, 11.2, 60], ['Fjordhang', 'boreal', 61.0, 6.8, 60], ['Mittelgebirgstal', 'highland', 50.6, 10.4, 60], ['Stromniederung', 'lowland', 52.6, 5.9, 60], ['Karsthochfläche', 'highland', 45.3, 14.8, 60], ['Mündungsdelta', 'delta', 45.1, 29.3, 120],
    ['Felswüste', 'arid', 31.0, -110.5, -420], ['Tafelbergland', 'arid', 36.9, -111.4, -420], ['Präriefluss', 'steppe', 41.5, -99.8, -360], ['Seenplatte', 'boreal', 46.9, -91.6, -360], ['Küstenregenwald', 'coast', 49.3, -124.6, -480], ['Vulkanhochland', 'highland', 19.4, -98.9, -360],
    ['Andenhochtal', 'alpine', -13.4, -72.1, -300], ['Pampa', 'steppe', -36.2, -61.5, -180], ['Tropenfluss', 'delta', -3.1, -60.2, -240], ['Kapküste', 'coast', -33.9, 19.2, 120], ['Savannenhügel', 'steppe', -2.9, 36.9, 180], ['Oasental', 'arid', 29.2, 25.5, 120],
    ['Atlasvorland', 'arid', 31.6, -7.0, 60], ['Steppenhochland', 'steppe', 47.9, 106.8, 480], ['Taigafluss', 'boreal', 60.4, 90.1, 420], ['Monsunterrassen', 'highland', 27.6, 85.4, 345], ['Deltaebene', 'delta', 22.7, 90.3, 360], ['Karstkegel', 'highland', 24.9, 110.4, 480],
    ['Inselküste', 'coast', 34.6, 135.7, 540], ['Lössbergland', 'steppe', 36.6, 109.5, 480], ['Roter Kontinent', 'arid', -23.7, 133.8, 570], ['Gletschertal', 'alpine', -43.6, 170.2, 720], ['Regenwaldinsel', 'coast', -6.2, 145.8, 600], ['Tundraküste', 'boreal', 69.6, 18.9, 60],
    ['Schärenküste', 'coast', 59.3, 18.9, 60], ['Hochmoor', 'lowland', 53.2, -7.7, 0]].map((r, i) => ({ id: i, name: r[0], biome: r[1], lat: r[2], lon: r[3], tz: r[4], seed: 1000 + i * 37 }));
  const biomeOf = name => { const b = BIOME[name] || BIOME.alpine; return b.like ? Object.assign({ name, placeholderFor: name }, BIOME[b.like], { tested: false }) : Object.assign({ name }, b); };

  function create(D, opt) {
    opt = Object.assign({ biome: 'alpine', seed: 1000, faults: {} }, opt || {}); const B = biomeOf(opt.biome), seed = opt.seed, F = opt.faults, TK = D.truck;
    const bounds = { x: [-34, 52], y: [-36, opt.land ? 58 : 46] };
    // ---- river: one centreline with width, bed depth and current. It runs past both ends of the bounds.
    const ph = hash2(seed, 1, 1) * 6, rc = x => -3.9 + 0.95 * Math.sin(0.27 * x + ph) + 0.38 * Math.sin(0.71 * x + 2 * ph) - 0.012 * (x - 9) * (x - 9) * 0.25, rhalf = x => B.riverW * (1 + 0.22 * Math.sin(0.43 * x + ph)), rslope = x => (rc(x + 0.05) - rc(x - 0.05)) / 0.1;
    const river = { c: rc, half: rhalf, slope: rslope, x: [bounds.x[0] - 4, bounds.x[1] + 4], surface: -0.16, depth: (x, y) => { const q = Math.abs(y - rc(x)) / rhalf(x); return q >= 1 ? 0 : (1 - q * q) * (0.5 + 0.3 * Math.sin(0.6 * x + ph)); },
      speed: (x, y) => { const q = Math.abs(y - rc(x)) / rhalf(x); return q >= 1 ? 0 : (0.25 + 0.75 * (1 - q * q)) * (0.9 + 0.3 * Math.sin(0.3 * x)) * (B.seasonalBed ? 0.4 : 1); }, dir: 1, seasonalBed: !!B.seasonalBed, rocks: [] };
    const inRiver = (x, y, m) => Math.abs(y - rc(x)) < rhalf(x) + (m || 0);
    for (let i = 0; i < 26; i++) { const x = bounds.x[0] + (bounds.x[1] - bounds.x[0]) * hash2(seed, i, 50), q = (hash2(seed, i, 51) - 0.5) * 1.5; river.rocks.push({ x, y: rc(x) + q * rhalf(x), r: 0.08 + 0.2 * hash2(seed, i, 52) }); }
    // ---- roads. main: through road; bay: the loading lay-by (the lane of the mechanical design); branch: side road over the bridge; service: gravel lane into the yard
    const main = [[bounds.x[0] - 4, TK.mainY], [bounds.x[1] + 4, TK.mainY]], bay = []; for (let u = TK.lay[0] - TK.blend; u <= TK.lay[1] + TK.blend + 1e-9; u += 0.25) bay.push([u, TK.lane(u)]);
    const bx = 21.4, branch = [[bx, TK.mainY - 0.7]]; for (let y = 9.9; y >= bounds.y[0] - 4; y -= 1) branch.push([bx + 0.9 * Math.sin((11.9 - y) * 0.16) + (y < -8 ? (-8 - y) * 0.22 : 0), y]);
    const bridgeY = rc(bx + 0.9 * Math.sin((11.9 - rc(bx)) * 0.16)), bxAt = y => { for (let i = 1; i < branch.length; i++) if (branch[i][1] <= y) { const a = branch[i - 1], b = branch[i], t = (y - a[1]) / (b[1] - a[1]); return a[0] + (b[0] - a[0]) * t; } return bx; };
    // The deck ends where the road, in its full width, has left the water by 0.1 tiles on each bank. (TASK-003a: the span was taken from the
    // width of the river at its centre under the bridge only; where the river bends or widens beside it, the road met the water at the end
    // of the deck: 32 of 129 sampled seeds.) Fault control: faults.shortBridge.
    const bHalf = rhalf(bxAt(bridgeY)) + 0.55, bank = dir => { let y = bridgeY + dir * bHalf; if (!F.shortBridge) for (let k = 0; k < 200 && inRiver(bxAt(y), y, 0.6 + 0.1); k++) y += dir * 0.02; return y; };
    const yA = bank(1), yB = bank(-1), bridge = { a: [bxAt(yA), yA], b: [bxAt(yB), yB], w: 1.3, z: 0.42, piers: [[bxAt(bridgeY), bridgeY]] };
    const service = [[18.4, TK.mainY - 0.7], [18.4, 9.2], [17.6, 3.6], [15.2, 2.0], [12.4, 1.2]];
    // ALPHA 07: the country around the works (land.js), only on request
    const powerPoles = (opt.land ? [[-31.5, 1.2], [-24.5, 1.1], [-17.5, 0.9], [-10.5, 0.6]] : []).concat([[-3.5, 0.4], [3.0, 0.2], [9.8, 0.2], [16.4, 0.2], [23.5, 0.6], [30.5, 0.9]], opt.land ? [[37.5, 1.1], [44.5, 1.3]] : []);
    const land = opt.land ? (root.EFLand || require('./land.js')).plan({ river: { c: rc, half: rhalf, in: inRiver, surface: river.surface }, bxAt, branch, bridge, TK, seed, powerPoles, faults: F, tools: { hash2, fbm, distLine, inPoly } }) : null;
    const roads = [{ id: 'main', pts: main, w: 1.5, kind: 'asphalt', centreLine: true }, { id: 'bay', pts: bay, w: 1.4, kind: 'concrete' }, { id: 'branch', pts: branch, w: 1.2, kind: 'asphalt' }, { id: 'service', pts: service, w: 0.9, kind: 'gravel' }].concat(land ? land.roads : []);
    if (F.waterOverRoad) roads.push({ id: 'faulty', pts: [[4, -1], [5, rc(5)], [6, rc(6) - 3]], w: 1, kind: 'asphalt' });
    // approach ramps: the side road climbs from the valley floor to the deck over `ramp` tiles on an embankment (slope 1 : 1.5)
    bridge.ramp = 3.2; bridge.end = [bridge.a[1] + 0.05 * (bridge.a[1] - bridge.b[1]), bridge.b[1] - 0.05 * (bridge.a[1] - bridge.b[1])];       // y of the two deck ends
    const rampZ = y => { const d = y >= bridge.end[0] ? y - bridge.end[0] : y <= bridge.end[1] ? bridge.end[1] - y : 0; return bridge.z * sm(1 - d / bridge.ramp); };
    const inRamp = (x, y, m) => { const z = (y > bridge.end[1] && y < bridge.end[0]) ? 0 : rampZ(y); return z > 0.01 && Math.abs(x - bxAt(y)) < 0.6 + 0.16 + 1.5 * z + (m || 0); };
    bridge.rampZ = rampZ;
    const onBridge = (x, y) => y <= bridge.a[1] + 0.05 && y >= bridge.b[1] - 0.05 && Math.abs(x - bxAt(y)) < bridge.w;
    // ---- yard: one connected site polygon, concrete pads under the machines, circulation and loading pavement
    const PM = D.plots.mine, PF = D.plots.furnace, PD = D.plots.depot, C = D.cast, T = D.table, hall = D.depot.hall, fb = D.fur.body;
    const yard = [[0.2, 0.9], [18.9, 0.9], [18.9, TK.y - 0.75], [TK.bay[1] + 1.2, TK.y - 0.75], [TK.bay[0] - 1.0, TK.y - 0.75], [0.2, TK.y - 0.75]];
    const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const pads = [{ id: 'mine', kind: 'concrete', poly: rect(PM[0] - 0.1, PM[1] + 0.9, PM[0] + 4.2, PM[1] + 3.5) }, { id: 'belt', kind: 'concrete', poly: rect(PM[0] + 4.2, D.YA - 0.5, PF[0] + 0.5, D.YA + 0.75) },
      { id: 'furnace', kind: 'concrete', poly: rect(fb.min[0] - 0.9, fb.min[1] - 0.25, fb.max[0] + 0.25, fb.max[1] + 0.6) }, { id: 'caster', kind: 'firebrick', poly: rect(C.x - 0.75, fb.max[1] + 0.6, C.x + 0.9, C.y1 + 0.35) },
      { id: 'table', kind: 'concrete', poly: rect(T.x0 - 0.75, T.y - 0.5, hall.min[0], T.y + 0.5) }, { id: 'hall', kind: 'concrete', poly: rect(hall.min[0] - 0.15, hall.min[1] - 0.15, hall.max[0] + 0.15, D.depot.runway.y[1] + 0.25) },
      { id: 'bayPavement', kind: 'loading', poly: rect(TK.bay[0] + 1.6, TK.y - 0.75, TK.bay[1] - 0.6, TK.y + 0.75) }];
    const roofs = [rect(fb.min[0], fb.min[1], fb.max[0], fb.max[1]), rect(hall.min[0], hall.min[1], hall.max[0], hall.max[1]), rect(D.hoist.house.min[0], D.hoist.house.min[1], D.hoist.house.max[0], D.hoist.house.max[1])];
    const underRoof = (x, y) => roofs.some(r => inPoly(r, x, y));
    // ---- swept areas: where vehicles and suspended loads move. Nothing decorative and no walking route may lie inside.
    const sweep = []; { const WBs = TK.axles[1] - TK.axles[0]; let h = 0; for (let x = TK.xIn; x <= TK.xOut; x += 0.1) { const u = x + TK.axles[1], psi = Math.atan(TK.laneSlope(u - 0.05)); h += Math.sin(psi - h) / WBs * 0.1 * Math.hypot(1, TK.laneSlope(u)); const c = Math.cos(h), s = Math.sin(h), Rr = [u - WBs * c, TK.lane(u) - WBs * s]; sweep.push({ b: [Rr[0] - TK.axles[0] * c, Rr[1] - TK.axles[0] * s], c, s }); } }
    const inTruckSweep = (x, y, m) => { for (const q of sweep) { const dx = x - q.b[0], dy = y - q.b[1], lx = dx * q.c + dy * q.s, ly = -dx * q.s + dy * q.c; if (lx > -1.5 - m && lx < 1.5 + m && Math.abs(ly) < TK.w / 2 + m) return true; } return false; };
    const craneZone = rect(D.depot.runway.x[0] - 0.2, D.depot.runway.y[0], D.depot.runway.x[1] + 0.2, D.depot.runway.y[1] + 0.1), inCraneZone = (x, y) => inPoly(craneZone, x, y);
    // ---- terrain height: flat valley floor around works, river and roads; hills beyond. The river bed is cut from the same centreline.
    const height = (x, y) => { const dn = (rc(x) - rhalf(x) - 4.5) - y, ds = y - 16.5, de = 0, n = fbm(seed + 11, x / 7, y / 7);
      let h = sm(dn / 15) * B.hillN * (0.45 + 1.1 * n) + sm(ds / 17) * B.hillS * (0.5 + n) + 0.06 * (fbm(seed + 5, x / 2.3, y / 2.3) - 0.5) * (inPoly(yard, x, y) ? 0 : 1) * sm((Math.abs(y - TK.mainY) - 1.2) / 2);
      const q = Math.abs(y - rc(x)) / (rhalf(x) + 0.55); if (q < 1) h = Math.min(h, river.surface - 0.3 * (1 - q * q)) * 1 + 0 * de; else if (q < 1.6) h *= sm((q - 1) / 0.6); return land ? land.height(x, y, h) : h; };
    const roadDist = (x,y) => {
      let d=1e9;
      for(const r of roads){
        const half=r.w/2,pts=r.pts;
        for(let i=1;i<pts.length;i++){
          const a=pts[i-1],b=pts[i],m=d+half+1e-6;
          if(m<0||(x-a[0]>m&&x-b[0]>m)||(a[0]-x>m&&b[0]-x>m)||(y-a[1]>m&&y-b[1]>m)||(a[1]-y>m&&b[1]-y>m))continue;
          d=Math.min(d,distSeg(x,y,a,b)-half);
        }
      }
      return d;
    };
    // ---- drainage: a channel along the low north edge of the yard to a culvert at the river; low points collect puddles
    const drain = { channel: [[0.6, 1.15], [11.6, 1.15], [11.6, 0.9]], culvert: [[11.6, 0.9], [11.6, rc(11.6) + rhalf(11.6) + 0.15]], grates: [[3.2, 1.15], [8.4, 1.15], [C.x + 1.3, C.y0 + 1.6], [TK.stopX - 1.9, TK.y - 0.9]] };
    const lowPoints = [[5.9, 6.6, 0.55], [2.4, 8.3, 0.7], [10.9, 7.4, 0.45], [17.7, 8.6, 0.5], [TK.stopX + 3.4, TK.y + 0.1, 0.45], [7.0, TK.mainY - 0.5, 0.6], [16.0, 2.9, 0.4]].map(p => ({ x: p[0], y: p[1], r: p[2] }));
    if (F.puddleUnderRoof) lowPoints.push({ x: (fb.min[0] + fb.max[0]) / 2, y: (fb.min[1] + fb.max[1]) / 2, r: 0.5 });
    // ---- props with a function: lamps, signal post, barrier, gatehouse, mirror, sign, wheel stops, utility covers, valve boxes
    const props = { lamps: (F.lampOnRoad ? [[0.7, 9.4], [6.2, 9.4], [TK.bay[0] + 0.6, 9.4], [18.3, 9.5], [5.6, 1.4], [12.2, 1.4], [bx - 0.2, TK.mainY - 2.6]] : [[0.7, 9.4], [6.2, 9.4], [TK.bay[0] + 0.6, 9.4], [19.05, 9.5], [5.6, 1.4], [12.8, 1.95], [bxAt(TK.mainY - 2.6) - 0.95, TK.mainY - 2.6]]).map(p => ({ x: p[0], y: p[1], h: 1.5 })),       // every lamp stands beside a carriageway, never in it (TASK-003a: three stood in the service lane and the side road)
      signal: { x: TK.stopX + 2.1, y: TK.y - 0.95, h: 1.15 }, barrier: F.hutInCaster ? { x: TK.bay[0] - 2.2, y: TK.lane(TK.bay[0] - 2.2) - 1.1, len: 1.85 } : { x: TK.bay[0] - 3.2, y: TK.lane(TK.bay[0] - 3.2) - 1.1, len: 1.85 }, gatehouse: F.hutInCaster ? { x: TK.bay[0] - 3.1, y: TK.y - 2.0, w: 0.9, d: 0.8, h: 1.1 } : { x: TK.bay[0] - 4.35, y: TK.y - 1.55, w: 0.9, d: 0.8, h: 1.1 },       // bay entrance: post and hut stand west of the casting line and the head of the roller table (TASK-003a: they stood inside them)
      mirror: { x: TK.bay[1] + 4.6, y: TK.mainY + 1.05, h: 1.2 }, sign: { x: TK.bay[0] - 7.4, y: TK.mainY - 1.05, h: 1.1, text: 'LADEZONE' }, wheelStops: [[TK.stopX + 1.35, TK.y - 0.45], [TK.stopX + 1.35, TK.y + 0.45]], stopLine: [[TK.stopX + 1.62, TK.y - 0.6], [TK.stopX + 1.62, TK.y + 0.6]],
      covers: [[4.4, 7.2], [9.9, 9.0], [15.9, 3.0], [1.4, 1.9]], valves: [[C.x - 0.9, C.y0 + 1.2], [fb.min[0] - 0.5, fb.max[1] - 0.6]], powerPoles, transformer: { x: 0.9, y: 1.5 } };
    if (F.lampInSweep) props.lamps.push({ x: TK.stopX - 3, y: TK.y, h: 1.5 });
    // ---- walking routes: nodes and edges on pedestrian lanes; tasks use them (people.js)
    const nodes = { hut: [17.9, 6.2], post: [TK.stopX + 2.5, TK.y - 1.15], hallDoor: [hall.max[0] + 0.45, F.nodeAtDrive ? 7.0 : hall.min[1] + 0.89 * (hall.max[1] - hall.min[1])],       /* in front of the service door drawn in the east wall (it stood 1.8 tiles beside it) */ yardE: [17.6, 9.0], tableS: [T.x0 + 2.2, T.y - 0.7], casterW: [C.x - 1.05, C.y0 + 2.2], furW: [fb.min[0] - 0.75, fb.max[1] + (F.nodeAtDrive ? 0.3 : 0.4)],       /* a body width clear of the belt drive (it stood 0.06 tiles from it) */ beltS: [6.1, D.YA + 1.0], mineS: [PM[0] + 2.6, PM[1] + 3.75], house: [PM[0] + 1.15, PM[1] + 2.9], yardS: [6.4, 9.0], yardM: [11.4, 9.05], yardNE: [17.6, 4.1], yardN: [12.1, 4.1], gapS: [12.1, 8.95] };
    const edges = [['hut', 'yardE'], ['yardE', 'post'], ['hut', 'hallDoor'], ['yardE', 'yardNE'], ['yardNE', 'yardN'], ['yardN', 'gapS'], ['gapS', 'yardM'], ['yardM', 'yardS'], ['yardM', 'tableS'], ['yardS', 'beltS'], ['beltS', 'mineS'], ['mineS', 'house'], ['yardS', 'casterW'], ['casterW', 'furW'], ['furW', 'beltS']];
    // West and east yard are separated by the casting line, the roller table and the crane apron: there is no way through at ground level.
    // The old link yardM - yardS led through the tail of the casting line (TASK-003a). The edge stays in the list for compatibility, but the
    // plan declares it closed: nobody may be routed over it, it is not swept in the snow, and the plan check treats it as no route.
    const closed = F.pathThroughCaster ? [] : [['yardM', 'yardS']], isClosed = (a, b) => closed.some(e => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a));
    if (F.pathUnderLoad) { nodes.bad = [TK.stopX, TK.y]; edges.push(['post', 'bad']); }
    // ---- vegetation and rocks: seeded, tied to water, height and access; never in roads, yard, river, swept areas or in front of a transfer
    const keepVisible = [yard, rect(TK.bay[0] - TK.blend, TK.y - 0.9, TK.bay[1] + TK.blend, TK.mainY + 0.9)];
    const hides = (x, y, hgt, k) => { for (let d = 0.25; d <= hgt * (k || 1.2247); d += 0.25)       /* a point at height s is seen where the ground point shifted by s * 73.485 / 60 = 1.2247 s lies (TASK-003a: the inverse factor was used) */ for (const p of keepVisible) if (inPoly(p, x - d, y - d)) return true; return false; };
    const trees = [], shrubs = [], rocks = [], reeds = [], deadwood = [], tufts = [];
    const kindOf = r => r < B.trees.pine ? 'pine' : r < B.trees.pine + B.trees.spruce ? 'spruce' : 'broadleaf';
    for (let gx = bounds.x[0]; gx < bounds.x[1]; gx++) for (let gy = bounds.y[0]; gy < bounds.y[1]; gy++) {
      const r = k => hash2(seed + k, gx, gy), x = gx + r(1), y = gy + r(2), hgt = height(x, y), wet = clamp(1 - Math.abs(y - rc(x)) / 9, 0, 1), dR = roadDist(x, y), free = !inPoly(yard, x, y) && !inRiver(x, y, 0.35) && dR > 0.45 && !inTruckSweep(x, y, 0.5) && !inRamp(x, y, 0.3);
      if (!free || land && land.blocked(x, y)) continue; const cov = land ? land.cover(x, y) : null;
      const patch = fbm(seed + 21, x / 9, y / 9), dens = clamp(B.forest * (0.25 + 1.5 * patch) * (0.55 + 0.45 * wet + 0.25 * sm(hgt / 3)) - (hgt > B.hillN * 0.9 ? 0.3 : 0), 0, 0.95) * (cov ? cov[0] : 1);
      if (r(3) < dens) { const kind = kindOf(r(4)), h = (kind === 'broadleaf' ? 0.9 : 1.1) * (0.55 + 0.9 * r(5)) * (1 + 0.2 * wet) * (cov ? cov[1] : 1); if (!hides(x, y, h, F.treeReach ? 0.816 : 0) && !(land && land.hides(x, y, h))) trees.push({ x, y, z: hgt, h, kind, s: r(6), age: r(5) }); }
      else if (r(7) < B.shrubs * 0.22) shrubs.push({ x, y, z: hgt, r: 0.12 + 0.18 * r(8), s: r(9) });
      else if (r(10) < 0.035 + 0.05 * sm(hgt / 4)) rocks.push({ x, y, z: hgt, r: 0.1 + 0.25 * r(11) * r(11) + 0.1 * sm(hgt / 4), s: r(12) });
      else if (r(13) < 0.012 * B.forest * 4) deadwood.push({ x, y, z: hgt, a: r(14) * 3.14, kind: r(15) < 0.5 ? 'stump' : 'log' });
      if (r(16) < 0.5) tufts.push({ x: gx + r(17), y: gy + r(18), z: hgt, flower: r(19) < 0.12 * (B.name === 'arid' ? 0.3 : 1), s: r(20) });
    }
    for (let x = bounds.x[0]; x < bounds.x[1]; x += 0.33) for (const side of [-1, 1]) { const r = hash2(seed + 31, Math.round(x * 3), side); if (r < B.reeds * 0.5 && !onBridge(x, rc(x) + side * rhalf(x))) reeds.push({ x: x + r * 0.2, y: rc(x) + side * (rhalf(x) + 0.02 + 0.12 * r), s: r }); }
        if (F.treeInRoad) trees.push({ x: TK.stopX - 4, y: TK.lane(TK.stopX - 4 + TK.axles[1]), z: 0, h: 1.2, kind: 'pine', s: 0.5, age: 0.5 });
    // far settlement: distant roofs along the branch road beyond the river
    if (F.treeOnLane && land) trees.push({ x: 17.2, y: -10.5, z: 0, h: 1.2, kind: 'pine', s: 0.5, age: 0.5 });
    if (land) for (const p of land.orchardTrees) trees.push({ x: p[0], y: p[1], z: height(p[0], p[1]), h: 1.05, kind: 'broadleaf', s: 0.3 * hash2(seed + 77, Math.round(p[0] * 9), Math.round(p[1] * 9)), age: 0.5 });
    const houses = []; if (!land) for (let i = 0; i < 9; i++) { const y = bridge.b[1] - 3 - i * 2.2 - 1.5 * hash2(seed, i, 70), side = i % 2 ? 1 : -1, x = bxAt(y) + side * (1.3 + hash2(seed, i, 71)); const w = 0.8 + 0.5 * hash2(seed, i, 72), d = 0.7 + 0.3 * hash2(seed, i, 73), low = Math.min(height(x, y), height(x + w, y), height(x + w, y + d), height(x, y + d));
      houses.push({ x, y, z: F.houseFloat ? height(x, y) : low + 0.12, base: low - 0.04, w, d, h: 0.6 + 0.3 * hash2(seed, i, 74), roof: i % 3 }); }       // the floor sits a low plinth above the lowest ground under the house and is cut into the slope behind (TASK-003a: it was set to the height of one corner and hung up to 1.0 tiles in the air at the others)
    const fields = []; for (let i = 0; i < 14; i++) { if (hash2(seed, i, 80) > B.fields * 1.6) continue; const x = bounds.x[0] + 6 + (bounds.x[1] - bounds.x[0] - 12) * hash2(seed, i, 81), y = (i % 2 ? 13.5 + 5 * hash2(seed, i, 82) : rc(x) - 5.5 - 4 * hash2(seed, i, 82)); if (Math.abs(x - bx) < 2.5 || height(x, y) > 1.2) continue; fields.push({ x, y, w: 2.5 + 3 * hash2(seed, i, 83), d: 1.5 + 2 * hash2(seed, i, 84), a: (hash2(seed, i, 85) - 0.5) * 0.5, crop: i % 3 }); }
    if (land) { for (let i = fields.length - 1; i >= 0; i--) { const f = fields[i]; if (f.y > 13 && f.x < 20 || [[0, 0], [f.w, 0], [f.w, f.d], [0, f.d], [f.w / 2, f.d / 2]].some(p => land.blocked(f.x + p[0], f.y + p[1], 0.2))) fields.splice(i, 1); } fields.push.apply(fields, land.fields); for (const o of land.objects) if (o.z === undefined) o.z = Math.max(-0.05, height(o.x, o.y)); }
    const site = { land, opt, biome: B, seed, bounds, river, roads, bridge, yard, pads, roofs, drain, lowPoints, props, nodes, edges, closed, isClosed, trees, shrubs, rocks, reeds, deadwood, tufts, houses, fields, height, inRiver, onBridge, inRamp, inTruckSweep, inCraneZone, underRoof, roadDist, keepVisible, branchX: bxAt };
    // ---- solid footprints of buildings, machines and standing props: [name, x0, y0, x1, y1]. Nothing else may stand in them, no route may cross them.
    const solids = () => { const H = D.hoist, hs = H.house, E = D.elev, Rw = D.depot.runway, bw = ((D.belt && D.belt.width) || 0.3) / 2 + 0.08, gh = props.gatehouse, tf = props.transformer, out = [['engine house', hs.min[0], hs.min[1], hs.max[0], hs.max[1]], ['shaft', H.cage.x - 0.52, D.YA - 0.52, H.cage.x + 0.52, H.counter.y + 0.32],
        ['mine hopper', D.hopM.c[0] - D.hopM.h1, D.YA - D.hopM.h1, D.hopM.c[0] + D.hopM.h1, D.YA + D.hopM.h1], ['belt', D.hopM.c[0], D.YA - bw, D.hopF.c[0], D.YA + bw], ['charging hopper', D.hopF.c[0] - D.hopF.h1, D.YA - D.hopF.h1, D.hopF.c[0] + D.hopF.h1, D.YA + D.hopF.h1], ['elevator', E.x - 0.2, E.y - 0.14, E.x + 0.2, E.y + 0.14], ['belt drive', D.belt.motor[0] - 0.14, D.belt.motor[1] - 0.14, D.belt.motor[0] + 0.14, D.belt.motor[1] + 0.22],
        ['furnace', fb.min[0], fb.min[1], fb.max[0], fb.max[1]], ['furnace fan', fb.max[0], fb.min[1] + 0.5, fb.max[0] + 0.32, fb.min[1] + 0.95], ['casting line', C.x - 0.36, C.y0 - C.r, C.x + 0.36, C.y1 + C.r], ['casting drive', C.motor[0] - 0.02, C.motor[1] - 0.12, C.motor[0] + 0.22, C.motor[1] + 0.12],
        ['roller table', T.x0 - 0.05, T.y - T.width / 2 - 0.05, T.x1 + 0.05, T.y + T.width / 2 + 0.05], ['roller table drive', T.motor[0] - 0.12, T.motor[1] - 0.12, T.motor[0] + 0.12, T.motor[1] + 0.12], ['warehouse', hall.min[0], hall.min[1], hall.max[0], hall.max[1]], ['gatehouse', gh.x, gh.y, gh.x + gh.w, gh.y + gh.d], ['transformer', tf.x - 0.2, tf.y - 0.16, tf.x + 0.2, tf.y + 0.16]];
      for (const x of Rw.x) for (const y of Rw.cols) if (y > hall.max[1]) out.push(['runway column', x - 0.07, y - 0.07, x + 0.07, y + 0.07]); return out; };
    const posts = () => props.lamps.map(l => ['lamp', l.x, l.y]).concat([['signal post', props.signal.x, props.signal.y], ['barrier post', props.barrier.x, props.barrier.y], ['mirror', props.mirror.x, props.mirror.y], ['sign', props.sign.x, props.sign.y]], props.powerPoles.map(p => ['power pole', p[0], p[1]]));
    site.solids = solids; site.posts = posts;
    // ---- checks of the plan itself
    site.check = () => { const v = [], add = (rule, text) => v.push({ rule, text });
      for (const r of roads) for (let i = 1; i < r.pts.length; i++) for (let t = 0; t <= 1; t += 0.1) { const x = r.pts[i - 1][0] + (r.pts[i][0] - r.pts[i - 1][0]) * t, y = r.pts[i - 1][1] + (r.pts[i][1] - r.pts[i - 1][1]) * t; if (x > bounds.x[0] && x < bounds.x[1] && y > bounds.y[0] && inRiver(x, y, r.w / 2) && !onBridge(x, y)) { add('water over road', 'road ' + r.id + ' lies in the river at ' + x.toFixed(1) + ' / ' + y.toFixed(1) + ' without a bridge'); break; } }
      for (const p of pads.map(q => q.poly).concat([yard])) for (const c of p) if (inRiver(c[0], c[1], 0.4)) add('river through foundations', 'a foundation corner at ' + c + ' lies in the river');
      if (river.x[0] > bounds.x[0] || river.x[1] < bounds.x[1]) add('river ends', 'the river ends inside the drawn area');
      if (!(bridge.a[1] > rc(bridge.a[0]) + rhalf(bridge.a[0]) + 0.2 && bridge.b[1] < rc(bridge.b[0]) - rhalf(bridge.b[0]) - 0.2)) add('bridge abutments', 'a bridge abutment stands in the water');
      { const so = solids(); for (const k in nodes) { const n = nodes[k]; for (const r of so) { const d = Math.hypot(Math.max(r[1] - n[0], 0, n[0] - r[3]), Math.max(r[2] - n[1], 0, n[1] - r[4])); if (d < 0.14) add('standing place at a solid', k + ' is ' + d.toFixed(2) + ' tiles from the ' + r[0] + ' (a body needs 0.10 and a margin)'); } } }
      for (const h of houses) { const cs = [[h.x, h.y], [h.x + h.w, h.y], [h.x + h.w, h.y + h.d], [h.x, h.y + h.d]].map(c => height(c[0], c[1])), gap = h.z - Math.min.apply(null, cs); if (gap > 0.2) add('house off the ground', 'house at ' + h.x.toFixed(1) + ' / ' + h.y.toFixed(1) + ': floor ' + gap.toFixed(2) + ' tiles above the ground at a corner'); }
      for (const t of trees) { if (inTruckSweep(t.x, t.y, 0.35)) add('tree in truck path', 'tree at ' + t.x.toFixed(1) + ' / ' + t.y.toFixed(1)); else if (roadDist(t.x, t.y) < 0.3) add('tree on road', 'tree at ' + t.x.toFixed(1) + ' / ' + t.y.toFixed(1)); else if (inRiver(t.x, t.y, 0.1)) add('tree in river', 'tree at ' + t.x.toFixed(1) + ' / ' + t.y.toFixed(1)); else if (inPoly(yard, t.x, t.y)) add('tree in yard', ''); else if (inRamp(t.x, t.y, 0)) add('tree in embankment', 'tree at ' + t.x.toFixed(1) + ' / ' + t.y.toFixed(1)); else if (hides(t.x, t.y, t.h)) add('tree covers the works', 'tree at ' + t.x.toFixed(1) + ' / ' + t.y.toFixed(1) + ' stands in front of the yard or loading lane'); }
      const all = props.lamps.concat([props.signal, props.barrier, props.gatehouse, props.mirror, props.sign], props.wheelStops.map(p => ({ x: p[0], y: p[1], stop: true })), props.powerPoles.map(p => ({ x: p[0], y: p[1] })));
      for (const p of all) { if (!p.stop && inTruckSweep(p.x, p.y, 0.12)) add('object in swept area', 'prop at ' + p.x.toFixed(1) + ' / ' + p.y.toFixed(1) + ' stands in the path of the carrier'); if (inCraneZone(p.x, p.y) && !p.stop) add('object in swept area', 'prop under the crane runway at ' + p.x.toFixed(1) + ' / ' + p.y.toFixed(1)); if (inRiver(p.x, p.y, 0)) add('object in river', ''); }
      for (const [a, b] of edges) for (let t = 0; t <= 1; t += 0.05) { const x = nodes[a][0] + (nodes[b][0] - nodes[a][0]) * t, y = nodes[a][1] + (nodes[b][1] - nodes[a][1]) * t; if (inTruckSweep(x, y, 0.25)) { add('walking route in vehicle lane', a + ' - ' + b); break; } if (inCraneZone(x, y)) { add('walking route under suspended load', a + ' - ' + b); break; } }
      if (inTruckSweep(nodes.post[0], nodes.post[1], 0.3) || inCraneZone(nodes.post[0], nodes.post[1])) add('signal post in swing envelope', '');
      // TASK-003a: props against carriageways, props against machines and buildings, walking routes against everything solid
      { const SO = solids(), PO = posts(), inR = (q, x, y, m) => x > q[1] - m && x < q[3] + m && y > q[2] - m && y < q[4] + m;
        for (const p of PO) { const d = roadDist(p[1], p[2]); if (d < 0.03) add('prop on road', p[0] + ' at ' + p[1].toFixed(2) + ' / ' + p[2].toFixed(2) + ' stands ' + (-d).toFixed(2) + ' tiles inside a carriageway'); for (const q of SO) if (inR(q, p[1], p[2], 0.03)) add('object inside machine or building', p[0] + ' at ' + p[1].toFixed(2) + ' / ' + p[2].toFixed(2) + ' stands in the ' + q[0]); }
        for (const a of SO) if (a[0] === 'gatehouse' || a[0] === 'transformer') { for (const q of SO) if (q !== a && a[1] < q[3] && a[3] > q[1] && a[2] < q[4] && a[4] > q[2]) add('object inside machine or building', 'the ' + a[0] + ' overlaps the ' + q[0] + ' by ' + (Math.min(a[3], q[3]) - Math.max(a[1], q[1])).toFixed(2) + ' x ' + (Math.min(a[4], q[4]) - Math.max(a[2], q[2])).toFixed(2) + ' tiles'); for (const c of [[a[1], a[2]], [a[3], a[2]], [a[3], a[4]], [a[1], a[4]]]) if (roadDist(c[0], c[1]) < 0.03 || inTruckSweep(c[0], c[1], 0.12)) add('prop on road', 'a corner of the ' + a[0] + ' stands in a carriageway'); }
        for (const [a, b] of edges) { if (isClosed(a, b)) continue; const A = nodes[a], B = nodes[b], n = Math.max(2, Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1]) / 0.04)); let hit = null; for (let i = 0; i <= n && !hit; i++) { const x = A[0] + (B[0] - A[0]) * i / n, y = A[1] + (B[1] - A[1]) * i / n; for (const q of SO) if (inR(q, x, y, 0.04)) { hit = q[0]; break; } if (!hit) for (const p of PO) if (Math.hypot(x - p[1], y - p[2]) < 0.14) { hit = p[0]; break; } } if (hit) add('walking route through solid', a + ' - ' + b + ' leads through the ' + hit); } }
      if (land) v.push.apply(v, land.check(site));
      for (const p of lowPoints) { if (underRoof(p.x, p.y)) add('puddle under roof', 'low point at ' + p.x.toFixed(1) + ' / ' + p.y.toFixed(1)); if (pads.some(q => q.kind !== 'loading' && inPoly(q.poly, p.x, p.y))) add('puddle on raised foundation', 'low point at ' + p.x.toFixed(1) + ' / ' + p.y.toFixed(1)); }
      return v; };
    return site;
  }
  const api = { create, BIOME, REGIONS, biomeOf, inPoly, distLine, hash2, noise, fbm };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFSite = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
