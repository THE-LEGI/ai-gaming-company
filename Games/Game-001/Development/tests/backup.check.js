// Browser check of the save and its backup copy (since 8.1): node tests/backup.check.js
// WEB=<folder with index.html> in front checks another build, for example the game packed into one page (tests/packed.sh).
// Every check has a phone of its own. What the phone holds is prepared from a page without the game, the game is then
// opened like a player would open it, and the check reads what the game shows, says and has stored afterwards.
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');
const G = require('../web/game-core.js'), S = require('../web/saves.js');
const web = path.resolve(process.env.WEB || path.join(__dirname, '../web'));
const url = 'file://' + path.join(web, 'index.html'), blank = 'file://' + path.join(web, 'style.css');
const KEY = 'endless-factory-save-5', SETTINGS = 'endless-factory-settings', ASIDE = 'endless-factory-save-unreadable', RESET = 'endless-factory-reset';
const DONE = '{"calm":null,"intro":"done"}';
// The same three questions the game asks (CHECK in web/ui.js).
const CHECK = { usable: t => !!G.deserialize(t, Date.now()), damaged: t => G.isDamaged(t), progress: t => { const s = G.deserialize(t, Date.now()); return s ? s.totalEarned : -1; } };

// A save as 0.7 and 0.8 wrote it (no revision), and one as 8.1 writes it.
const plain = (mines, more) => JSON.stringify({ version: 5, money: 0, ore: 0, steel: 0, totalEarned: mines * 1000, research: [],
  machines: { mine: { count: mines, level: 0 }, smelter: { count: 1, level: 0 }, depot: { count: 1, level: 0 } },
  contracts: { active: null, reserve: 0, held: 0, points: 0, completed: 0 }, company: { stage: 0, seen: 0, achievements: [], steelMade: 0 }, lastSeen: Date.now(), ...more });
const rev = (game, generation, number) => ({ game, generation, number });
const save = (mines, revision, more) => S.stamp(plain(mines, more), revision);
const record = (text, settings = DONE) => S.record(text, settings);
const older = (format, mines) => JSON.stringify({ version: format, money: 0, ore: 0, steel: 0, totalEarned: 500, lastSeen: Date.now(),
  machines: { mine: { count: mines, level: 0 }, smelter: { count: 1, level: 0 }, depot: { count: 1, level: 0 } },
  ...(format > 1 ? { research: [] } : {}), ...(format > 3 ? { contracts: { active: null, reserve: 0, held: 0, points: 0, completed: 0 } } : {}) });

// Runs inside the page: the backup store, reached the way the game reaches it. real: the browser's own database where a check has put another one in front.
const tools = `(${() => {
  const real = window.realIndexedDB || window.indexedDB;
  const open = () => new Promise((done, failed) => { const r = real.open('endless-factory-backup', 1); r.onupgradeneeded = () => r.result.createObjectStore('saves'); r.onsuccess = () => done(r.result); r.onerror = () => failed(r.error); });
  const run = async (mode, work) => { const db = await open(); try { return await new Promise((done, failed) => { const t = db.transaction('saves', mode), q = work(t.objectStore('saves')); t.oncomplete = () => done(q.result); t.onabort = t.onerror = () => failed(t.error); }); } finally { db.close(); } };
  window.copyStore = { get: () => run('readonly', s => s.get('game')), put: value => run('readwrite', s => s.put(value, 'game')), remove: () => run('readwrite', s => s.delete('game')) };
}})();`;

