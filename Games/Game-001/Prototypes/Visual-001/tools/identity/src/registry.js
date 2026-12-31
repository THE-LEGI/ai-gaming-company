// The stored part of identity: who exists, their names, families, homes, work, memories, favourites and renamed places.
// Ids are counters and never reused; nothing here depends on the size of the world.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, R = node ? require('./rng.js') : root.EFIdRng, N = node ? require('./names.js') : root.EFIdNames, P = node ? require('./person.js') : root.EFIdPerson;
  const SCHEMA = 1, Y = P.YEAR, MEMORY_MOST = 24;
  // memory kinds; "keep" ones are never dropped when a person's list is full
  const MEMORIES = { moved_in: { keep: true }, built: {}, expedition: {}, discovery: {}, career: { keep: true }, family: { keep: true }, wish: { keep: true } };
  const MODES = { still: { aging: false, death: false }, natural: { aging: true, death: true } };
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  const text = v => typeof v === 'string' && v.trim().length > 0 && v.length <= 40 && !/[<>\u0000-\u001f]/.test(v);
  const ref = v => v === null || (typeof v === 'string' && /^[\w.:/-]{1,60}$/.test(v));
  const fail = error => ({ ok: false, error }), ok = extra => Object.assign({ ok: true }, extra);

  function empty(seed, o) {
    const culture = (o && o.culture) || 'de'; if (!N.get(culture)) throw new Error('identity: unknown naming culture ' + culture);
    return { schema: SCHEMA, seed: String(seed), culture, mode: own(MODES, (o && o.mode) || 'still') ? (o && o.mode) || 'still' : 'still', next: { r: 1, h: 1 }, people: {}, households: {}, events: {}, places: {} };
  }

  // a resident is stored without what it does not have: that halves a large save
  const blank = () => ({ birthplace: null, parents: [], partner: null, friends: [], job: null, jobSince: null, xp: {}, places: [], wish: null, favorite: false, memories: [], left: null, died: null });
  const thin = (k, v) => { if (!v || typeof v !== 'object' || !v.born && v.born !== 0) return v; const b = blank(), o = {}; for (const [n, x] of Object.entries(v)) if (!(n in b) || JSON.stringify(x) !== JSON.stringify(b[n])) o[n] = x; return o; };

  function make(data) {
    const D = data, kids = new Map(), usedNames = new Set(Object.values(D.places).map(p => p.name));
    const byKey = new Map(Object.values(D.households).filter(h => h.key).map(h => [h.key, h]));
    const link = (child, parent) => { if (!kids.has(parent)) kids.set(parent, []); kids.get(parent).push(child); };
    for (const p of Object.values(D.people)) for (const q of p.parents) link(p.id, q);
    const person = id => own(D.people, id) ? D.people[id] : null;
    const children = id => (kids.get(id) || []).slice();
    const siblings = id => { const p = person(id); if (!p) return []; const out = new Set(); for (const q of p.parents) for (const k of children(q)) if (k !== id) out.add(k); return [...out]; };
    const rules = () => MODES[D.mode];
    // with aging off a resident keeps the age it arrived with
    const age = (id, now) => { const p = person(id); return Math.max(0, Math.floor(((rules().aging ? now : p.since) - p.born) / Y)); };
    const birthDate = id => { const b = person(id).born, year = Math.floor(b / Y), day = b - year * Y; return { year, month: Math.floor(day / 30) + 1, day: day % 30 + 1 }; };

    function addHousehold(o) { o = o || {}; const home = o.home === undefined ? null : o.home; if (!ref(home)) return fail('bad_reference'); const id = 'h' + D.next.h++; D.households[id] = { id, home, members: [] }; return ok({ id }); }
    // o: { household, day, age?, gender?, family?, culture?, birthplace?, parents? }
    function addResident(o) {
      o = o || {}; const hh = own(D.households, o.household) ? D.households[o.household] : null, day = o.day || 0, culture = o.culture || D.culture, birthplace = o.birthplace === undefined ? null : o.birthplace;
      if (!hh) return fail('unknown_household'); if (!N.get(culture)) return fail('unknown_culture'); if (!int(day, 0, 1e9) || !ref(birthplace)) return fail('bad_argument');
      const id = 'r' + D.next.r, r = R.stream(D.seed, id, 'identity'), x = r(), gender = o.gender || (x < 0.49 ? 'f' : x < 0.98 ? 'm' : 'x'), years = o.age === undefined ? r.int(18, 62) : o.age;
      if (!['f', 'm', 'x'].includes(gender) || !int(years, 0, 110) || (o.family !== undefined && !text(o.family))) return fail('bad_argument');
      let first = N.first(culture, gender, r); const taken = new Set(hh.members.map(m => D.people[m].first));
      for (let i = 0; i < 12 && taken.has(first); i++) first = N.first(culture, gender, r);
      const p = Object.assign({ id, gen: P.GEN, culture, first, family: o.family || N.family(culture, r), gender, born: day - years * Y - r.int(0, Y - 1), since: day, household: hh.id }, blank(), { birthplace });
      D.next.r++; D.people[id] = p; hh.members.push(id);
      return ok({ id });
    }
    const related = (a, b) => a === b || D.people[a].parents.includes(b) || D.people[b].parents.includes(a) || siblings(a).includes(b);
    function relate(type, a, b) {
      const x = person(a), y = person(b); if (!x || !y) return fail('unknown_person'); if (a === b) return fail('same_person');
      if (type === 'parent') {                                        // a is a parent of b
        if (y.parents.includes(a)) return ok({ already: true }); if (y.parents.length >= 2) return fail('two_parents'); if (y.born - x.born < 16 * Y) return fail('too_young'); if (x.partner === b) return fail('partners');
        y.parents.push(a); link(b, a); return ok();
      }
      if (type === 'partner') {
        if (x.partner === b) return ok({ already: true }); if (x.partner || y.partner) return fail('has_partner'); if (x.since - x.born < 18 * Y || y.since - y.born < 18 * Y) return fail('too_young'); if (related(a, b)) return fail('family');
        x.partner = b; y.partner = a; return ok();
      }
      if (type === 'friend') { if (x.friends.includes(b)) return ok({ already: true }); x.friends.push(b); y.friends.push(a); return ok(); }
      return fail('unknown_relation');
    }
    function unrelate(type, a, b) { const x = person(a), y = person(b); if (!x || !y) return fail('unknown_person');
      if (type === 'partner' && x.partner === b) { x.partner = y.partner = null; return ok(); }
      if (type === 'friend') { x.friends = x.friends.filter(i => i !== b); y.friends = y.friends.filter(i => i !== a); return ok(); } return fail('unknown_relation'); }

    // one event, shared by everybody who was there; the id says what it was, so the same thing is told once
    function remember(type, key, day, who) {
      if (!own(MEMORIES, type)) return fail('unknown_memory'); if (!ref(key) || key === null || !int(day, 0, 1e9) || !Array.isArray(who) || !who.every(person)) return fail('bad_argument');
      const id = type + ':' + key, e = D.events[id] || (D.events[id] = { type, key, day });
      let added = 0;
      for (const w of who) { const m = D.people[w].memories; if (m.includes(id)) continue; m.push(id); added++;
        if (m.length > MEMORY_MOST) { const i = m.findIndex(v => !MEMORIES[D.events[v].type].keep); m.splice(i < 0 ? 0 : i, 1); } }
      return ok({ id, added, day: e.day });
    }
    const memories = id => person(id).memories.map(k => Object.assign({ id: k }, D.events[k])).sort((a, b) => a.day - b.day || (a.id < b.id ? -1 : 1));

    function setJob(id, job, day) { const p = person(id); if (!p) return fail('unknown_person'); if (job !== null && !P.JOBS.includes(job)) return fail('unknown_job'); if (job && age(id, day) < 16) return fail('too_young'); p.job = job; p.jobSince = job ? day : null; return ok(); }
    function addExperience(id, job, days) { const p = person(id); if (!p) return fail('unknown_person'); if (!P.JOBS.includes(job) || !(days > 0 && days < 1e7)) return fail('bad_argument'); p.xp[job] = (p.xp[job] || 0) + days; return ok(); }
    function favorite(id, on) { const p = person(id); if (!p) return fail('unknown_person'); p.favorite = !!on; return ok(); }
    function likePlace(id, place) { const p = person(id); if (!p) return fail('unknown_person'); if (!ref(place) || place === null) return fail('bad_reference'); if (!p.places.includes(place)) p.places = p.places.concat(place).slice(-5); return ok(); }
    function fulfilWish(id, day) { const p = person(id); if (!p) return fail('unknown_person'); const w = P.character(D.seed, id).wish; if (!w || p.wish !== null) return fail('no_open_wish'); p.wish = day; return remember('wish', id + '/' + w, day, [id]); }

    // the name a player gives is kept beside the generated one; null takes it back
    function rename(id, first, family) { const p = person(id); if (!p) return fail('unknown_person'); if (first === null) { delete p.as; return ok(); } if (!text(first) || !text(family)) return fail('bad_name'); p.as = [first.trim(), family.trim()]; return ok(); }
    const fullName = id => { const p = person(id); return p.as ? p.as.join(' ') : p.first + ' ' + p.family; };

    // the name of a place: made on first asking and then stored
    function place(kind, placeId, culture) {
      if (!N.KINDS.includes(kind) || !ref(placeId) || placeId === null) return null; const id = kind + ':' + placeId;
      if (own(D.places, id)) return D.places[id].custom || D.places[id].name;
      const c = culture || D.culture; let name = N.place(c, kind, D.seed, placeId, 0);
      for (let i = 1; i < 40 && usedNames.has(name); i++) name = N.place(c, kind, D.seed, placeId, i);
      if (usedNames.has(name)) { let n = 2; while (usedNames.has(name + ' ' + n)) n++; name += ' ' + n; }
      usedNames.add(name); D.places[id] = { kind, name, culture: c }; return name;
    }
    function renamePlace(kind, placeId, name) { const e = D.places[kind + ':' + placeId]; if (!e) return fail('unknown_place'); if (name === null) { delete e.custom; return ok(); } if (!text(name)) return fail('bad_name'); e.custom = name.trim(); return ok(); }

    function view(id, o) {
      const p = person(id); if (!p) return null; const now = (o && o.now) || p.since, years = age(id, now), c = P.character(D.seed, id);
      return Object.assign({ id, name: fullName(id), first: p.first, family: p.family, renamed: !!p.as, gender: p.gender, age: years, birthDate: birthDate(id), home: D.households[p.household].home, household: p.household, birthplace: p.birthplace,
        job: p.job, experience: Object.assign({}, p.xp), favorite: p.favorite, parents: p.parents.slice(), children: children(id), siblings: siblings(id), partner: p.partner, friends: p.friends.slice(), favoritePlaces: p.places.slice(),
        wishFulfilled: p.wish, memories: memories(id), appearance: P.appearance(D.seed, p, { age: years, season: o && o.season }) }, c);
    }

    // Gives the game's households (which know only numbers) their people. list: [{ key, size, workers, home }]; key is the game's household id.
    // Adds what is missing, never removes and never changes anybody who exists.
    function populate(list, o) {
      o = o || {}; const day = o.day || 0; let added = 0;
      for (const h of list) {
        if (!ref(h.key) || h.key === null || !int(h.size, 0, 40)) continue;
        let hh = byKey.get(h.key);
        if (!hh) { hh = D.households[addHousehold({ home: h.home === undefined ? null : h.home }).id]; hh.key = h.key; byKey.set(h.key, hh); }
        const r = R.stream(D.seed, 'household', h.key);
        while (hh.members.length < h.size) {
          const n = hh.members.length, head = n ? D.people[hh.members[0]] : null, other = n > 1 ? D.people[hh.members[1]] : null, couple = head && head.partner && other && head.partner === other.id;
          let opts = { household: hh.id, day, birthplace: o.birthplace === undefined ? null : o.birthplace };
          if (!n) opts.age = r.int(22, 55);
          else if (n === 1 && (h.size > 2 ? r() < 0.8 : r() < 0.55)) opts.age = Math.max(20, age(head.id, day) + r.int(-6, 6));
          else if (couple && Math.min(age(head.id, day), age(other.id, day)) >= 20) { const young = Math.min(age(head.id, day), age(other.id, day)); opts.age = r.int(0, Math.min(17, young - 18)); opts.family = head.family; }
          else opts.age = r.int(18, 60);
          const id = addResident(opts).id, p = D.people[id]; added++;
          if (n === 1 && h.size > 1 && opts.age >= 20 && Math.abs(opts.age - age(head.id, day)) <= 6) { if (relate('partner', head.id, id).ok) p.family = r() < 0.5 ? head.family : p.family; }
          else if (couple && p.family === head.family && opts.age < 18) { relate('parent', head.id, id); relate('parent', other.id, id); p.birthplace = opts.birthplace; }
          remember('moved_in', hh.id + '/' + day, day, [id]);
        }
      }
      return ok({ added });
    }

    // every contradiction in the stored data, as text; empty means consistent
    function check() {
      const out = [], bad = (id, m) => out.push(id + ': ' + m), seen = new Set();
      for (const [key, p] of Object.entries(D.people)) {
        if (p.id !== key || seen.has(p.id) || +p.id.slice(1) >= D.next.r) bad(key, 'id'); seen.add(p.id);
        const hh = D.households[p.household]; if (!hh || !hh.members.includes(p.id)) bad(key, 'household');
        if (p.parents.length > 2 || new Set(p.parents).size !== p.parents.length || !p.parents.every(q => person(q) && D.people[q].born <= p.born - 16 * Y)) bad(key, 'parents');
        if (p.partner && (!person(p.partner) || D.people[p.partner].partner !== p.id || related(p.id, p.partner))) bad(key, 'partner');
        if (!p.friends.every(q => person(q) && q !== p.id && D.people[q].friends.includes(p.id)) || new Set(p.friends).size !== p.friends.length) bad(key, 'friends');
        if (!p.memories.every(m => own(D.events, m)) || new Set(p.memories).size !== p.memories.length || p.memories.length > MEMORY_MOST) bad(key, 'memories');
      }
      for (const h of Object.values(D.households)) if (!h.members.every(m => person(m) && D.people[m].household === h.id)) bad(h.id, 'members');
      return out;
    }

    return { data: D, person, view, age, birthDate, children, siblings, fullName, addHousehold, addResident, relate, unrelate, remember, memories, setJob, addExperience, favorite, likePlace, fulfilWish, rename, place, renamePlace, populate, check,
      rules, ids: () => Object.keys(D.people), save: () => JSON.stringify(D, thin) };
  }

  const create = (seed, o) => make(empty(seed, o));
  // never regenerates: what cannot be read is reported, and the caller keeps the text
  function load(saved) {
    let d; try { d = typeof saved === 'string' ? JSON.parse(saved) : JSON.parse(JSON.stringify(saved)); } catch (e) { return fail('damaged'); }
    if (!d || typeof d !== 'object' || !Number.isInteger(d.schema)) return fail('damaged'); if (d.schema > SCHEMA) return fail('newer_save');
    const obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
    if (d.schema !== SCHEMA || typeof d.seed !== 'string' || !own(MODES, d.mode) || !obj(d.next) || !obj(d.people) || !obj(d.households) || !obj(d.events) || !obj(d.places)) return fail('damaged');
    let api; try { for (const k of Object.keys(d.people)) { const q = d.people[k]; for (const [n, x] of Object.entries(blank())) if (!(n in q)) q[n] = x; } api = make(d); if (api.check().length) return fail('damaged'); } catch (e) { return fail('damaged'); }
    return ok({ registry: api });
  }
  const api = { SCHEMA, MEMORY_MOST, MODES, MEMORIES: Object.keys(MEMORIES), create, load };
  if (node) module.exports = api; else root.EFIdentity = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
