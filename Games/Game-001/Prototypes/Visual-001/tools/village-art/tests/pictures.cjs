// node tests/pictures.cjs [letters] : the lettered evidence pictures, real output of demo/demo.html. Run node demo/build.cjs first.
'use strict';
const path = require('path'), fs = require('fs'), { chromium } = require('playwright');
const single = t => ['layout=single&view=g_' + t, { time: 2 }];
// street and storage yard lie near edges of the painted land: a lower window keeps them in the middle
const LOW = [412, 600];
const SHOTS = {
  a: single('timber_house'), b: single('house'), c: single('brick_house'), d: single('apartment'), e: single('farm'), f: single('bakery'),
  g: ['view=mill', { time: 2 }, LOW], h: ['view=shore', { time: 2 }], i: single('garden'), j: single('grain_field'), k: single('windmill'), l: single('warehouse'), m: single('granary'), n: single('station'), o: single('tower'),
  p: ['view=village', { time: 2 }, LOW], q: ['view=village', { time: 2, t: 'night' }, LOW], r: ['view=village&biome=lowland', { time: 2 }, LOW], s: ['view=village&biome=arid', { time: 2 }, LOW],
  t: ['view=street', { time: 2, t: 'night', occupied: 0 }, LOW], u: ['view=far', { time: 2 }], v: ['view=farm', { time: 2 }], w: ['layout=gallery&view=gallery', { time: 2 }], x: ['view=street', { time: 2 }, [320, 568]], y: ['view=depot', { time: 2 }, LOW],
  // evidence/real/: the places settlement-world 10G.3 gives the original country
  A: ['layout=real&view=real_homes', { time: 2 }, LOW], B: ['layout=real&view=real_homes&t=night', { time: 2 }, LOW], C: ['layout=real&view=real_shore', { time: 2 }, LOW], D: ['layout=real&view=real_station', { time: 2 }, LOW]
};
(async () => {
  const dir = path.join(__dirname, '..', 'evidence'), b = await chromium.launch(), errs = []; fs.mkdirSync(path.join(dir, 'real'), { recursive: true });
  for (const key of process.argv[2] ? process.argv[2].split('') : Object.keys(SHOTS)) {
    const [hash, state, size] = SHOTS[key], [w, h] = size || [412, 915], p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 }); p.on('pageerror', e => errs.push(key + ' ' + e.message));
    await p.goto('file://' + path.join(__dirname, '..', 'demo', 'demo.html') + '#' + hash); await p.waitForFunction(() => window.VillagePage, null, { timeout: 60000 });
    await p.evaluate(([s, letter]) => { window.VillageHeld = true; document.getElementById('vbar').style.display = 'none'; VillagePage.set(s);
      const l = document.createElement('div'); l.textContent = letter.toLowerCase(); l.style.cssText = 'position:fixed;right:5px;bottom:3px;z-index:99;font:600 13px sans-serif;color:#fff;text-shadow:0 0 3px #000'; document.body.appendChild(l); }, [state, key]);
    await p.waitForTimeout(120); await p.screenshot({ path: key < 'a' ? path.join(dir, 'real', key.toLowerCase() + '.jpg') : path.join(dir, key + '.jpg'), type: 'jpeg', quality: 82 }); await p.close();
  }
  console.log('pictures', errs.length ? errs : 'no page errors'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
