// The single source of the geometry of Endless Factory's factory scene: projection, layout, buildings, stages, connection
// places, moving parts. Everything in docs/handover (GEOMETRY.json, templates, manifest) is generated from this file.
// Units: tiles. x runs to the lower right of the screen, y to the lower left, z up. 1 tile = 2 metres.
'use strict';
const TILE = [120, 60], ZPX = TILE[0] / 2 * Math.sqrt(1.5);            // 73.485 picture pixels per tile of height
const CANVAS = [1024, 1024], ANCHOR = [512, 440];
const px = (p, a) => { a = a || ANCHOR; return [+(a[0] + (p[0] - p[1]) * TILE[0] / 2).toFixed(1), +(a[1] + (p[0] + p[1]) * TILE[1] / 2 - (p[2] || 0) * ZPX).toFixed(1)]; };
const STAGES = [{ n: 1, level: 1 }, { n: 2, level: 20 }, { n: 3, level: 40 }, { n: 4, level: 60 }, { n: 5, level: 80 }];
const st = (k, list) => list[k];

// The mechanical design (tools/handover/mech/design.js) is the source of every machine position; this file turns it into
// building-local coordinates, volumes for the templates and the list of picture files.
const DSG = (typeof require !== 'undefined' ? require('./mech/design.js') : globalThis.EFDesign).design;
const D3 = DSG(2, 2, 2), r3 = v => +v.toFixed(3);

// World layout (tiles). Lines are where material travels between buildings.
const LAYOUT = {
  plots: D3.plots,
  lines: {
    belt: { from: [r3(D3.belt.T0[0]), D3.YA, r3(D3.belt.T0[1])], to: [7.25, D3.YA, 1.1735], passes: [5.1, D3.YA, 0.55], note: 'conveyor, rising 16.2 degrees. The tail pulley stands under the mine hopper (x 4.62) so the loading spoon lays the ore onto the belt; the head pulley is over the charging hopper under a deflector hood' },
    hood: { plate: [[7.6, D3.YA, 1.2035], [7.6, D3.YA, 1.6735]], returnPlate: [[7.6, D3.YA, 1.2035], [7.43, D3.YA, 0.74]], halfWidth: 0.28, note: 'deflector hood at the belt head: thrown lumps hit the plate and drop into the charging hopper (opening x 6.65..7.45)' },
    caster: { from: [D3.cast.x, D3.cast.y0, D3.cast.z], to: [D3.cast.x, D3.cast.y1, D3.cast.z], pitch: D3.cast.pitch, moulds: D3.cast.n, sprocketR: r3(D3.cast.r), note: 'pig casting machine: endless chain of 16 moulds, raised to z 1.05 so that the return strand runs underneath above ground; the moulds turn over the head sprocket at y 9.05 and drop the ingot onto a slide plate' },
    table: { from: [D3.table.x0, D3.table.y, D3.table.z], to: [D3.table.x1, D3.table.y, D3.table.z], note: 'driven roller table along the open front of the warehouse; end stop at x 13.77; the crane picks up at x 13.5' },
    road: { y: D3.truck.y, from: D3.truck.xIn, to: D3.truck.xOut, note: 'loading lane and exit road, runs along x' }, rail: { y: 12.1 }
  }
};

