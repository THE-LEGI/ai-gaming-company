// EFLODProfiles (ALPHA 09B): how much detail a kind of object gets at which size on the screen. Data only.
// fine, close: size range [from, to] over which a group of features comes in, from nothing to full. presence: the same for the thing itself (only growth that may thin out).
// Sizes: height on the screen in picture elements, divided by the square root of the pixel density (see EFLOD.size). weight: importance, 1 = normal; 1.5 = treated as if half as large again.
// margin: how far a thing reaches beyond its box, in design pixels. hz: how often a decorative movement needs a new state when it is small / large on the screen (0 = always follows the simulation exactly).
'use strict';
(function (root) {
  const P = {
    industrial: { weight: 1.5, tiers: [14, 32, 80, 200], fine: [16, 34], close: [55, 100], margin: { shadow: 260, sway: 0, smoke: 160, motion: 40 }, hz: null },
    building: { weight: 1.2, tiers: [14, 32, 80, 180], fine: [18, 36], close: [55, 105], margin: { shadow: 160, sway: 0, smoke: 110, motion: 0 }, hz: null },
    mechanical: { weight: 1.4, tiers: [6, 16, 44, 110], fine: [8, 20], close: [30, 64], margin: { shadow: 40, sway: 0, smoke: 0, motion: 90 }, hz: null },
    resource: { weight: 1.3, tiers: [3, 7, 18, 44], fine: [4, 9], close: [14, 30], margin: { shadow: 16, sway: 0, smoke: 30, motion: 0 }, hz: null },
    vehicle: { weight: 1.2, tiers: [8, 20, 50, 120], fine: [10, 22], close: [36, 76], margin: { shadow: 60, sway: 0, smoke: 40, motion: 30 }, hz: null },
    person: { weight: 1.1, tiers: [6, 14, 34, 80], fine: [8, 18], close: [26, 54], margin: { shadow: 24, sway: 0, smoke: 0, motion: 10 }, hz: null },
    wildlife: { weight: 1, tiers: [5, 12, 28, 64], fine: [7, 15], close: [22, 46], margin: { shadow: 16, sway: 0, smoke: 0, motion: 20 }, hz: [15, 60] },
    tree: { weight: 1, tiers: [10, 26, 72, 170], fine: [12, 28], close: [50, 110], margin: { shadow: 110, sway: 22, smoke: 0, motion: 0 }, hz: [20, 60] },
    bush: { weight: 1, tiers: [5, 12, 28, 60], fine: [4, 10], close: [18, 38], margin: { shadow: 14, sway: 4, smoke: 0, motion: 0 }, hz: [20, 60] },
    grass: { weight: 1, tiers: [2, 5, 11, 26], fine: [2.5, 6], close: [9, 20], presence: [0.5, 1.7], margin: { shadow: 0, sway: 6, smoke: 0, motion: 0 }, hz: [20, 60] },
    crop: { weight: 1, tiers: [2, 5, 11, 26], fine: [1.2, 3], close: [9, 20], margin: { shadow: 0, sway: 0, smoke: 0, motion: 0 }, hz: null },
    terrain: { weight: 1, tiers: [6, 16, 44, 110], fine: [8, 20], close: [28, 60], margin: { shadow: 20, sway: 0, smoke: 0, motion: 0 }, hz: null },
    discovery: { weight: 1.2, tiers: [8, 20, 52, 120], fine: [10, 22], close: [36, 78], margin: { shadow: 60, sway: 0, smoke: 0, motion: 0 }, hz: null },
    effect: { weight: 0.8, tiers: [4, 10, 28, 70], fine: [5, 14], close: [24, 54], margin: { shadow: 0, sway: 0, smoke: 80, motion: 60 }, hz: [30, 60] }
  };
  // quality: bias = factor on every size; border = how far round the view tiles are made ready; slice = milliseconds per frame for new pictures while the zoom changes (0 = none, as in Alpha 08); fade in ms; canvases = most kept pictures
  const QUALITY = {
    LOW: { bias: 0.72, border: 0.4, slice: 0, fade: 120, canvases: 56 },
    STANDARD: { bias: 1, border: 0.6, slice: 3.5, fade: 160, canvases: 84 },
    HIGH: { bias: 1.25, border: 0.6, slice: 5, fade: 180, canvases: 84 }
  };
  // names of drawings and object types -> kind
  const KIND = {}, put = (k, s) => { for (const n of s.split(' ')) KIND[n] = k; };
  put('industrial', 'mine furnace depot warehouse factory'); put('building', 'house cabin barn church chalet logHut stadel brickFarm thatched canalHouse lowBarn adobe stoneHut adobeStore adobeChapel windmill lookout');
  put('mechanical', 'wheel cable pulley conveyor crane mould hydraulic winch boiler stampMill dryPump well aridWell'); put('resource', 'ore ingot stack molten'); put('vehicle', 'truck tractor van carrier car rowboat'); put('person', 'worker fisher person');
  put('wildlife', 'deer sheep cow duck birds'); put('tree', 'tree spruce fir larch pine snag oak linden rowan apple birch willow acacia olive tamarisk palm greatOak greatOlive greatAcacia splitOak lightningTree');
  put('bush', 'bush shrub greenBush dwarfPine alpenrose bloomBush dryBush sage succulent hedge'); put('grass', 'grass dryGrass reed tuft flower'); put('crop', 'crop'); put('terrain', 'stone rock boulders outcrop log stump railFence stoneWall fence road path bridge ditch');
  put('terrain', 'cracked salt mossGround bloomGround soil fieldRim spring'); put('discovery', 'adit oreCart pumpHouse fieldRailway erratic needle folded terrace fossil balanced strata viewSeat fishingSeat'); put('effect', 'smoke rain snow dust fire spark fog water');
  const api = { PROFILES: P, QUALITY, KIND, kindOf: n => KIND[n] || 'terrain' };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFLODProfiles = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
