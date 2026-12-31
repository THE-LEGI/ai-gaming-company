// Runs in the page before everything else: a clock that stands still between two frames, so that taking pictures does not count as time. Within a frame it runs in real time (times EFClock.slow).
(() => { const real = performance.now.bind(performance); let base = 1000, at = real(); const C = window.EFClock = { slow: 1, real, begin() { at = real(); }, end(min) { const w = (real() - at) * C.slow; base += Math.max(min || 1000 / 60, w); at = real(); C.held = true; return w; } };
  performance.now = () => C.held ? base : base + (real() - at) * C.slow; const b = C.begin; C.begin = () => { base = performance.now(); b(); C.held = false; };       // never back in time, also when the page has run freely before
  let s = 12345; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; })();
