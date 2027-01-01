// Exploration and expeditions (ALPHA 11B). Logic only. Time `now` = real seconds since the world was founded.
// An expedition's course is decided when it leaves (seed, area, attempt), so looking once or often gives the same result.
// Nothing is charged here: supplies and money are the host's. Figures are EXPERIMENTAL.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, R = node ? require('../../identity/src/rng.js') : root.EFIdRng, C = node ? require('../../identity/src/calendar.js') : root.EFIdCalendar;
  const SCHEMA = 1, DAY = C.MINUTES_PER_DAY * 60, STATES = ['unknown', 'discovered', 'accessible', 'owned'];
  const STEP = 20 * 60, SEARCH = 30 * 60, DECIDE = 8 * 3600, PARTY = 4, HISTORY = 200, FUND = 60, DETOUR_AFTER = 2;
  const TERRAIN = { meadow: { pace: 1, needs: [] }, forest: { pace: 1.3, needs: [] }, hills: { pace: 1.4, needs: [] }, mountain: { pace: 2, needs: ['rope', 'warm_clothes'] },
    marsh: { pace: 1.7, needs: ['boots'] }, dry: { pace: 1.5, needs: ['water_skins'] }, water: { pace: 1.6, needs: ['boat'] } };
  const EQUIPMENT = ['rope', 'warm_clothes', 'boots', 'water_skins', 'boat'];
  const FRIGHTS = { meadow: ['strange_lights'], forest: ['strange_noises', 'old_bones'], hills: ['dark_cave', 'old_bones'], mountain: ['rockfall', 'dark_cave'], marsh: ['thick_fog', 'strange_lights'], dry: ['sand_storm', 'old_bones'], water: ['thick_fog', 'dark_shape'] };
  const FINDS = { meadow: ['herbs', 'old_path'], forest: ['berries', 'animal_tracks'], hills: ['clay_bank', 'viewpoint'], mountain: ['viewpoint', 'spring'], marsh: ['reeds', 'old_path'], dry: ['old_well', 'viewpoint'], water: ['shells', 'driftwood'] };
  const RARE = { meadow: 'stone_circle', forest: 'ancient_oak', hills: 'ruined_mill', mountain: 'crystal_cave', marsh: 'sunken_bell', dry: 'painted_rock', water: 'old_wreck' };
  const fail = (error, more) => Object.assign({ ok: false, error }, more), ok = more => Object.assign({ ok: true }, more);
  const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  const dayOf = t => Math.floor(t / DAY);

  function create(seed, map, o) {
    const areas = {}; for (const a of map.areas) { if (!TERRAIN[a.terrain]) throw new Error('exploration: unknown terrain ' + a.terrain); areas[a.id] = { id: a.id, x: a.x, y: a.y, terrain: a.terrain, state: 'unknown', tries: 0, unequipped: 0, finds: [] }; }
    for (const id of map.start) areas[id].state = id === map.home ? 'owned' : 'accessible';
    return make({ schema: SCHEMA, seed: String(seed), home: map.home, mode: (o && o.mode) === 'cozy' ? 'cozy' : 'normal', next: 1, now: 0, areas, expeditions: [], history: [], cozy: null });
  }

  // people: the identity registry (tools/identity), or anything with view(id), remember(type, key, day, who)
  function make(data, people) {
    const D = data;
    const area = id => Object.prototype.hasOwnProperty.call(D.areas, id) ? D.areas[id] : null;
    const neighbours = a => Object.values(D.areas).filter(b => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1);
    const steps = a => { const h = D.areas[D.home]; return Math.max(1, Math.abs(a.x - h.x) + Math.abs(a.y - h.y)); };
    const active = () => D.expeditions.filter(e => e.phase !== 'done');
    const away = () => new Set(active().flatMap(e => e.party));
    // where one can set out to: not yet opened (unknown, or only discovered) and next to ground with a way
    const open = b => b.state === 'accessible' || b.state === 'owned';
    const targets = () => Object.values(D.areas).filter(a => !open(a) && neighbours(a).some(open) && !active().some(e => e.area === a.id));

    function party(ids) {
      if (!Array.isArray(ids) || !ids.length || ids.length > PARTY || new Set(ids).size !== ids.length) return fail('party_size');
      const busy = away(), out = [];
      for (const id of ids) { const v = people && people.view(id); if (!v || v.left !== null) return fail('unknown_resident', { id }); if (v.age < 18 || v.age >= 65) return fail('not_of_age', { id }); if (busy.has(id)) return fail('already_away', { id }); out.push(v); }
      return ok({ views: out });
    }
    // What this journey would need and how it would go with what is offered. supplies: { food, items: [] }
    function plan(areaId, ids, supplies, now) {
      const a = area(areaId); if (!a) return fail('unknown_area'); if (!targets().includes(a)) return fail('not_reachable');
      const p = party(ids); if (!p.ok) return p;
      const food = supplies && int(supplies.food, 0, 1e6) ? supplies.food : 0, items = ((supplies && supplies.items) || []).filter(i => EQUIPMENT.includes(i));
      const t = TERRAIN[a.terrain], winter = C.season(dayOf(now || D.now)) === 'winter', needs = t.needs.slice(); if (winter && !needs.includes('warm_clothes') && (a.terrain === 'hills' || a.terrain === 'forest')) needs.push('warm_clothes');
      const missing = needs.filter(i => !items.includes(i)), detour = missing.length > 0 && a.unequipped >= DETOUR_AFTER, way = Math.round(steps(a) * STEP * t.pace * (detour ? 2 : 1));
      const need = ids.length * Math.max(1, Math.ceil((2 * way + SEARCH) / 3600)), forage = food === 0, short = !forage && food < need;
      const factor = forage ? (winter ? 4 : 3) : 1;
      return ok({ area: areaId, terrain: a.terrain, needs, missing, detour, food: need, forage, short, travel: way * factor, search: SEARCH * factor, steps: steps(a) });
    }
    function start(areaId, ids, supplies, now) {
      if (!int(now, D.now, 1e12)) return fail('bad_time'); advance(now);
      const q = plan(areaId, ids, supplies, now); if (!q.ok) return q;
      const a = area(areaId), id = 'x' + D.next++, attempt = ++a.tries, r = R.stream(D.seed, 'journey', areaId, attempt), food = supplies && int(supplies.food, 0, 1e6) ? supplies.food : 0;
      const traits = new Set(ids.flatMap(i => people.view(i).traits)), brave = traits.has('adventurous') || traits.has('curious'), careful = traits.has('cautious');
      const e = { id, area: areaId, party: ids.slice(), food, items: ((supplies && supplies.items) || []).filter(i => EQUIPMENT.includes(i)), left: now, travel: q.travel, search: q.search, phase: 'outbound', at: now + Math.max(1, Math.round(q.travel)), outcome: null, notes: [], brave, careful, funded: 0, returned: null };
      if (q.forage) e.notes.push('foraging'); if (q.detour) e.notes.push('detour');
      if (q.short) { e.outcome = 'hungry'; e.travel = Math.round(q.travel * food / q.food); e.at = now + Math.max(1, e.travel); }          // turns back part way
      else if (q.missing.length && !q.detour) { e.outcome = 'unequipped'; e.missing = q.missing; }
      if (r() < 0.15) e.notes.push('bad_weather'), e.at += Math.round(q.travel * 0.25);
      e.fright = r() < (careful ? 0.35 : 0.25) ? r.pick(FRIGHTS[a.terrain]) : null;
      D.expeditions.push(e); return ok({ id, plan: q });
    }

    // turn for home at time t
    function turnBack(e, t, outcome) { e.outcome = outcome; e.phase = 'returning'; e.at = t + Math.max(1, e.travel); }
    function explore(e, t) { e.phase = 'searching'; e.at = t + e.search; }
    function step(e) {
      const a = area(e.area), t = e.at;
      if (e.phase === 'outbound') {
        if (e.outcome === 'unequipped') { a.unequipped++; return turnBack(e, t, 'unequipped'); }
        if (e.outcome === 'hungry') return turnBack(e, t, 'hungry');
        if (a.state === 'unknown') a.state = 'discovered';
        if (e.fright) {
          e.notes.push(e.fright);
          if (D.mode === 'cozy') return e.brave ? explore(e, t) : turnBack(e, t, 'frightened');          // automation never spends
          e.phase = 'waiting'; e.at = t + DECIDE; return;
        }
        return explore(e, t);
      }
      if (e.phase === 'waiting') return turnBack(e, t, 'frightened');          // no answer: they come home safely
      if (e.phase === 'searching') {
        const find = R.stream(D.seed, 'find', e.area).pick(FINDS[a.terrain]); if (!a.finds.includes(find)) { a.finds.push(find); e.notes.push('find:' + find); }
        const rare = RARE[a.terrain]; if (R.stream(D.seed, 'rare', e.area)() < 0.18 && !a.finds.includes(rare)) { a.finds.push(rare); e.notes.push('rare:' + rare); }
        if (a.state === 'discovered') a.state = 'accessible'; return turnBack(e, t, 'explored');
      }
      e.phase = 'done'; const eaten = Math.min(e.food, e.party.length * Math.max(e.food ? 1 : 0, Math.ceil((t - e.left) / 3600))); e.returned = { food: e.food - eaten, items: e.items.slice() };
      const rare = e.notes.filter(n => n.startsWith('rare:'));
      D.history.push({ id: e.id, area: e.area, party: e.party.slice(), left: e.left, back: t, outcome: e.outcome, notes: e.notes.slice(), state: a.state, funded: e.funded });
      while (D.history.length > HISTORY) { const i = D.history.findIndex(h => !h.notes.some(n => n.startsWith('rare:'))); D.history.splice(i < 0 ? 0 : i, 1); }
      if (people) { people.remember('expedition', e.id, dayOf(t), e.party.filter(i => people.view(i))); if (rare.length) people.remember('discovery', e.area + '/' + rare[0].slice(5), dayOf(t), e.party.filter(i => people.view(i))); }
      if (D.cozy) { D.cozy.food += e.returned.food; for (const i of e.returned.items) if (!D.cozy.items.includes(i)) D.cozy.items.push(i); e.returned = { food: 0, items: [] }; }
    }
    // the automatic order of the Cozy mode: the nearest area that the deposited stock can reach properly
    function send(t) {
      const c = D.cozy; if (!c || D.mode !== 'cozy' || active().length || !people) return false;
      const ids = c.party.filter(i => { const v = people.view(i); return v && v.left === null && v.age >= 18 && v.age < 65; }); if (!ids.length) return false;
      for (const a of targets().sort((x, y) => steps(x) - steps(y) || (x.id < y.id ? -1 : 1))) {
        const q = plan(a.id, ids, { food: c.food, items: c.items }, t); if (!q.ok || q.short || q.forage || (q.missing.length && !q.detour)) continue;
        c.food -= q.food; const used = c.items.filter(i => q.needs.includes(i)); c.items = c.items.filter(i => !used.includes(i)); D.now = t; start(a.id, ids, { food: q.food, items: used }, t); return true;
      }
      return false;
    }
    // every step that is due, in the order of its time
    function advance(now) {
      if (!int(now, 0, 1e12) || now < D.now) return fail('bad_time');
      for (let guard = 0; guard < 100000; guard++) {
        const e = active().sort((x, y) => x.at - y.at || (x.id < y.id ? -1 : 1))[0]; if (!e || e.at > now) break;
        D.now = e.at; step(e); if (e.phase === 'done') send(D.now);
      }
      D.now = now; return ok();
    }
    // choice: 'return' | 'fund' (the host has taken FUND money) | 'continue' (only a brave party)
    function decide(id, choice, now) {
      const r = advance(now); if (!r.ok) return r; const e = D.expeditions.find(x => x.id === id); if (!e || e.phase !== 'waiting') return fail('nothing_to_decide');
      if (choice === 'return') turnBack(e, now, 'frightened'); else if (choice === 'fund') { e.funded = FUND; explore(e, now); } else if (choice === 'continue' && e.brave) explore(e, now); else return fail('not_possible');
      return ok();
    }
    const options = id => { const e = D.expeditions.find(x => x.id === id); return !e || e.phase !== 'waiting' ? [] : [{ id: 'return' }, { id: 'fund', money: FUND }].concat(e.brave ? [{ id: 'continue' }] : []); };
    // call home an expedition that has not turned yet
    function recall(id, now) { const r = advance(now); if (!r.ok) return r; const e = D.expeditions.find(x => x.id === id); if (!e || !['outbound', 'waiting', 'searching'].includes(e.phase)) return fail('not_possible');
      const way = e.phase === 'outbound' ? Math.min(e.travel, now - e.left) : e.travel; e.outcome = 'recalled'; e.phase = 'returning'; e.at = now + Math.max(1, way); return ok(); }
    // what came back unused, once; the host puts it into its stores
    function collect(id) { const e = D.expeditions.find(x => x.id === id); if (!e || e.phase !== 'done') return fail('not_back'); const s = e.returned || { food: 0, items: [] }; D.expeditions = D.expeditions.filter(x => x !== e); return ok(s); }
    function claim(areaId) { const a = area(areaId); if (!a) return fail('unknown_area'); if (a.state !== 'accessible') return fail(a.state === 'owned' ? 'already_owned' : 'not_accessible'); a.state = 'owned'; return ok(); }
    function setMode(mode) { if (mode !== 'normal' && mode !== 'cozy') return fail('unknown_mode'); D.mode = mode; if (mode === 'cozy') for (const e of active()) if (e.phase === 'waiting') e.at = D.now; return ok(); }
    // deposit supplies for the automatic order; null ends it and gives the stock back
    function cozyOrder(order, now) {
      const r = advance(now); if (!r.ok) return r;
      if (order === null) { const c = D.cozy || { food: 0, items: [] }; D.cozy = null; return ok({ food: c.food, items: c.items }); }
      if (D.mode !== 'cozy') return fail('not_cozy'); if (!order || !Array.isArray(order.party) || !int(order.food, 0, 1e6)) return fail('bad_order');
      const c = D.cozy || { party: [], food: 0, items: [] }; c.party = order.party.slice(0, PARTY); c.food += order.food; c.items = c.items.concat((order.items || []).filter(i => EQUIPMENT.includes(i) && !c.items.includes(i))); D.cozy = c; send(now); return ok();
    }
    function view(areaId) { const a = area(areaId); if (!a) return null; const seen = a.state !== 'unknown', edge = !seen && neighbours(a).some(open);
      return { id: a.id, x: a.x, y: a.y, state: a.state, terrain: seen || edge ? a.terrain : null, frontier: edge, finds: seen ? a.finds.slice() : [] }; }

    return { data: D, advance, plan, start, decide, options, recall, collect, claim, setMode, cozyOrder, view, targets: () => targets().map(a => a.id), away: () => [...away()], save: () => JSON.stringify(D) };
  }

  const withPeople = (api, people) => make(api.data, people);
  // never starts anew by itself: what cannot be read is reported
  function load(saved, people) {
    let d; try { d = typeof saved === 'string' ? JSON.parse(saved) : JSON.parse(JSON.stringify(saved)); } catch (e) { return fail('damaged'); }
    if (!d || typeof d !== 'object' || !Number.isInteger(d.schema)) return fail('damaged'); if (d.schema > SCHEMA) return fail('newer_save');
    const good = d.schema === SCHEMA && typeof d.seed === 'string' && d.areas && d.areas[d.home] && int(d.next, 1, 1e9) && int(d.now, 0, 1e12) && Array.isArray(d.history) && Array.isArray(d.expeditions) &&
      Object.values(d.areas).every(a => TERRAIN[a.terrain] && STATES.includes(a.state) && Array.isArray(a.finds)) && d.expeditions.every(e => d.areas[e.area] && Array.isArray(e.party) && ['outbound', 'waiting', 'searching', 'returning', 'done'].includes(e.phase) && int(e.at, 0, 1e13));
    return good ? ok({ game: make(d, people) }) : fail('damaged');
  }
  const api = { SCHEMA, STATES, TERRAIN, EQUIPMENT, FUND, PARTY, DECIDE, create: (seed, map, o) => withPeople(create(seed, map, o), o && o.people), load };
  if (node) module.exports = api; else root.EFExploration = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
