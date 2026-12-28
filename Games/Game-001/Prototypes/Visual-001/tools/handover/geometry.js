// The single source of the geometry of Endless Factory's factory scene: projection, layout, buildings, stages, connection
// places, moving parts. Everything in docs/handover (GEOMETRY.json, templates, manifest) is generated from this file.
// Units: tiles. x runs to the lower right of the screen, y to the lower left, z up. 1 tile = 2 metres.
'use strict';
const TILE = [120, 60], ZPX = TILE[0] / 2 * Math.sqrt(1.5);            // 73.485 picture pixels per tile of height
const CANVAS = [1024, 1024], ANCHOR = [512, 440];
const px = (p, a) => { a = a || ANCHOR; return [+(a[0] + (p[0] - p[1]) * TILE[0] / 2).toFixed(1), +(a[1] + (p[0] + p[1]) * TILE[1] / 2 - (p[2] || 0) * ZPX).toFixed(1)]; };
const STAGES = [{ n: 1, level: 1 }, { n: 2, level: 20 }, { n: 3, level: 40 }, { n: 4, level: 60 }, { n: 5, level: 80 }];
const st = (k, list) => list[k];

// World layout (tiles). Plots are the planned ones of the prototype. Lines are where material travels between buildings.
const LAYOUT = {
  plots: { mine: [1.2, 2.2], furnace: [7.4, 1.3], depot: [12.1, 4.3] },
  lines: {
    belt: { from: [5.1, 4.3, 0.55], to: [7.25, 4.3, 0.95], note: 'conveyor from the mine outlet to the charging hopper of the furnace, rising 10.5 degrees' },
    caster: { from: [9.0, 5.55, 0.36], to: [9.0, 9.55, 0.36], pitch: 0.5, moulds: 8, note: 'mould chain from the pouring spout towards the viewer; cooling section; the last mould tips onto the roller table' },
    table: { from: [9.0, 9.65, 0.32], to: [13.5, 9.65, 0.32], note: 'roller table along the open front of the warehouse, ends under the crane' },
    road: { y: 10.5, note: 'loading lane and exit road, runs along x' }, rail: { y: 12.1 }
  }
};

