// Endless Factory - economy: everything that is only data. Resources, recipes, facilities, blueprints, transport, starting conditions.
// EVERY NUMBER HERE IS EXPERIMENTAL (see ../BALANCING.md) except those marked "GameCore", which repeat Development/web/game-core.js 8.1.
// Quantities are whole units, times whole seconds, shares whole percent. A new resource or building is a new entry here, no code.
(function (root) {
  'use strict';
  // kind: 'nature' stands in the landscape, 'intermediate', 'material', 'money'
  // bulk: room one unit takes in a store. load: how much of a carrier one unit takes (1 when not given). price: money per unit when sold, null = not for sale
  // core: true = GameCore holds the authoritative amount when the economy is connected to it
  const RESOURCES = {
    money:  { name: 'Geld', unit: '', kind: 'money', core: true },
    timber: { name: 'Baumbestand', unit: 'Bäume', kind: 'nature' },
    logs:   { name: 'Rundholz', unit: 'Stück', kind: 'intermediate', bulk: 1, price: 2, build: true },
    ore:    { name: 'Eisenerz', unit: 't', kind: 'intermediate', bulk: 1, price: null, build: false, core: true, alias: 'IRON_ORE' },
    wood:   { name: 'Bauholz', unit: 'Stück', kind: 'material', bulk: 1, price: 3, build: true },
    stone:  { name: 'Baustein', unit: 't', kind: 'material', bulk: 1, price: 4, build: true },
    steel:  { name: 'Stahl', unit: 't', kind: 'material', bulk: 1, price: 4, build: true, core: true }        // price: GameCore STEEL_PRICE
  };
  // One batch: takes `in`, works `seconds`, gives `out`. A facility runs one batch per line at the same time.
  const RECIPES = {
    fell:   { name: 'Holz fällen', in: { timber: 1 }, out: { logs: 1 }, seconds: 5 },
    saw:    { name: 'Sägen', in: { logs: 1 }, out: { wood: 2 }, seconds: 10 },
    quarry: { name: 'Stein brechen und behauen', in: {}, out: { stone: 1 }, seconds: 7 },
    mine:   { name: 'Erz fördern', in: {}, out: { ore: 1 }, seconds: 1 },                                       // GameCore: 1 ore/s per mine
    smelt:  { name: 'Stahl schmelzen', in: { ore: 2 }, out: { steel: 1 }, seconds: 1 }                          // GameCore: ORE_PER_STEEL 2, 1 steel/s per smelter
  };
  // limits: most units of each resource in the store beside the facility. lines: batches side by side at level 0; every level adds the same again.
  const FACILITIES = {
    forestry: { name: 'Forstbetrieb', recipe: 'fell', lines: 1, limits: { logs: 30 }, upgrade: { money: 20, growth: 2, max: 5 } },
    sawmill:  { name: 'Sägewerk', recipe: 'saw', lines: 1, limits: { logs: 20, wood: 30 }, upgrade: { money: 25, growth: 2, max: 5 } },
    quarry:   { name: 'Steinbruch', recipe: 'quarry', lines: 1, limits: { stone: 30 }, upgrade: { money: 30, growth: 2, max: 5 } },
    mine:     { name: 'Bergwerk', recipe: 'mine', lines: 1, limits: { ore: 60 }, upgrade: { money: 300, growth: 4, max: 5 } },         // GameCore: upgradeBase 300, factor 4
    smelter:  { name: 'Schmelzofen', recipe: 'smelt', lines: 1, limits: { ore: 60, steel: 40 }, upgrade: { money: 800, growth: 4, max: 5 } }
  };
  // capacity in bulk units; each: the largest share (percent) one resource may take, so that none can lock the others out
  const STORES = {
    yard:      { name: 'Lagerplatz', kind: 'central', capacity: 120, each: 40, accepts: ['logs', 'ore', 'wood', 'stone', 'steel'] },
    warehouse: { name: 'Lagerhalle', kind: 'central', capacity: 240, each: 40, accepts: ['logs', 'ore', 'wood', 'stone', 'steel'] },
    regional:  { name: 'Regionallager', kind: 'regional', capacity: 1000, each: 50, accepts: ['wood', 'stone', 'steel'] }
  };
  // Phases. to: progress in percent when the phase ends. mats: share of the material (percent) built in during the phase, independent of the work.
  const PH = (id, name, to, mats) => ({ id, name, to, mats });
  const PHASES = {
    building: [PH('survey', 'Vermessung', 10, 0), PH('prepare', 'Vorbereitung', 20, 5), PH('foundation', 'Fundamente', 35, 25), PH('structure', 'Tragwerk', 55, 30), PH('walls', 'Wände und Dach', 75, 25), PH('equipment', 'Ausstattung', 90, 10), PH('finish', 'Abschluss', 100, 5)],
    bridge:   [PH('survey', 'Vermessung', 10, 0), PH('foundation', 'Widerlager', 40, 35), PH('structure', 'Träger', 75, 45), PH('deck', 'Fahrbahn', 95, 20), PH('finish', 'Abschluss', 100, 0)],
    way:      [PH('survey', 'Vermessung', 10, 0), PH('prepare', 'Unterbau', 45, 50), PH('surface', 'Oberbau', 90, 50), PH('finish', 'Abschluss', 100, 0)],
    restore:  [PH('survey', 'Bestandsaufnahme', 15, 0), PH('clear', 'Aufräumen', 30, 0), PH('structure', 'Tragwerk sichern', 60, 60), PH('equipment', 'Technik', 90, 35), PH('finish', 'Abschluss', 100, 5)]
  };
  // needs: material; money is paid when the work begins. work: seconds for one crew. requires: blueprints that must be finished.
  // recover: percent of the built-in material that comes back: cancel (work broken off), demolish, move. once: exists only once in the country.
  // effects: { type: 'facility' | 'store' | 'transport' | 'lines' }. transport: speed (percent added), capacity (units), slots; on: 'all' or a place.
  //   `key` names the bonus: the same key never counts twice, whatever is built.
  const REC = { cancel: 80, demolish: 50, move: 80 };
  const BLUEPRINTS = {
    sawmill:      { name: 'Sägewerk', origin: 'planned', chapter: 1, phases: 'building', needs: { logs: 15 }, work: 36, requires: [], recover: REC, effects: [{ type: 'facility', def: 'sawmill', at: 'sawmill' }] },
    bridge_wood:  { name: 'Kleine Holzbrücke', origin: 'discovered', chapter: 1, once: true, phases: 'bridge', needs: { wood: 50 }, work: 72, requires: ['sawmill'], recover: REC, at: 'bridge', effects: [{ type: 'transport', key: 'bridge_wood', on: 'quarry', speed: 25 }] },
    quarry:       { name: 'Steinbruch', origin: 'planned', chapter: 2, phases: 'building', needs: { wood: 50, money: 30 }, work: 72, requires: ['bridge_wood'], recover: REC, effects: [{ type: 'facility', def: 'quarry', at: 'quarry' }] },
    road_stone:   { name: 'Straße mit Steinbelag', origin: 'planned', chapter: 2, once: true, phases: 'way', needs: { stone: 40 }, work: 72, requires: ['quarry'], recover: REC, at: 'road', effects: [{ type: 'transport', key: 'road_stone', on: 'all', speed: 50 }] },
    windmill:     { name: 'Alte Windmühle', origin: 'discovered', chapter: 2, once: true, phases: 'restore', needs: { wood: 40, stone: 20 }, work: 96, requires: ['quarry'], recover: REC, at: 'windmill', effects: [{ type: 'lines', key: 'windmill', def: 'sawmill', lines: 1 }] },
    watermill:    { name: 'Historische Wassermühle', origin: 'discovered', chapter: 2, once: true, phases: 'restore', needs: { wood: 50, stone: 30 }, work: 112, requires: ['road_stone'], recover: REC, at: 'watermill', effects: [{ type: 'lines', key: 'watermill', def: 'quarry', lines: 1 }] },
    tower:        { name: 'Aussichtsturm', origin: 'discovered', chapter: 2, once: true, phases: 'restore', needs: { wood: 45 }, work: 64, requires: ['bridge_wood'], recover: REC, at: 'tower', effects: [] },
    station:      { name: 'Alter Bahnhof', origin: 'discovered', chapter: 3, once: true, phases: 'restore', needs: { wood: 60, stone: 50, steel: 30 }, work: 144, requires: ['rail'], recover: REC, at: 'station', effects: [{ type: 'transport', key: 'station', on: 'all', slots: 1 }] },
    warehouse:    { name: 'Kleine Lagerhalle', origin: 'planned', chapter: 2, phases: 'building', needs: { wood: 50, stone: 30 }, work: 80, requires: ['quarry'], recover: REC, effects: [{ type: 'store', def: 'warehouse', at: 'warehouse' }] },
    forestry:     { name: 'Zweiter Forstbetrieb', origin: 'planned', chapter: 2, phases: 'building', needs: { wood: 25, money: 50 }, work: 40, requires: ['bridge_wood'], recover: REC, effects: [{ type: 'facility', def: 'forestry', at: 'forest2' }] },
    house:        { name: 'Wohnhaus', origin: 'planned', chapter: 2, phases: 'building', needs: { wood: 30, stone: 25 }, work: 88, requires: ['quarry'], recover: REC, at: 'house', effects: [] },
    iron_mine:    { name: 'Altes Eisenbergwerk', origin: 'discovered', chapter: 3, once: true, phases: 'restore', needs: { wood: 60, stone: 40, money: 80 }, work: 96, requires: ['road_stone'], recover: REC, at: 'mine', effects: [{ type: 'facility', def: 'mine', at: 'mine', core: true }, { type: 'facility', def: 'smelter', at: 'smelter', core: true }] },
    rail:         { name: 'Gleisabschnitt', origin: 'planned', chapter: 3, once: true, phases: 'way', needs: { wood: 30, stone: 40, steel: 40 }, work: 96, requires: ['iron_mine'], recover: REC, at: 'rail', effects: [{ type: 'transport', key: 'rail', on: 'market', capacity: 20 }] },
    rail_bridge:  { name: 'Eisenbahnbrücke', origin: 'planned', chapter: 3, once: true, phases: 'bridge', needs: { stone: 50, steel: 80 }, work: 144, requires: ['rail'], recover: REC, at: 'railbridge', effects: [{ type: 'transport', key: 'rail_bridge', on: 'regional', speed: 100, capacity: 20 }] }
  };
  // Places in world tiles (1 tile = 2 m), for journey times only. No path finding.
  const PLACES = { forest: [-10, 24], forest2: [-16, 32], sawmill: [-2, 18], yard: [8, 14], warehouse: [12, 16], bridge: [14, 30], quarry: [26, 34], road: [16, 14], windmill: [4, 38], house: [30, 10], watermill: [20, 40], tower: [-6, 44], station: [38, 6], mine: [6, 6], smelter: [10, 6], rail: [30, 4], railbridge: [40, -2], market: [44, 14], regional: [120, 20], contract: [44, 14], core: [14, 8] };
  // One carrier takes `capacity` units and covers `speed` tiles per 10 seconds. patience: seconds a part load waits for more.
  const TRANSPORT = { slots: 3, capacity: 5, speed: 30, handling: 6, patience: 15 };
  const STAND = { timber: 400, most: 600, every: 4 };                 // the forest: one tree grows back every `every` seconds, up to `most`
  const DESTS = ['build', 'process', 'contract', 'store', 'export', 'sell'];
  // shares of the automatic distribution, by what is asked for at that moment
  // What money can buy for the traffic and the yard. step: gain per level. Experimental.
  const IMPROVEMENTS = {
    vehicles: { name: 'Weiterer Wagen', unit: 'Wagen', purpose: 'Mehr Fahrten zur gleichen Zeit. Hilft, wenn alle Wagen unterwegs sind.', step: 1, max: 5, money: 15, growth: 1.8 },
    load:     { name: 'Größere Ladefläche', unit: 'Stück je Fahrt', purpose: 'Mehr Ware je Fahrt. Hilft auf weiten Wegen und wenn Ware schon wartet.', step: 3, max: 4, money: 12, growth: 1.8 },
    handling: { name: 'Laderampe', unit: 's Laden', purpose: 'Kürzere Zeit zum Laden und Abladen. Hilft auf kurzen Wegen am meisten.', step: 1, max: 3, money: 13, growth: 2 },
    yard:     { name: 'Größerer Lagerplatz', unit: 'Plätze', purpose: 'Mehr Vorrat für geplante Bauten. Hilft, wenn das Lager voll ist.', step: 60, max: 4, money: 13, growth: 1.6 }
  };
  const AUTO = { build: 70, store: 15, sell: 15, idleStore: 50, idleSell: 50, shortSell: 85, planStore: 75, surplus: 75, core: 50 };       // surplus: a store above this share of its limit sells. shortSell: share sold while a blueprint only waits for money. core: most of the steel GameCore makes that may go into buildings
  const STARTS = {
    fresh:   { name: 'Neues Spiel', facilities: [['forestry', 'forest']], stores: [['yard', 'yard']], goods: {}, money: 0, given: [] },
    works:   { name: 'Bestehendes Werk', facilities: [['forestry', 'forest'], ['sawmill', 'sawmill'], ['quarry', 'quarry']], stores: [['yard', 'yard']], goods: {}, money: 0, given: ['sawmill', 'bridge_wood', 'quarry', 'road_stone', 'iron_mine'], steelworks: true },
    stocked: { name: 'Gut gefülltes Lager', facilities: [['forestry', 'forest'], ['sawmill', 'sawmill'], ['quarry', 'quarry']], stores: [['yard', 'yard'], ['warehouse', 'warehouse']], goods: { wood: 80, stone: 70, steel: 70 }, money: 500, given: ['sawmill', 'bridge_wood', 'quarry', 'road_stone', 'iron_mine'], steelworks: true }
  };
  const CONFIG = { crews: 1, offlineHours: 2, demolishWork: 30, journal: 60, commands: 200, events: 200, history: 500, ended: 20 };         // offlineHours: GameCore OFFLINE_START_HOURS. history, ended (projects that are gone): bounded, because a save may have 200000 characters
  const api = { VERSION: 2, RESOURCES, RECIPES, FACILITIES, STORES, PHASES, BLUEPRINTS, PLACES, TRANSPORT, IMPROVEMENTS, STAND, DESTS, AUTO, STARTS, CONFIG };
  // Everything there is to say about one resource, for screens and documents.
  api.describe = (c, r) => { const q = c.RESOURCES[r], by = side => Object.keys(c.RECIPES).filter(k => r in c.RECIPES[k][side]); return { id: r, alias: q.alias || null, name: q.name, unit: q.unit, kind: q.kind, storage: { bulk: q.bulk || null, stores: Object.keys(c.STORES).filter(k => c.STORES[k].accepts.includes(r)) }, producedBy: by('out'), usedBy: by('in'), sellable: !!q.price, price: q.price || null, buildable: !!q.build, transport: q.bulk ? { load: q.load || 1, capacity: Math.floor(c.TRANSPORT.capacity / (q.load || 1)) } : null, core: !!q.core }; };
  // What is wrong with a catalogue: wrong references, wrong numbers, percentages that do not add up. Empty when everything fits.
  api.problems = c => { const out = [], whole = v => Number.isSafeInteger(v) && v >= 0, bad = (w, t) => out.push(w + ': ' + t), res = r => !!c.RESOURCES[r];
    for (const k in c.RECIPES) { const r = c.RECIPES[k]; if (!(whole(r.seconds) && r.seconds > 0)) bad('recipe ' + k, 'seconds'); for (const s of ['in', 'out']) for (const q in r[s]) { if (!res(q)) bad('recipe ' + k, 'unknown ' + q); if (!(whole(r[s][q]) && r[s][q] > 0)) bad('recipe ' + k, 'amount of ' + q); } if (!Object.keys(r.out).length) bad('recipe ' + k, 'gives nothing'); }
    for (const k in c.FACILITIES) { const f = c.FACILITIES[k], r = c.RECIPES[f.recipe]; if (!r) { bad('facility ' + k, 'recipe'); continue; } for (const q of [...Object.keys(r.in), ...Object.keys(r.out)]) if (c.RESOURCES[q] && c.RESOURCES[q].kind !== 'nature' && !(f.limits[q] >= (r.in[q] || r.out[q]))) bad('facility ' + k, 'no room for ' + q); }
    for (const k in c.PHASES) { const p = c.PHASES[k]; let at = 0, m = 0; for (const q of p) { if (!(q.to > at)) bad('phases ' + k, 'order'); at = q.to; m += q.mats; } if (at !== 100 || m !== 100) bad('phases ' + k, 'must end at 100 percent of work and material'); }
    for (const k in c.BLUEPRINTS) { const b = c.BLUEPRINTS[k]; if (!c.PHASES[b.phases]) bad('blueprint ' + k, 'phases'); if (!(whole(b.work) && b.work > 0)) bad('blueprint ' + k, 'work'); for (const q in b.needs) { if (!res(q) || q !== 'money' && !c.RESOURCES[q].build) bad('blueprint ' + k, 'cannot be built with ' + q); if (!(whole(b.needs[q]) && b.needs[q] > 0)) bad('blueprint ' + k, 'amount of ' + q); } for (const r of b.requires) if (!c.BLUEPRINTS[r]) bad('blueprint ' + k, 'requires unknown ' + r); for (const w in b.recover) if (!(whole(b.recover[w]) && b.recover[w] <= 100)) bad('blueprint ' + k, 'recovers more than was used'); }
    return out; };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFEcoCatalog = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
