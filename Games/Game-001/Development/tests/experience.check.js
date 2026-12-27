// Browser check of the v0.8 screen: node tests/experience.check.js   (sections, picture, messages, introduction, settings, small phones)
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');
const url = 'file://' + path.resolve(__dirname, '../web/index.html');
const ALL = ['R00', 'R01', 'R02', 'R03', 'R04', 'R05', 'R06', 'R07', 'R08', 'R09'];
const save = (counts, more) => ({ version: 5, money: 0, ore: 0, steel: 0, totalEarned: 0, research: [],
  machines: { mine: { count: counts[0], level: 0 }, smelter: { count: counts[1], level: 0 }, depot: { count: counts[2], level: 0 } },
  contracts: { active: null, reserve: 0, held: 0, points: 0, completed: 0 }, company: { stage: 0, seen: 0, achievements: [], steelMade: 0 }, lastSeen: Date.now(), ...more });

(async () => {
  const browser = await chromium.launch(), errors = [], jobs = [];
  // Every check has a phone of its own, so all run at the same time.
  const check = (name, options, start, run) => jobs.push((async () => {
    const context = await browser.newContext({ viewport: { width: 360, height: 640 }, ...options });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    page.on('pageerror', e => errors.push(name + ': ' + e));
    page.on('request', r => { if (!r.url().startsWith('file:')) errors.push(name + ': wants the internet: ' + r.url()); });
    if (start) { await page.goto(url.replace('index.html', 'style.css')); await page.evaluate(t => localStorage.setItem('endless-factory-save-5', t), JSON.stringify(start)); }
    await page.goto(url);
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
  ['Kleinbetrieb', 'Fabrik', 'Industrieunternehmen', 'Industrieimperium'].forEach((name, stage) => check('stage ' + name, {}, save([4, 2, 2], { company: { stage, seen: stage, achievements: [], steelMade: 0 } }), async page => {
    assert.equal(await page.getAttribute('#scene', 'data-stage'), String(stage)); assert.equal(await text(page, '#scene-stage'), name);
    const own = await page.evaluate(n => [0, 1, 2, 3].filter(i => Art.factory(i).length === Art.factory(n).length), stage);
    assert.deepEqual(own, [stage], 'every stage has its own picture');
    assert.deepEqual((await shows(page)).stations.map(t => t.match(/× (\d)/)[1]), ['4', '2', '2'], 'the machines stay what they are');
    await page.click('#tab-company'); assert.equal(await page.locator('#company-stages li.done').count(), stage + 1);
  }));

  check('introduction', {}, null, async page => {
    assert.equal(await page.isVisible('#intro-offer'), true); assert.equal(await page.isVisible('#intro'), false, 'only an offer');
    await page.reload(); assert.equal(await page.isVisible('#intro-offer'), true, 'still offered until answered');
    await page.click('#intro-yes');
    for (let i = 1; i <= 6; i++) {
      assert.equal(await text(page, '#intro-count'), 'Schritt ' + i + ' von 6');
      const seen = await page.evaluate(() => { const t = document.querySelector('.pointed').getBoundingClientRect(), s = document.getElementById('scroll').getBoundingClientRect(); return t.top >= s.top - 1 && t.top < s.bottom - 20; });
      assert.equal(seen, true, 'step ' + i + ' shows what it talks about');
      if (i === 6) assert.equal(await text(page, '#intro-next'), 'Fertig');
      await page.click('#intro-next');
    }
    assert.equal(await page.isVisible('#intro'), false); assert.equal(await page.locator('.pointed').count(), 0); assert.equal(await page.isVisible('#view-factory'), true);
    const s = await saved(page) || { machines: { mine: { count: 1 } }, research: [] };
    assert.equal(s.machines.mine.count, 1, 'nothing bought, nothing given');
    await page.reload(); assert.equal(await page.isVisible('#intro-offer'), false, 'not offered again');
    await page.click('#menu-open'); await page.click('#intro-again'); assert.equal(await text(page, '#intro-count'), 'Schritt 1 von 6');
    await page.click('#intro-skip'); assert.equal(await page.isVisible('#intro'), false);
    await page.click('#menu-open'); await page.click('#intro-again'); await page.click('#tab-company');
    assert.equal(await page.isVisible('#intro'), false, 'going elsewhere ends it'); assert.equal(await page.isVisible('#view-company'), true);
  });
  check('introduction: no thanks', {}, null, async page => { await page.click('#intro-no'); await page.reload(); assert.equal(await page.isVisible('#intro-offer'), false); });
  check('introduction: existing players', {}, save([2, 1, 1]), async page => { assert.equal(await page.isVisible('#intro-offer'), false); await page.reload(); assert.equal(await page.isVisible('#intro-offer'), false); });

  const moving = page => page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length);
  check('movement', {}, save([4, 2, 2]), async page => {
    assert.ok(await moving(page) >= 5);
    await page.click('#tab-research'); assert.equal(await moving(page), 0, 'nothing moves out of sight'); await page.click('#tab-factory');
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    assert.equal(await moving(page), 0, 'nothing moves in the background');
    await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
    assert.ok(await moving(page) >= 5);
    await page.click('#menu-open'); await page.check('#calm'); await page.click('#menu-close');
    assert.equal(await moving(page), 0);
    await page.reload(); assert.equal(await moving(page), 0, 'the setting stays');
    await page.click('#menu-open'); assert.equal(await page.isChecked('#calm'), true);
    await page.click('#reset'); await page.click('#dlg-ok'); await page.reload(); assert.equal(await moving(page), 0, 'a new game keeps the settings');
  });
  check('movement like the phone', { reducedMotion: 'reduce' }, save([4, 2, 2]), async page => {
    assert.equal(await moving(page), 0); await page.click('#menu-open'); assert.equal(await page.isChecked('#calm'), true);
    await page.uncheck('#calm'); await page.click('#menu-close'); assert.ok(await moving(page) >= 5, 'the player decides');
  });
  check('damaged settings', {}, save([4, 2, 2]), async page => { await page.evaluate(() => localStorage.setItem('endless-factory-settings', '{broken')); await page.reload(); assert.equal(await page.isVisible('#view-factory'), true); });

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