function mine(k) {
  // C: centre of the cage. W: counterweight. T: centre of the headframe. All ports that touch other machines are the same for every stage.
  const C = [1.9, 2.1], WY = 2.6, T = [1.9, 2.35], deck = st(k, [2.9, 3.3, 3.8, 4.5, 5.2]), R = st(k, [0.40, 0.40, 0.45, 0.45, 0.50]), axle = deck + 0.2 + R, top = axle + R + 0.15, bank = 2.0;
  const ax = C[0] - R, house = st(k, [1.1, 1.2, 1.3, 1.5, 1.7]), drum = st(k, [0.8, 0.85, 0.9, 1.0, 1.1]);   // the rope leaves the wheel exactly over the cage
  return {
    name: 'mine', title: 'Mine (shaft with headframe)', footprint: [4, 4], envelope: { min: [0, 0, 0], max: [4, 4, top] },
    volumes: [
      { id: 'collar', label: 'shaft collar: dark opening, cage compartment and counterweight compartment', box: [[C[0] - 0.4, C[1] - 0.4, 0], [C[0] + 0.4, WY + 0.2, 0.1]], layer: 'back' },
      { id: 'headframe', label: 'headframe: 4 braced legs, open lattice (the cage must stay visible)', frustum: { c: T, base: 0.95, top: 0.6, z0: 0, z1: deck }, layer: 'back+front' },
      { id: 'backstay', label: 'backstays towards the winding house', lines: [[[0.95, T[1] - 0.5, 0], [T[0] - 0.4, T[1] - 0.4, deck]], [[0.95, T[1] + 0.5, 0], [T[0] - 0.4, T[1] + 0.4, deck]]], layer: 'back' },
      { id: 'deck', label: 'sheave deck with an OPEN slot over the shaft', box: [[T[0] - 0.75, T[1] - 0.75, deck], [T[0] + 0.75, T[1] + 0.75, deck + 0.08]], layer: 'back+front' },
      { id: 'house', label: 'winding house; rope opening in the wall facing the tower', box: [[0.1, 1.5, 0], [0.9, 3.2, house]], layer: 'back' },
      { id: 'bank', label: 'tipping floor (bank level) with rails', box: [[C[0] + 0.4, C[1] - 0.4, bank - 0.06], [3.0, C[1] + 0.4, bank]], layer: 'back' },
      { id: 'chute', label: 'chute from the tippler into the hopper', lines: [[[2.95, C[1], bank - 0.05], [3.25, C[1], 1.6]]], layer: 'front' },
      { id: 'hopper', label: 'ore hopper, open top 1.0 x 1.0, sliding gate at the bottom', frustum: { c: [3.35, 2.1], base: 0.15, top: 0.5, z0: 0.8, z1: 1.5 }, layer: 'back+front' },
      { id: 'feeder', label: 'feeder trough from the gate to the outlet', lines: [[[3.35, 2.1, 0.8], [3.9, 2.1, 0.62]]], layer: 'front' }
    ],
    ports: {
      outlet: { at: [3.9, 2.1, 0.62], note: 'lower lip of the outlet; the conveyor starts directly below' },
      beltStart: { at: [3.9, 2.1, 0.55], note: 'first point of the belt surface = world (5.1, 4.3, 0.55)' },
      shaft: { at: [C[0], C[1], 0.1], note: 'centre of the cage compartment at ground level' },
      bank: { at: [C[0], C[1], bank], note: 'the cage floor stops here; the tub rolls out towards +x' },
      tippler: { at: [2.75, C[1], bank + 0.05], note: 'pivot of the tippler, axis along y' },
      hopperTop: { at: [3.35, 2.1, 1.5], note: 'centre of the hopper opening' },
      gate: { at: [3.35, 2.1, 0.8], note: 'sliding gate under the hopper' },
      sheave1: { at: [ax, C[1], axle], radius: R, note: 'axle centre of the cage sheave; the wheel stands in the x-z plane' },
      sheave2: { at: [ax, WY, axle], radius: R, note: 'axle centre of the counterweight sheave' },
      drum: { at: [0.9, (C[1] + WY) / 2, drum], note: 'rope opening of the winding house' }
    },
    moving: [
      { id: 'cage', sprite: 'cage.png', path: [[C[0], C[1], -1.2], [C[0], C[1], bank]], note: 'drawn between back and front layer; below z = 0 it is hidden by the collar mask' },
      { id: 'counterweight', sprite: 'none (drawn by the game as a dark block on its rope)', path: [[C[0], WY, bank], [C[0], WY, -1.2]], note: 'moves opposite to the cage' },
      { id: 'tub', sprite: 'tub.png / tub_loaded.png', path: [[C[0], C[1], bank + 0.05], [2.75, C[1], bank + 0.05]], note: 'rolls out of the cage onto the tippler and back' },
      { id: 'tippler', sprite: 'tub.png, turned by the game', pivot: [2.75, C[1], bank + 0.05], turn: [0, 135], note: 'degrees about the y axis, tips towards +x' },
      { id: 'ore fall', path: [[2.95, C[1], bank - 0.05], [3.25, C[1], 1.6], [3.35, 2.1, 1.2]], note: 'lumps slide down the chute and drop into the hopper' },
      { id: 'sheaves', sprite: 'wheel_face.png', note: 'face-on picture; the game turns it and lays it into the x-z plane (GEOMETRY.json: wheelTransform)' },
      { id: 'ropes', note: 'drawn by the game: rim to cage top and rim to counterweight (vertical), top of rim to drum (straight); contact points fixed' }
    ],
    clear: [
      { id: 'cage window', box: [[C[0] - 0.3, C[1] - 0.3, 0.2], [C[0] + 0.3, C[1] + 0.3, bank + 0.9]], layer: 'front', maxCover: 0.45, note: 'bracing may cross it, but at least 55 % stays open' },
      { id: 'hopper opening', quad: [[2.85, 1.6, 1.5], [3.85, 1.6, 1.5], [3.85, 2.6, 1.5], [2.85, 2.6, 1.5]], layer: 'front', maxCover: 0.1 },
      { id: 'sheaves', disc: 'sheave1', layer: 'back+front', maxCover: 0.15, note: 'the wheels are separate sprites: no painted wheel here' }
    ],
    layers: ['back', 'front'], masks: ['lights', 'snow', 'gloss']
  };
}
function furnace(k) {
  const F = 3.4, wall = st(k, [2.0, 2.2, 2.5, 2.8, 3.1]), ridge = wall + st(k, [0.8, 0.9, 1.0, 1.1, 1.2]), stack = ridge + st(k, [1.2, 1.5, 1.8, 2.1, 2.4]), AX = 1.6;
  return {
    name: 'furnace', title: 'Smelting furnace', footprint: [4.4, 4.6], annex: { min: [-0.8, 2.5, 0], max: [0.1, 3.5, wall + 0.6], note: 'charging hopper and elevator stand here, outside the plot on the -x side' },
    envelope: { min: [-0.8, 0, 0], max: [4.4, 4.6, stack] },
    volumes: [
      { id: 'body', label: 'building body; its front wall is at y 3.4 so the charging hopper stays visible', box: [[0.5, 0, 0], [4.4, F, wall]], layer: 'back' },
      { id: 'roof', label: 'gable roof, ridge along x', ridge: [[0.5, F / 2, ridge], [4.4, F / 2, ridge]], eaves: [[0.5, 0, wall], [4.4, 0, wall], [4.4, F, wall], [0.5, F, wall]], layer: 'back' },
      { id: 'stack', label: 'furnace stack; more stacks from stage 3', box: [[2.2, 1.2, wall], [2.9, 1.9, stack]], layer: 'back' },
      { id: 'hopper', label: 'charging hopper, open top 0.8 x 0.8', frustum: { c: [-0.35, 3.0], base: 0.15, top: 0.4, z0: 0.2, z1: 0.8 }, layer: 'back+front' },
      { id: 'elevator', label: 'bucket elevator; from its head a covered chute slopes down to the charging hatch in the roof', lines: [[[-0.35, 3.0, 0.2], [-0.35, 3.0, wall + 1.0]], [[-0.35, 3.0, wall + 1.0], [1.3, 2.6, wall + 0.6]]], layer: 'back' },
      { id: 'arch', label: 'arch in the front wall: 1.4 wide, 1.5 high; hearth with tap hole inside', arch: { c: [AX, F], w: 1.4, h: 1.5 }, layer: 'back' },
      { id: 'runner', label: 'runner (open channel) from the tap hole to the pouring spout', lines: [[[AX, 3.15, 0.45], [AX, 4.25, 0.4]]], layer: 'front' },
      { id: 'apron', label: 'casting apron, free of walls', box: [[0.5, F, 0], [4.4, 4.6, 0.02]], layer: 'back' }
    ],
    ports: {
      beltEnd: { at: [-0.15, 3.0, 0.95], note: 'last point of the belt surface (world 7.25, 4.3, 0.95), above the hopper. Same for every stage.' },
      hopperTop: { at: [-0.35, 3.0, 0.8] },
      tapHole: { at: [AX, 3.15, 0.45], note: 'inside the arch' },
      spout: { at: [AX, 4.25, 0.4], note: 'end of the runner; the mould chain starts below (world 9.0, 5.55)' },
      fire: { at: [AX, 3.2, 0.7], note: 'centre of the glow; mask = arch opening' },
      hatch: { at: [1.3, 2.6, wall + 0.6], note: 'charging hatch on the roof slope facing the viewer' },
      stackTop: { at: [2.55, 1.55, stack], note: 'smoke starts here' }
    },
    moving: [
      { id: 'elevator buckets', sprite: 'bucket.png', path: [[-0.35, 3.0, 0.2], [-0.35, 3.0, wall + 1.0], [1.3, 2.6, wall + 0.6]], note: 'buckets on a chain lift the ore; it slides down the chute into the hatch' },
      { id: 'tap stream', path: [[AX, 3.15, 0.45], [AX, 4.25, 0.4]], note: 'glowing metal, drawn by the game inside the runner mask' },
      { id: 'fire', note: 'drawn by the game inside the fire mask' }, { id: 'smoke', note: 'particles from stackTop, bent by the wind' }
    ],
    clear: [
      { id: 'hopper opening', quad: [[-0.75, 2.6, 0.8], [0.05, 2.6, 0.8], [0.05, 3.4, 0.8], [-0.75, 3.4, 0.8]], layer: 'front', maxCover: 0.1 },
      { id: 'arch opening', quad: [[AX - 0.6, F, 0.1], [AX + 0.6, F, 0.1], [AX + 0.6, F, 1.1], [AX - 0.6, F, 1.1]], layer: 'front', maxCover: 0.1 },
      { id: 'casting apron', quad: [[AX - 0.5, F + 0.3, 0.02], [AX + 0.5, F + 0.3, 0.02], [AX + 0.5, 4.6, 0.02], [AX - 0.5, 4.6, 0.02]], layer: 'front', maxCover: 0.25, note: 'only the runner may stand here' }
    ],
    layers: ['back', 'front'], masks: ['lights', 'snow', 'gloss', 'fire', 'runner']
  };
}
function depot(k) {
  const wall = st(k, [1.9, 2.0, 2.2, 2.5, 2.8]), ridge = wall + st(k, [0.9, 1.0, 1.2, 1.3, 1.4]), rail = wall - 0.2;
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
      tableEnd: { at: [1.4, 5.35, 0.4], note: 'end of the roller table (world 13.5, 9.65); the crane picks up here. Same for every stage.' },
      stackOrigin: { at: [1.9, 4.3, 0.02], note: 'first stack place; grid of 4 along x (step 0.7) by 4 along -y (step 0.6), 4 ingots high = 64 ingots', grid: { nx: 4, ny: 4, dx: 0.7, dy: -0.6, layers: 4, layerH: 0.13 } },
      truckBed: { at: [2.6, 6.2, 0.55], note: 'centre of the truck bed (world 14.7, 10.5)' },
      craneHome: { at: [1.4, 5.35, rail], note: 'trolley above the table end' },
      opening: { at: [2.5, 5.0, wall / 2], note: 'centre of the open front; stock mask = floor area seen through it' }
    },
    moving: [
      { id: 'crane bridge', sprite: 'crane_bridge.png', path: [[2.5, 1.2, rail], [2.5, 6.4, rail]], note: 'spans x 0.75..4.25, travels along y; drawn between back and front layer inside the hall' },
      { id: 'trolley and hook', sprite: 'crane_trolley.png, crane_hook.png', path: [[1.0, 0, rail], [4.0, 0, rail]], note: 'travels along the bridge; the rope is drawn by the game' },
      { id: 'ingot under the hook', sprite: 'ingot.png', note: 'on a lifting magnet (crane_hook.png): one ingot when storing, a stack of up to 4 when loading the truck' },
      { id: 'truck', sprite: 'truck.png', path: [[-1.5, 6.2, 0], [2.6, 6.2, 0], [6.5, 6.2, 0]], note: 'the lane is the road at world y 10.5 and continues to both edges of the map; the truck drives in from -x, stops under the runway, leaves towards +x' }
    ],
    clear: [
      { id: 'open front', quad: [[0.6, 5.0, 0.05], [4.4, 5.0, 0.05], [4.4, 5.0, wall - 0.3], [0.6, 5.0, wall - 0.3]], layer: 'front', maxCover: 0.12, note: 'posts and the crane beams may cross it' },
      { id: 'loading apron', quad: [[0.9, 5.1, 0.02], [4.1, 5.1, 0.02], [4.1, 6.7, 0.02], [0.9, 6.7, 0.02]], layer: 'back+front', maxCover: 0.1, note: 'table end, truck lane: nothing painted here' }
    ],
    layers: ['back', 'front'], masks: ['lights', 'snow', 'gloss', 'stock']
  };
}
// Machines between the buildings and small parts. Canvas and anchor are their own; "size" in tiles (x, y, z).
const PARTS = [
  { file: 'bucket.png', canvas: [64, 64], anchor: [32, 40], size: [0.2, 0.2, 0.2], view: 'isometric, small elevator bucket with ore', by: 'ChatGPT' },
  { file: 'wheel_face.png', canvas: [256, 256], anchor: [128, 128], size: [0.9, 0, 0.9], view: 'FACE-ON (not isometric), hub exactly in the centre, 6 spokes, rim reaches 4 px from the edge', by: 'ChatGPT', use: 'both sheaves; the game turns it and lays it into the tower plane' },
  { file: 'cage.png', canvas: [192, 256], anchor: [96, 200], size: [0.6, 0.6, 0.9], view: 'isometric, open frame, floor at the anchor', by: 'ChatGPT' },
  { file: 'tub.png', canvas: [128, 128], anchor: [64, 96], size: [0.45, 0.3, 0.3], view: 'isometric, long side along x, empty and loaded variant (tub_loaded.png)', by: 'ChatGPT' },
  { file: 'belt_segment.png', canvas: [256, 192], anchor: [68, 96], size: [1, 0.5, 0.1], view: 'isometric, 1 tile of conveyor along x, plain belt surface, no legs', by: 'ChatGPT', use: 'repeated; legs and incline are added by the game' },
  { file: 'belt_leg.png', canvas: [64, 192], anchor: [32, 16], size: [0.1, 0.5, 1], view: 'isometric trestle, top at the anchor, 1 tile high; the game cuts it to length', by: 'ChatGPT' },
  { file: 'mould.png', canvas: [128, 96], anchor: [64, 48], size: [0.3, 0.5, 0.15], view: 'isometric, long side along y, EMPTY; the metal is drawn by the game inside mould_fill_mask.png', by: 'ChatGPT' },
  { file: 'caster_frame.png', canvas: [512, 512], anchor: [256, 96], size: [0.6, 4.0, 0.36], view: 'isometric frame of the mould chain along y (4 tiles long) with two sprocket ends, no moulds', by: 'ChatGPT' },
  { file: 'roller_segment.png', canvas: [256, 192], anchor: [68, 96], size: [1, 0.5, 0.32], view: 'isometric, 1 tile of roller table along x with legs', by: 'ChatGPT' },
  { file: 'ingot.png', canvas: [96, 64], anchor: [48, 40], size: [0.25, 0.5, 0.12], view: 'isometric cold steel ingot, long side along y; the glow of hot ingots is added by the game', by: 'ChatGPT' },
  { file: 'crane_bridge.png', canvas: [512, 256], anchor: [256, 128], size: [3.5, 0.3, 0.3], view: 'isometric girder along x, end carriages at both ends', by: 'ChatGPT' },
  { file: 'crane_trolley.png', canvas: [128, 128], anchor: [64, 64], size: [0.4, 0.4, 0.25], view: 'isometric', by: 'ChatGPT' },
  { file: 'crane_hook.png', canvas: [64, 96], anchor: [32, 8], size: [0.2, 0.2, 0.35], view: 'isometric lifting magnet on a hook block, the rope attaches at the anchor', by: 'ChatGPT' },
  { file: 'truck.png', canvas: [384, 288], anchor: [192, 200], size: [3.0, 1.2, 1.4], view: 'isometric, driving towards +x, flat bed EMPTY (the load, two stacks of 4 ingots, is drawn by the game); bed surface 0.55 tiles above the anchor', by: 'ChatGPT' },
  { file: 'ore_lumps.png', canvas: [384, 64], anchor: [32, 44], size: [0.3, 0.3, 0.25], view: 'sheet of 6 different lumps, 64 px cells, isometric light', by: 'ChatGPT' },
  { file: 'worker.png', canvas: [384, 96], anchor: [24, 84], size: [0.3, 0.3, 0.875], view: 'sheet of 8 walk frames, 48 px cells, 1.75 m tall = 64 px', by: 'ChatGPT' }
];
// Sizes for scale, in metres and tiles (1 tile = 2 m).
const SCALE = [['worker', '1.75 m tall', 0.875], ['door', '2.1 m high, 1.0 m wide', 1.05], ['railing', '1.1 m high', 0.55], ['window', '1.2 m high, sill at 1.0 m', 0.6], ['brick course', '0.1 m (too small to draw singly; draw every third course)', 0.05],
  ['truck', '6.0 x 2.4 x 2.8 m', 3.0], ['conveyor belt', '1.0 m wide', 0.5], ['sheave', '1.6 to 2.0 m diameter', 0.9], ['cage', '1.2 x 1.2 x 1.8 m', 0.6], ['ingot (drawn larger than life for readability)', '0.5 x 1.0 x 0.24 m', 0.25], ['ore lump (drawn larger than life)', '0.5 m', 0.25], ['rail gauge', '1.44 m', 0.72]];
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
const EFGeometry = { TILE, ZPX, CANVAS, ANCHOR, px, STAGES, LAYOUT, buildings: { mine, furnace, depot }, PARTS, SCALE, corners, frustumPts, archPts, edges };
if (typeof module !== 'undefined' && module.exports) module.exports = EFGeometry; else globalThis.EFGeometry = EFGeometry;
