// EFEI spec: footprints, ports, envelopes and cycle timing of the three early-industry buildings (ALPHA 10A).
// Local tiles: a to the lower right (world +x), b to the lower left (world +y), z up; 1 tile = 2 m. Origin = back corner of the plot.
// Plain data, no drawing. `node preview/build.cjs` writes it out as footprints.json for the settlement module.
'use strict';
(function (root) {
  const box = (a0, b0, a1, b1, h) => ({ a0, b0, a1, b1, h });
  const BUILDINGS = {
    forestry: {
      id: 'forestry', economy: { facility: 'forestry', blueprint: 'forestry', input: null, output: 'logs' },
      de: 'Forstbetrieb', en: 'forestry operation',
      footprint: { w: 6, d: 5 }, height: 2.6,
      access: { side: 'north', lane: { b: 4.35, halfWidth: 0.35 }, entry: [0, 4.35], exit: [6, 4.35] },
      entrances: [{ id: 'cabin_door', at: [4.55, 1.35], width: 0.45 }],
      ports: { materialIn: { at: [1.3, 0.9], what: 'standing timber (forest stand)' }, materialOut: { at: [2.3, 4.35], what: 'logs' }, storage: { at: [2.3, 3.2], what: 'logs' }, loading: { at: [2.3, 4.35] } },
      solids: { cabin: box(3.95, 0.15, 5.75, 1.35, 2.35), stack: box(1.05, 2.65, 3.45, 3.65, 0.7), gantry: box(0.95, 2.45, 3.65, 4.85, 1.65) },
      envelopes: { felling: box(0.4, 0.4, 3.9, 2.2, 2.4), rolling: box(0.6, 0.5, 3.5, 3.7, 0.9), hoist: box(1.05, 2.5, 3.55, 4.75, 1.6), transport: box(0, 3.95, 6, 4.75, 1.3) },
      cycleSeconds: [40, 34, 28], holds: { idle: 0, shortage: 0, blocked: 0.428 },
    },
    sawmill: {
      id: 'sawmill', economy: { facility: 'sawmill', blueprint: 'sawmill', input: 'logs', output: 'wood' },
      de: 'Sägewerk', en: 'sawmill',
      footprint: { w: 6.2, d: 5.2 }, height: 3.0,
      access: { side: 'north', lane: { b: 4.75, halfWidth: 0.35 }, entry: [0, 4.75], exit: [6.2, 4.75], rear: { b: 0.4, entry: [0, 0.4], exit: [6.2, 0.4] } },
      entrances: [{ id: 'hall_front', at: [3.8, 3.7], width: 1.0 }],
      ports: { materialIn: { at: [1.3, 0.4], what: 'logs' }, materialOut: { at: [5.2, 4.75], what: 'wood' }, storage: { at: [5.25, 3.85], what: 'wood' }, inputStore: { at: [1.3, 1.55], what: 'logs' }, loading: { at: [5.2, 4.75] } },
      solids: { hall: box(2.0, 1.7, 4.4, 3.45, 2.4), engine: box(0.35, 3.45, 1.85, 4.2, 1.6), logdeck: box(0.6, 1.0, 2.0, 2.2, 0.75), boards: box(4.55, 3.45, 5.95, 4.2, 0.7), line: box(0.6, 2.75, 5.45, 3.25, 0.75) },
      envelopes: { feed: box(0.6, 2.7, 5.45, 3.3, 0.8), saw: box(3.05, 2.55, 3.35, 3.45, 1.5), belt: box(1.2, 3.72, 3.45, 3.82, 1.0), crank: box(3.05, 3.6, 3.35, 4.0, 1.1), transport: box(0, 4.4, 6.2, 5.1, 1.2), delivery: box(0, 0.05, 6.2, 0.75, 1.2) },
      cycleSeconds: [36, 30, 24], holds: { idle: 0, shortage: 0, blocked: 0.675 },
    },
    quarry: {
      id: 'quarry', economy: { facility: 'quarry', blueprint: 'quarry', input: null, output: 'stone' },
      de: 'Steinbruch', en: 'stone quarry',
      footprint: { w: 6.2, d: 5.2 }, height: 2.9,
      access: { side: 'north', lane: { b: 4.75, halfWidth: 0.35 }, entry: [0, 4.75], exit: [6.2, 4.75] },
      entrances: [{ id: 'yard', at: [1.2, 4.4], width: 1.2 }],
      ports: { materialIn: { at: [2.4, 1.6], what: 'rock face' }, materialOut: { at: [4.7, 4.75], what: 'stone' }, storage: { at: [4.9, 4.05], what: 'stone' }, waste: { at: [5.75, 3.6], what: 'spoil' }, loading: { at: [4.7, 4.75] } },
      solids: { face: box(0, 0, 6.2, 1.5, 2.3), ramp: box(0, 1.5, 0.8, 3.4, 0.9), crusher: box(4.85, 2.45, 5.65, 3.15, 1.1), engine: box(5.75, 2.45, 6.15, 3.05, 0.6), derrick: box(3.45, 2.55, 3.75, 2.85, 2.6), shed: box(0.2, 3.5, 1.35, 4.25, 1.8) },
      envelopes: { boom: box(1.2, 1.5, 4.2, 3.7, 2.7), track: box(3.0, 3.2, 4.8, 3.6, 1.2), transport: box(0, 4.4, 6.2, 5.1, 1.2) },
      cycleSeconds: [40, 34, 28], holds: { idle: 0, shortage: 0, blocked: 0.305 },
    },
  };
  const STAGES = [
    { stage: 1, de: 'Ländlicher Kleinbetrieb', en: 'rural operation' },
    { stage: 2, de: 'Erweiterte Werkstatt', en: 'expanded workshop' },
    { stage: 3, de: 'Ausgebauter Betrieb', en: 'developed industry' },
  ];
  // ---- what lies outside the plot: vehicles are visible from 1.6 tiles before to 2.5 tiles after it, on their lane (they fade there)
  for (const id in BUILDINGS) { const B = BUILDINGS[id], lanes = [['front', B.access.lane.b]].concat(B.access.rear ? [['rear', B.access.rear.b]] : []);
    // machine-readable lanes: where they are on the plot, which way vehicles drive, and whether they are needed
    B.access.sideMeaning = 'deprecated: the direction in which the road lies in the preview (world -y); not where a lane is';
    B.access.lanes = lanes.map(([name, b]) => ({ id: name + '_lane', edge: b > B.footprint.d / 2 ? '+b' : '-b', b, halfWidth: 0.35, travel: '+a', entry: [-1.6, b], exit: [+(B.footprint.w + 2.5).toFixed(2), b], required: true,
      carries: id === 'sawmill' ? (name === 'rear' ? 'logs in' : 'boards out') : 'output out' }));
    B.access.connection = { suppliedBy: 'host', field: 'o.ei.access', trackStart: [B.footprint.w + 0.25, B.access.lane.b], none: 'no track is drawn without host data' };
    B.external = lanes.map(([name, b]) => ({ id: name + '_lane', what: 'vehicle movement', a0: -1.6, a1: B.footprint.w + 2.5, b0: +(b - 0.35).toFixed(2), b1: +(b + 0.35).toFixed(2), h: 1.2, outside: { before: 1.6, after: 2.5 } })); }
  // ---- local geometry for the host's people, vehicles and depth sorting (no character system here).
  // occluders stand in front of what has a smaller a+b than their `depth`; background surfaces are always behind a person in the plot.
  const occ = (id, a0, b0, a1, b1, h) => ({ id, a0, b0, a1, b1, h, depth: +((a0 + a1 + b0 + b1) / 2).toFixed(2) });
  const way = (a0, b0, a1, b1) => ({ a0, b0, a1, b1 });
  const LOCAL = {
    forestry: { walkable: [way(0, 3.95, 6, 4.75), way(3.65, 1.4, 5.9, 3.95), way(0, 4.75, 0.95, 5)], background: ['stand.backdrop', 'plot.ground', 'cabin'], occluders: [occ('cabin', 3.95, 0.15, 5.75, 1.35, 2.35), occ('stack', 1.05, 2.65, 3.45, 3.65, 0.7), occ('gantry_front', 0.95, 4.73, 3.65, 4.85, 1.65)], obstructions: ['felling', 'rolling', 'hoist'] },
    sawmill: { walkable: [way(0, 4.4, 6.2, 5.1), way(0, 0.05, 6.2, 0.75), way(4.5, 0.75, 6.2, 2.4), way(2.0, 4.08, 4.4, 4.4)], background: ['plot.ground', 'hall.rearwall'], occluders: [occ('hall_front', 2.0, 3.36, 4.4, 3.55, 1.72), occ('engine', 0.35, 3.45, 1.85, 4.2, 1.6), occ('boards', 4.55, 3.45, 5.95, 4.2, 0.7)], obstructions: ['feed', 'saw', 'belt', 'crank'] },
    quarry: { walkable: [way(0, 4.4, 6.2, 5.1), way(0.8, 1.6, 2.9, 4.4), way(2.9, 3.65, 4.4, 4.4)], background: ['plot.ground', 'face.upper', 'face.lower', 'ramp'], occluders: [occ('derrick_mast', 3.45, 2.55, 3.75, 2.85, 2.6), occ('crusher', 4.85, 2.45, 5.65, 3.15, 1.1), occ('shed', 0.2, 3.5, 1.35, 4.25, 1.8)], obstructions: ['boom', 'track'] },
  };
  for (const id in BUILDINGS) { const B = BUILDINGS[id]; B.local = Object.assign({ sorting: 'compare a+b of a person with occluder.depth: smaller = draw behind it', connections: { people: B.entrances.map(e => ({ id: e.id, at: e.at })), vehicles: [{ id: 'lane_in', at: B.access.entry }, { id: 'lane_out', at: B.access.exit }].concat(B.access.rear ? [{ id: 'rear_in', at: B.access.rear.entry }, { id: 'rear_out', at: B.access.rear.exit }] : []) } }, LOCAL[id]); }
  const api = { VERSION: 1, TILE_METRES: 2, IDS: Object.keys(BUILDINGS), BUILDINGS, STAGES, MAX_STAGE: 3, PLANNED_STAGES: 5 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFEISpec = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
