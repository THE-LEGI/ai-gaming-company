'use strict';
// The save and its backup copy: which of the two the game goes on with, and what may replace the copy. (web/saves.js)
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../web/game-core.js');
const S = require('../web/saves.js');

// The same three questions the game asks (CHECK in web/ui.js).
const check = {
  usable: text => !!G.deserialize(text, Date.now()),
  damaged: text => G.isDamaged(text),
  progress: text => { const s = G.deserialize(text, Date.now()); return s ? s.totalEarned : -1; }
};
// A save as version 0.7 and 0.8 wrote it: format 5, no revision.
const plain = (mines, more) => JSON.stringify({ version: 5, money: 10, ore: 0, steel: 0, totalEarned: mines * 100, research: [],
  machines: { mine: { count: mines, level: 0 }, smelter: { count: 1, level: 0 }, depot: { count: 1, level: 0 } },
  contracts: { active: null, reserve: 0, held: 0, points: 0, completed: 0 }, company: { stage: 0, seen: 0, achievements: [], steelMade: 0 }, lastSeen: 1000, ...more });
const save = (mines, game, generation, number, more) => S.stamp(plain(mines, more), { game, generation, number });
const copyOf = text => S.open(S.record(text, '{"calm":true,"intro":"done"}'), check);
const mines = text => G.deserialize(text, Date.now()).machines.mine.count;

test('the fingerprint of a text changes with every change of the text', () => {
  const text = save(7, 'a', 0, 5);
  assert.equal(S.checksum(text), S.checksum(text));
  assert.match(S.checksum(text), /^[0-9a-z]+-[0-9a-f]{1,8}$/);
  assert.notEqual(S.checksum(text), S.checksum(text.replace('"count":7', '"count":9')));
  assert.notEqual(S.checksum(text), S.checksum(text + ' '));
  assert.notEqual(S.checksum(text), S.checksum(text.slice(0, -1)));
  assert.equal(S.checksum(''), '0-811c9dc5');
});

test('a save carries its revision, and versions from before 8.1 read such a save as they read their own', () => {
  const text = save(7, 'game-a', 3, 41);
  assert.deepEqual(S.revisionOf(text), { game: 'game-a', generation: 3, number: 41 });
  assert.equal(G.isDamaged(text), false);
  assert.deepEqual(G.deserialize(text, 5000), G.deserialize(plain(7), 5000), 'the revision changes nothing in the game');
  assert.equal(S.revisionOf(plain(7)), null, 'a save from before 8.1 has none');
  const again = S.stamp(text, { game: 'game-a', generation: 3, number: 42 });
  assert.deepEqual(S.revisionOf(again), { game: 'game-a', generation: 3, number: 42 });
  assert.deepEqual(G.deserialize(again, 5000), G.deserialize(text, 5000));
});

test('every older save format still reads, with and without a revision', () => {
  const machines = { mine: { count: 4, level: 1 }, smelter: { count: 2, level: 0 }, depot: { count: 2, level: 0 } };
  const formats = {
    1: { version: 1, money: 50, ore: 1, steel: 2, totalEarned: 900, machines, lastSeen: 1000 },
    2: { version: 2, money: 50, ore: 1, steel: 2, totalEarned: 900, machines, research: ['R00', 'R01'], lastSeen: 1000 },
    3: { version: 3, money: 50, ore: 1, steel: 2, totalEarned: 900, machines, research: ['R00', 'R01', 'R05'], lastSeen: 1000 },
    4: { version: 4, money: 50, ore: 1, steel: 2, totalEarned: 900, machines, research: ['R00'], contracts: { active: null, reserve: 0, held: 0, points: 3, completed: 2 }, lastSeen: 1000 },
    5: JSON.parse(plain(4))
  };
  for (const [format, raw] of Object.entries(formats)) {
    const text = JSON.stringify(raw), state = G.deserialize(text, 5000);
    assert.ok(state, 'format ' + format + ' reads');
    assert.equal(state.machines.mine.count, 4);
    assert.equal(G.isDamaged(text), false, 'format ' + format + ' is complete');
    assert.deepEqual(G.deserialize(S.stamp(text, S.first()), 5000), state, 'format ' + format + ' reads the same with a revision');
    assert.equal(JSON.parse(G.serialize(state)).version, 5, 'and is written in the newest format');
  }
});