(async () => {
  const browser = await chromium.launch(), errors = [], jobs = [];
  const started = page => page.waitForSelector('body:not(.starting)');
  // holds: what the phone holds at first: { keys: { name: text }, copy: the record in the backup store }.
  // before: runs in every page before the game. raw: the check waits for the start itself. offline: no network.
  // ONLY=<part of a name> in front runs only the checks with that name.
  const check = (name, options, holds, run) => (!process.env.ONLY || name.includes(process.env.ONLY)) && jobs.push((async () => {
    const { before, raw, offline } = options;
    const context = await browser.newContext({ viewport: { width: 360, height: 640 } });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    page.on('pageerror', e => errors.push(name + ': ' + e));
    page.on('request', r => { if (!r.url().startsWith('file:')) errors.push(name + ': wants the internet: ' + r.url()); });
    page.said = []; page.on('console', m => page.said.push(m.text()));
    try {
      await page.goto(blank);
      await put(page, holds);
      if (before) await page.addInitScript(before);
      if (offline) await context.setOffline(true);
      page.open = async () => { page.said.length = 0; await page.goto(url); if (!raw) await started(page); };
      await page.open();
      await run(page, context);
    } catch (e) { errors.push(name + ': ' + (e.stack || e.message).split('\n').slice(0, process.env.ONLY ? 40 : 4).join(' | ')); }
    await context.close();
  })());
  // Changes what the phone holds, from a page without the game and only after an answer from the browser.
  // keys: a text sets a key, null removes it. copy: a record to put into the backup store, or null to take the record away.
  // database: { version, place }: a backup database of another make, there before the game ever ran.
  const put = (page, holds) => page.evaluate(async ([tools, keys, hasCopy, copy, database]) => {
    (0, eval)(tools);
    await navigator.locks.query();
    if (database) await new Promise((done, failed) => { const r = indexedDB.open('endless-factory-backup', database.version);
      r.onupgradeneeded = () => r.result.createObjectStore(database.place); r.onsuccess = () => { r.result.close(); done(); }; r.onerror = () => failed(r.error); });
    for (const [key, text] of Object.entries(keys)) { if (text === null) localStorage.removeItem(key); else localStorage.setItem(key, text); }
    if (hasCopy) await (copy === null ? window.copyStore.remove() : window.copyStore.put(copy));
  }, [tools, (holds && holds.keys) || {}, !!holds && 'copy' in holds, holds && holds.copy, holds && holds.database]);
  const away = async (page, holds) => { await page.goto(blank); await put(page, holds); };   // leaves the game, then changes the phone
  const stored = page => page.evaluate(tools + 'window.copyStore.get()');                      // the record in the backup store, as it is
  const kept = async page => S.open(await stored(page), CHECK);                                // the same, checked like the game checks it
  const key = (page, name) => page.evaluate(n => localStorage.getItem(n), name);
  const primary = async page => JSON.parse(await key(page, KEY));
  const mines = async page => parseInt(await page.textContent('#machine-mine .owned'), 10);
  const minesIn = text => G.deserialize(text, Date.now()).machines.mine.count;
  const loaded = page => (page.said.filter(t => /^Endless Factory \S+ loaded /.test(t)).pop() || '').replace(/^Endless Factory \S+ loaded /, '');
  const saveNow = page => page.evaluate(() => { window.dispatchEvent(new Event('pagehide')); });   // the game saves when its page is left
  // Waits until the copy is the save: both hold the same text.
  const settle = async (page, tries = 60) => {
    for (let i = 0; i < tries; i++) {
      const [text, copy] = await page.evaluate(([tools, k]) => { (0, eval)(tools); return window.copyStore.get().then(c => [localStorage.getItem(k), c]); }, [tools, KEY]);
      if (copy && copy.text === text && S.open(copy, CHECK)) return copy;
      await page.waitForTimeout(100);
    }
    throw new Error('the copy did not become the save: ' + JSON.stringify(await stored(page)).slice(0, 300));
  };
  const dialog = async page => (await page.isVisible('#overlay')) ? (await page.textContent('#dlg-title')) + ': ' + (await page.textContent('#dlg-text')) : '';
  const restoredAs = /Deine Fabrik wurde aus der Sicherungskopie vom \d{1,2}\.\d{1,2}\.\d{4}, \d{1,2}:\d{2}:\d{2} geladen\./;
  const good = record(save(7, rev('a', 0, 20)), '{"calm":true,"intro":"done"}');

  // ---- Migration from previous versions ----
  check('from 0.8: the save is kept, gets its revision and its copy', {}, { keys: { [KEY]: plain(4), [SETTINGS]: DONE } }, async page => {
    assert.equal(await mines(page), 4); assert.equal(await dialog(page), '');
    assert.match(loaded(page), /^its save \(backup copy: none, read after \d+ ms\)$/);
    const first = (await primary(page)).revision;
    assert.deepEqual([first.generation, first.number, typeof first.game], [0, 1, 'string'], 'the first save of 8.1 carries revision 1');
    const copy = await settle(page);
    assert.deepEqual([minesIn(copy.text), copy.settings, S.revisionOf(copy.text).game], [4, DONE, first.game]);
    assert.match(await page.textContent('#saved'), /^Gespeichert um \d/); assert.match(await page.textContent('#backup'), /^Sicherungskopie um \d/);
    await saveNow(page); await saveNow(page);
    assert.deepEqual((await primary(page)).revision, { ...first, number: 3 }, 'every save counts one up');
    await settle(page); await page.open();
    assert.equal(await mines(page), 4); assert.match(loaded(page), /^its save \(backup copy: revision \d+, read after \d+ ms\)$/);
    assert.equal((await primary(page)).revision.game, first.game, 'the same game at the next start');
    assert.equal(await key(page, ASIDE), null, 'nothing had to be set aside');
  });
  for (const [name, format] of [['endless-factory-save', 1], ['endless-factory-save', 2], ['endless-factory-save-3', 3], ['endless-factory-save-4', 4]]) {
    const text = older(format, 6);
    check(`from an older version: save format ${format}`, {}, { keys: { [name]: text } }, async page => {
      assert.equal(await mines(page), 6); assert.match(loaded(page), /^a save of an older format \(backup copy: none/);
      assert.equal(await key(page, name), text, 'the save of the older version stays in its place, unchanged');
      const now = await primary(page);
      assert.deepEqual([now.version, now.machines.mine.count, now.revision.number, now.revision.generation], [5, 6, 1, 0]);
      assert.equal(minesIn((await settle(page)).text), 6);
      await page.open(); assert.equal(await mines(page), 6); assert.match(loaded(page), /^its save /);
    });
  }

  // ---- Missing primary save ----
  check('missing save: the copy is taken, with the settings, and the save is put back', {}, { keys: { 'endless-factory-save-4': older(4, 3) }, copy: good }, async page => {
    assert.equal(await mines(page), 7, 'the copy, not the save of an older version');
    const told = await dialog(page);
    assert.match(told, /^Spielstand wiederhergestellt: Dein Spielstand war auf diesem Gerät nicht mehr zu finden\. /); assert.match(told, restoredAs);
    assert.match(loaded(page), /^the backup copy, the save was missing \(backup copy: revision 20, read after \d+ ms\)$/);
    assert.deepEqual((await primary(page)).revision, rev('a', 0, 21), 'the save is back in its place as the next revision of the same game');
    assert.equal(await key(page, SETTINGS), '{"calm":true,"intro":"done"}', 'the settings came back with it');
    assert.equal(await page.isHidden('#intro-offer'), true, 'nothing is offered to a player who had said no');
    await page.click('#dlg-ok'); assert.equal(await page.isVisible('#overlay'), false);
    await page.click('#menu-open'); assert.equal(await page.isChecked('#calm'), true); await page.click('#menu-close');
    assert.equal(JSON.parse(await key(page, 'endless-factory-save-4')).machines.mine.count, 3, 'the older save is untouched');
    assert.equal(await key(page, ASIDE), null);
    await settle(page); await page.open();
    assert.equal(await mines(page), 7); assert.equal(await dialog(page), '', 'the next start is an ordinary one'); assert.match(loaded(page), /^its save /);
  });
  check('missing save and settings, no settings in the copy: told about the new screen like a player from before', {}, { copy: record(save(7, rev('a', 0, 20)), '') }, async page => {
    assert.equal(await mines(page), 7); await page.click('#dlg-ok');
    assert.match(await page.textContent('#intro-offer-text'), /^Neue Ansicht/);
  });

  // ---- Corrupted primary save ----
  for (const [what, text] of [['cut off', '{"version":5,"money":12,"machines":{"mine":{"cou'], ['not a save', 'broken'], ['of an unknown format', save(9, rev('a', 0, 99), { version: 99 })]]) {
    check(`unreadable save (${what}): the copy is taken, the text is kept`, {}, { keys: { [KEY]: text, [SETTINGS]: DONE }, copy: good }, async page => {
      assert.equal(await mines(page), 7);
      const told = await dialog(page); assert.match(told, /^Spielstand wiederhergestellt: Dein Spielstand war nicht mehr lesbar\. /); assert.match(told, restoredAs);
      assert.match(loaded(page), /^the backup copy, the save was unreadable /);
      assert.equal(await key(page, ASIDE), text, 'the unreadable text is set aside before anything is written');
      assert.deepEqual((await primary(page)).revision, rev('a', 0, 21));
      assert.equal(await key(page, SETTINGS), DONE, 'settings that are there stay');
    });
  }
  for (const [what, more] of [['a negative amount', { money: -5 }], ['an amount that is no number', { steel: 'NaN' }], ['no contracts', { contracts: null }], ['a machine count of zero', { machines: { mine: { count: 0, level: 0 }, smelter: { count: 1, level: 0 }, depot: { count: 1, level: 0 } } }]]) {
    const text = save(9, rev('a', 0, 99), more);
    check(`damaged save (${what}): the copy is taken, not the repaired save`, {}, { keys: { [KEY]: text, [SETTINGS]: DONE }, copy: good }, async page => {
      assert.equal(await mines(page), 7, 'the complete copy wins against a newer save with a damaged value');
      assert.match(await dialog(page), /^Spielstand wiederhergestellt: Dein Spielstand war beschädigt\. /);
      assert.match(loaded(page), /^the backup copy, the save was damaged /);
      assert.equal(await key(page, ASIDE), text); assert.deepEqual((await primary(page)).revision, rev('a', 0, 21));
    });
  }
  const hurt = save(9, rev('a', 0, 99), { money: -5 });
  check('damaged save, no copy: repaired as before 8.1', {}, { keys: { [KEY]: hurt, [SETTINGS]: DONE } }, async page => {
    assert.equal(await mines(page), 9); assert.equal(await dialog(page), ''); assert.match(loaded(page), /^its save \(backup copy: none/);
    assert.equal(await key(page, ASIDE), hurt, 'the damaged text is set aside');
    const now = await primary(page); assert.ok(now.money >= 0); assert.deepEqual(now.revision, rev('a', 0, 100));
    assert.equal(minesIn((await settle(page)).text), 9, 'and the repaired game gets its copy');
  });

  // ---- Corrupted backup ----
  const text7 = save(7, rev('a', 0, 20)), sealed = t => ({ ...record(t), text: t, sum: S.checksum(t) });
  const badCopies = {
    'a changed text': { ...record(text7), text: text7.replace('"count":7', '"count":9') },
    'a cut text': { ...record(text7), text: text7.slice(0, -30) },
    'a changed fingerprint': { ...record(text7), sum: 'zz-0' },
    'no fingerprint': { format: 1, text: text7 },
    'a text that is not a save': sealed('broken'),
    'a damaged save inside': sealed(save(7, rev('a', 0, 20), { money: -1 })),
    'a save without a revision inside': sealed(plain(7)),
    'a save of an unknown format inside': sealed(save(7, rev('a', 0, 20), { version: 99 })),
    'another record format': { ...record(text7), format: 2 },
    'a text in place of a record': text7, 'a number in place of a record': 7, 'a list in place of a record': [record(text7)]
  };
  for (const [what, bad] of Object.entries(badCopies)) {
    check(`unusable copy (${what}): the save goes on and the copy is made anew`, {}, { keys: { [KEY]: save(3, rev('a', 0, 5)), [SETTINGS]: DONE }, copy: bad }, async page => {
      assert.equal(await mines(page), 3); assert.equal(await dialog(page), ''); assert.match(loaded(page), /^its save \(backup copy: not usable, read after \d+ ms\)$/);
      const copy = await settle(page); assert.equal(minesIn(copy.text), 3); assert.deepEqual(S.revisionOf(copy.text), rev('a', 0, 6));
      assert.match(await page.textContent('#backup'), /^Sicherungskopie um \d/);
    });
    check(`unusable copy (${what}) and no save: a new game, nothing from the copy`, {}, { keys: { [SETTINGS]: DONE }, copy: bad }, async page => {
      assert.equal(await mines(page), 1); assert.equal(await dialog(page), ''); assert.match(loaded(page), /^nothing: a new game \(backup copy: not usable, /);
      assert.equal(minesIn((await settle(page)).text), 1);
    });
  }
  check('an empty backup store: like no copy', {}, { keys: { [KEY]: save(3, rev('a', 0, 5)), [SETTINGS]: DONE }, copy: null }, async page => {
    assert.equal(await mines(page), 3); assert.match(loaded(page), /^its save \(backup copy: none, /); assert.equal(minesIn((await settle(page)).text), 3);
  });
  // A database the game cannot use at all: of another build (no place for the copy in it) or of a later version.
  for (const [what, version, place] of [['without a place for the copy', 1, 'other'], ['of a later version', 2, 'saves']]) {
    check(`a backup database ${what}: the game runs without a copy and leaves it alone`, {}, { keys: { [KEY]: save(3, rev('a', 0, 5)), [SETTINGS]: DONE }, database: { version, place } }, async page => {
      assert.equal(await mines(page), 3); assert.match(loaded(page), /^its save \(backup copy: not available\)$/);
      assert.equal(await page.textContent('#backup'), 'Sicherungskopie ist hier nicht möglich');
      await saveNow(page); assert.deepEqual((await primary(page)).revision, rev('a', 0, 7), 'the save itself works as ever');
      assert.deepEqual(await page.evaluate(() => indexedDB.databases().then(d => d.map(x => [x.name, x.version]))), [['endless-factory-backup', version]]);
    });
  }

  // ---- Interrupted save operation ----
  const rich = (n, number) => save(n, rev('a', 0, number), { money: 1e9 });
  check('interrupted: the writing of the copy is cut off, the copy of before stays whole', { before: () => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...a) { const q = put.apply(this, a); if (sessionStorage.getItem('cutOff')) this.transaction.abort(); return q; };
  } }, { keys: { [KEY]: rich(3, 50), [SETTINGS]: DONE }, copy: record(rich(3, 50)) }, async page => {
    const before = await settle(page); assert.deepEqual(S.revisionOf(before.text), rev('a', 0, 51));
    await page.evaluate(() => { sessionStorage.setItem('cutOff', '1'); });
    await page.click('#buy-mine'); assert.equal(await mines(page), 4);   // a purchase is saved at once
    await saveNow(page); await page.waitForFunction(() => document.getElementById('backup').textContent === 'Sicherungskopie ist hier nicht möglich');
    assert.deepEqual([(await primary(page)).revision, (await primary(page)).machines.mine.count], [rev('a', 0, 53), 4], 'the save itself is written');
    assert.deepEqual(await stored(page), before, 'the copy is exactly the one of before');
    assert.ok(await kept(page), 'and it is still a usable copy');
    await page.evaluate(() => { sessionStorage.removeItem('cutOff'); });
    // After two failures one after the other the store is left alone for five seconds; the save after that writes the copy.
    await saveNow(page); const after = await settle(page, 150);
    assert.equal(minesIn(after.text), 4); assert.match(await page.textContent('#backup'), /^Sicherungskopie um \d/, 'the next save brings the copy up to date');
    // The same, and the page is closed before a later save could repair it: the save is the newer one at the next start.
    await page.evaluate(() => { sessionStorage.setItem('cutOff', '1'); });
    await page.click('#buy-mine'); await saveNow(page); await page.waitForFunction(() => /nicht möglich/.test(document.getElementById('backup').textContent));
    const older = S.revisionOf(after.text).number;
    await page.open();   // the cut stays on: the copy is still the one of before when the game reads it
    assert.equal(await mines(page), 5); assert.equal(await dialog(page), ''); assert.match(loaded(page), new RegExp('^its save \\(backup copy: revision ' + older + ', '));
    assert.ok((await primary(page)).revision.number > older + 2);
  });
  check('interrupted: the save is not written but the copy is: the game goes on with the copy', {}, { keys: { [KEY]: rich(3, 50), [SETTINGS]: DONE }, copy: record(rich(3, 50)) }, async page => {
    await page.click('#buy-mine'); await saveNow(page); const copy = await settle(page);
    assert.deepEqual([minesIn(copy.text), S.revisionOf(copy.text).number], [4, 53]);
    await away(page, { keys: { [KEY]: rich(3, 51) } });   // the storage of the page still holds the save of before
    const last = (await kept(page)).revision.number;
    await page.open();
    assert.equal(await mines(page), 4, 'nothing of the last moments is lost'); assert.equal(await dialog(page), '', 'and nobody is alarmed: this is no damage');
    assert.match(loaded(page), new RegExp('^the backup copy, the save was older \\(backup copy: revision ' + last + ', '));
    assert.deepEqual((await primary(page)).revision, rev('a', 0, last + 1)); assert.equal(await key(page, ASIDE), null);
  });
  check('interrupted: the page is closed again and again while it saves', {}, { keys: { [KEY]: rich(2, 1), [SETTINGS]: DONE } }, async (page, context) => {
    let seen = await mines(page), bought = 0; assert.equal(seen, 2);
    for (let i = 0; i < 20; i++) {
      await page.click('#buy-mine'); bought++;
      if (i % 3 === 0) await saveNow(page);                      // some saves are well under way when the page goes
      if (i % 4 === 1) await page.waitForTimeout(i * 3);
      await page.close();
      page = await context.newPage(); page.said = []; page.on('console', m => page.said.push(m.text())); page.on('pageerror', e => errors.push('closed while saving: ' + e));
      await page.goto(url); await started(page);
      const now = await mines(page), copy = await stored(page);
      assert.ok(now >= seen && now <= 2 + bought, `start ${i + 1}: ${now} mines after ${seen}, ${bought} bought`);
      assert.ok(copy === undefined || S.open(copy, CHECK), `start ${i + 1}: the copy is whole: ${JSON.stringify(copy).slice(0, 200)}`);
      assert.doesNotMatch(loaded(page), /new game|unreadable|damaged|not usable/, `start ${i + 1}: ${loaded(page)}`);
      seen = now;
    }
    assert.ok(seen > 2, 'purchases were kept: ' + seen);
  });

  // ---- Intentional reset ----
  const old7 = save(7, rev('a', 0, 50));
  check('reset: nothing from before comes back, whatever is lost afterwards', {}, { keys: { [KEY]: old7, [SETTINGS]: DONE, 'endless-factory-save-4': older(4, 5) }, copy: record(old7) }, async page => {
    assert.equal(await mines(page), 7); const since = Date.now();
    await page.click('#menu-open'); await page.click('#reset'); await page.click('#dlg-ok');
    assert.equal(await mines(page), 1);
    const fresh = (await primary(page)).revision;
    assert.ok(fresh.generation >= since && fresh.game !== 'a' && fresh.number === 1, 'a new game of a later generation: ' + JSON.stringify(fresh));
    assert.equal(await key(page, RESET), String(fresh.generation), 'the reset is noted');
    let copy = await settle(page); assert.deepEqual([minesIn(copy.text), S.revisionOf(copy.text).game], [1, fresh.game], 'the copy is the new game as well');
    // 1. The save goes missing: the copy is the new game.
    await away(page, { keys: { [KEY]: null } }); await page.open();
    assert.equal(await mines(page), 1); assert.match(await dialog(page), /^Spielstand wiederhergestellt/); await page.click('#dlg-ok');
    // 2. The reset never reached the storage of the page: there the old game still lies.
    await settle(page); await away(page, { keys: { [KEY]: old7 } }); await page.open();
    assert.equal(await mines(page), 1, 'the old game does not come back'); assert.equal(await dialog(page), ''); assert.match(loaded(page), /^the backup copy, the save was from before a reset /);
    assert.equal(await key(page, ASIDE), null, 'and it is not kept either: the player wanted it gone');
    // 3. The reset never reached the backup store: there the old copy still lies.
    await settle(page); await away(page, { copy: record(old7) }); await page.open();
    assert.equal(await mines(page), 1); assert.match(loaded(page), /^its save \(backup copy: revision 50, /);
    copy = await settle(page); assert.equal(minesIn(copy.text), 1, 'the old copy is replaced');
    // 4. The old copy lies there again and the save is gone: a new game, not the old one.
    await away(page, { keys: { [KEY]: null }, copy: record(old7) }); await page.open();
    assert.equal(await mines(page), 1, 'a copy from before the reset is never taken'); assert.equal(await dialog(page), ''); assert.match(loaded(page), /^nothing: a new game /);
    assert.equal((await primary(page)).revision.generation, fresh.generation, 'the new game is of the generation of the reset');
    copy = await settle(page); assert.equal(minesIn(copy.text), 1);
    // 5. Save and copy both gone: the save of an older version is not read again, and it is not deleted.
    await away(page, { keys: { [KEY]: null }, copy: null }); await page.open();
    assert.equal(await mines(page), 1); assert.match(loaded(page), /^nothing: a new game \(backup copy: none/);
    assert.equal(JSON.parse(await key(page, 'endless-factory-save-4')).machines.mine.count, 5);
  });
  check('reset: asked first, and "Abbrechen" changes nothing', {}, { keys: { [KEY]: old7, [SETTINGS]: DONE }, copy: record(old7) }, async page => {
    await page.click('#menu-open'); await page.click('#reset'); await page.click('#dlg-cancel');
    assert.equal(await mines(page), 7); assert.equal(await key(page, RESET), null); assert.equal((await primary(page)).revision.game, 'a');
  });

  // ---- The newer one of the two ----
  check('the save is newer than the copy: the save, and the copy follows', {}, { keys: { [KEY]: save(5, rev('a', 0, 60)), [SETTINGS]: DONE }, copy: record(save(3, rev('a', 0, 50))) }, async page => {
    assert.equal(await mines(page), 5); assert.equal(await dialog(page), ''); assert.match(loaded(page), /^its save \(backup copy: revision 50, /);
    assert.deepEqual(S.revisionOf((await settle(page)).text), rev('a', 0, 61));
  });
  check('an unexpectedly new game in place of the save: the copy is taken and the new game is kept as a text', {}, { keys: { [KEY]: S.stamp(G.serialize(G.newState(Date.now())), rev('f', 0, 9000)), [SETTINGS]: DONE }, copy: good }, async page => {
    assert.equal(await mines(page), 7);
    assert.match(await dialog(page), /^Spielstand wiederhergestellt: Auf diesem Gerät lag ein anderer Spielstand mit weniger Fortschritt\. /);
    assert.match(loaded(page), /^the backup copy, the save was another game with less progress /);
    assert.deepEqual(S.revisionOf(await key(page, ASIDE)), rev('f', 0, 9000)); assert.deepEqual((await primary(page)).revision, rev('a', 0, 21));
  });
  check('a save an older version went on with: it wins and goes on as the game of the copy', {}, { keys: { [KEY]: plain(8), [SETTINGS]: DONE }, copy: good }, async page => {
    assert.equal(await mines(page), 8); assert.equal(await dialog(page), ''); assert.match(loaded(page), /^its save \(backup copy: revision 20, /);
    assert.deepEqual((await primary(page)).revision, rev('a', 0, 21)); assert.equal(minesIn((await settle(page)).text), 8);
  });

  check('two pages of the game at once: the one that is behind does not overwrite the copy of the other', {}, { keys: { [KEY]: save(3, rev('a', 0, 50), { money: 1e9 }), [SETTINGS]: DONE } }, async (page, context) => {
    await settle(page);
    const other = await context.newPage(); await other.goto(url); await started(other);
    for (let i = 0; i < 3; i++) await other.click('#buy-mine');
    const ahead = await settle(other); assert.equal(minesIn(ahead.text), 6);
    await saveNow(page); await page.waitForTimeout(300);
    assert.ok((await primary(page)).revision.number < S.revisionOf(ahead.text).number, 'the first page is behind');
    assert.deepEqual(await stored(page), ahead, 'its save did not replace the newer copy');
    await other.close();
  });

  // ---- Offline startup ----
  check('offline: the start, the copy and the way back from the copy need no network', { offline: true }, { copy: good }, async page => {
    assert.equal(await page.evaluate(() => navigator.onLine), false);
    assert.equal(await mines(page), 7); assert.match(await dialog(page), /^Spielstand wiederhergestellt/); await page.click('#dlg-ok');
    await saveNow(page); assert.equal(minesIn((await settle(page)).text), 7);
    await page.open(); assert.equal(await mines(page), 7); assert.match(loaded(page), /^its save /);
  });

  // ---- A backup store that answers late, or not at all ----
  // The store is the browser's own, but it opens only when the check lets it.
  // (No names on window that the page uses as ids of its elements: the browser lets those names stand for the elements.)
  const slow = () => {
    const real = window.realIndexedDB = window.indexedDB;
    let waiting = [];
    Object.defineProperty(window, 'indexedDB', { configurable: true, value: {
      deleteDatabase: (...a) => real.deleteDatabase(...a),
      open: (...a) => {
        const mine = {}, go = () => { const r = real.open(...a); for (const on of ['onupgradeneeded', 'onsuccess', 'onerror']) r[on] = e => mine[on] && mine[on](e); };
        if (waiting) waiting.push(go); else go();
        return mine;
      }
    } });
    window.letStoreAnswer = () => { const all = waiting || []; waiting = null; all.forEach(go => go()); };
  };
  const startedAt = page => page.evaluate(() => performance.getEntriesByName('game-started')[0].startTime);
  check('the copy comes late: the start waits two seconds, a new game does not replace the copy, then the copy is taken', { before: slow, raw: true }, { copy: good }, async page => {
    await page.waitForTimeout(1200);
    assert.equal(await page.evaluate(() => document.body.className), 'starting', 'the start waits for the copy');
    await started(page);
    const at = await startedAt(page); assert.ok(at >= 2000 && at < 3500, 'started after ' + Math.round(at) + ' ms');
    assert.equal(await mines(page), 1); assert.equal(await page.isVisible('#intro-offer'), true); assert.match(loaded(page), /^nothing: a new game \(backup copy: no answer yet\)$/);
    await page.click('#intro-yes'); assert.equal(await page.isVisible('#intro'), true);
    await saveNow(page); await saveNow(page); await page.waitForTimeout(400);
    assert.deepEqual(await stored(page), good, 'the copy is untouched by the game that began without it');
    await page.evaluate(() => window.letStoreAnswer());
    await page.waitForFunction(() => /^7 /.test(document.querySelector('#machine-mine .owned').textContent));
    assert.match(await dialog(page), /^Spielstand wiederhergestellt: Dein Spielstand war auf diesem Gerät nicht mehr zu finden\. /);
    assert.equal(await page.isHidden('#intro'), true, 'the introduction to the game that is gone is closed'); assert.equal(await page.isHidden('#intro-offer'), true);
    assert.equal(await key(page, SETTINGS), '{"calm":true,"intro":"done"}'); assert.equal(await key(page, ASIDE), null);
    assert.deepEqual((await primary(page)).revision, rev('a', 0, 21)); assert.equal(minesIn((await settle(page)).text), 7);
  });
  check('the copy comes late for a save from before 8.1: the save goes on, as the game of the copy', { before: slow, raw: true }, { keys: { [KEY]: plain(7), [SETTINGS]: DONE }, copy: good }, async page => {
    await started(page); assert.equal(await mines(page), 7); assert.match(loaded(page), /^its save \(backup copy: no answer yet\)$/);
    await saveNow(page); assert.equal((await primary(page)).revision, undefined, 'no revision before the copy is known');
    await page.evaluate(() => window.letStoreAnswer());
    await page.waitForFunction(k => /"revision"/.test(localStorage.getItem(k)), KEY);
    assert.equal(await dialog(page), ''); assert.deepEqual((await primary(page)).revision, rev('a', 0, 21)); assert.equal(minesIn((await settle(page)).text), 7);
  });
  check('the copy comes late and is the newer save: the game changes over to it without a word', { before: slow, raw: true }, { keys: { [KEY]: save(3, rev('a', 0, 10)), [SETTINGS]: DONE }, copy: good }, async page => {
    await started(page); assert.equal(await mines(page), 3);
    await page.evaluate(() => window.letStoreAnswer());
    await page.waitForFunction(() => /^7 /.test(document.querySelector('#machine-mine .owned').textContent));
    assert.equal(await dialog(page), ''); assert.deepEqual((await primary(page)).revision, rev('a', 0, 21));
  });
  check('the store never answers: the game runs with its save alone', { before: slow, raw: true }, { keys: { [KEY]: save(3, rev('a', 0, 10)), [SETTINGS]: DONE }, copy: good }, async page => {
    await started(page); assert.equal(await mines(page), 3);
    for (let i = 0; i < 3; i++) await saveNow(page);
    assert.deepEqual((await primary(page)).revision, rev('a', 0, 14)); assert.deepEqual(await stored(page), good);
  });
  check('the store fails twice and then works: the game looks again and goes on with the newer copy', { before: () => {
    const open = IDBFactory.prototype.open; let asked = 0;
    IDBFactory.prototype.open = function (...a) { if (asked++ >= 2) return open.apply(this, a); const r = {}; setTimeout(() => r.onerror && r.onerror({}), 0); return r; };
  } }, { keys: { [KEY]: save(3, rev('a', 0, 10)), [SETTINGS]: DONE }, copy: good }, async page => {
    assert.equal(await mines(page), 3); assert.match(loaded(page), /^its save \(backup copy: not available\)$/);
    assert.equal(await page.textContent('#backup'), 'Sicherungskopie ist hier nicht möglich');
    await page.waitForFunction(() => /^7 /.test(document.querySelector('#machine-mine .owned').textContent), null, { timeout: 20000 });
    assert.equal(await dialog(page), ''); assert.equal(minesIn((await settle(page)).text), 7);
    assert.match(await page.textContent('#backup'), /^Sicherungskopie um \d/);
  });
  // No database in this browser at all, in three ways.
  const none = { 'missing': () => Object.defineProperty(window, 'indexedDB', { configurable: true, value: undefined }),
    'forbidden': () => { IDBFactory.prototype.open = () => { throw new DOMException('made up', 'SecurityError'); }; },
    'failing': () => { IDBFactory.prototype.open = () => { const r = {}; setTimeout(() => r.onerror && r.onerror({}), 0); return r; }; } };
  for (const [what, before] of Object.entries(none)) {
    check(`no backup store (${what}): everything else as before 8.1`, { before }, { keys: { [KEY]: plain(4, { money: 1e9 }), [SETTINGS]: DONE } }, async page => {
      assert.equal(await mines(page), 4); assert.match(loaded(page), /^its save \(backup copy: not available\)$/);
      assert.equal(await page.textContent('#backup'), 'Sicherungskopie ist hier nicht möglich');
      await page.click('#buy-mine'); await saveNow(page); assert.equal((await primary(page)).machines.mine.count, 5);
      await page.click('#menu-open'); await page.click('#reset'); await page.click('#dlg-ok'); assert.equal(await mines(page), 1);
      await page.open(); assert.equal(await mines(page), 1, 'a reset holds without a copy as well');
    });
  }

  // The game itself goes wrong: from now on every save it writes has a damaged value. (The rules never do this; the
  // check reaches into the page to make it happen.)
  check('a damaged running game: it never replaces the good copy, and the next start goes on with the copy', {}, { keys: { [KEY]: save(3, rev('a', 0, 5), { money: 1e9 }), [SETTINGS]: DONE } }, async page => {
    await page.click('#buy-mine'); const whole = await settle(page); assert.equal(minesIn(whole.text), 4);
    await page.evaluate(() => { const write = window.GameCore.serialize; window.GameCore.serialize = state => JSON.stringify({ ...JSON.parse(write(state)), money: -1 }); });
    await page.click('#buy-mine'); await saveNow(page); await page.waitForTimeout(300);
    const hurt = await key(page, KEY); assert.equal(G.isDamaged(hurt), true, 'the save itself is the damaged one'); assert.equal(minesIn(hurt), 5);
    assert.deepEqual(await stored(page), whole, 'the copy is still the last complete save');
    await page.open();
    assert.equal(await mines(page), 4); assert.match(await dialog(page), /^Spielstand wiederhergestellt: Dein Spielstand war beschädigt\. /);
    assert.equal(G.isDamaged(await key(page, ASIDE)), true, 'the damaged save is kept as a text');
  });

  // ---- The copy holds what the phone holds ----
  check('the copy follows the settings', {}, { keys: { [KEY]: save(3, rev('a', 0, 5)), [SETTINGS]: DONE } }, async page => {
    assert.equal((await settle(page)).settings, DONE);
    await page.click('#menu-open'); await page.check('#calm'); await page.click('#menu-close'); await saveNow(page);
    assert.equal((await settle(page)).settings, '{"calm":true,"intro":"done"}');
  });

  await Promise.all(jobs);
  await browser.close();
  if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
  console.log(`backup check passed (${jobs.length} checks)`);
})().catch(e => { console.error(e); process.exit(1); });