function mine(k) {
  // Balanced drum hoist. C: cage centre, WY: counterweight line, T: headframe centre. Ports that touch other machines are the same for every stage.
  const D = DSG(k, k, k), H = D.hoist, o = D.plots.mine, L = p => [r3(p[0] - o[0]), r3(p[1] - o[1]), r3(p[2] || 0)], yA = r3(D.YA - o[1]);
  const C = [r3(H.cage.x - o[0]), yA], WY = r3(H.counter.y - o[1]), T = [C[0], r3(yA + 0.25)], deck = H.deckZ, R = H.sheaveR, axle = H.sheave1[2], top = r3(axle + R + 0.15), bank = H.cage.zBank;
  const sx = r3(H.sheave1[0] - o[0]), drum = L(H.drum), hs = [L(H.house.min), L(H.house.max)], A = D.planes.A.segs, lz = (x, z) => [r3(x - o[0]), yA, r3(z)], pv = r3(D.tip.pivot[0] - o[0]), hc = [r3(D.hopM.c[0] - o[0]), yA];
  const rp = (r, y) => r.map(q => [r3(q[0] - o[0]), y, r3(q[1])]);
  return {
    name: 'mine', title: 'Mine (shaft with headframe and balanced drum hoist)', footprint: [4, 4], envelope: { min: [0, 0, 0], max: [4, 4, top] },
    volumes: [
      { id: 'collar', label: 'shaft collar: dark opening, cage compartment and counterweight compartment', box: [[C[0] - 0.45, C[1] - 0.45, 0], [C[0] + 0.45, WY + 0.25, 0.12]], layer: 'back' },
      { id: 'headframe', label: 'headframe: 4 braced legs, open lattice (the cage must stay visible); the lower +x face is open: the tub leaves the cage there', frustum: { c: T, base: 0.95, top: 0.6, z0: 0, z1: deck }, layer: 'back+front' },
      { id: 'backstay', label: 'backstays towards the winding engine', lines: [[[1.0, T[1] - 0.55, 0], [T[0] - 0.45, T[1] - 0.42, deck]], [[1.0, T[1] + 0.55, 0], [T[0] - 0.45, T[1] + 0.42, deck]]], layer: 'back' },
      { id: 'deck', label: 'sheave deck: a frame with an OPEN slot for both ropes', box: [[T[0] - 0.75, T[1] - 0.75, deck], [T[0] + 0.75, T[1] + 0.75, deck + 0.08]], layer: 'back+front' },
      { id: 'house', label: 'winding engine on its foundation in an open shed (two walls and a narrow roof at the back): motor, gearbox, drum and brake stay visible and both ropes rise freely to the sheaves', box: [hs[0], hs[1]], layer: 'back' },
      { id: 'bank', label: 'bank (tipping floor) with rails and the tub ram', box: [[C[0] + 0.36, C[1] - 0.4, bank - 0.07], [r3(pv - D.tip.tubL - 0.03), C[1] + 0.4, bank]], layer: 'back' },
      { id: 'tippler', label: 'tippler: two pivot posts OUTSIDE the hopper (y -0.62 and +0.62 from the track) carry the pivot shaft across; hinged cradle; hydraulic cylinder', lines: [[[pv, r3(yA - 0.62), 0], [pv, r3(yA - 0.62), bank]], [[pv, r3(yA + 0.62), 0], [pv, r3(yA + 0.62), bank]], [[pv, r3(yA - 0.62), bank - 0.03], [pv, r3(yA + 0.62), bank - 0.03]], [lz(D.tip.cylinder.base[0], D.tip.cylinder.base[1]), lz(D.tip.cylinder.base[0], 0)]], layer: 'back+front' },
      { id: 'chute', label: 'chute from the tippler into the hopper', lines: [[lz(A[0][0], A[0][1]), lz(A[0][2], A[0][3])]], layer: 'front' },
      { id: 'hopper', label: 'ore hopper, open top 1.0 x 1.0, slide gate at the bottom', frustum: { c: hc, base: D.hopM.h0, top: D.hopM.h1, z0: D.hopM.z0, z1: D.hopM.z1 }, layer: 'back+front' },
      { id: 'spoon', label: 'loading spoon from the gate onto the belt', lines: [[lz(A[1][0], A[1][1]), lz(A[1][2], A[1][3])]], layer: 'front' }
    ],
    ports: {
      outlet: { at: lz(A[1][2], A[1][3]), note: 'lower lip of the loading spoon; the belt runs directly below' },
      beltStart: { at: [3.9, yA, 0.55], note: 'the belt surface passes here = world (5.1, 4.3, 0.55); its tail pulley stands at local x 3.42 under the hopper' },
      shaft: { at: [C[0], C[1], 0.1], note: 'centre of the cage compartment at ground level' },
      bank: { at: [C[0], C[1], bank], note: 'the cage floor rests here on the keps (landing catches); the tub is pushed out towards +x' },
      tippler: { at: [pv, C[1], bank], note: 'pivot of the tippler cradle, axis along y, at the +x end of the tub; tips 50 degrees' },
      hopperTop: { at: [hc[0], hc[1], D.hopM.z1], note: 'centre of the hopper opening' },
      gate: { at: [hc[0], hc[1], D.hopM.z0], note: 'slide gate under the hopper, opens towards -y' },
      sheave1: { at: [sx, C[1], axle], radius: R, note: 'axle centre of the cage sheave; the wheel stands in the x-z plane' },
      sheave2: { at: [sx, WY, axle], radius: R, note: 'axle centre of the counterweight sheave' },
      drum: { at: drum, radius: H.drumR, note: 'centre of the winding drum (axis along y); rope 1 leaves it at the top, rope 2 at the bottom, so one rope winds on while the other pays out' },
      rope1Drum: { at: rp(H.rope1, C[1])[0], note: 'tangent point of rope 1 on the drum' }, rope1Sheave: { at: rp(H.rope1, C[1])[1], note: 'tangent point of rope 1 on sheave 1' },
      rope2Drum: { at: rp(H.rope2, WY)[0], note: 'tangent point of rope 2 on the drum' }, rope2Sheave: { at: rp(H.rope2, WY)[1], note: 'tangent point of rope 2 on sheave 2' }
    },
    moving: [
      { id: 'cage', sprite: 'cage.png', path: [[C[0], C[1], H.cage.zBottom], [C[0], C[1], bank]], note: 'drawn between back and front layer; below z = 0 it is hidden by the collar mask; runs between two guide rails; lands on the keps' },
      { id: 'counterweight', sprite: 'counterweight.png', path: [[C[0], WY, bank - 0.4], [C[0], WY, H.cage.zBottom - 0.4]], note: 'moves exactly opposite to the cage' },
      { id: 'tub', sprite: 'tub.png or tub_loaded.png', path: [[C[0], C[1], bank], [r3(D.tip.xTip - o[0]), C[1], bank]], note: 'pushed by a ram out of the cage onto the tippler cradle and back' },
      { id: 'tippler', sprite: 'tippler_cradle.png and the tub, turned by the game', pivot: [pv, C[1], bank], turn: [0, 50], note: 'degrees about the y axis; the end door of the tub swings open, the ore slides out' },
      { id: 'ore fall', path: [lz(A[0][0], A[0][1]), lz(A[0][2], A[0][3]), [hc[0], hc[1], 1.2]], note: 'every lump is simulated: slides down the chute, drops into the hopper' },
      { id: 'sheaves', sprite: 'wheel_face.png', note: 'face-on picture; the game turns it and lays it into the x-z plane (GEOMETRY.json: wheelTransform)' },
      { id: 'drum', sprite: 'winding_drum.png', note: 'turns with the ropes: rim speed = rope speed; the motor turns 12 times faster (gearbox)' },
      { id: 'gate', sprite: 'gate_plate.png', path: [[hc[0], hc[1], D.hopM.z0], [hc[0], hc[1] - 0.3, D.hopM.z0]], note: 'slides open towards -y' },
      { id: 'ropes', path: rp(H.rope1, C[1]), note: 'drawn by the game: drum tangent point - sheave tangent point - round the rim - straight down to the cage; the same for the counterweight' }
    ],
    clear: [
      { id: 'cage window', box: [[C[0] - 0.3, C[1] - 0.3, 0.2], [C[0] + 0.3, C[1] + 0.3, bank + 0.9]], layer: 'front', maxCover: 0.45, note: 'bracing may cross it, but at least 55 % stays open' },
      { id: 'hopper opening', quad: [[hc[0] - 0.5, hc[1] - 0.5, 1.5], [hc[0] + 0.5, hc[1] - 0.5, 1.5], [hc[0] + 0.5, hc[1] + 0.5, 1.5], [hc[0] - 0.5, hc[1] + 0.5, 1.5]], layer: 'front', maxCover: 0.2, note: 'only the near tippler post, the low near wall of the chute and the near hopper column may cross it (0.1 in Prototype 003, before the tippler and chute were designed)' },
      { id: 'sheaves', disc: 'sheave1', layer: 'front', maxCover: 0.3, note: 'the wheels are separate sprites drawn between back and front layer: no painted wheel here; of the front layer only the near bearing girder and the railing may cross the disc' }
    ],
    layers: ['back', 'front'], masks: ['lights', 'snow', 'gloss'], base3d: k === 2 ? '3d/mine_s3' : null
  };
}
function furnace(k) {
  const D = DSG(k, k, k), o = D.plots.furnace, L = p => [r3(p[0] - o[0]), r3(p[1] - o[1]), r3(p[2] || 0)], F = 3.4, wall = D.fur.wall, ridge = D.fur.ridge, stack = D.fur.stack, AX = r3(D.fur.arch.x - o[0]), E = D.elev, ex = r3(E.x - o[0]), ey = r3(E.y - o[1]);
  const hc = [r3(D.hopF.c[0] - o[0]), r3(D.hopF.c[1] - o[1])], B = D.planes.B.segs, Cs = D.planes.C.segs, bx = r3(D.planes.B.x - o[0]), by = y => r3(y - o[1]), tap = L(D.fur.tapHole), sp = L(D.fur.spout), hat = [r3(D.hatch.x - o[0]), r3(D.hatch.y - o[1]), D.hatch.z];
  return {
    name: 'furnace', title: 'Smelting furnace', footprint: [4.4, 4.6], annex: { min: [-0.8, 1.9, 0], max: [0.5, 3.5, r3(E.zHead + 0.4)], note: 'charging hopper, deflector hood, feed chute and bucket elevator stand here, outside the plot on the -x side' },
    envelope: { min: [-0.8, 0, 0], max: [4.4, 4.6, stack] },
    volumes: [
      { id: 'body', label: 'building body; its front wall is at y 3.4 so the charging hopper stays visible', box: [[0.5, 0, 0], [4.4, F, wall]], layer: 'back' },
      { id: 'roof', label: 'gable roof, ridge along x', ridge: [[0.5, F / 2, ridge], [4.4, F / 2, ridge]], eaves: [[0.5, 0, wall], [4.4, 0, wall], [4.4, F, wall], [0.5, F, wall]], layer: 'back' },
      { id: 'stack', label: 'furnace stack; more stacks from stage 3', box: [[2.2, 1.2, wall], [2.9, 1.9, stack]], layer: 'back' },
      { id: 'hopper', label: 'charging hopper, open top 0.8 x 0.8, under the deflector hood of the belt', frustum: { c: hc, base: D.hopF.h0, top: D.hopF.h1, z0: D.hopF.z0, z1: D.hopF.z1 }, layer: 'back+front' },
      { id: 'feed chute', label: 'feed chute from the hopper outlet into the boot of the elevator', lines: [[[bx, by(B[0][0]), r3(B[0][1])], [bx, by(B[0][2]), r3(B[0][3])]]], layer: 'back' },
      { id: 'elevator', label: 'bucket elevator casing: boot at the ground, head with the drive at the top; the side towards the viewer is OPEN so the buckets are visible on both strands', box: [[r3(ex - 0.27), r3(ey - 0.14), 0], [r3(ex + 0.27), r3(ey + 0.14), r3(E.zHead + 0.3)]], layer: 'back' },
      { id: 'discharge chute', label: 'discharge chute from the elevator head down to the charging hatch', lines: [[[r3(Cs[0][0] - o[0]), ey, r3(Cs[0][1])], [r3(Cs[0][2] - o[0]), ey, r3(Cs[0][3])]]], layer: 'back' },
      { id: 'arch', label: 'arch in the front wall: 1.4 wide, ' + D.fur.arch.h + ' high; hearth with tap hole inside', arch: { c: [AX, F], w: D.fur.arch.w, h: D.fur.arch.h }, layer: 'back' },
      { id: 'runner', label: 'runner (open channel on trestles) from the tap hole to the pouring spout, with the stopper rod at the tap hole', lines: [[tap, sp]], layer: 'front' },
      { id: 'apron', label: 'casting apron, free of walls', box: [[0.5, F, 0], [4.4, 4.6, 0.02]], layer: 'back' }
    ],
    ports: {
      beltEnd: { at: [-0.15, 3.0, 1.1735], note: 'last point of the belt surface (world 7.25, 4.3, 1.1735), above the hopper. Same for every stage.' },
      hopperTop: { at: [hc[0], hc[1], D.hopF.z1] },
      elevatorBoot: { at: [ex, ey, E.zTail], note: 'axle of the tail sprocket' }, elevatorHead: { at: [ex, ey, E.zHead], note: 'axle of the head sprocket; the drive motor sits beside it' },
      tapHole: { at: tap, note: 'inside the arch; closed by the stopper rod' },
      spout: { at: sp, note: 'end of the runner; the mould chain starts below (world 9.0, 5.55, mould rim at z 1.05)' },
      fire: { at: L(D.fur.fire), note: 'centre of the glow; mask = arch opening' },
      hatch: { at: hat, note: 'charging hatch with a door, on the roof slope facing the viewer; the door opens only while ore arrives' },
      stackTop: { at: L(D.fur.stackTop), note: 'smoke starts here' }
    },
    moving: [
      { id: 'elevator buckets', sprite: 'bucket.png', path: [[ex - E.r, ey, E.zTail], [ex - E.r, ey, E.zHead], [ex + E.r, ey, E.zHead], [ex + E.r, ey, E.zTail]], note: '18 buckets on an endless chain: up on the -x strand, over the head sprocket (the ore is thrown into the discharge chute), down empty on the +x strand' },
      { id: 'hatch door', sprite: 'hatch_door.png', pivot: [hat[0], hat[1], hat[2] + 0.3], turn: [0, 75], note: 'hinged at the top' },
      { id: 'tap stream', path: [tap, sp], note: 'glowing metal, drawn by the game inside the runner mask; only as long as metal is in the runner' },
      { id: 'fire', note: 'drawn by the game inside the fire mask; strength follows the furnace heat, also while it cools down' }, { id: 'smoke', note: 'particles from stackTop, bent by the wind' }
    ],
    clear: [
      { id: 'hopper opening', quad: [[hc[0] - 0.4, hc[1] - 0.4, 0.8], [hc[0] + 0.4, hc[1] - 0.4, 0.8], [hc[0] + 0.4, hc[1] + 0.4, 0.8], [hc[0] - 0.4, hc[1] + 0.4, 0.8]], layer: 'front', maxCover: 0.1 },
      { id: 'arch opening', quad: [[AX - 0.6, F, 0.1], [AX + 0.6, F, 0.1], [AX + 0.6, F, 1.6], [AX - 0.6, F, 1.6]], layer: 'front', maxCover: 0.1 },
      { id: 'casting apron', quad: [[AX - 0.5, F + 0.3, 0.02], [AX + 0.5, F + 0.3, 0.02], [AX + 0.5, 4.6, 0.02], [AX - 0.5, 4.6, 0.02]], layer: 'front', maxCover: 0.25, note: 'only the runner trestles may stand here' }
    ],
    layers: ['back', 'front'], masks: ['lights', 'snow', 'gloss', 'fire', 'runner'], base3d: null
  };
}
function depot(k) {
  const D = DSG(k, k, k), o = D.plots.depot, wall = D.depot.wall, ridge = D.depot.ridge, rail = D.depot.runway.z, g = D.depot.grid, te = [r3(D.crane.pick[0] - o[0]), r3(D.crane.pick[1] - o[1]), D.crane.pick[2]];
  return {
    name: 'depot', title: 'Sales warehouse', footprint: [5, 5], annex: { min: [0.3, 5, 0], max: [4.7, 6.9, wall + 0.3], note: 'loading apron in front: roller table end, crane runway, truck lane' },
    envelope: { min: [0, 0, 0], max: [5, 6.9, ridge] },
    volumes: [
      { id: 'hall', label: 'hall; whole +y side open between two posts', box: [[0.3, 0.3, 0], [4.7, 5.0, wall]], layer: 'back+front' },
      { id: 'roof', label: 'gable roof, ridge along y', ridge: [[2.5, 0.3, ridge], [2.5, 5.0, ridge]], eaves: [[0.3, 0.3, wall], [4.7, 0.3, wall], [4.7, 5.0, wall], [0.3, 5.0, wall]], layer: 'front' },
      { id: 'floor', label: 'floor visible through the opening, full depth', box: [[0.5, 0.5, 0], [4.5, 5.0, 0.02]], layer: 'back' },
      { id: 'runway', label: 'two crane runway beams, from inside the hall out over the truck lane', lines: [[[0.75, 1.0, rail], [0.75, 6.8, rail]], [[4.25, 1.0, rail], [4.25, 6.8, rail]], [[0.75, 6.8, 0], [0.75, 6.8, rail]], [[4.25, 6.8, 0], [4.25, 6.8, rail]]], layer: 'front' }
    ],
    ports: {
      tableEnd: { at: te, note: 'pick-up place on the roller table (world 13.5, 9.69, top of the rollers z 0.18): the bottom face of the ingot lies here. Same for every stage.' },
      stackOrigin: { at: [r3(g.o[0] - o[0]), r3(g.o[1] - o[1]), D.depot.floor], note: 'first stack place; grid of 4 along x (step 0.7) by 4 along -y (step 0.6), 4 ingots high = 64 ingots; each layer 0.12 high', grid: { nx: g.nx, ny: g.ny, dx: g.dx, dy: g.dy, layers: g.layers, layerH: D.ING.h } },
      truckBed: { at: [r3(D.truck.stopX - o[0]), r3(D.truck.y - o[1]), D.truck.bedZ], note: 'centre of the truck bed when unloaded (world 14.7, 10.5); two stack places at x -0.42 and +0.42 from here' },
      craneHome: { at: [te[0], te[1], rail], note: 'trolley above the pick-up place' },
      opening: { at: [2.5, 5.0, wall / 2], note: 'centre of the open front; stock mask = floor area seen through it' }
    },
    moving: [
      { id: 'crane bridge', sprite: 'crane_bridge.png', path: [[2.5, 1.2, rail], [2.5, 6.4, rail]], note: 'spans x 0.75..4.25, travels along y; drawn between back and front layer inside the hall' },
      { id: 'trolley and tongs', sprite: 'crane_trolley.png, crane_tongs.png', path: [[1.0, 0, rail], [4.0, 0, rail]], note: 'travels along the bridge; four spread ropes are drawn by the game; the tongs hang 0.62 below the rope ends' },
      { id: 'ingot in the tongs', sprite: 'ingot.png', note: 'mechanical pack tongs: the claws reach under the lifting notches of the lowest ingot, the side arms hold the stack; one ingot when storing, a stack of 4 when loading the truck' },
      { id: 'truck', sprite: 'truck.png, truck_wheel.png', path: [[-1.5, 6.2, 0], [2.6, 6.2, 0], [6.5, 6.2, 0]], note: 'the lane is the road at world y 10.5 and continues to both edges of the map; the truck drives in from -x, stops under the runway, leaves towards +x; body on springs, wheels separate' }
    ],
    clear: [
      { id: 'open front', quad: [[0.6, 5.0, 0.05], [4.4, 5.0, 0.05], [4.4, 5.0, wall - 0.3], [0.6, 5.0, wall - 0.3]], layer: 'front', maxCover: 0.12, note: 'posts and the crane beams may cross it' },
      { id: 'loading apron', quad: [[0.9, 5.1, 0.02], [4.1, 5.1, 0.02], [4.1, 6.7, 0.02], [0.9, 6.7, 0.02]], layer: 'back+front', maxCover: 0.1, note: 'table end, truck lane: nothing painted here' }
    ],
    layers: ['back', 'front'], masks: ['lights', 'snow', 'gloss', 'stock'], base3d: null
  };
}
// Machines between the buildings and small parts. Canvas and anchor are their own; "size" in tiles (x, y, z); "step" = step of ASSET_ORDER.md.
// "accept" = acceptance criteria that are special to this file (the general ones are in ASSET_MANIFEST.json: acceptance.part).
const PARTS = [
  { file: 'wheel_face.png', step: 1, canvas: [256, 256], anchor: [128, 128], size: [0.9, 0, 0.9], view: 'FACE-ON (not isometric), hub exactly in the centre, 6 spokes, rim reaches 4 px from the edge', use: 'both sheaves; the game turns it and lays it into the tower plane', base3d: '3d/mine_s3/wheel_face.png', accept: ['hub within 1.0 px of the canvas centre', 'rim radius varies by at most 2.0 px', 'spokes repeat every 60 degrees'] },
  { file: 'cage.png', step: 1, canvas: [192, 256], anchor: [96, 200], size: [0.6, 0.6, 0.9], view: 'isometric, open frame with rails on the floor, floor at the anchor, rope eye on top', base3d: '3d/mine_s3/part_cage.png', accept: ['the +x and -x sides are open (the tub rolls through)', 'floor centre on the anchor within 3 px', 'height 0.9 tiles = 66 px above the floor'] },
  { file: 'tub.png', step: 1, canvas: [128, 128], anchor: [64, 96], size: [0.45, 0.3, 0.3], view: 'isometric mine tub, long side along x, EMPTY, inside visible; end door at the +x end, four wheels', base3d: '3d/mine_s3/part_tub.png', accept: ['EMPTY: the floor inside is visible', 'the end door at +x is drawn closed', 'wheel contact line through the anchor'] },
  { file: 'tub_loaded.png', step: 1, canvas: [128, 128], anchor: [64, 96], size: [0.45, 0.3, 0.3], view: 'the SAME tub, pixel-identical outline, filled with 8 ore lumps in two rows that rise at most 0.08 tiles above the rim', template: 'tub_template.png', accept: ['every pixel of tub.png outside the load is unchanged (difference image is empty there)', 'same canvas, same anchor as tub.png', 'load does not reach beyond the tub walls'], note: 'used only at rest and far away; near the camera the game draws the 8 lumps itself so that they can slide out' },
  { file: 'counterweight.png', step: 1, canvas: [64, 96], anchor: [32, 80], size: [0.24, 0.24, 0.7], view: 'isometric block of cast plates in a frame, rope eye on top, bottom at the anchor', base3d: '3d/mine_s3/part_counter.png', accept: ['bottom centre on the anchor within 3 px'] },
  { file: 'winding_drum.png', step: 1, canvas: [128, 128], anchor: [64, 64], size: [0.36, 0.74, 0.72], view: 'isometric winding drum with three flanges and brake disc, axis along y, axle centre on the anchor; NO rope (drawn by the game)', base3d: '3d/mine_s3/part_drum.png', accept: ['axle centre on the anchor within 2 px', 'no rope painted'] },
  { file: 'tippler_cradle.png', step: 1, canvas: [128, 96], anchor: [96, 56], size: [0.47, 0.34, 0.06], view: 'isometric cradle with two rails, pivot shaft at the +x end = anchor', base3d: '3d/mine_s3/part_tippler.png', accept: ['pivot on the anchor within 2 px'] },
  { file: 'gate_plate.png', step: 1, canvas: [64, 48], anchor: [32, 24], size: [0.34, 0.34, 0.03], view: 'isometric flat slide plate', base3d: '3d/mine_s3/part_gate.png', accept: ['plate centre on the anchor within 2 px'] },
  // moving parts of the level-40 mine whose 3D masters exist since Prototype 006 (registered with TASK-003a; canvas and anchor follow the masters)
  { file: 'bank_gate.png', step: 1, canvas: [64, 80], anchor: [51, 52], size: [0.03, 0.62, 0.44], view: 'isometric bank gate leaf, CLOSED (across the track, along +y), with its hinge eyes; hinge axis at the anchor, lower edge of the leaf 0.08 tiles above the anchor height', use: 'the game turns it by 90 degrees about the vertical hinge axis (frames of the runtime pack)', base3d: '3d/mine_s3/part_bankgate.png', accept: ['hinge axis on the anchor within 2 px', 'no post painted in (the post belongs to the building layer)'] },
  { file: 'brake_shoes.png', step: 1, canvas: [64, 64], anchor: [32, 31], size: [0.34, 0.1, 0.3], view: 'isometric pair of brake shoes on both sides of the brake disc, APPLIED; disc centre at the anchor; the disc is not painted', use: 'the game slides the two shoes apart along x', base3d: '3d/mine_s3/part_brakeshoes.png', accept: ['disc centre on the anchor within 2 px', 'the disc itself is not painted in'] },
  { file: 'coupling.png', step: 1, canvas: [32, 48], anchor: [16, 24], size: [0.14, 0.06, 0.14], view: 'isometric shaft coupling between motor and gear casing, axis along y, centre at the anchor', use: 'turns at motor speed (drawn as a strip of frames by the game)', base3d: '3d/mine_s3/part_coupling.png', accept: ['centre on the anchor within 1 px'] },
  { file: 'tip_cylinder.png', step: 1, canvas: [48, 64], anchor: [24, 46], size: [0.1, 0.1, 0.42], view: 'isometric barrel of the tipping cylinder with its two hose ports, trunnion at the anchor, drawn at the angle of the level cradle; NO rod, NO hoses', use: 'the game swings it about its trunnion', base3d: '3d/mine_s3/part_cylinder.png', accept: ['trunnion on the anchor within 2 px', 'no hose and no rod painted in'] },
  { file: 'tip_cylinder_rod.png', step: 1, canvas: [48, 64], anchor: [23, 16], size: [0.04, 0.04, 0.42], view: 'isometric piston rod of the tipping cylinder with its eye; eye centre at the anchor', use: 'the eye follows the cradle, the rod slides in the barrel', base3d: '3d/mine_s3/part_rod.png', accept: ['eye centre on the anchor within 2 px'] },
  { file: 'gate_rod.png', step: 1, canvas: [80, 48], anchor: [15, 35], size: [0.1, 0.5, 0.06], view: 'isometric tail of the slide plate with clevis and piston rod of the gate cylinder, along -y; plate centre at the anchor; the plate itself is gate_plate.png', use: 'slides with the plate', base3d: '3d/mine_s3/part_gaterod.png', accept: ['no plate painted in'] },
  { file: 'keps.png', step: 1, canvas: [96, 64], anchor: [36, 36], size: [0.8, 0.1, 0.08], view: 'isometric pair of keps bolts (the two bolts that carry the cage at the bank), ENGAGED, one on either side of the shaft; anchor = cage centre at bank level; housings are not painted', use: 'the game slides the two bolts along x, towards each other', base3d: '3d/mine_s3/part_keps.png', accept: ['no housing painted in (the housings belong to the building layer)'] },
  { file: 'tub_ram.png', step: 1, canvas: [80, 64], anchor: [58, 41], size: [0.75, 0.14, 0.16], view: 'isometric tub ram, RETRACTED: first stage, rod, head with the pawl down; anchor = face of the head at rest; the barrel is not painted', use: 'two stages slide along x; the pawl turns on the head', base3d: '3d/mine_s3/part_ram.png', accept: ['face of the head on the anchor within 2 px', 'no barrel painted in (it belongs to the building layer)'] },
  { file: 'sheave_1.png', step: 1, canvas: [96, 112], anchor: [48, 55], size: [0.9, 0.08, 0.9], view: 'isometric head sheave of the cage rope in the plane of the tower (axis along y), 6 spokes, axle centre at the anchor; NO rope, NO bearing trestle', use: 'isometric reference of the sheave as it stands in the headframe; the game turns wheel_face.png into this plane', base3d: '3d/mine_s3/part_sheave1.png', accept: ['axle centre on the anchor within 2 px', 'no rope painted in'] },
  { file: 'sheave_2.png', step: 1, canvas: [96, 112], anchor: [48, 55], size: [0.9, 0.08, 0.9], view: 'isometric head sheave of the counterweight rope, as sheave_1.png, 0.5 tiles further along +y', use: 'as sheave_1.png', base3d: '3d/mine_s3/part_sheave2.png', accept: ['axle centre on the anchor within 2 px', 'no rope painted in'] },
  { file: 'ore_lumps.png', step: 2, canvas: [384, 64], anchor: [32, 44], size: [0.21, 0.21, 0.21], view: 'sheet of 6 different lumps, 64 px cells, isometric light; each lump roughly round, 0.21 tiles across (26 px), because the game turns them while they roll', accept: ['6 cells, each lump centred in its cell within 2 px', 'no lump larger than 30 px or smaller than 22 px', 'no cast shadow'] },
  { file: 'belt_segment.png', step: 2, canvas: [256, 192], anchor: [68, 96], size: [1, 0.5, 0.1], view: 'isometric, 1 tile of conveyor frame along x with side guards, NO belt surface and NO idlers (drawn by the game so that they can move)', use: 'repeated; legs and incline are added by the game', accept: ['repeats without a visible join along x', 'no belt, no rollers painted'] },
  { file: 'belt_leg.png', step: 2, canvas: [64, 192], anchor: [32, 16], size: [0.1, 0.5, 1], view: 'isometric trestle, top at the anchor, 1 tile high; the game cuts it to length', accept: ['top centre on the anchor within 2 px'] },
  { file: 'belt_pulley.png', step: 2, canvas: [64, 64], anchor: [32, 32], size: [0.18, 0, 0.18], view: 'FACE-ON pulley end disc with 3 spokes, hub in the centre; used for head pulley, tail pulley (and smaller for idlers)', accept: ['hub within 0.5 px of the centre', 'spokes repeat every 120 degrees'] },
  { file: 'belt_hood.png', step: 2, canvas: [192, 192], anchor: [96, 150], size: [0.4, 0.56, 0.65], view: 'isometric deflector hood at the belt head: back plate at x +0.35 from the anchor, two side cheeks, open towards the belt (-x) and open at the bottom; anchor = belt end on the ground line', accept: ['the side towards the viewer is cut open or a separate front layer so the falling ore stays visible', 'open at the bottom'] },
  { file: 'bucket.png', step: 2, canvas: [64, 64], anchor: [32, 40], size: [0.11, 0.2, 0.1], view: 'isometric elevator bucket, EMPTY, open top, fixing point at the anchor; the ore in it is drawn by the game', accept: ['empty', 'fixing point on the anchor within 2 px'] },
  { file: 'hatch_door.png', step: 2, canvas: [64, 64], anchor: [32, 12], size: [0.02, 0.3, 0.35], view: 'isometric plate door of the charging hatch, hinge line at the anchor (top)', accept: ['hinge on the anchor within 2 px'] },
  { file: 'mould.png', step: 2, canvas: [128, 96], anchor: [64, 56], size: [0.6, 0.34, 0.14], view: 'isometric pig mould, long side along x (ACROSS the chain), EMPTY; the metal is drawn by the game inside mould_fill_mask.png; anchor = centre of the bottom', accept: ['empty cavity visible, 0.5 x 0.25 tiles', 'bottom centre on the anchor within 2 px'] },
  { file: 'mould_fill_mask.png', step: 2, canvas: [128, 96], anchor: [64, 56], size: [0.5, 0.25, 0.12], view: 'mask on the mould canvas: white = cavity seen from the camera, black elsewhere', madeBy: 'Claude', template: 'mould_template.png', accept: ['8-bit grey, no alpha', 'white lies completely inside the cavity of mould.png'] },
  { file: 'caster_frame.png', step: 2, canvas: [640, 512], anchor: [320, 200], size: [0.8, 3.5, 1.05], view: 'isometric frame of the pig casting machine along y (3.5 tiles between the sprocket axles), top strand at 1.05 tiles, legs, water spray pipes over the second half, slide plate at the +y end, NO moulds, NO sprockets; anchor = ground point under the tail axle (world 9.0, 5.55, 0)', accept: ['both strands stay visible between the legs (the returning empty moulds must be seen)', 'no moulds or sprockets painted'] },
  { file: 'caster_sprocket.png', step: 2, canvas: [64, 64], anchor: [32, 32], size: [0.32, 0, 0.32], view: 'FACE-ON chain sprocket, 5 spokes, hub in the centre', accept: ['hub within 0.5 px of the centre'] },
  { file: 'roller_segment.png', step: 2, canvas: [256, 192], anchor: [68, 96], size: [1, 0.34, 0.18], view: 'isometric, 1 tile of roller table frame along x with legs, top of the rollers 0.18 tiles above the anchor; the rollers themselves are drawn by the game', accept: ['repeats without a visible join along x', 'no rollers painted'] },
  { file: 'ingot.png', step: 2, canvas: [96, 64], anchor: [48, 44], size: [0.5, 0.25, 0.12], view: 'isometric cold steel ingot, long side along x, slightly tapered, with a lifting notch in the middle of both long lower edges; anchor = centre of the bottom face; the glow of hot ingots is added by the game', accept: ['both notches visible or implied on the near edge', 'bottom centre on the anchor within 2 px', 'neutral grey steel: the game tints it by temperature'] },
  { file: 'crane_bridge.png', step: 2, canvas: [512, 256], anchor: [256, 128], size: [3.5, 0.3, 0.3], view: 'isometric girder along x, end carriages with two wheels at both ends', accept: ['span 3.5 tiles between the wheel centres'] },
  { file: 'crane_trolley.png', step: 2, canvas: [128, 128], anchor: [64, 64], size: [0.4, 0.32, 0.25], view: 'isometric trolley with rope drum and motor; four rope exits at the corners of a 0.34 x 0.24 rectangle on the underside', accept: ['rope exits marked in the ports file'] },
  { file: 'crane_tongs.png', step: 2, canvas: [96, 128], anchor: [48, 12], size: [0.3, 0.33, 0.62], view: 'isometric mechanical pack tongs, OPEN, in two files: crane_tongs.png (head beam, anchor = rope attachment) and crane_tong_arm.png (one arm with claw, mirrored by the game); the claw tips are 0.62 tiles below the anchor', accept: ['claw tip 46 px below the anchor', 'no magnet'] },
  { file: 'crane_tong_arm.png', step: 2, canvas: [64, 128], anchor: [32, 12], size: [0.1, 0.1, 0.62], view: 'one tong arm with side plate and claw at the lower end, pivot at the anchor', template: 'crane_tongs_template.png', accept: ['pivot on the anchor within 2 px'] },
  { file: 'truck.png', step: 2, canvas: [384, 288], anchor: [192, 200], size: [3.0, 1.2, 1.4], view: 'isometric, driving towards +x, flat bed EMPTY (the load is drawn by the game); bed surface 0.55 tiles above the anchor; body WITHOUT wheels (wheel arches empty), because body and wheels move separately on the springs', accept: ['no wheels painted', 'bed surface 40 px above the anchor', 'head lights and rear lights are separate small areas listed in the ports file'] },
  { file: 'truck_wheel.png', step: 2, canvas: [64, 64], anchor: [32, 32], size: [0.44, 0, 0.44], view: 'FACE-ON wheel with tyre, 4 or 5 bolts, hub in the centre', accept: ['hub within 0.5 px of the centre', 'round within 1 px'] },
  { file: 'worker.png', step: 5, canvas: [384, 96], anchor: [24, 84], size: [0.3, 0.3, 0.875], view: 'sheet of 8 walk frames, 48 px cells, 1.75 m tall = 64 px. NOT to be painted yet: workers will be animated from a skeleton (see VEHICLES_WORKERS.md)', accept: ['on hold until the skeleton format is approved'] }
];
PARTS.forEach(p => { p.by = p.madeBy || (p.base3d ? 'Claude (3D base render) + ChatGPT (artistic refinement)' : 'ChatGPT'); });
// Sizes for scale, in metres and tiles (1 tile = 2 m).
const SCALE = [['worker', '1.75 m tall', 0.875], ['door', '2.1 m high, 1.0 m wide', 1.05], ['railing', '1.1 m high', 0.55], ['window', '1.2 m high, sill at 1.0 m', 0.6], ['brick course', '0.1 m (too small to draw singly; draw every third course)', 0.05],
  ['truck', '6.0 x 2.4 x 2.8 m', 3.0], ['conveyor belt', '1.0 m wide', 0.5], ['sheave', '1.6 to 2.0 m diameter', 0.9], ['cage', '1.2 x 1.2 x 1.8 m', 0.6], ['ingot (drawn larger than life for readability)', '1.0 x 0.5 x 0.24 m', 0.5], ['ore lump (drawn larger than life)', '0.42 m', 0.21], ['rail gauge', '1.44 m', 0.72]];