test('what is not a revision is not taken for one', () => {
  const bad = [undefined, null, 5, 'x', [], {}, { game: 'a', generation: 0 }, { game: '', generation: 0, number: 1 }, { game: 7, generation: 0, number: 1 },
    { game: 'a', generation: -1, number: 1 }, { game: 'a', generation: 0.5, number: 1 }, { game: 'a', generation: 0, number: '1' },
    { game: 'a', generation: 0, number: null }, { game: 'a', generation: 0, number: 1e400 }, { game: 'x'.repeat(65), generation: 0, number: 1 }];
  for (const revision of bad) assert.equal(S.revisionOf(plain(7, { revision })), null, JSON.stringify(revision));
  assert.equal(S.revisionOf('{broken'), null);
  assert.equal(S.revisionOf('null'), null);
  assert.equal(S.revisionOf(undefined), null);
});

test('a new game and a game after "Neu anfangen" get their own names and generations', () => {
  const a = S.first(), b = S.first();
  assert.notEqual(a.game, b.game);
  assert.deepEqual([a.generation, a.number, S.first(77).generation], [0, 0, 77]);
  const reset = S.afterReset(a.generation, 5000.9);
  assert.deepEqual([reset.generation, reset.number], [5000, 0]);
  assert.notEqual(reset.game, a.game);
  assert.equal(S.afterReset(9000, 5000).generation, 9001, 'a clock that was set back does not make an earlier generation');
  assert.deepEqual(S.revisionOf(S.stamp(plain(1), reset)), reset, 'and both fit into a save');
});

test('the newer save: a later generation, then the higher number, else more progress', () => {
  const order = (a, b) => Math.sign(S.order({ text: a, revision: S.revisionOf(a) }, { text: b, revision: S.revisionOf(b) }, check.progress));
  assert.equal(order(save(7, 'a', 0, 11), save(7, 'a', 0, 10)), 1, 'same game: the higher number');
  assert.equal(order(save(9, 'a', 0, 10), save(2, 'a', 0, 11)), -1, 'same game: the number counts, not the progress');
  assert.equal(order(save(7, 'a', 0, 10), save(7, 'a', 0, 10)), 0);
  assert.equal(order(save(1, 'b', 5, 1), save(40, 'a', 0, 9000)), 1, 'a game after a reset beats everything from before it');
  assert.equal(order(save(40, 'a', 0, 9000), save(1, 'b', 5, 1)), -1);
  assert.equal(order(save(1, 'b', 0, 9000), save(40, 'a', 0, 10)), -1, 'two games of one generation: counting saves does not make a new game the newer one');
  assert.equal(order(save(41, 'b', 0, 1), save(40, 'a', 0, 9000)), 1, 'but more progress does');
  assert.equal(order(plain(40), save(40, 'a', 3, 10)), 0, 'a save from before 8.1: only the progress can say');
  assert.equal(order(plain(41), save(40, 'a', 3, 10)), 1);
  assert.equal(order(plain(1), save(40, 'a', 0, 10)), -1);
});

test('a record from the backup store is used only when it is complete, unchanged and an undamaged save', () => {
  const text = save(7, 'a', 0, 5), good = S.record(text, '{"calm":true}');
  assert.deepEqual(good, { format: 1, text, sum: S.checksum(text), settings: '{"calm":true}' });
  assert.deepEqual(S.open(good, check), { text, revision: { game: 'a', generation: 0, number: 5 }, settings: '{"calm":true}' });
  assert.equal(S.open({ ...good, settings: 5 }, check).settings, '', 'settings that are no text are left out');
  const sealed = t => ({ ...good, text: t, sum: S.checksum(t) });
  const bad = {
    'nothing': undefined, 'null': null, 'a text': text, 'a number': 5, 'a list': [good],
    'another format': { ...good, format: 2 }, 'no format': { ...good, format: undefined },
    'no text': { ...good, text: undefined }, 'no fingerprint': { ...good, sum: undefined },
    'a changed text': { ...good, text: text.replace('"count":7', '"count":9') },
    'a cut text': { ...good, text: text.slice(0, -20) },
    'a changed fingerprint': { ...good, sum: good.sum + '0' },
    'a text that is not a save': sealed('{broken'),
    'an empty text': sealed(''),
    'a save of an unknown format': sealed(S.stamp(plain(7, { version: 99 }), S.first())),
    'a damaged save': sealed(save(7, 'a', 0, 5, { money: -1 })),
    'a save with a damaged machine': sealed(S.stamp(plain(7).replace('"count":7', '"count":0'), S.first())),
    'a save without a revision': sealed(plain(7)),
    'a huge text': sealed(save(7, 'a', 0, 5, { filler: 'x'.repeat(200001) }))
  };
  for (const [what, stored] of Object.entries(bad)) assert.equal(S.open(stored, check), null, what);
  assert.equal(S.open(good, { usable: () => { throw new Error('made up'); }, damaged: () => false }), null, 'a check that fails counts as no');
  assert.equal(S.intact(text, check), true);
  assert.equal(S.intact(save(7, 'a', 0, 5, { steel: -3 }), check), false);
  assert.equal(S.intact(undefined, check), false);
});

