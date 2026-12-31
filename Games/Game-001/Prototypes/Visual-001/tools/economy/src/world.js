// Endless Factory - economy: which country the buildings stand in. Only an identity: nothing is generated or drawn here.
// The record is the one Alpha 08C and the generator use: { schema, generator, layout, biome, seed, seedFrom?, locationId? }.
// A country is the same only if ALL of generator, layout, biome and seed are the same; another generator makes another country from the same seed.
// null or 'original' is the hand-made country of Alpha 07.
(function (root) {
  'use strict';
  const word = v => typeof v === 'string' && /^[\w.+:/-]{1,60}$/.test(v), count = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  const ORIGINAL = { id: 'original:alpha07/1', kind: 'original', layout: 'alpha07/1' };
  // the identity of a record, or null if it is not one. Unknown fields are left out, a position of the player on purpose (procgen/SAVE_FORMAT.md).
  function identity(r) { if (r === null || r === 'original' || r && r.kind === 'original') return Object.assign({}, ORIGINAL); if (!r || typeof r !== 'object' || !count(r.schema, 1, 1000) || !count(r.generator, 1, 1000000) || !word(r.layout) || !word(r.biome) || !count(r.seed, 0, 4294967295)) return null; if (r.locationId !== undefined && !word(r.locationId)) return null; const o = { id: ['world', r.layout, 'g' + r.generator, r.biome, r.seed].join(':'), kind: 'generated', schema: r.schema, generator: r.generator, layout: r.layout, biome: r.biome, seed: r.seed }; if (r.locationId !== undefined) o.locationId = r.locationId; return o; }
  // null in a state: nobody has said yet which country it is
  const valid = w => { if (w === null) return true; const q = identity(w); return !!q && JSON.stringify(q) === JSON.stringify(w); };
  // Does the picture show the country this economy belongs to? 'unknown' as long as the economy has none.
  const compare = (w, record) => { const q = identity(record); return !w ? 'unknown' : !q ? 'unreadable' : q.id === w.id ? 'same' : 'other'; };
  const api = { ORIGINAL, identity, valid, compare };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFEcoWorld = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
