// Endless Factory - settlements: everything that is only data. extend(catalogue of the economy) gives a new catalogue with food, homes and farms.
// EVERY NUMBER HERE IS EXPERIMENTAL (../BALANCING.md). Nothing of the economy is changed; entries it already has keep their identifier.
(function (root) {
  'use strict';
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), REC = { cancel: 80, demolish: 50, move: 80 };
  // food: how many portions one unit is. A resource with food is eaten; the others of the chain (grain, flour) are not.
  const RESOURCES = {
    vegetables: { name: 'Gemüse', unit: 'Kiste', kind: 'food', bulk: 1, load: 0.5, price: 1, build: false, food: 1 },
    fish:       { name: 'Fisch', unit: 'Kiste', kind: 'food', bulk: 1, load: 0.5, price: 2, build: false, food: 2 },
    grain:      { name: 'Getreide', unit: 'Sack', kind: 'food', bulk: 1, load: 0.5, price: 1, build: false },
    flour:      { name: 'Mehl', unit: 'Sack', kind: 'food', bulk: 1, load: 0.5, price: 2, build: false },
    bread:      { name: 'Brot', unit: 'Korb', kind: 'food', bulk: 1, load: 0.5, price: 3, build: false, food: 3 }
  };
  const RECIPES = {
    grow:   { name: 'Gemüse anbauen', in: {}, out: { vegetables: 1 }, seconds: 10 },
    tend:   { name: 'Garten pflegen', in: {}, out: { vegetables: 1 }, seconds: 20 },
    fish:   { name: 'Fischen', in: {}, out: { fish: 1 }, seconds: 24 },
    reap:   { name: 'Getreide ernten', in: {}, out: { grain: 1 }, seconds: 10 },
    mill:   { name: 'Mahlen', in: { grain: 1 }, out: { flour: 1 }, seconds: 8 },
    bake:   { name: 'Backen', in: { flour: 1 }, out: { bread: 1 }, seconds: 8 }
  };
  const FACILITIES = {
    farm:        { name: 'Bauernhof', recipe: 'grow', lines: 1, limits: { vegetables: 40 }, upgrade: { money: 20, growth: 2, max: 5 } },
    garden:      { name: 'Gemüsegarten', recipe: 'tend', lines: 1, limits: { vegetables: 20 }, upgrade: { money: 15, growth: 2, max: 2 } },
    fishing_hut: { name: 'Fischerhütte', recipe: 'fish', lines: 1, limits: { fish: 20 }, upgrade: { money: 25, growth: 2, max: 3 } },
    grain_field: { name: 'Getreidefeld', recipe: 'reap', lines: 1, limits: { grain: 30 }, upgrade: { money: 20, growth: 2, max: 5 } },
    gristmill:   { name: 'Mahlwerk der Windmühle', recipe: 'mill', lines: 1, limits: { grain: 20, flour: 20 }, upgrade: { money: 30, growth: 2, max: 3 } },
    bakery:      { name: 'Bäckerei', recipe: 'bake', lines: 1, limits: { flour: 20, bread: 20 }, upgrade: { money: 30, growth: 2, max: 3 } }
  };
  const FOODS = Object.keys(RESOURCES), STORES = { pantry: { name: 'Vorratshaus', kind: 'central', capacity: 150, each: 40, accepts: FOODS }, granary: { name: 'Kornspeicher', kind: 'central', capacity: 250, each: 40, accepts: FOODS } };
  // effects 'housing': places for people. quality: 0 to 100, for the satisfaction. to: what a home can be renewed into.
  // land: kinds of plot it may stand on (null: a link between plots, needs none). area: room it takes there.
  const B = (name, chapter, phases, needs, work, requires, effects, more) => Object.assign({ name, origin: 'planned', chapter, phases, needs, work, requires, recover: REC, effects }, more), home = (capacity, quality) => [{ type: 'housing', capacity, quality }];
  const BLUEPRINTS = {
    timber_house: B('Kleines Holzhaus', 1, 'building', { logs: 8 }, 20, [], home(4, 50), { at: 'homes' }),
    house:        B('Familienhaus', 2, 'building', { wood: 30, stone: 25 }, 88, ['quarry'], home(6, 70), { at: 'house' }),
    brick_house:  B('Backsteinhaus', 2, 'building', { wood: 20, stone: 50 }, 100, ['road_stone'], home(9, 85), { at: 'homes' }),
    apartment:    B('Mehrfamilienhaus', 3, 'building', { wood: 40, stone: 60, steel: 30 }, 150, ['iron_mine'], home(20, 75), { at: 'homes' }),
    garden:       B('Gemüsegarten', 1, 'building', { wood: 12 }, 24, ['sawmill'], [{ type: 'facility', def: 'garden', at: 'garden' }]),
    farm:         B('Zweiter Bauernhof', 2, 'building', { wood: 25 }, 48, ['bridge_wood'], [{ type: 'facility', def: 'farm', at: 'field' }]),
    fishing_hut:  B('Fischerhütte', 1, 'building', { wood: 20 }, 40, ['sawmill'], [{ type: 'facility', def: 'fishing_hut', at: 'lake' }]),
    grain_field:  B('Getreidefeld', 2, 'building', { wood: 15 }, 32, ['bridge_wood'], [{ type: 'facility', def: 'grain_field', at: 'field' }]),
    bakery:       B('Bäckerei', 2, 'building', { wood: 25, stone: 20 }, 64, ['windmill'], [{ type: 'facility', def: 'bakery', at: 'bakery' }]),
    granary:      B('Kornspeicher', 2, 'building', { wood: 30, stone: 10 }, 48, ['quarry'], [{ type: 'store', def: 'granary', at: 'pantry' }])
  };
  // The windmill of the economy keeps everything it does and grinds grain as well.
  const MORE_EFFECTS = { windmill: [{ type: 'facility', def: 'gristmill', at: 'windmill' }] }, RENAMED = {};
  const RENEW = { timber_house: ['house', 'brick_house'], house: ['brick_house', 'apartment'], brick_house: ['apartment'] };
  const LAND = { sawmill: ['build', 2], bridge_wood: null, road_stone: null, quarry: ['rock', 4], windmill: ['field', 2], watermill: ['water', 2], tower: ['forest', 1], station: ['rail', 3], warehouse: ['build', 2], forestry: ['forest', 4], house: ['build', 1], iron_mine: ['ore', 6], rail: ['rail', 4], rail_bridge: ['rail', 3], timber_house: ['build', 1], brick_house: ['build', 2], apartment: ['build', 3], garden: ['build', 1], farm: ['field', 4], fishing_hut: ['water', 2], grain_field: ['field', 4], bakery: ['build', 1], granary: ['build', 2] };
  const PLACES = { farm: [2, 8], pantry: [8, 9], homes: [12, 9], garden: [15, 7], field: [-14, 6], lake: [30, 24], bakery: [10, 12], plot_forest: [-8, 20], plot_field: [-10, 8], plot_lake: [26, 22], plot_quarry: [24, 32], plot_rail: [32, 6] };
  // Workers of a facility at level 0. Two levels more need one more: a larger works makes more per head. By place of work, not by machine.
  const WORKERS = { forestry: 2, sawmill: 2, quarry: 2, mine: 2, smelter: 2, farm: 2, garden: 1, fishing_hut: 1, grain_field: 2, gristmill: 1, bakery: 1 };
  // default priority 1 to 5 of a place of work
  const ORDER = { farm: 5, garden: 5, fishing_hut: 5, grain_field: 4, gristmill: 4, bakery: 4, transport: 4, construction: 4, storage: 3 };
  const PEOPLE = {
    portion: 240,                                       // one person eats one portion in this many seconds
    start: [[4, 3], [4, 3], [4, 2]],                    // households at the beginning: people, of working age
    sizes: [3, 4, 2, 4, 3], workers: [0, 1, 2, 2, 3],    // size of the next household in turn; how many of a household work
    arrive: 3000, pull: [40, 100],                      // points until a household arrives; points per second = satisfaction, inside these limits
    idle: 4, idleShare: 25,                             // no newcomers while more people than this, and more than this percent, have no work
    reserve: 120,                                       // seconds of food that must be in store before newcomers come
    hungry: 300, loss: 15, neighbours: 40,              // seconds until the full loss; most percent lost; percent of a crew when nobody is free to build
    menu: 300,                                          // food eaten in this many last seconds counts for variety
    vehicles: 4                                         // vehicles one transport worker keeps going
  };
  const AUTO = { every: 15, keepMoney: 30, spare: 2, log: 12 };
  function extend(C, extension) { const o = Object.assign({}, C), add = (k, m) => { o[k] = Object.assign({}, C[k], m); }; add('RESOURCES', RESOURCES); add('RECIPES', RECIPES); add('FACILITIES', FACILITIES); add('STORES', STORES); add('BLUEPRINTS', BLUEPRINTS); add('PLACES', PLACES); for (const k in MORE_EFFECTS) o.BLUEPRINTS[k] = Object.assign({}, C.BLUEPRINTS[k], { effects: [...C.BLUEPRINTS[k].effects, ...MORE_EFFECTS[k]] }); o.extension = extension; return o; }
  const api = { extend, own, FOODS, RENEW, LAND, WORKERS, ORDER, PEOPLE, AUTO, MORE_EFFECTS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFSetContent = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