test('at the start the game goes on with the newer one of the two that is complete and undamaged', () => {
  const copy = copyOf(save(7, 'a', 0, 10));
  const choose = primary => S.choose(primary, copy, check);
  assert.deepEqual(choose(save(7, 'a', 0, 10)), { from: 'primary' }, 'both the same: the save');
  assert.deepEqual(choose(save(8, 'a', 0, 11)), { from: 'primary' }, 'the save is newer');
  assert.deepEqual(choose(save(6, 'a', 0, 9)), { from: 'copy', why: 'newer' }, 'the copy is newer');
  assert.deepEqual(choose(undefined), { from: 'copy', why: 'missing' });
  assert.deepEqual(choose(null), { from: 'copy', why: 'missing' });
  assert.deepEqual(choose(''), { from: 'copy', why: 'missing' });
  assert.deepEqual(choose('{broken'), { from: 'copy', why: 'unreadable' });
  assert.deepEqual(choose(S.stamp(plain(9, { version: 99 }), { game: 'a', generation: 0, number: 99 })), { from: 'copy', why: 'unreadable' });
  assert.deepEqual(choose(save(9, 'a', 0, 99, { money: -1 })), { from: 'copy', why: 'damaged' }, 'a damaged save loses even with the higher number');
  assert.deepEqual(choose(save(9, 'a', 0, 99, { money: 'NaN' })), { from: 'copy', why: 'damaged' });
  assert.deepEqual(choose(save(1, 'b', 0, 99999)), { from: 'copy', why: 'other' }, 'a new game that turned up without a reset does not push the copy aside');
  assert.deepEqual(choose(save(1, 'b', 77, 1)), { from: 'primary' }, 'a game after "Neu anfangen" does');
  assert.deepEqual(choose(plain(7)), { from: 'primary' }, 'a save an older version went on with: at least as far as the copy');
  assert.deepEqual(choose(plain(8)), { from: 'primary' });
  assert.deepEqual(choose(plain(1)), { from: 'copy', why: 'other' }, 'a save without a revision and with less progress');
  const afterReset = copyOf(save(1, 'c', 500, 2));
  assert.deepEqual(S.choose(save(40, 'a', 0, 9000), afterReset, check), { from: 'copy', why: 'reset' }, 'the save from before a reset does not come back');
  assert.deepEqual(S.choose(save(1, 'c', 500, 3), afterReset, check), { from: 'primary' });
});

test('without a usable copy everything is as before 8.1', () => {
  for (const copy of [null, undefined]) {
    assert.deepEqual(S.choose(plain(7), copy, check), { from: 'primary' });
    assert.deepEqual(S.choose(save(7, 'a', 0, 1), copy, check), { from: 'primary' });
    assert.deepEqual(S.choose(save(7, 'a', 0, 1, { money: -1 }), copy, check), { from: 'primary' }, 'a damaged save is repaired, as before');
    assert.deepEqual(S.choose('{broken', copy, check), { from: null }, 'the save of an older version or a new game');
    assert.deepEqual(S.choose(null, copy, check), { from: null });
  }
  assert.deepEqual(S.choose(plain(7), copyOf(save(7, 'a', 0, 1)), { ...check, usable: () => { throw new Error('made up'); } }), { from: 'copy', why: 'unreadable' });
});

