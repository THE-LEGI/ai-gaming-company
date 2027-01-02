// Exploration and expeditions (ALPHA 11B). Logic only. Time `now` = real seconds since the world was founded.
// An expedition's course is decided when it leaves (seed, area, attempt), so looking once or often gives the same result.
// Nothing is charged here: supplies and money are the host's. Figures are EXPERIMENTAL.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, R = node ? require('../../identity/src/rng.js') : root.EFIdRng, C = node ? require('../../identity/src/calendar.js') : root.EFIdCalendar;
  const SCHEMA = 2, DAY = C.MINUTES_PER_DAY * 60, STATES = ['unknown', 'discovered', 'accessible', 'owned'];
  const STEP = 20 * 60, SEARCH = 30 * 60, DECIDE = 8 * 3600, PARTY = 4, HISTORY = 200, FUND = 60, DETOUR_AFTER = 2, NOTICES = 100;
  const TERRAIN = { meadow: { pace: 1, forage: 2, needs: [] }, forest: { pace: 1.3, forage: 2, needs: [] }, hills: { pace: 1.4, forage: 2.5, needs: [] }, mountain: { pace: 2, forage: 3.5, needs: ['rope', 'warm_clothes'] },
    marsh: { pace: 1.7, forage: 3, needs: ['boots'] }, dry: { pace: 1.5, forage: 4, needs: ['water_skins'] }, water: { pace: 1.6, forage: 2.5, needs: ['boat'] } };
  const PHYSICAL = ['boat'];          // no way round can replace these
  const EQUIPMENT = ['rope', 'warm_clothes', 'boots', 'water_skins', 'boat'];
  const RARELY = 0.18, FRIGHTS = { meadow: ['strange_lights'], forest: ['strange_noises', 'old_bones'], hills: ['dark_cave', 'old_bones'], mountain: ['rockfall', 'dark_cave'], marsh: ['thick_fog', 'strange_lights'], dry: ['sand_storm', 'old_bones'], water: ['thick_fog', 'dark_shape'] };
  const FINDS = { meadow: ['herbs', 'old_path'], forest: ['berries', 'animal_tracks'], hills: ['clay_bank', 'viewpoint'], mountain: ['viewpoint', 'spring'], marsh: ['reeds', 'old_path'], dry: ['old_well', 'viewpoint'], water: ['shells', 'driftwood'] };
  const RARE = { meadow: 'stone_circle', forest: 'ancient_oak', hills: 'ruined_mill', mountain: 'crystal_cave', marsh: 'sunken_bell', dry: 'painted_rock', water: 'old_wreck' };
  const needsOf = (terrain, t) => { const needs = TERRAIN[terrain].needs.slice(); if (C.season(dayOf(t)) === 'winter' && !needs.includes('warm_clothes') && (terrain === 'hills' || terrain === 'forest')) needs.push('warm_clothes'); return needs; };
  const gearFor = (a, t) => [...new Set(needsOf(a.terrain, t).concat(a.access || []))];          // what the land asks for and what the way there asks for
  // Both ordinary finds of every kind of land that can be explored lie somewhere one can get to. Rare discoveries are left to chance: variety and
  // rarity are wanted, not every world has everything (owner). Decided once, when the world is made.
  function promise(areas, seed) {
    const open = Object.values(areas).filter(a => a.state !== 'unknown').map(a => a.id), reach = new Set(open), next = a => a.links ? a.links : Object.values(areas).filter(b => !b.links && Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1).map(b => b.id);
    for (const q = open.slice(); q.length;) for (const id of next(areas[q.shift()])) if (!reach.has(id)) { reach.add(id); q.push(id); }
    for (const terrain of Object.keys(TERRAIN)) { const list = [...reach].map(id => areas[id]).filter(a => a.state === 'unknown' && a.terrain === terrain).sort((a, b) => (a.id < b.id ? -1 : 1)); if (!list.length) continue;
      const found = a => a.find || R.stream(seed, 'find', a.id).pick(FINDS[terrain]), free = list.slice(); for (const f of FINDS[terrain]) { let at = free.findIndex(a => found(a) === f); if (at < 0 && free.length) { at = 0; free[0].find = f; } if (at >= 0) free.splice(at, 1); } }
  }
  const fail = (error, more) => Object.assign({ ok: false, error }, more), ok = more => Object.assign({ ok: true }, more);
  const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  const dayOf = t => Math.floor(t / DAY);

  const stock = v => Array.isArray(v) && v.every(i => EQUIPMENT.includes(i));
  // The host's geography: areas { id, terrain, x, y, links?, distance?, detour? }. links = neighbouring ids (else the grid), distance =
  // steps from home (else grid), detour = { avoids: [items], factor } only where the land really has a way round.
  function create(seed, map, o) {
    const areas = {}; for (const a of map.areas) { if (!TERRAIN[a.terrain]) throw new Error('exploration: unknown terrain ' + a.terrain);
      const d = a.detour; if (d && (!stock(d.avoids) || d.avoids.some(i => PHYSICAL.includes(i)) || !(d.factor >= 1))) throw new Error('exploration: impossible detour at ' + a.id);
      if (a.needs && !stock(a.needs)) throw new Error('exploration: unknown gear at ' + a.id);
      areas[a.id] = { access: a.needs ? a.needs.slice() : [], id: a.id, x: a.x, y: a.y, terrain: a.terrain, state: 'unknown', tries: 0, unequipped: 0, finds: [], links: a.links ? a.links.slice() : null, distance: a.distance || null, detour: d ? { avoids: d.avoids.slice(), factor: d.factor } : null }; }
    for (const a of Object.values(areas)) for (const l of a.links || []) if (!areas[l] || !(areas[l].links || []).includes(a.id)) throw new Error('exploration: one-sided link at ' + a.id);
    for (const id of map.start) areas[id].state = id === map.home ? 'owned' : 'accessible';
    promise(areas, String(seed));
    return make({ schema: SCHEMA, seed: String(seed), home: map.home, mode: (o && o.mode) === 'cozy' ? 'cozy' : 'normal', next: 1, now: 0, areas, expeditions: [], history: [], notices: [], notice: 1, keys: [], cozy: null });
  }

  // people: the identity registry (tools/identity), or anything with view(id), remember(type, key, day, who)
  // host.canLeave(id): false while the resident is needed elsewhere
  function make(data, people, host) {
    const D = data;
    const area = id => Object.prototype.hasOwnProperty.call(D.areas, id) ? D.areas[id] : null;
    const neighbours = a => a.links ? a.links.map(l => D.areas[l]) : Object.values(D.areas).filter(b => !b.links && Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1);
    const steps = a => { if (a.distance) return a.distance; const h = D.areas[D.home]; return Math.max(1, Math.abs(a.x - h.x) + Math.abs(a.y - h.y)); };
    const active = () => D.expeditions.filter(e => e.phase !== 'done');
    const away = () => new Set(active().flatMap(e => e.party));
    // where one can set out to: not yet opened (unknown, or only discovered) and next to ground with a way
    const open = b => b.state === 'accessible' || b.state === 'owned';
    const targets = () => Object.values(D.areas).filter(a => !open(a) && neighbours(a).some(open) && !active().some(e => e.area === a.id));

    function party(ids) {
      if (!Array.isArray(ids) || !ids.length || ids.length > PARTY || new Set(ids).size !== ids.length) return fail('party_size');
      const busy = away(), out = [];
      for (const id of ids) { const v = people && people.view(id); if (!v || v.left !== null) return fail('unknown_resident', { id }); if (v.age < 18 || v.age >= 65) return fail('not_of_age', { id }); if (busy.has(id)) return fail('already_away', { id }); if (host && host.canLeave && !host.canLeave(id)) return fail('busy_elsewhere', { id }); out.push(v); }
      // nobody under 18 stays without a grown-up of the household (W5)
      for (const v of out) { const hh = people.data && people.data.households[v.household]; if (!hh) continue; const there = hh.members.map(i => people.view(i)).filter(m => m && m.left === null);
        if (there.some(m => m.age < 18) && !there.some(m => m.age >= 18 && !busy.has(m.id) && !ids.includes(m.id))) return fail('child_alone', { household: v.household }); }
      return ok({ views: out });
    }
    // What this journey would need and how it would go with what is offered. supplies: { food, items: [] }
    function plan(areaId, ids, supplies, now) {
      const a = area(areaId); if (!a) return fail('unknown_area'); if (!targets().includes(a)) return fail('not_reachable');
      const p = party(ids); if (!p.ok) return p;
      const food = supplies && supplies.food !== undefined ? supplies.food : 0, items = (supplies && supplies.items) || [];
      if (!int(food, 0, 1e6)) return fail('bad_supplies'); if (!stock(items)) return fail('unknown_item');
      const t = TERRAIN[a.terrain], winter = C.season(dayOf(now || D.now)) === 'winter', needs = gearFor(a, now || D.now);
      let missing = needs.filter(i => !items.includes(i)); const d = a.detour, detour = missing.length > 0 && !!d && a.unequipped >= DETOUR_AFTER && missing.every(i => d.avoids.includes(i)); if (detour) missing = [];
      const way = Math.round(steps(a) * STEP * t.pace * (detour ? d.factor : 1)), need = ids.length * Math.max(1, Math.ceil((2 * way + SEARCH) / 3600));
      // what is not carried is gathered on the way: every ration brought shortens the journey
      const share = Math.max(0, need - food) / need, factor = 1 + share * (t.forage + (winter ? 1 : 0) - 1);
      return ok({ area: areaId, terrain: a.terrain, needs, missing, detour, food: need, forage: share > 0, short: share > 0, travel: Math.round(way * factor), search: Math.round(SEARCH * factor), steps: steps(a) });
    }
    function notice(type, e, at) { D.notices.push({ n: D.notice++, type, expedition: e.id, area: e.area, at, seen: false }); while (D.notices.length > NOTICES) D.notices.shift(); }
    function launch(areaId, ids, supplies, now, owner) {
      const q = plan(areaId, ids, supplies, now); if (!q.ok) return q;
      const a = area(areaId), id = 'x' + D.next++, attempt = ++a.tries, r = R.stream(D.seed, 'journey', areaId, attempt), food = (supplies && supplies.food) || 0;
      const traits = new Set(ids.flatMap(i => people.view(i).traits)), brave = traits.has('adventurous') || traits.has('curious'), careful = traits.has('cautious');
      const e = { id, owner, area: areaId, party: ids.slice(), food, ration: Math.min(food, q.food), items: ((supplies && supplies.items) || []).slice(), left: now, travel: q.travel, search: q.search, phase: 'outbound', at: now + Math.max(1, q.travel), total: 2 * q.travel + q.search, outcome: null, notes: [], learned: [], brave, careful, funded: 0, returned: null };
      if (q.forage) e.notes.push('foraging'); if (q.detour) e.notes.push('detour');
      if (q.missing.length) { e.outcome = 'unequipped'; e.missing = q.missing; }
      if (r() < 0.15) e.notes.push('bad_weather'), e.at += Math.round(q.travel * 0.25);
      e.fright = r() < (careful ? 0.35 : 0.25) ? r.pick(FRIGHTS[a.terrain]) : null;
      D.expeditions.push(e); return ok({ id, plan: q });
    }
    function start(areaId, ids, supplies, now) {
      if (!int(now, D.now, 1e12)) return fail('bad_time'); advance(now);
      return launch(areaId, ids, supplies, now, 'manual');
    }

    // turn for home at time t
    function turnBack(e, t, outcome) { e.outcome = outcome; e.phase = 'returning'; e.at = t + Math.max(1, e.travel); }
    function explore(e, t) { e.phase = 'searching'; e.at = t + e.search; }
    const know = (a, state) => { if (STATES.indexOf(state) > STATES.indexOf(a.state)) a.state = state; };
    // What a party finds stays with it until it is home; only a call for a decision tells of the place earlier.
    function step(e) {
      const a = area(e.area), t = e.at;
      if (e.phase === 'outbound') {
        if (e.outcome === 'unequipped') return turnBack(e, t, 'unequipped');
        e.reached = true;
        if (e.fright) {
          e.notes.push(e.fright);
          if (e.owner === 'cozy') return e.brave ? explore(e, t) : turnBack(e, t, 'frightened');          // automation never spends
          know(a, 'discovered'); notice('decision', e, t); e.phase = 'waiting'; e.at = t + DECIDE; return;
        }
        return explore(e, t);
      }
      if (e.phase === 'waiting') return turnBack(e, t, 'frightened');          // no answer: they come home safely
      if (e.phase === 'searching') {
        const find = a.find || R.stream(D.seed, 'find', e.area).pick(FINDS[a.terrain]); if (!a.finds.includes(find)) e.learned.push('find:' + find);
        const rare = RARE[a.terrain]; if (R.stream(D.seed, 'rare', e.area)() < RARELY && !a.finds.includes(rare)) e.learned.push('rare:' + rare);
        e.searched = true; return turnBack(e, t, 'explored');
      }
      // home: now the village learns what they saw
      e.phase = 'done'; if (e.reached) know(a, 'discovered'); if (e.searched) know(a, 'accessible'); if (e.outcome === 'unequipped') a.unequipped++;
      for (const n of e.learned) { const f = n.slice(n.indexOf(':') + 1); if (!a.finds.includes(f)) a.finds.push(f); e.notes.push(n); }
      const eaten = Math.min(e.ration, Math.ceil(e.ration * Math.min(1, (t - e.left) / e.total))); e.returned = { food: e.food - eaten, items: e.items.slice() };
      const rare = e.notes.filter(n => n.startsWith('rare:'));
      D.history.push({ id: e.id, owner: e.owner, area: e.area, party: e.party.slice(), left: e.left, back: t, outcome: e.outcome, notes: e.notes.slice(), state: a.state, funded: e.funded });
      while (D.history.length > HISTORY) { const i = D.history.findIndex(h => !h.notes.some(n => n.startsWith('rare:'))); D.history.splice(i < 0 ? 0 : i, 1); }
      notice(rare.length ? 'rare' : 'returned', e, t);
      if (people) { people.remember('expedition', e.id, dayOf(t), e.party.filter(i => people.view(i))); if (rare.length) people.remember('discovery', e.area + '/' + rare[0].slice(5), dayOf(t), e.party.filter(i => people.view(i))); }
      // cozy supplies go back into the cozy stock; without an order they wait to be collected, like manual ones
      if (e.owner === 'cozy' && D.cozy) { D.cozy.food += e.returned.food; D.cozy.items.push(...e.returned.items); D.expeditions = D.expeditions.filter(x => x !== e); }
    }
    // the automatic order of the Cozy mode: the nearest area that the deposited stock can reach properly
    function send(t) {
      const c = D.cozy; if (!c || D.mode !== 'cozy' || !people || active().some(e => e.owner === 'cozy')) return false;
      const free = away(), ids = c.party.filter(i => { const v = people.view(i); return v && v.left === null && v.age >= 18 && v.age < 65 && !free.has(i) && !(host && host.canLeave && !host.canLeave(i)); }); if (!ids.length) return false;
      for (const a of targets().sort((x, y) => steps(x) - steps(y) || (x.id < y.id ? -1 : 1))) {
        const q = plan(a.id, ids, { food: c.food, items: [...new Set(c.items)] }, t); if (!q.ok || q.short || q.missing.length) continue;
        const take = []; for (const item of q.needs) { const i = c.items.indexOf(item); if (i >= 0) take.push(...c.items.splice(i, 1)); }
        c.food -= q.food; launch(a.id, ids, { food: q.food, items: take }, t, 'cozy'); return true;
      }
      return false;
    }
    // every step that is due, in the order of its time
    function advance(now) {
      if (!int(now, 0, 1e12) || now < D.now) return fail('bad_time');
      for (let guard = 0; guard < 100000; guard++) {
        const e = active().sort((x, y) => x.at - y.at || (x.id < y.id ? -1 : 1))[0]; if (!e || e.at > now) break;
        D.now = e.at; step(e); if (e.phase === 'done') send(D.now);          // a return may free people for the order
      }
      D.now = now; return ok();
    }
    // choice: 'return' | 'fund' (the host has taken FUND money) | 'continue' (only a brave party)
    function decide(id, choice, now) {
      const r = advance(now); if (!r.ok) return r; const e = D.expeditions.find(x => x.id === id); if (!e || e.phase !== 'waiting') return fail('nothing_to_decide');
      if (choice === 'return') turnBack(e, now, 'frightened'); else if (choice === 'fund') { e.funded = FUND; explore(e, now); } else if (choice === 'continue' && e.brave) explore(e, now); else return fail('not_possible');
      for (const n of D.notices) if (n.type === 'decision' && n.expedition === id) n.seen = true;
      return ok({ money: choice === 'fund' ? FUND : 0 });
    }
    const options = id => { const e = D.expeditions.find(x => x.id === id); return !e || e.phase !== 'waiting' ? [] : [{ id: 'return' }, { id: 'fund', money: FUND }].concat(e.brave ? [{ id: 'continue' }] : []); };
    // call home an expedition that has not turned yet
    function recall(id, now) { const r = advance(now); if (!r.ok) return r; const e = D.expeditions.find(x => x.id === id); if (!e || !['outbound', 'waiting', 'searching'].includes(e.phase)) return fail('not_possible');
      const way = e.phase === 'outbound' ? Math.min(e.travel, now - e.left) : e.travel; e.outcome = 'recalled'; e.phase = 'returning'; e.at = now + Math.max(1, way); return ok(); }
    // what came back unused, once; the host puts it into its stores
    function collect(id) { const e = D.expeditions.find(x => x.id === id); if (!e || e.phase !== 'done') return fail('not_back'); const s = e.returned || { food: 0, items: [] }; D.expeditions = D.expeditions.filter(x => x !== e); return ok({ food: s.food, items: s.items, owner: e.owner }); }
    function claim(areaId) { const a = area(areaId); if (!a) return fail('unknown_area'); if (a.state !== 'accessible') return fail(a.state === 'owned' ? 'already_owned' : 'not_accessible'); a.state = 'owned'; return ok(); }
    // changes what is sent from now on; a journey keeps the rules it left with
    function setMode(mode) { if (mode !== 'normal' && mode !== 'cozy') return fail('unknown_mode'); D.mode = mode; return ok(); }
    // deposit supplies for the automatic order; null ends it and gives the stock back. order.key makes a repeated command harmless.
    function cozyOrder(order, now) {
      const r = advance(now); if (!r.ok) return r;
      if (order === null) { const c = D.cozy || { food: 0, items: [] }; D.cozy = null; return ok({ food: c.food, items: c.items }); }
      if (D.mode !== 'cozy') return fail('not_cozy'); if (!order || !Array.isArray(order.party) || !int(order.food, 0, 1e6)) return fail('bad_order'); if (!stock(order.items || [])) return fail('unknown_item');
      if (order.key !== undefined) { if (D.keys.includes(order.key)) return ok({ already: true }); D.keys = D.keys.concat(String(order.key)).slice(-50); }
      const c = D.cozy || { party: [], food: 0, items: [] }; c.party = order.party.slice(0, PARTY); c.food += order.food; c.items.push(...(order.items || [])); D.cozy = c; send(now); return ok();
    }
    // what the village may know of the journeys under way; a fright only while it waits for an answer
    const expeditions = () => D.expeditions.map(e => ({ id: e.id, owner: e.owner, area: e.area, party: e.party.slice(), phase: e.phase, left: e.left, fright: e.phase === 'waiting' ? e.fright : null, deadline: e.phase === 'waiting' ? e.at : null }));
    // equipment without which some place within reach stays shut: the host has to make it obtainable
    // equipment that opens something somewhere in this world, now or later: only that is worth buying (winter clothes count for the winter)
    const useful = () => { const reach = new Set(Object.values(D.areas).filter(open).map(a => a.id)); for (const q = [...reach]; q.length;) for (const b of neighbours(D.areas[q.shift()])) if (!reach.has(b.id)) { reach.add(b.id); q.push(b.id); }
      const out = new Set(); for (const id of reach) { const a = D.areas[id]; if (open(a)) continue; for (const i of TERRAIN[a.terrain].needs.concat(a.access || [], a.terrain === 'hills' || a.terrain === 'forest' ? ['warm_clothes'] : [])) out.add(i); } return [...out].sort(); };
    const needed = now => [...new Set(targets().flatMap(a => gearFor(a, now || D.now).filter(i => !(a.detour && a.detour.avoids.includes(i)))))].sort();          // with what this season asks for
    // for the home screen: unseen notices, oldest first
    const notices = () => D.notices.filter(n => !n.seen).map(n => Object.assign({}, n));
    function acknowledge(n) { const x = D.notices.find(q => q.n === n); if (!x) return fail('unknown_notice'); x.seen = true; return ok(); }
    // for the workforce: who is gone, and how many of each of the game's households
    function absent() { const ids = [...away()], households = {}; for (const id of ids) { const p = people && people.person(id), h = p && people.data.households[p.household]; if (h && h.key && p.left === null) households[h.key] = (households[h.key] || 0) + 1; } return { ids, households }; }
    function view(areaId) { const a = area(areaId); if (!a) return null; const seen = a.state !== 'unknown', edge = !seen && neighbours(a).some(open);
      return { id: a.id, x: a.x, y: a.y, state: a.state, terrain: seen || edge ? a.terrain : null, frontier: edge, finds: seen ? a.finds.slice() : [] }; }

    return { data: D, advance, plan, start, decide, options, recall, collect, claim, setMode, cozyOrder, view, expeditions, notices, acknowledge, absent, needed, useful, targets: () => targets().map(a => a.id), away: () => [...away()], save: () => JSON.stringify(D) };
  }

  // never starts anew by itself: what cannot be read is reported
  function load(saved, people, host) {
    let d; try { d = typeof saved === 'string' ? JSON.parse(saved) : JSON.parse(JSON.stringify(saved)); } catch (e) { return fail('damaged'); }
    if (!d || typeof d !== 'object' || !Number.isInteger(d.schema)) return fail('damaged'); if (d.schema > SCHEMA) return fail('newer_save'); if (d.schema < SCHEMA) return fail('older_save');
    const journey = e => !!e && d.areas[e.area] && ['manual', 'cozy'].includes(e.owner) && Array.isArray(e.party) && stock(e.items) && int(e.food, 0, 1e6) && int(e.ration, 0, e.food) && e.total > 0 && Array.isArray(e.notes) && Array.isArray(e.learned) && ['outbound', 'waiting', 'searching', 'returning', 'done'].includes(e.phase) && int(e.at, 0, 1e13);
    const good = typeof d.seed === 'string' && d.areas && d.areas[d.home] && int(d.next, 1, 1e9) && int(d.now, 0, 1e12) && Array.isArray(d.history) && Array.isArray(d.notices) && Array.isArray(d.keys) && int(d.notice, 1, 1e9) && (d.cozy === null || !!d.cozy && int(d.cozy.food, 0, 1e9) && stock(d.cozy.items) && Array.isArray(d.cozy.party)) &&
      Object.values(d.areas).every(a => TERRAIN[a.terrain] && STATES.includes(a.state) && Array.isArray(a.finds)) && Array.isArray(d.expeditions) && d.expeditions.every(journey);
    const gone = good ? d.expeditions.filter(e => e.phase !== 'done').flatMap(e => e.party) : [];
    return good && new Set(gone).size === gone.length ? ok({ game: make(d, people, host) }) : fail('damaged');
  }
  const api = { SCHEMA, STATES, TERRAIN, EQUIPMENT, FUND, PARTY, DECIDE, create: (seed, map, o) => make(create(seed, map, o).data, o && o.people, o && o.host), load };
  if (node) module.exports = api; else root.EFExploration = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
