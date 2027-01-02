// Does the recorder name what halts, keep quiet about what does not, and what does it cost? node probe.check.cjs  (headless browser)
'use strict';
const path = require('path'), fs = require('fs'), { chromium } = require('playwright'), src = fs.readFileSync(path.join(__dirname, 'probe.js'), 'utf8');
let passed = 0, failed = 0; const ok = (c, what) => { if (c) passed++; else { failed++; console.log('FAIL', what); } };
(async () => { const br = await chromium.launch(), p = await br.newPage(), errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.route('**/*', r => r.fulfill({ body: '<!doctype html><script>' + src + '</script><canvas id="c"></canvas>', contentType: 'text/html' })); await p.goto('https://probe.invalid/');
  const r = await p.evaluate(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), busy = ms => { const t = performance.now(); while (performance.now() - t < ms); };
    const game = { step() { busy(120); return 7; } }; EFPerfProbe.start({ over: 50 }); EFPerfProbe.wrap(game, 'step', 'game step'); await wait(400); const quiet = EFPerfProbe.data().halts.length;
    const got = game.step(); await wait(200); setTimeout(function autosave() { busy(90); }, 10); await wait(300);
    localStorage.setItem('x', 'y'.repeat(2e6)); await wait(100); onmessage = null; addEventListener('message', function onSave() { busy(80); }); postMessage('a', '*'); await wait(300);
    // a halt nobody measured: work outside every wrapped entry
    await new Promise(res => { const ch = new MessageChannel(); ch.port1.onmessage = () => { busy(150); res(); }; ch.port2.postMessage(1); }); await wait(200);
    const d = EFPerfProbe.data(), text = EFPerfProbe.report(); EFPerfProbe.stop(); const n = EFPerfProbe.data().frames; await wait(100);
    return { quiet, got, d, text, stopped: EFPerfProbe.data().frames === n, thrown: (() => { const o = { f() { throw new Error('own'); } }; EFPerfProbe.wrap(o, 'f'); try { o.f(); } catch (e) { return e.message; } })() }; });
  const has = (label, min) => r.d.halts.some(h => h.top.some(c => c[0].includes(label) && c[1] >= min));
  ok(r.quiet === 0, 'no halt while nothing happens: ' + r.quiet); ok(r.got === 7, 'the wrapped function still answers');
  ok(has('game step', 110), 'names the wrapped game function'); ok(has('autosave', 80), 'names a slow timer'); ok(has('onSave', 70), 'names a slow message handler');
  ok(r.d.halts.some(h => h.unseen >= 120 && !h.top.some(c => c[1] > 40)), 'an unmeasured halt is said to be unmeasured');
  ok(r.d.calls.every(c => !/y{20}/.test(c.label)) && !r.text.includes('yyyy'), 'no stored content in the report');
  ok(r.stopped, 'stops'); ok(r.thrown === 'own', 'errors pass through'); ok(!errors.length, errors[0]);
  console.log(r.text); await br.close(); console.log('probe check: ' + passed + ' passed, ' + failed + ' failed'); process.exit(failed ? 1 : 0); })();
