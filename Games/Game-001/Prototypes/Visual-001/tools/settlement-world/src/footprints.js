// Endless Factory - settlements in the real country: how much ground each building of the village needs. Units: tiles (1 tile = 2 m).
//   art: a type of the catalogue of the game (EFProcGenCatalog.T). The size is read from there and never changed here.
//   box: [width, depth, height], provisional: there is no drawing yet. Everything with provisional: true may still change.
//   yard: open ground that belongs to it, in front (fields, a loading place). It takes land but hides nothing.  lay: which slope it takes.
//   land: ground it may stand on. shore: must reach still or running water. stone: must touch rock. cart: needs a road for carts, otherwise a path is enough.
(function (root) {
  'use strict';
  const P = (w, d, h, o) => Object.assign({ box: [w, d, h], provisional: true, land: ['build'], lay: 'house' }, o), A = (art, o) => Object.assign({ art, provisional: false, land: ['build'], lay: 'house' }, o);
  const TYPES = {
    timber_house: A('cabin'), house: A('house'), brick_house: A('house'), apartment: P(3.6, 2.8, 3.6),
    garden: P(3, 3, 0.4, { lay: 'farm' }), farm: A('barn', { yard: [6, 4], lay: 'farm', cart: true }), grain_field: P(6, 6, 0.5, { lay: 'farm', farmland: true }), windmill: A('windmill', { cart: true }),
    sawmill: P(4, 3, 1.8, { cart: true }), forestry: P(3, 2.4, 1.8, { yard: [3, 2], cart: true, woods: true }), tower: A('lookout'), warehouse: P(4, 3, 2, { cart: true }), granary: P(2.4, 2.4, 2.4, { cart: true }), bakery: P(2.6, 2.4, 2.4),
    fishing_hut: P(2, 2, 1.6, { shore: 'still' }), watermill: P(2.6, 2.6, 2.4, { shore: 'any' }), quarry: P(5, 4, 1.6, { cart: true, stone: true, lay: 'rock' }), station: P(6, 3, 2, { cart: true, lay: 'farm' })
  };
  // Works that the country already shows: the mine, the furnace and the warehouse of the game. They are not built a second time.
  const EXISTING = { iron_mine: 'the mine and the furnace of the game stand there already', rail: 'a line, not a building: see roads and the corridor of the railway plot', bridge_wood: 'a crossing: placement.road', road_stone: 'a road: placement.road', rail_bridge: 'a crossing of the railway' };
  // [x0, y0, x1, y1] around the origin, axis 'y' turns it by 90 degrees; the same rule as EFProcGenCatalog.box
  function size(type, catalog, axis, types) { const f = (types || TYPES)[type]; if (!f) return null; const t = f.art && catalog.T[f.art], b = t ? t.box : [-f.box[0] / 2, -f.box[1] / 2, f.box[0] / 2, f.box[1] / 2]; return { box: axis === 'y' ? [b[1], b[0], b[3], b[2]] : b.slice(), h: t ? t.h : f.box[2] }; }
  // Real drawings (Alpha 10A, early-industry/footprints.json), read and never changed. A drawing has one orientation; its origin is the back corner of the plot;
  // carts drive through along one or two lanes (b = distance from the back edge) from low a to high a and need free ground a little beyond both ends.
  const APRON = 2.5, LANE = 0.45;
  function real(data) { const out = {}; for (const id of Object.keys(data.buildings)) { const b = data.buildings[id]; if (!TYPES[id]) continue; const f = b.footprint, a = b.access;
      out[id] = Object.assign({}, TYPES[id], { box: [f.w, f.d, b.height], yard: null, provisional: false, real: true, cart: true,
        // where the drawing wants a short path to the road to begin (10A.2), if it says so
        trackStart: b.access && b.access.connection && b.access.connection.trackStart || null,
        // the ground outside the plot that vehicles need: from the drawing's own envelopes (10A.1: less before the plot than after it); older files say nothing
        aprons: (b.external || [a.lane].concat(a.rear ? [a.rear] : []).map(l => ({ a0: -APRON, a1: f.w + APRON, b0: l.b - LANE, b1: l.b + LANE }))).map(e => [e.a0, e.b0, e.a1, e.b1]), doors: b.entrances.map(e => e.at.slice()), flatFrom: b.solids && b.solids.face ? b.solids.face.b1 : 0 }); } return out; }
  // ALPHA 10F.1: a quarry comes with its own ground (quarryVariants): a small hill or a sunken pit. With such data it is never built without one.
  function variants(out, data) { if (out.quarry && data.quarryVariants) out.quarry = Object.assign({}, out.quarry, { variants: data.quarryVariants.map(v => ({ variant: v.variant, ground: v.ground.slice(), terrain: Object.assign({}, v.terrain) })) }); return out; }
  const table = data => data ? variants(Object.assign({}, TYPES, real(data)), data) : TYPES;
  const api = { TYPES, EXISTING, size, real, table, APRON, LANE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFWorldFootprints = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