// Helpers shared by the template generator and the mechanism preview.
const corners = (a, b) => [[a[0], a[1], a[2]], [b[0], a[1], a[2]], [b[0], b[1], a[2]], [a[0], b[1], a[2]], [a[0], a[1], b[2]], [b[0], a[1], b[2]], [b[0], b[1], b[2]], [a[0], b[1], b[2]]];
const frustumPts = f => { const q = (h, z) => [[f.c[0] - h, f.c[1] - h, z], [f.c[0] + h, f.c[1] - h, z], [f.c[0] + h, f.c[1] + h, z], [f.c[0] - h, f.c[1] + h, z]]; return q(f.base, f.z0).concat(q(f.top, f.z1)); };
function archPts(a) { const p = [[a.c[0] - a.w / 2, a.c[1], 0], [a.c[0] - a.w / 2, a.c[1], a.h - a.w / 2]]; for (let i = 0; i <= 12; i++) { const t = Math.PI - i * Math.PI / 12; p.push([a.c[0] + Math.cos(t) * a.w / 2, a.c[1], a.h - a.w / 2 + Math.sin(t) * a.w / 2]); } p.push([a.c[0] + a.w / 2, a.c[1], 0]); return p; }
function edges(v) {   // every straight edge of a volume as a pair of points (tiles)
  const E = [], box = c => [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(e => E.push([c[e[0]], c[e[1]]]));
  if (v.box) box(corners(v.box[0], v.box[1])); if (v.frustum) box(frustumPts(v.frustum));
  if (v.lines) v.lines.forEach(l => { for (let i = 1; i < l.length; i++) E.push([l[i - 1], l[i]]); });
  if (v.arch) { const a = archPts(v.arch); for (let i = 1; i < a.length; i++) E.push([a[i - 1], a[i]]); }
  if (v.ridge) { E.push(v.ridge); const e = v.eaves; [[0, 1], [1, 2], [2, 3], [3, 0]].forEach(k => E.push([e[k[0]], e[k[1]]])); const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]); e.forEach(c => E.push([c, near(c, v.ridge[0]) < near(c, v.ridge[1]) ? v.ridge[0] : v.ridge[1]])); }
  return E;
}
const EFGeometry = { TILE, ZPX, CANVAS, ANCHOR, px, STAGES, LAYOUT, design: DSG, buildings: { mine, furnace, depot }, PARTS, SCALE, corners, frustumPts, archPts, edges };
if (typeof module !== 'undefined' && module.exports) module.exports = EFGeometry; else globalThis.EFGeometry = EFGeometry;
