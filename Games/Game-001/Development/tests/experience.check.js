// Browser check of the v0.8 screen: node tests/experience.check.js   (sections, picture, messages, introduction, settings, small phones)
// FONT=Roboto node tests/experience.check.js   uses the font of Android phones, if this computer has it (the layout depends on it).
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');
const { VERSION } = require('../web/game-core.js');
const url = 'file://' + path.resolve(process.env.WEB || path.join(__dirname, '../web'), 'index.html');   // WEB: see tests/packed.sh
const ALL = ['R00', 'R01', 'R02', 'R03', 'R04', 'R05', 'R06', 'R07', 'R08', 'R09'];
const save = (counts, more) => ({ version: 5, money: 0, ore: 0, steel: 0, totalEarned: 0, research: [],
  machines: { mine: { count: counts[0], level: 0 }, smelter: { count: counts[1], level: 0 }, depot: { count: counts[2], level: 0 } },
  contracts: { active: null, reserve: 0, held: 0, points: 0, completed: 0 }, company: { stage: 0, seen: 0, achievements: [], steelMade: 0 }, lastSeen: Date.now(), ...more });

(async () => {
  const browser = await chromium.launch(), errors = [], jobs = [];
  // The game touches its storage only after an answer from the browser (whenStorageIsReady in web/ui.js), so it starts a
  // moment after the page has loaded. Every load here waits for that.
  const started = page => page.waitForSelector('body:not(.starting)');
  // Every check has a phone of its own, so all run at the same time.
  // start: the save the phone begins with. before: runs in the page before the game. raw: the check waits for the start itself.
  // faulty: the check makes the game fail on purpose and looks at page.faults itself.
  const check = (name, options, start, run) => jobs.push((async () => {
    const { before, raw, faulty, ...rest } = options;
    const context = await browser.newContext({ viewport: { width: 360, height: 640 }, ...rest });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    page.faults = []; page.on('pageerror', e => { if (faulty) page.faults.push(String(e)); else errors.push(name + ': ' + e); });
    page.on('request', r => { if (!r.url().startsWith('file:')) errors.push(name + ': wants the internet: ' + r.url()); });
    page.said = []; page.on('console', m => page.said.push(m.text()));   // the game logs one line at every start
    // The save is written from a page without the game (the style sheet), and just as carefully as the game reads it.
    if (start) { await page.goto(url.replace('index.html', 'style.css')); await page.evaluate(async t => { await navigator.locks.query(); localStorage.setItem('endless-factory-save-5', t); }, JSON.stringify(start)); }
    if (before) await page.addInitScript(before);
    if (!raw) for (const way of ['goto', 'reload']) { const go = page[way].bind(page); page[way] = async (...a) => { const r = await go(...a); await started(page); return r; }; }
    await page.goto(url);
    if (process.env.FONT) await page.addStyleTag({ content: ':root { --font: "' + process.env.FONT + '", sans-serif; }' });
    try { await run(page, context); } catch (e) { errors.push(name + ': ' + e.message); }
    await context.close();
  })());
  const text = (page, id) => page.textContent(id);
  const force = { force: true };
  const saved = page => page.evaluate(() => JSON.parse(localStorage.getItem('endless-factory-save-5')));

  check('sections', {}, save([4, 2, 2]), async page => {
    for (const [id, title] of [['research', 'Forschung'], ['contracts', 'Produktionsaufträge'], ['company', 'Unternehmen'], ['factory', null]]) {
      await page.click('#tab-' + id);
      assert.deepEqual(await page.$$eval('.view', v => v.filter(x => x.offsetParent).map(x => x.id)), ['view-' + id], 'exactly one section');
      assert.equal(await page.getAttribute('#tab-' + id, 'aria-current'), 'page');
      if (title) assert.equal(await text(page, '#view-' + id + ' h2'), title);
      for (const top of ['#money', '#income', '#ore', '#steel']) assert.equal(await page.isVisible(top), true, top + ' stays on top');
    }
    await page.evaluate(() => { document.getElementById('scroll').scrollTop = 200; });
    await page.click('#tab-research'); await page.click('#tab-factory');
    assert.equal(await page.evaluate(() => document.getElementById('scroll').scrollTop), 200, 'the place is remembered');
  });

  check('locked', {}, save([4, 2, 2], { money: 1500 }), async page => {
    assert.equal(await page.getAttribute('#tab-contracts', 'aria-label'), 'Aufträge, gesperrt');
    assert.equal(await page.getAttribute('#tab-research', 'aria-label'), 'Forschung, Forschung verfügbar');
    await page.click('#tab-contracts');
    assert.match(await text(page, '#contracts-locked'), /Öffnet sich nach: Forschungslabor/);
    assert.equal(await page.isVisible('#contracts-open'), false);
    await page.click('#to-research');
    await page.click('#research-R01', force);
    assert.equal(await text(page, '#toast'), 'Erforsche zuerst: Forschungslabor');
    assert.deepEqual((await saved(page)).research, []);
    await page.click('#research-R00');
    assert.equal(await text(page, '#toast'), 'Forschungslabor ist erforscht.');
    assert.equal(await page.getAttribute('#tab-contracts', 'aria-label'), 'Aufträge');
  });

  check('purchase messages', {}, save([1, 1, 1], { money: 320 }), async page => {
    await page.click('#tap'); assert.match(await page.getAttribute('#ore-stock', 'class'), /fresh/, 'mining by hand shows where the ore went');
    await page.click('#buy-mine');
    assert.equal(await text(page, '#toast'), 'Bergwerk gekauft. Du hast jetzt 2.');
    assert.match(await page.getAttribute('#toast', 'class'), /show good/);
    assert.match(await page.getAttribute('#machine-mine', 'class'), /fresh/);
    await page.click('#up-mine');
    assert.equal(await text(page, '#toast'), 'Bergwerk arbeitet jetzt doppelt so schnell.');
    const before = (await saved(page)).machines;
    await page.click('#up-smelter', force);
    assert.match(await text(page, '#toast'), /^Dir fehlen noch [\d.]+ Geld\. Das dauert etwa \d+ (Sek|Min)\.$/);
    assert.deepEqual((await saved(page)).machines, before, 'nothing was bought');
    assert.equal(await page.isVisible('#overlay'), false, 'no window in the way');
    await page.waitForTimeout(4200);
    assert.doesNotMatch(await page.getAttribute('#toast', 'class'), /show/, 'it goes away by itself');
    assert.doesNotMatch(await page.getAttribute('#machine-mine', 'class'), /fresh/);
  });

  check('contract messages', {}, save([2, 1, 1], { research: ['R00'], steel: 500 }), async page => {
    await page.click('#tab-contracts'); await page.click('#accept-small');
    assert.match(await text(page, '#toast'), /angenommen/);
    const top = async () => Number((await text(page, '#steel')).replace(/\./g, ''));
    const before = await top();
    await page.click('#deliver');
    assert.match(await text(page, '#toast'), /Alles geliefert/);
    assert.ok(await top() >= before - 1, 'delivered steel still counts on top');
    assert.equal(await page.getAttribute('#tab-contracts', 'aria-label'), 'Aufträge, Auftrag fertig');
    await page.click('#complete');
    assert.equal(await text(page, '#toast'), 'Auftrag abgeschlossen: +504 Geld');
    assert.ok(await top() <= before - 119, 'now it is gone');
  });

  // The picture says the same as the rules.
  const shows = async page => page.evaluate(() => ({ slow: [...document.querySelectorAll('.is-slow')].map(e => e.id), line: document.getElementById('bottleneck').textContent,
    stations: [...document.querySelectorAll('.station')].map(e => e.textContent), stopped: ['ore', 'steel'].filter(g => document.getElementById('belt-' + g).classList.contains('stopped')),
    scene: document.getElementById('scene').className, held: document.getElementById('scene-held').hidden ? '' : document.getElementById('scene-held').textContent }));
  check('picture: mine is slow', {}, save([3, 5, 5]), async page => {
    const p = await shows(page);
    assert.deepEqual(p.slow, ['station-mine']); assert.equal(p.line, '⚠ Engpass: Bergwerk');
    assert.deepEqual(p.stations, ['Bergwerk⚠ × 33 Erz/s', 'Schmelzofen× 51,5 Stahl/s', 'Verkaufslager× 56 Geld/s']);
    assert.deepEqual(p.stopped, []); assert.match(p.scene, /moving.*melting.*selling/);
    assert.equal(await text(page, '#income'), '6');
  });
  check('picture: balanced', {}, save([4, 2, 2]), async page => { const p = await shows(page); assert.deepEqual(p.slow, []); assert.match(p.line, /Kein Engpass/); });
  check('picture: two slow', {}, save([9, 2, 2]), async page => { assert.equal((await shows(page)).line, '⚠ Engpass: Schmelzofen und Verkaufslager'); });
  check('picture: reserved steel', {}, save([4, 2, 2], { research: ['R00'], contracts: { active: { good: 'steel', size: 'small', need: 1000, reward: 9, delivered: 0 }, reserve: 1, held: 30, points: 0, completed: 0 } }), async page => {
    const p = await shows(page);
    assert.match(p.held, /^Reserviert: \d+ Stahl$/); assert.deepEqual(p.stopped, ['steel'], 'no steel on the way to the depot'); assert.doesNotMatch(p.scene, /selling/);
    assert.match(await text(page, '#held'), /^Davon für deinen Auftrag: \d+ Stahl$/); assert.match(await text(page, '#steel-trend'), /▲ 2\/s/);
  });
  check('picture changes nothing', {}, save([3, 5, 5], { lastSeen: Date.now() }), async page => {
    const rules = await page.evaluate(() => { const t = localStorage.getItem('endless-factory-save-5'), s = GameCore.deserialize(t, 0), before = GameCore.serialize(s);
      GameCore.bottleneck(s); GameCore.owned(s, 'ore'); GameCore.flows(s); return before === GameCore.serialize(s); });
    assert.equal(rules, true);
  });
  // The save. A page that touches its storage in its first moments can be given an empty one by the browser, so the game
  // waits for an answer from the browser first. These checks prove the waiting; tests/storage.check.js counts blind starts.
  const mine = async page => (await shows(page)).stations[0];
  const there = 'Bergwerk⚠ × 33 Erz/s';
  // A start that fails half way must not leave an empty page: up to 0.7 the page was never hidden. And the app must not
  // hear that this version works, so that it goes back to its built-in one.
  check('start: a fault does not leave an empty page', { faulty: true, before: () => {
    window.AndroidApp = { started() { window.told = true; }, checkForUpdate() {} };
    window.setInterval = () => { throw new Error('made up for this check'); };
  } }, save([3, 5, 5]), async page => {
    assert.equal(await page.evaluate(() => document.body.classList.contains('starting')), false, 'the page is shown');
    assert.equal(await page.isVisible('#brand'), true);
    assert.equal(await page.evaluate(() => window.told), undefined, 'the app is not told');
    assert.deepEqual(page.faults.map(f => /made up for this check/.test(f)), [true], 'only the fault of this check: ' + page.faults);
    assert.equal(page.said.filter(t => /started after/.test(t)).length, 0, 'no start is logged');
  });
  check('save: seen at every start', {}, save([3, 5, 5]), async page => {
    for (let i = 1; i <= 12; i++) { assert.equal(await mine(page), there, 'start ' + i); await page.reload(); }
    answered(page, '(lock list|database)');
  });
  // Counts how often the page asks for its storage, and lets the check decide what the browser answers.
  const watch = () => { const real = Object.getOwnPropertyDescriptor(window, 'localStorage'); window.touched = 0;
    Object.defineProperty(window, 'localStorage', { configurable: true, get() { window.touched++; return real.get.call(window); } });
    window.addEventListener('load', () => { window.loadedAt = performance.now(); }); };
  const startedAt = page => page.evaluate(() => performance.getEntriesByName('game-started')[0].startTime);
  // What the two questions of the game get as an answer: 'real', 'never', 'no' (refused), 'missing', or 'later' (when the check calls window.answer).
  const browser2 = (locks, database) => `(${watch})(); (${(locks, database) => {
    const set = (where, name, value) => Object.defineProperty(where, name, { configurable: true, value });
    const later = new Promise(done => { window.answer = done; }), never = new Promise(() => {});
    if (locks === 'missing') set(navigator, 'locks', undefined);
    else if (locks !== 'real') set(navigator, 'locks', { query: () => locks === 'no' ? Promise.reject(new Error('no')) : locks === 'later' ? later : never });
    const real = IDBFactory.prototype.deleteDatabase; window.asked = [];
    if (database === 'missing') set(window, 'indexedDB', undefined);
    else IDBFactory.prototype.deleteDatabase = function (name) {
      window.asked.push([name, window.touched]);
      if (database === 'real') return real.call(this, name);
      const request = {}; if (database === 'no') setTimeout(() => request.onerror(), 0); return request;
    };
  }})(${JSON.stringify(locks)}, ${JSON.stringify(database)});`;
  const waiting = async (page, why) => assert.deepEqual(await page.evaluate(() => [document.body.className, window.touched]), ['starting', 0], why);
  // The line the game writes into the log at its start says what it waited for.
  const answered = (page, answer) => { const line = page.said.filter(t => /^Endless Factory \S+ started after /.test(t)).pop() || ''; assert.match(line, new RegExp('^Endless Factory ' + VERSION.replace('.', '\\.') + ' started after \\d+ ms \\(the browser answered: ' + answer + '\\)$'), 'the log says: ' + line); };
  check('save: not touched before the browser has answered', { raw: true, before: browser2('later', 'never') }, save([3, 5, 5]), async page => {
    await page.waitForTimeout(600);
    await waiting(page, 'the game waits and has not asked for its storage');
    assert.equal(await page.isVisible('#brand'), false, 'and shows nothing that is not ready');
    await page.evaluate(() => window.answer({})); await started(page);
    assert.ok(await page.evaluate(() => window.touched) > 0); assert.equal(await mine(page), there); answered(page, 'lock list');
  });
  check('save: one answer is enough (the database)', { before: browser2('no', 'real') }, save([3, 5, 5]), async page => {
    assert.deepEqual(await page.evaluate(() => window.asked), [['endless-factory-ready', 0]], 'asked once, before touching the storage'); assert.equal(await mine(page), there);
    assert.deepEqual(await page.evaluate(() => indexedDB.databases().then(d => d.map(x => x.name))), ['endless-factory-backup'], 'the question leaves nothing behind: only the database of the backup copy is there'); answered(page, 'database');
  });
  check('save: one answer is enough (the other question)', { before: browser2('real', 'never') }, save([3, 5, 5]), async page => { assert.equal(await mine(page), there); assert.ok(await startedAt(page) < 3000, 'without waiting for the limit'); answered(page, 'lock list'); });
  for (const [locks, database] of [['missing', 'missing'], ['no', 'no'], ['missing', 'no'], ['no', 'missing']]) check(`save: nobody to ask (${locks}, ${database})`, { before: browser2(locks, database) }, save([3, 5, 5]), async page => {
    const [at, loaded] = [await startedAt(page), await page.evaluate(() => window.loadedAt)];
    assert.ok(at - loaded >= 100 && at < 3000, 'starts a little after the page has loaded: ' + Math.round(at - loaded)); assert.equal(await mine(page), there); answered(page, 'nobody to ask');
  });
  check('save: a browser that never answers', { raw: true, before: browser2('never', 'never') }, save([3, 5, 5]), async page => {
    await page.waitForTimeout(1500); await waiting(page, 'still waiting after one and a half seconds');
    await started(page);
    assert.ok(await startedAt(page) >= 3000, 'the game waits three seconds'); assert.equal(await mine(page), there, 'and then starts'); answered(page, 'no answer');
  });

  ['Kleinbetrieb', 'Fabrik', 'Industrieunternehmen', 'Industrieimperium'].forEach((name, stage) => check('stage ' + name, {}, save([4, 2, 2], { company: { stage, seen: stage, achievements: [], steelMade: 0 } }), async page => {
    assert.equal(await page.getAttribute('#scene', 'data-stage'), String(stage)); assert.equal(await text(page, '#scene-stage'), name);
    const own = await page.evaluate(n => [0, 1, 2, 3].filter(i => Art.factory(i).length === Art.factory(n).length), stage);
    assert.deepEqual(own, [stage], 'every stage has its own picture');
    assert.deepEqual((await shows(page)).stations.map(t => t.match(/× (\d)/)[1]), ['4', '2', '2'], 'the machines stay what they are');
    await page.click('#tab-company'); assert.equal(await page.locator('#company-stages li.done').count(), stage + 1);
  }));

  check('introduction', {}, null, async page => {
    assert.equal(await page.isVisible('#intro-offer'), true); assert.equal(await page.isVisible('#intro'), false, 'only an offer');
    assert.equal(await text(page, '#intro-offer-text'), 'Neu hier? In 6 kurzen Schritten siehst du, wie deine Fabrik läuft.');
    await page.reload(); assert.equal(await page.isVisible('#intro-offer'), true, 'still offered until answered');
    await page.click('#intro-yes');
    const said = [];
    for (let i = 1; i <= 6; i++) {
      assert.equal(await text(page, '#intro-count'), 'Schritt ' + i + ' von 6');
      said.push(await text(page, '#intro-text'));
      const seen = await page.evaluate(() => { const t = document.querySelector('.pointed').getBoundingClientRect(), s = document.getElementById('scroll').getBoundingClientRect(); return t.top >= s.top - 1 && t.top < s.bottom - 20; });
      assert.equal(seen, true, 'step ' + i + ' shows what it talks about');
      if (i === 6) assert.equal(await text(page, '#intro-next'), 'Fertig');
      await page.click('#intro-next');
    }
    assert.equal(await page.isVisible('#intro'), false); assert.equal(await page.locator('.pointed').count(), 0); assert.equal(await page.isVisible('#view-factory'), true);
    assert.match(said[0], /bis zu 2 Stunden weiter/); assert.match(said[1], /aus 2 Erz 1 Stahl/); assert.match(said[2], /1 Stahl bringt 4 Geld/);
    assert.match(said[5], /^Spare 1\.500 Geld für das Forschungslabor/);
    const s = await saved(page) || { machines: { mine: { count: 1 } }, research: [] };
    assert.equal(s.machines.mine.count, 1, 'nothing bought, nothing given');
    await page.reload(); assert.equal(await page.isVisible('#intro-offer'), false, 'not offered again');
    await page.click('#menu-open'); await page.click('#intro-again'); assert.equal(await text(page, '#intro-count'), 'Schritt 1 von 6');
    await page.click('#intro-skip'); assert.equal(await page.isVisible('#intro'), false);
    await page.click('#menu-open'); await page.click('#intro-again'); await page.click('#tab-company');
    assert.equal(await page.isVisible('#intro'), false, 'going elsewhere ends it'); assert.equal(await page.isVisible('#view-company'), true);
  });
  const lastStep = async page => { await page.click('#menu-open'); await page.click('#intro-again'); for (let i = 0; i < 5; i++) await page.click('#intro-next');
    return page.evaluate(() => ({ text: document.getElementById('intro-text').textContent, at: document.querySelector('.pointed').id, seen: document.querySelector('.pointed').getBoundingClientRect().top < document.getElementById('scroll').getBoundingClientRect().bottom - 20 })); };
  check('introduction: with research', {}, save([2, 1, 1], { research: ['R00', 'R03'] }), async page => {
    assert.deepEqual(await lastStep(page), { text: 'Das Forschungslabor hast du schon. Weitere Forschungen öffnen sich, sobald ihre Voraussetzung erforscht ist.', at: 'tech-R01', seen: true });
    await page.click('#intro-skip'); await page.click('#menu-open'); await page.click('#intro-again'); await page.click('#intro-next'); await page.click('#intro-next');
    assert.match(await text(page, '#intro-text'), /1 Stahl bringt 5 Geld/, 'the price with the research the player has');
  });
  check('introduction: all researched', {}, save([2, 1, 1], { research: ALL }), async page => {
    assert.deepEqual(await lastStep(page), { text: 'Du hast schon alles erforscht.', at: 'research-title', seen: true });
    await page.click('#intro-next'); assert.equal(await page.isVisible('#view-factory'), true);
  });
  check('introduction: no thanks', {}, null, async page => { await page.click('#intro-no'); await page.reload(); assert.equal(await page.isVisible('#intro-offer'), false); });
  // Players with a game from before 0.8 are not asked to learn the game again: they are told once what has moved.
  check('existing players: told once', {}, save([2, 1, 1]), async page => {
    assert.equal(await page.isVisible('#intro'), false, 'nothing starts by itself');
    assert.equal(await text(page, '#intro-offer-text'), 'Neue Ansicht: Unten wechselst du zwischen Fabrik, Forschung, Aufträgen und Unternehmen. Das Menü ist jetzt oben rechts. Soll ich dir alles in 6 kurzen Schritten zeigen?');
    await page.click('#buy-mine', force); await page.click('#tab-research'); await page.click('#tab-factory');
    assert.equal(await page.isVisible('#intro-offer'), true, 'it blocks nothing and waits for an answer');
    await page.reload(); assert.equal(await page.isVisible('#intro-offer'), true);
    await page.click('#intro-no'); assert.equal(await page.isVisible('#intro-offer'), false);
    await page.reload(); assert.equal(await page.isVisible('#intro-offer'), false, 'only once');
  });
  check('existing players: in the app', { before: () => { window.AndroidApp = { started() {}, checkForUpdate() {} }; } }, save([2, 1, 1]), async page => {
    assert.match(await text(page, '#intro-offer-text'), /Die Suche nach Updates ist jetzt im Menü oben rechts\./);
    await page.click('#intro-yes'); assert.equal(await text(page, '#intro-count'), 'Schritt 1 von 6'); assert.equal(await page.isVisible('#intro-offer'), false);
  });
  check('existing players: later versions', {}, save([2, 1, 1]), async page => {
    await page.evaluate(() => localStorage.setItem('endless-factory-settings', '{"calm":null,"intro":"done"}')); await page.reload();
    assert.equal(await page.isVisible('#intro-offer'), false);
  });

  const moving = page => page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length);
  // The page learns a moment later whether its picture can be seen, so these wait for the result.
  const moves = (page, why) => page.waitForFunction(() => document.getAnimations().filter(a => a.playState === 'running').length >= 5, null, { timeout: 3000 }).catch(() => { throw new Error('does not move: ' + why); });
  const still = (page, why) => page.waitForFunction(() => document.getAnimations().filter(a => a.playState === 'running').length === 0, null, { timeout: 3000 }).catch(() => { throw new Error('still moves: ' + why); });
  check('movement', {}, save([4, 2, 2]), async page => {
    await moves(page, 'at the start');
    await page.click('#tab-research'); assert.equal(await moving(page), 0, 'nothing moves in another section'); await page.click('#tab-factory');
    await moves(page, 'back in the factory');
    await page.evaluate(() => { document.getElementById('scroll').scrollTop = 400; });
    await still(page, 'the picture is scrolled out of sight');
    assert.ok(await page.evaluate(() => document.getElementById('scene').getBoundingClientRect().bottom <= document.getElementById('scroll').getBoundingClientRect().top), 'the picture really is out of sight');
    await page.evaluate(() => { document.getElementById('scroll').scrollTop = 0; });
    await moves(page, 'the picture is back');
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    assert.equal(await moving(page), 0, 'nothing moves in the background');
    await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
    await moves(page, 'in front again');
    await page.click('#menu-open'); await page.check('#calm'); await page.click('#menu-close');
    assert.equal(await moving(page), 0);
    await page.reload(); assert.equal(await moving(page), 0, 'the setting stays');
    await page.click('#menu-open'); assert.equal(await page.isChecked('#calm'), true);
    await page.click('#reset'); await page.click('#dlg-ok'); await page.reload(); assert.equal(await moving(page), 0, 'a new game keeps the settings');
  });
  check('movement like the phone', { reducedMotion: 'reduce' }, save([4, 2, 2]), async page => {
    assert.equal(await moving(page), 0); await page.click('#menu-open'); assert.equal(await page.isChecked('#calm'), true);
    await page.uncheck('#calm'); await page.click('#menu-close'); await moves(page, 'the player decides');
  });
  check('damaged settings', {}, save([4, 2, 2]), async page => { await page.evaluate(() => localStorage.setItem('endless-factory-settings', '{broken')); await page.reload(); assert.equal(await page.isVisible('#view-factory'), true); });

  // The app of version 0.4 (still on phones that only updated the game inside it) lets the page run under the phone's bars.
  // The page then keeps 48 px at the top and 52 px at the bottom free by itself, for everything it shows.
  const app = () => { window.AndroidApp = { started() {}, checkForUpdate() { window.asked = (window.asked || 0) + 1; } }; };
  const between = async (page, selector, h) => { const b = await page.locator(selector).boundingBox(); assert.ok(b && b.y >= 48 && b.y + b.height <= h - 52, selector + ' lies under a bar: ' + JSON.stringify(b)); };
  for (const [w, h] of [[320, 568], [360, 640], [412, 915]]) check(`app of version 0.4, ${w}x${h}`, { viewport: { width: w, height: h }, before: app }, save([4, 2, 2], { money: 5, company: { stage: 1, seen: 0, achievements: [], steelMade: 0 } }), async page => {
    assert.equal(await page.evaluate(() => document.body.classList.contains('under-bars')), true);
    for (const id of ['factory', 'research', 'contracts', 'company']) {
      await page.click('#tab-' + id);
      for (const part of ['#brand', '#menu-open .pill', '#notice', '#scroll', '#tabs']) await between(page, part, h);
    }
    await page.click('#tab-factory'); await page.click('#buy-mine', force); await between(page, '#toast', h);
    await page.click('#menu-open'); await between(page, '#menu .dialog', h);
    assert.equal(await page.isVisible('#update'), true, 'the update button is offered');
    await page.click('#update'); assert.equal(await page.evaluate(() => window.asked), 1, 'and reaches the app');
    await page.click('#menu-open'); await page.click('#intro-again'); await between(page, '#intro', h);
    await page.click('#intro-skip'); await page.click('#menu-open'); await page.click('#reset'); await between(page, '#overlay .dialog', h);
    assert.ok(await page.evaluate(() => document.getElementById('scroll').getBoundingClientRect().height) >= h * 0.3, 'room for the section');
  });
  check('newer apps keep the page clear themselves', { viewport: { width: 360, height: 568 }, screen: { width: 360, height: 640 }, before: app }, save([4, 2, 2]), async page => {
    assert.equal(await page.evaluate(() => document.body.classList.contains('under-bars')), false);
    assert.ok((await page.locator('#brand').boundingBox()).y < 20, 'no room is given away');
  });
  check('a browser has no bars over the page', {}, save([4, 2, 2]), async page => { assert.equal(await page.evaluate(() => document.body.classList.contains('under-bars')), false); });

  // Small and large phones, small and huge numbers: nothing sticks out, every control is large enough, texts are readable.
  const huge = save([400, 380, 360], { money: 9.99e14, ore: 8.88e14, steel: 7.77e14, totalEarned: 1e17, research: ALL, contracts: { active: { good: 'steel', size: 'large', need: 9.9e14, reward: 9.9e14, delivered: 1e14 }, reserve: 0.5, held: 1e14, points: 500, completed: 99 },
    company: { stage: 3, seen: 2, achievements: [], steelMade: 1e14 } });
  Object.values(huge.machines).forEach(m => { m.level = 28; });
  for (const [w, h] of [[320, 480], [320, 568], [360, 640], [412, 915], [600, 960]]) for (const [kind, s] of [['new', null], ['huge', huge]]) check(`${w}x${h} ${kind}`, { viewport: { width: w, height: h } }, s, async page => {
    for (const id of ['factory', 'research', 'contracts', 'company']) {
      await page.click('#tab-' + id);
      const bad = await page.evaluate(() => {
        const out = [], shown = e => e.offsetParent !== null, r = e => e.getBoundingClientRect();
        if (document.documentElement.scrollWidth > innerWidth || document.getElementById('scroll').scrollWidth > innerWidth) out.push('sticks out sideways');
        document.querySelectorAll('button, summary').forEach(e => { if (shown(e) && r(e).height < 48) out.push('small control: ' + (e.id || e.textContent)); });
        document.querySelectorAll('.app p, .app span, .app button, .app h3, .app dd').forEach(e => { if (!shown(e) || e.closest('.scene, .toast')) return; const box = r(e.closest('.stock, .station, .tech, .machine, .top, .tabs button') || document.body); if (r(e).right > box.right + 1 || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') out.push('cut off: ' + e.textContent.slice(0, 40)); });
        const lum = c => { const v = c.match(/[\d.]+/g).slice(0, 3).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
        document.querySelectorAll('.app *').forEach(e => { if (!shown(e) || e.closest('.toast') || ![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return;
          let b = e, bg = 'rgba(0, 0, 0, 0)'; while (b && /, 0\)$|transparent/.test(bg)) { bg = getComputedStyle(b).backgroundColor; b = b.parentElement; }
          const [x, y] = [lum(getComputedStyle(e).color), lum(bg)].sort((p, q) => q - p), ratio = (x + .05) / (y + .05); if (ratio < 4.5) out.push('contrast ' + ratio.toFixed(1) + ': ' + e.textContent.slice(0, 30));
          if (parseFloat(getComputedStyle(e).fontSize) < 12) out.push('tiny text: ' + e.textContent.slice(0, 30)); });
        const s = r(document.getElementById('scroll')); if (s.height < innerHeight * 0.35) out.push('little room: ' + Math.round(s.height));
        return [...new Set(out)];
      });
      assert.deepEqual(bad, [], id);
    }
  });

  await Promise.all(jobs);
  await browser.close();
  if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
  console.log('experience check passed: ' + jobs.length + ' phones');
})().catch(e => { console.error(e); process.exit(1); });
