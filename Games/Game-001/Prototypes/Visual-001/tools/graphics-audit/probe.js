// A small local recorder of halts, for a test build on a real phone (Alpha 12 G5.2). Load it before the game's own scripts.
//   EFPerfProbe.start({ over: 50 })      watch; a picture that comes later than `over` ms is a halt
//   EFPerfProbe.wrap(object, 'name', 'label')   also time this function of the game
//   EFPerfProbe.report()                 short plain text, to show and copy; EFPerfProbe.data() the same as an object
// It keeps numbers in memory only: nothing is stored, nothing is sent, no save or personal content is read (of stored values only
// their length). What it cannot see is named 'not in measured calls': drawing carried out by the browser itself, its own memory
// collection and other apps look alike from inside a page.
(function (root) {
  'use strict';
  const now = () => root.performance.now(), SLOW = 4, KEEP = 40;
  let on = false, over = 50, started = 0, last = 0, calls = [], halts = [], totals = new Map(), frames = 0, hist = [0, 0, 0, 0, 0, 0], heapLast = 0, heapPeak = 0, drops = 0, canvases = 0, canvasPx = 0, observer = null, longTasks = 0, depth = 0;
  const heap = () => (root.performance.memory ? root.performance.memory.usedJSHeapSize : 0);
  function note(label, ms, size) { const t = totals.get(label) || { n: 0, ms: 0, max: 0, size: 0 }; t.n++; t.ms += ms; t.max = Math.max(t.max, ms); t.size = Math.max(t.size, size || 0); totals.set(label, t); if (ms >= SLOW) calls.push([label, ms, size || 0]); }
  // time a call; only the outermost measured call counts, so that nothing is counted twice
  function timed(label, fn, self, args, size) { if (!on) return fn.apply(self, args); const outer = depth++ === 0, t = now(); try { return fn.apply(self, args); } finally { depth--; if (outer) note(typeof label === 'function' ? label() : label, now() - t, size); } }
  function wrap(object, name, label, size) { const fn = object && object[name]; if (typeof fn !== 'function' || fn.efProbe) return false;
    const w = function (...a) { return timed(label || name, fn, this, a, size ? size(a) : 0); }; w.efProbe = fn; try { object[name] = w; } catch (e) { return false; } return object[name] === w; }
  const named = f => (f.name || String(f).replace(/\s+/g, ' ').slice(0, 40));
  // the browser's own entries that can block: timers, animation callbacks, messages, storage, data conversion, reading pictures back
  function install() {
    for (const k of ['setTimeout', 'setInterval', 'requestAnimationFrame', 'requestIdleCallback']) { const fn = root[k]; if (!fn || fn.efProbe) continue;
      const w = function (cb, ...rest) { if (typeof cb !== 'function') return fn.call(root, cb, ...rest); const label = (k === 'requestAnimationFrame' ? 'frame ' : k === 'requestIdleCallback' ? 'idle ' : 'timer ') + named(cb); return fn.call(root, function (...a) { return timed(label, cb, this, a); }, ...rest); };
      w.efProbe = fn; root[k] = w; }
    const add = root.addEventListener; if (add && !add.efProbe) { const w = function (type, cb, opt) { if (type !== 'message' || typeof cb !== 'function') return add.call(this, type, cb, opt); return add.call(this, type, function (e) { return timed('message ' + named(cb), cb, this, [e]); }, opt); }; w.efProbe = add; root.addEventListener = w; }
    const len = i => a => (a[i] && a[i].length) || 0;
    if (root.Storage) { wrap(root.Storage.prototype, 'setItem', 'localStorage write', len(1)); wrap(root.Storage.prototype, 'getItem', 'localStorage read'); }
    if (root.IDBObjectStore) { wrap(root.IDBObjectStore.prototype, 'put', 'database write (queueing)'); wrap(root.IDBObjectStore.prototype, 'get', 'database read (queueing)'); }
    wrap(root.JSON, 'stringify', 'data to text'); wrap(root.JSON, 'parse', 'text to data', len(0));
    if (root.CanvasRenderingContext2D) { wrap(root.CanvasRenderingContext2D.prototype, 'getImageData', 'picture read back'); wrap(root.CanvasRenderingContext2D.prototype, 'drawImage', 'picture copy'); }
    const D = root.Document && root.Document.prototype; if (D && D.createElement && !D.createElement.efProbe) { const mk = D.createElement, w = function (n, o) { if (on && String(n).toLowerCase() === 'canvas') canvases++; return mk.call(this, n, o); }; w.efProbe = mk; D.createElement = w; }
    const C = root.HTMLCanvasElement && root.HTMLCanvasElement.prototype; if (C && !C.efProbe) { C.efProbe = true; for (const side of ['width', 'height']) { const d = Object.getOwnPropertyDescriptor(C, side); if (d && d.set) Object.defineProperty(C, side, { configurable: true, enumerable: d.enumerable, get: d.get, set(v) { d.set.call(this, v); if (on) canvasPx += this.width * this.height; } }); } }
  }
  function tick() {
    if (!on) return;
    // the time this callback runs, not the picture's stated start: a picture begun before a long call would hide it in the next gap
    const t = now(), gap = t - last, h = heap(); last = t; frames++;
    [16.9, 34, 50, 100, 250].forEach((lim, i) => { if (gap > lim) hist[i]++; }); if (gap > 500) hist[5]++;
    const freed = heapLast && h < heapLast - 1048576 ? (heapLast - h) / 1048576 : 0; if (freed) drops++;
    if (gap > over && !(root.document && root.document.hidden)) {
      const known = calls.reduce((s, c) => s + c[1], 0), top = calls.slice().sort((a, b) => b[1] - a[1]).slice(0, 4);
      halts.push({ at: +((t - started) / 1000).toFixed(1), gap: Math.round(gap), top: top.map(c => [c[0], Math.round(c[1]), c[2]]), unseen: Math.round(Math.max(0, gap - known)), freedMiB: +freed.toFixed(1), newCanvases: canvases, canvasMpx: +(canvasPx / 1e6).toFixed(1) });
      if (halts.length > KEEP) halts.splice(halts.reduce((m, q, i) => (q.gap < halts[m].gap ? i : m), 0), 1);       // the longest stay
    }
    calls = []; canvases = 0; canvasPx = 0; heapLast = h; heapPeak = Math.max(heapPeak, h);
    raf(tick);
  }
  const raf = root.requestAnimationFrame ? root.requestAnimationFrame.bind(root) : null;       // the unwrapped one: the probe does not count itself
  function start(o) { over = (o && o.over) || 50; install(); halts = []; totals = new Map(); calls = []; frames = 0; hist = [0, 0, 0, 0, 0, 0]; drops = 0; canvases = 0; canvasPx = 0; longTasks = 0; heapPeak = heapLast = heap(); on = true; started = last = now();
    if (!observer && root.PerformanceObserver) { try { observer = new root.PerformanceObserver(l => { if (on) longTasks += l.getEntries().length; }); observer.observe({ entryTypes: ['longtask'] }); } catch (e) { observer = null; } }
    raf(tick); }
  function stop() { on = false; }
  function data() { return { seconds: Math.round((now() - started) / 1000), frames, over: { 17: hist[0], 34: hist[1], 50: hist[2], 100: hist[3], 250: hist[4], 500: hist[5] }, longTasks, heapPeakMiB: +(heapPeak / 1048576).toFixed(1), memoryDrops: drops, halts: halts.slice(),
    calls: [...totals].map(([label, t]) => ({ label, n: t.n, ms: Math.round(t.ms), max: Math.round(t.max), size: t.size })).sort((a, b) => b.max - a.max).slice(0, 14) }; }
  function report() { const d = data(), out = ['Halts ' + d.seconds + ' s, ' + d.frames + ' pictures; later than 34/50/100/250/500 ms: ' + [34, 50, 100, 250, 500].map(k => d.over[k]).join('/'),
      'Memory peak ' + (d.heapPeakMiB || '?') + ' MiB, drops ' + d.memoryDrops + ', long tasks ' + d.longTasks, 'Slowest calls (longest ms, times):'];
    for (const c of d.calls.slice(0, 8)) out.push('  ' + c.max + ' ms x' + c.n + ' ' + c.label + (c.size ? ' (' + Math.round(c.size / 1024) + ' K)' : ''));
    out.push('Longest halts (s: ms = known calls + not in measured calls):');
    for (const h of d.halts.slice().sort((a, b) => b.gap - a.gap).slice(0, 10)) out.push('  ' + h.at + ': ' + h.gap + ' = ' + (h.top.map(c => c[0] + ' ' + c[1]).join(', ') || '-') + ' | rest ' + h.unseen + (h.freedMiB ? ' | freed ' + h.freedMiB + ' MiB' : '') + (h.canvasMpx ? ' | new picture area ' + h.canvasMpx + ' Mpx' : ''));
    return out.join('\n'); }
  const api = { start, stop, wrap, data, report, install };
  root.EFPerfProbe = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
