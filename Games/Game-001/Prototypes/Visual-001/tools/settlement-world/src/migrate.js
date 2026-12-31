// Endless Factory - settlements in the real country: a save of placed buildings from before the real footprints.
// place.load() refuses such a save as a whole. propose() says for every building whether it still fits where it stood, and if not, where nearest it would.
// It changes nothing. apply() writes only a complete proposal, only when asked, and only after the original has been copied aside and read back.
(function (root) {
  'use strict';
  const FAR = 12, STEP = 0.5;
  // places to try around the old one: nearest first, always in the same order
  const RING = (() => { const l = []; for (let y = -FAR; y <= FAR; y += STEP) for (let x = -FAR; x <= FAR; x += STEP) if ((x || y) && x * x + y * y <= FAR * FAR) l.push([x, y]); return l.sort((a, b) => a[0] * a[0] + a[1] * a[1] - b[0] * b[0] - b[1] * b[1] || a[1] - b[1] || a[0] - b[0]); })();
  // place: of the same country, with today's footprints. It is left as it was found.
  function propose(place, data) { if (!data || typeof data !== 'object' || !Array.isArray(data.row)) return { ok: false, reason: 'format' }; if (data.world !== place.world) return { ok: false, reason: 'other_world' };
    const was = place.save(), clear = () => place.save().row.map(r => r.id).reverse().forEach(id => place.remove(id)); clear(); const rows = [], report = [];
    const fits = q => q.valid && !q.snapped;
    for (const b of data.row) { if (b.road) { const q = place.addRoad(b.id, b.from, b.to || undefined, { kind: b.road, bridge: b.bridge }); report.push({ id: b.id, road: b.road, verdict: q.valid ? 'keeps' : 'unresolved', why: q.valid ? [] : q.conflicts.map(c => c.code) }); if (q.valid) rows.push(b); continue; }
      const at = b.at, first = place.add(b.id, b.type, at[0], at[1], { axis: b.axis }); if (fits(first)) { rows.push(b); report.push({ id: b.id, type: b.type, verdict: 'keeps', at: at.slice(), why: [] }); continue; }
      if (first.valid) place.remove(b.id);
      const entry = { id: b.id, type: b.type, verdict: 'unresolved', at: at.slice(), why: first.conflicts.map(c => c.code) }; report.push(entry);
      for (const [dx, dy] of RING) { const x = at[0] + dx, y = at[1] + dy; if (!place.may(b.type, x, y)) continue; const q = place.add(b.id, b.type, x, y, { axis: 'x' }); if (!q.valid) continue; if (q.snapped) { place.remove(b.id); continue; }
        entry.verdict = 'move'; entry.to = [x, y]; entry.axis = 'x'; entry.distance = Math.round(Math.hypot(dx, dy) * 10) / 10; rows.push({ id: b.id, type: b.type, at: [x, y], axis: 'x' }); break; } }
    const made = place.save(); clear(); const back = place.load(was);
    const count = v => report.filter(r => r.verdict === v).length;
    return { ok: back.ok, reason: back.ok ? undefined : 'place_not_restored', buildings: report, keeps: count('keeps'), moves: count('move'), unresolved: count('unresolved'), complete: count('unresolved') === 0, data: Object.assign({}, made, { row: rows }) }; }
  // storage: getItem, setItem. key: where the old save lies. approved: true, the player's yes. Nothing is written otherwise.
  function apply(storage, key, place, proposal, approved) { const no = reason => ({ ok: false, reason }); if (approved !== true) return no('not_approved'); if (!proposal || !proposal.complete) return no('not_complete');
    const old = storage.getItem(key); if (old === null || old === undefined) return no('no_save'); const keep = key + '.before-migration';
    try { const there = storage.getItem(keep); if (there === null || there === undefined) storage.setItem(keep, old); if (storage.getItem(keep) !== old) return no('original_not_kept'); } catch (e) { return no('original_not_kept'); }
    // the proposal must load whole, and it must be the proposal for this very save
    let was; try { was = JSON.parse(old); } catch (e) { return no('unreadable'); } const ids = l => l.map(r => r.id).join(); if (was.world !== proposal.data.world || ids(was.row) !== ids(proposal.data.row)) return no('save_changed');
    const before = place.save(), loaded = place.load(proposal.data); if (!loaded.ok) return no('proposal_does_not_load');
    const text = JSON.stringify(proposal.data); try { storage.setItem(key, text); if (storage.getItem(key) !== text) throw new Error('not written'); } catch (e) { try { storage.setItem(key, old); } catch (f) { /* the copy aside holds the original */ } place.load(before); return no('not_written'); }
    return { ok: true, kept: keep }; }
  const api = { propose, apply, FAR };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFWorldMigrate = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
