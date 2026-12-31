// Which landscape stands around the works (ALPHA 08C): the hand-made country of Alpha 07 or a generated one, with or without the regional art, and what is
// shown when a request cannot be used. Whatever goes wrong, the answer is a site the renderer can draw; the request itself is never changed or dropped.
//   const L = EFLandscape.create({ base })            base: EFSite.create(D, { biome: 'alpine', seed: 1000, land: true }), the country of Alpha 07
//   L.choose(record, art) -> { site, state }          record: null (Alpha 07) or { schema, generator, layout, biome, seed, locationId? } (procgen/SAVE_FORMAT.md)
//   L.fail(where, error)  -> { site, state } or null  the renderer could not show the chosen one: first the same country without regional art, then Alpha 07
// state: { record, wantsArt, shown: 'original' or the biome, seed, ok, art, reason, problems, diagnostics }. Plain data.
// A country is built once per configuration (EFProcGen keeps the last three); art on or off, camera, light, purchases and quality never build it again.
'use strict';
(function (root) {
  const LOG = 20, FIELDS = ['schema', 'generator', 'biome', 'seed', 'locationId'], copy = v => v === undefined ? null : JSON.parse(JSON.stringify(v));
  const plain = r => !!r && typeof r === 'object' && !Array.isArray(r) && 'biome' in r;
  function create(o) {
    const base = o.base, gen = 'gen' in o ? o.gen : root.EFProcGen, adapter = 'adapter' in o ? o.adapter : root.EFProcGenAdapter, regional = 'art' in o ? o.art : root.EFRegionalArt;
    const log = []; let kept = null, now = null;       // kept: { key, result } of the last configuration
    const note = s => { log.push({ reason: s.reason, problems: s.problems, diagnostics: s.diagnostics, record: s.record }); if (log.length > LOG) log.shift(); };
    const original = (record, art, reason, problems, diagnostics) => { const s = { record: copy(record), wantsArt: !!art, shown: 'original', seed: null, ok: !reason, art: false, reason: reason || null, problems: (problems || []).map(String), diagnostics: copy(diagnostics) }; if (reason) note(s); now = null; return { site: base, state: s }; };
    // the result of the safe entry of the generator; anything else that comes back counts as an error
    function world(record) { const fields = {}; for (const k of FIELDS) if (Object.prototype.hasOwnProperty.call(record, k)) fields[k] = record[k]; const key = JSON.stringify(fields); if (kept && kept.key === key) return kept.result; let r; try { r = gen.tryGenerate(gen.config(fields)); } catch (e) { r = { ok: false, reason: 'error', problems: [e.message] }; } if (!r || r.ok !== true && !r.reason) r = { ok: false, reason: 'error', problems: ['no answer of the generator'] }; kept = r.reason === 'error' ? null : { key, result: r }; return r; }       // an error can pass (too little memory): the next request tries again
    // A new site for every use: the view of a generated country takes the paths out of the site it gets.
    function site(result, art, error) { const c = adapter.choose(result, base); if (!c || !c.generated) throw new Error(c && c.reason || 'no site'); if (!art) return { site: c.site, art: false }; try { const s = regional.site(c.site); return { site: s, art: s !== c.site }; } catch (e) { return { site: adapter.choose(result, base).site, art: false, error: e }; } }
    function choose(record, art) {
      if (record === null || record === undefined) return original(null, art);
      if (!plain(record)) return original(record, art, 'record', ['the request is not a landscape']);
      if (!gen || !adapter) return original(record, art, 'missing', ['generator or adapter is not part of this page']);
      const layout = gen.config({}).factory.id; if (record.layout !== layout) return original(record, art, 'layout', ['layout ' + JSON.stringify(record.layout) + ' is not the works of this program (' + layout + ')']);
      const r = world(record); if (r.ok !== true) return original(record, art, r.reason, r.problems, r.diagnostics);
      let s; try { s = site(r, !!art && !!regional); } catch (e) { return original(record, art, 'adapter', [e.message]); }
      return generated(record, art, r, s); }
    function generated(record, wantsArt, r, s) { const m = r.plan.metadata, state = { record: copy(record), wantsArt: !!wantsArt, shown: m.biome, climate: m.profile, seed: r.plan.seed, ok: true, art: s.art, reason: s.error ? 'art' : null, problems: s.error ? [String(s.error.message)] : [], diagnostics: { key: m.key, attempt: m.attempt } }; if (s.error) note(state); now = { record, wantsArt, r, art: s.art }; return { site: s.site, state }; }
    function fail(where, error) { if (!now) return null; const n = now, text = where + ': ' + (error && error.message || error); if (n.art) { try { return generated(n.record, n.wantsArt, n.r, Object.assign(site(n.r, false), { error: new Error(text) })); } catch (e) { void e; } } return original(n.record, n.wantsArt, where, [text], { key: n.r.plan.metadata.key, seed: n.r.plan.seed }); }
    return { base, choose, fail, log, get generated() { return !!now; } }; }
  const api = { create };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFLandscape = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
