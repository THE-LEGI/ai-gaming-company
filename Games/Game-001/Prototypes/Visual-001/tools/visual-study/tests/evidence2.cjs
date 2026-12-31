// ALPHA 10F.1 pictures: real frames of the study page, each with one small letter and nothing else. node tests/evidence2.cjs
'use strict';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const PAGE = 'file://' + path.join(__dirname, '..', 'visual-study.html'), OUT = path.join(__dirname, '..', 'evidence', '10f1');
const PHONE = [412, 915], SMALL = [360, 640];
// look: [x, y, z, zoom] — a fixed close camera on a world place (quarry: the place of the quarry that is shown)
const near = (dx, dy, zoom) => ({ quarry: [dx, dy, zoom] });
const SHOTS = [
  ['a', { quarry: 'old' }, near(3, 2, 2.2)], ['b', { quarry: 'hill' }, near(3, 1.5, 2.2)], ['c', { quarry: 'pit' }, near(2, 2, 2.2)],
  ['d', { quarry: 'hill', cam: 'C' }], ['e', { quarry: 'pit', cam: 'C' }], ['f', { quarry: 'hill', cam: 'E' }], ['g', { quarry: 'pit', cam: 'E' }],
  ['h', { quarry: 'hill' }, near(-6, 2, 2.6)],                                   // people, doors, machines at one scale
  ['i', { cam: 'C', veg: 'B' }], ['j', { cam: 'B', veg: 'B' }, null, SMALL], ['k', { cam: 'E', veg: 'B' }],
  ['l', { cam: 'C', veg: 'B', t: 'day' }], ['m', { cam: 'C', veg: 'B', t: 'night', night: 'old' }], ['n', { cam: 'C', veg: 'B', t: 'night', night: 'new' }],
  ['o', { logic: 'old' }, { at: [-1.2, -13, 2.6] }, PHONE, 'lowland'], ['p', { logic: 'new' }, { at: [-1.2, -13, 2.6] }, PHONE, 'lowland'],
  ['q', { logic: 'old', cam: 'C' }, null, PHONE, 'lowland'], ['r', { logic: 'new', cam: 'C' }, null, PHONE, 'lowland'],
  ['s', { cam: 'C', veg: 'B' }, null, PHONE, 'lowland'], ['t', { cam: 'C', veg: 'B' }, null, PHONE, 'arid']
];
const BASE = { cam: 'A', veg: 'A', t: 'day', quarry: 'hill', night: 'new', logic: 'new', hud: 0 };
(async () => {
  const browser = await chromium.launch(), errors = [], done = [];
  for (const [biome, vp] of [['alpine', PHONE], ['alpine', SMALL], ['lowland', PHONE], ['arid', PHONE]]) {
    const list = SHOTS.filter(s => (s[4] || 'alpine') === biome && (s[3] || PHONE) === vp); if (!list.length) continue;
    const page = await browser.newPage({ viewport: { width: vp[0], height: vp[1] }, deviceScaleFactor: 2 });
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(PAGE + '#run=0&biome=' + biome); await page.waitForFunction(() => window.VSPage, null, { timeout: 60000 });
    await page.evaluate(() => { window.VSHeld = true; document.body.classList.add('shot'); window.__get = EFWorldPage.cam.get; });
    for (const [letter, state, look] of list) {
      await page.evaluate(([state, look, letter]) => {
        const P = EFWorldPage, cv = document.getElementById('cv'); P.cam.get = window.__get; VSPage.set(state);
        if (look) { const R = P.R, o = VSStudy.objs[2], t = look.at ? look.at : [o.x + look.quarry[0], o.y + look.quarry[1], look.quarry[2]], z = t[2], b = R.base;
          const px = (t[0] - t[1]) * 60 * b.sc + b.ox, py = (t[0] + t[1]) * 30 * b.sc + b.oy; P.cam.get = () => ({ z, tx: cv.width / 2 - px * z, ty: cv.height / 2 - py * z });
          R.setCam(P.cam.get(), null); P.frame(0); R.ensureGround(true); R.draw(0); }
        let tag = document.getElementById('shotTag'); if (!tag) { tag = document.createElement('div'); tag.id = 'shotTag'; tag.style.cssText = 'position:fixed;right:6px;bottom:4px;z-index:99;color:#fff;font:700 14px system-ui;text-shadow:0 0 3px #000'; document.body.appendChild(tag); } tag.textContent = letter;
      }, [state.cam || look ? Object.assign({}, BASE, state) : Object.assign({}, BASE, state), look, letter]);
      await page.waitForTimeout(350); await page.screenshot({ path: path.join(OUT, letter + '.jpg'), type: 'jpeg', quality: 86 });
      done.push({ letter, biome, viewport: vp, state: Object.assign({}, BASE, state), look: look || null });
    }
    await page.close();
  }
  await browser.close();
  fs.writeFileSync(path.join(OUT, 'images.json'), JSON.stringify(done.sort((a, b) => a.letter.localeCompare(b.letter)), null, 1) + '\n');
  console.log(done.length + ' pictures, page errors: ' + errors.length + (errors.length ? ' ' + errors[0] : '')); process.exit(errors.length ? 1 : 0);
})();
