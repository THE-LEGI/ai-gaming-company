// Writes registry/systems/smelter.json from the part tables of the two painters of the open furnace (world/smelter/vessel.js, hall.js)
// plus the few parts that are drawn elsewhere (feed gate, roof hatch carrier, west wall opening, work lights). Do not edit the JSON by
// hand:  node tools/registry/smelter.js && node tools/registry/mint.js && node tools/registry/build.js
'use strict';
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..', '..'), W = path.join(ROOT, 'tools', 'handover', 'world', 'smelter');
global.window = global;
const vessel = require(path.join(W, 'vessel.js')), hall = require(path.join(W, 'hall.js'));
const parts = (m, k) => ((m[k] || global.EFSmelterArt[k]).PARTS);
const V = parts(vessel, 'vessel'), H = parts(hall, 'hall'), hid = new Set(H.map(p => p.id));
const r4 = v => Math.round(v * 1e4) / 1e4, mid = b => '[' + b[0].map((v, i) => r4((v + b[1][i]) / 2)).join(',') + ']';
const stages = s => !s || s.length === 5 ? 'all five looks' : 'look ' + s.map(i => i + 1).join(', ') + ' of 5';
const sup = s => hid.has(s) ? 'furnace.hall.' + s : s;
function rec(id, p, owner, file, test) {
  const r = { id, class: 'part_type', de: p.de, en: p.en, function: p.purpose.en, notes: 'DE: ' + p.purpose.de, owner, extends: p.moving ? 'def.world.moving' : 'def.world.fixed',
    stage: stages(p.stages), supports: String(p.support).split(',').map(sup).join(', '), source: { paths: ['tools/handover/world/smelter/' + file], keys: [] },
    runtime_key: p.moving ? 'design.smelt, S.smelt (mech/smelter.js)' : 'design.smelt', visibility: 'only while the furnace is opened for inspection; ' + stages(p.stages),
    depth: 'painter order of world/shell/furnace.js opened()', anchor: mid(p.box), tests: [test], status: 'approximated' };
  if (p.box) r.bounds = { min: p.box[0].map(r4), max: p.box[1].map(r4) };
  if (p.moving) { r.drive = p.drive ? p.drive.en : 'the process state of mech/smelter.js'; r.limits = 'between its end states, clamped by the simulation (docs/SMELTER.md)'; }
  return r;
}
const extra = (id, de, en, pde, pen, support, box, moving, drive, paths, st) => {
  const r = rec(id, { de, en, purpose: { de: pde, en: pen }, support, box, moving, drive: drive ? { en: drive } : null, stages: st }, 'furnace', 'x', 'alpha09/inside.browser.cjs');
  r.source.paths = paths; return r;
};
const G = ['tools/handover/mech/draw.js feedGate()', 'tools/handover/mech/sim.js S.feedGatePose()'], S = ['tools/handover/world/shell/furnace.js'];
const hopper = [[8.6, 2.0, 1.0], [9.4, 2.8, 2.2]];
const records = [
  { id: 'furnace.smelt', class: 'assembly', de: 'Schachtofen im Ofenhaus', en: 'shaft furnace in the furnace house', function: 'Melts the ore lumps and taps the metal into the runner.', owner: 'furnace', extends: 'def.world.fixed', source: { paths: ['tools/handover/world/smelter/vessel.js', 'tools/handover/mech/smelter.js'], keys: [] }, runtime_key: 'design.smelt, S.smelt', anchor: '[D.smelt.c ? D.smelt.c[0] : 9, D.smelt.c ? D.smelt.c[1] : 3.6, 1.6]' },
  { id: 'furnace.hall', class: 'assembly', de: 'Innenraum der Ofenhalle', en: 'inside of the furnace hall', function: 'Floor, far walls, blast, exhaust, controls and lamps around the furnace.', owner: 'furnace', extends: 'def.world.fixed', source: { paths: ['tools/handover/world/smelter/hall.js'], keys: [] }, runtime_key: 'design.smelt', anchor: '[9,3.6,0.2]' },
  ...V.map(p => rec(p.id, p, 'furnace.smelt', 'vessel.js', 'alpha09/vessel.browser.cjs')),
  ...H.map(p => rec('furnace.hall.' + p.id, p, 'furnace.hall', 'hall.js', 'alpha09/hall.browser.cjs')),
  extra('furnace.gate.tube', 'Einlaufrohr des Trichters', 'charging tube of the hopper', 'Hält genau einen Brocken vor der Aufgabe bereit.', 'Holds exactly one lump ready for charging.', 'elevator hopper', hopper, false, null, G),
  extra('furnace.gate.slides', 'Aufgabeschieber', 'feed gate slides', 'Gibt die Brocken einzeln frei.', 'Releases the lumps one at a time.', 'elevator hopper side bars', hopper, true, 'cylinder under the hopper', G),
  extra('furnace.gate.carriage', 'Schlitten des Aufgabeschiebers', 'carriage of the feed gate', 'Führt den Schieber gerade.', 'Guides the slide on a straight line.', 'elevator hopper', hopper, true, 'cylinder rod', G),
  extra('furnace.gate.cylinder', 'Zylinder des Aufgabeschiebers mit Stange', 'feed gate cylinder with rod', 'Bewegt den Schieber.', 'Moves the slide.', 'bracket at the hopper', hopper, true, 'S.feedGate', G),
  extra('furnace.gate.bracket', 'Zylinderhalter', 'cylinder bracket', 'Trägt den Zylinder.', 'Carries the cylinder.', 'elevator hopper', hopper, false, null, G),
  extra('furnace.hatch_carrier', 'Träger der Dachklappe', 'carrier of the roof chute and hatch', 'Trägt Rutsche, Lukenrahmen und Klappe an der Westwand, wenn das Dach weg ist.', 'Carries chute, hatch frame and flap from the west wall while the roof is gone.', 'west wall of the furnace house', [[8.2, 3.2, 2.2], [8.8, 4.0, 2.8]], false, null, S),
  extra('furnace.bay', 'Öffnung in der Westwand mit Sturz und Leibungen', 'opening in the west wall with lintel and jambs', 'Verbindet Ofenhaus und Aufzug ohne Wand im Weg.', 'Lets the hall meet the elevator without a wall in the way.', 'furnace.wall', [[8.0, 3.0, 0.18], [8.3, 4.2, 2.0]], false, null, S),
  extra('furnace.work_lights', 'Zwei Arbeitsleuchten im Ofenhaus', 'two work lights inside the furnace house', 'Halten den Innenraum bei Nacht lesbar.', 'Keep the inside readable at night.', 'far walls', [[8.3, 3.1, 1.8], [9.7, 3.2, 2.0]], false, null, S)
];
fs.writeFileSync(path.join(ROOT, 'registry', 'systems', 'smelter.json'), JSON.stringify({ system: 'smelter', title: { de: 'Ofen-Innenraum', en: 'Inside of the furnace' }, version: 1, records }, null, 1) + '\n');
console.log('smelter.json:', records.length, 'records');