// What may replace the copy: the game asks S.order before every write (sendCopy in web/ui.js).
const mayReplace = (next, stored) => { const there = S.open(stored, check); return !there || S.order({ text: next, revision: S.revisionOf(next) }, there, check.progress) >= 0; };
test('a damaged or unexpectedly empty game never replaces a good copy', () => {
  const stored = S.record(save(40, 'a', 0, 9000), '');
  assert.equal(S.intact(save(41, 'a', 0, 9001, { money: -1 }), check), false, 'a damaged game is not sent at all');
  assert.equal(mayReplace(S.stamp(G.serialize(G.newState(0)), S.first()), stored), false, 'a new game that nobody asked for');
  assert.equal(mayReplace(save(1, 'b', 0, 99999), stored), false, 'however often it saves');
  assert.equal(mayReplace(save(40, 'a', 0, 8999), stored), false, 'an older save of the same game');
  assert.equal(mayReplace(save(40, 'a', 0, 9001), stored), true, 'the next save of the same game');
  assert.equal(mayReplace(S.stamp(G.serialize(G.newState(0)), S.afterReset(0, 123456)), stored), true, 'the new game after "Neu anfangen"');
  assert.equal(mayReplace(save(1, 'b', 0, 1), { ...stored, sum: 'x' }), true, 'a copy that is not usable is replaced by anything complete');
  assert.equal(mayReplace(save(1, 'b', 0, 1), undefined), true);
});

// A stand-in for the browser's database with the one property that matters here: a visit is all or nothing.
function fakeDatabase(options = {}) {
  const fake = { records: new Map(), opened: 0, visits: 0, ...options };
  fake.open = (name, version) => {
    assert.deepEqual([name, version], ['endless-factory-backup', 1]);
    if (fake.refuses) throw new Error('made up: no database here');
    const request = {};
    fake.opened++;
    const answer = () => {
      if (fake.broken) return request.onerror({});
      const db = { close() { db.closed = true; }, transaction(store, mode) {
        assert.equal(store, 'saves'); assert.ok(['readonly', 'readwrite'].includes(mode));
        if (db.closed) throw new Error('made up: closed');
        fake.visits++;
        const visit = { mode }, writes = [];
        visit.objectStore = () => ({
          get(key) { const q = {}; setImmediate(() => { if (fake.stalls) return; q.onsuccess({ target: { result: fake.records.get(key) } });
            setImmediate(() => { if (fake.cutOff) return visit.onabort({}); writes.forEach(([k, v]) => fake.records.set(k, v)); visit.oncomplete({}); }); }); return q; },
          put(value, key) { assert.equal(mode, 'readwrite'); writes.push([key, value]); }
        });
        return visit;
      } };
      fake.db = db;
      request.onupgradeneeded && !fake.made && request.onupgradeneeded({ target: { result: { createObjectStore(n) { assert.equal(n, 'saves'); fake.made = true; } } } });
      request.onsuccess({ target: { result: db } });
    };
    // silent: the browser does not answer. fake.late() lets it answer after all.
    setImmediate(() => { if (fake.silent) fake.late = answer; else answer(); });
    return request;
  };
  return fake;
}
const visit = (store, decide, look) => new Promise(done => store.visit(decide, done, look));

test('the backup store: one visit reads the record and may replace it', async () => {
  const fake = fakeDatabase(), store = S.store(() => fake);
  let seen = 'not asked';
  assert.equal(await visit(store, stored => { seen = stored; return { n: 1 }; }), 'written');
  assert.equal(seen, undefined, 'an empty store');
  assert.deepEqual(fake.records.get('game'), { n: 1 });
  assert.equal(await visit(store, stored => { seen = stored; }), 'kept');
  assert.deepEqual(seen, { n: 1 });
  assert.equal(await visit(store, stored => ({ n: stored.n + 1 })), 'written');
  assert.equal(await visit(store, stored => { seen = stored; return { n: 99 }; }, true), 'kept', 'a look writes nothing');
  assert.deepEqual([seen, fake.records.get('game')], [{ n: 2 }, { n: 2 }]);
  assert.deepEqual([fake.opened, fake.made, fake.visits], [1, true, 4], 'opened once, used for every visit');
});

test('the backup store: a visit that is cut off leaves the record of before', async () => {
  const fake = fakeDatabase(), store = S.store(() => fake);
  await visit(store, () => ({ n: 1 }));
  fake.cutOff = true;
  assert.equal(await visit(store, () => ({ n: 2 })), 'failed');
  assert.deepEqual(fake.records.get('game'), { n: 1 });
  fake.cutOff = false;
  assert.equal(await visit(store, s => ({ n: s.n + 1 })), 'written', 'and the next visit works again');
  assert.deepEqual(fake.records.get('game'), { n: 2 });
});

test('the backup store: where there is no database the game is told, and nothing breaks', async () => {
  for (const factory of [() => undefined, () => { throw new Error('made up: forbidden'); }, () => fakeDatabase({ refuses: true }), () => fakeDatabase({ broken: true })]) {
    const store = S.store(factory);
    let asked = false;
    assert.equal(await visit(store, () => { asked = true; return { n: 1 }; }), 'failed');
    assert.equal(await visit(store, () => { asked = true; }, true), 'failed');
    assert.equal(asked, false);
  }
  const fake = fakeDatabase({ broken: true }), store = S.store(() => fake);
  assert.equal(await visit(store, () => ({ n: 1 })), 'failed');
  fake.broken = false;
  assert.equal(await visit(store, () => ({ n: 1 })), 'written', 'a database that comes back is used again');
});

// Time under the test's control: the clock of the store and its waiting.
function ownTime(t) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const now = Date.now; let passed = 0;
  Date.now = () => now() + passed;
  t.after(() => { Date.now = now; });
  return ms => { passed += ms; t.mock.timers.tick(ms); };
}
const tick = async () => { for (let i = 0; i < 6; i++) await new Promise(done => setImmediate(done)); };

test('the backup store: a database that does not answer holds nothing up and is asked only once', async t => {
  const pass = ownTime(t);
  const fake = fakeDatabase({ silent: true }), store = S.store(() => fake), ends = [];
  store.visit(() => ({ n: 1 }), how => ends.push(how));
  store.visit(() => ({ n: 2 }), how => ends.push(how));
  await tick(); assert.deepEqual(ends, []);
  pass(9999); assert.deepEqual(ends, []);
  pass(1); assert.deepEqual(ends, ['failed', 'failed'], 'given up after ten seconds');
  // Later visits wait for the same question. However many there are, the browser is not asked again.
  for (let i = 0; i < 4; i++) { pass(300000); store.visit(() => ({ n: 3 }), how => ends.push(how)); await tick(); pass(10000); }
  assert.deepEqual([ends.length, new Set(ends).size, fake.opened], [6, 1, 1]);
  // The answer comes after all: the database is there for the next visit, and nothing of the visits given up is written.
  fake.late(); await tick();
  assert.equal(fake.records.size, 0, 'a visit that was given up writes nothing when the answer comes late');
  pass(300000); store.visit(() => ({ n: 4 }), how => ends.push(how)); await tick();
  assert.deepEqual([ends[6], fake.records.get('game'), fake.opened], ['written', { n: 4 }, 1]);
});

test('the backup store: a visit that never ends is given up, and the next one asks for the database anew', async t => {
  const pass = ownTime(t);
  const fake = fakeDatabase(), store = S.store(() => fake), ends = [];
  store.visit(() => ({ n: 1 }), how => ends.push(how));
  await tick();
  fake.stalls = true;
  store.visit(() => ({ n: 2 }), how => ends.push(how));
  await tick(); pass(9999); assert.deepEqual(ends, ['written']);
  pass(1);
  assert.deepEqual([ends, fake.db.closed], [['written', 'failed'], true], 'given up after ten seconds, the connection is dropped');
  fake.stalls = false;
  store.visit(s => ({ n: s.n + 1 }), how => ends.push(how));
  await tick();
  assert.deepEqual([ends, fake.records.get('game'), fake.opened], [['written', 'failed', 'written'], { n: 2 }, 2]);
});

test('the backup store: a database that keeps failing is asked less and less often', async t => {
  const pass = ownTime(t);
  const fake = fakeDatabase({ broken: true }), store = S.store(() => fake);
  const fails = async () => { assert.equal(await Promise.race([visit(store, () => ({ n: 1 })), tick().then(() => 'no end')]), 'failed'); return fake.opened; };
  assert.equal(await fails(), 1); assert.equal(await fails(), 2, 'the second visit asks at once');
  // From the second failure on there is a pause that doubles: 5, 10, 20 ... seconds, at most 5 minutes.
  let asked = 2;
  for (const pause of [5000, 10000, 20000, 40000, 80000, 160000, 300000, 300000, 300000]) {
    assert.equal(await fails(), asked, 'a visit during the pause fails without a question to the browser');
    pass(pause - 1); assert.equal(await fails(), asked, `still paused after ${pause - 1} ms`);
    pass(1); assert.equal(await fails(), ++asked, `asked again after ${pause} ms`);
  }
  // One visit that works ends it: the next failure is a first one again.
  pass(300000); fake.broken = false;
  assert.equal(await visit(store, () => ({ n: 2 })), 'written');
  fake.cutOff = true;
  assert.equal(await visit(store, () => ({ n: 3 })), 'failed');
  fake.cutOff = false;
  assert.equal(await visit(store, s => ({ n: s.n + 1 })), 'written', 'no pause after a single failure');
  assert.deepEqual(fake.records.get('game'), { n: 3 });
});
