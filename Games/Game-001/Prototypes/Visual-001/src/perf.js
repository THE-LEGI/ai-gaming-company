// Measures what drawing costs, and lowers the resolution of the picture when the device cannot keep up.
'use strict';
(function () {
  function Perf() { this.frames = []; this.draws = []; this.started = null; this.adapt = 1; this.cool = 0; this.changes = 0; }
  const P = Perf.prototype;
  P.add = function (frameMs, drawMs) { this.frames.push(frameMs); this.draws.push(drawMs); if (this.frames.length > 600) { this.frames.shift(); this.draws.shift(); } };
  P.reset = function () { this.frames.length = 0; this.draws.length = 0; };
  P.stats = function () {
    const f = this.frames.slice().sort((a, b) => a - b), n = f.length || 1, sum = f.reduce((a, b) => a + b, 0), d = this.draws.reduce((a, b) => a + b, 0);
    return { frames: f.length, fps: sum ? 1000 * f.length / sum : 0, frameAvg: sum / n, frameP95: f[Math.floor(n * 0.95)] || 0, frameMax: f[n - 1] || 0,
      slow: f.filter(x => x > 34).length / n * 100, drawAvg: d / n, drawMax: Math.max(0, ...this.draws), adapt: this.adapt,
      memory: window.performance && performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null, startup: this.started };
  };
  // Looks at the last second and a half. budget: milliseconds one frame may take. Returns true when the resolution should change.
  P.tune = function (dt, budget) {
    this.cool -= dt;
    if (this.cool > 0 || this.draws.length < 90) return false;
    // The time between two pictures counts, not only our own drawing: most of the work is done by the browser afterwards.
    const last = this.frames.slice(-90), avg = last.reduce((a, b) => a + b, 0) / last.length - budget;
    if (avg > budget * 0.2 && this.adapt > 0.55) { if (this.rose) this.settled = true; this.adapt = Math.round((this.adapt - 0.15) * 100) / 100; this.cool = 4; this.changes++; return true; }   // too slow: lower; if it had just been raised, stay low from now on
    if (avg < budget * 0.03 && this.adapt < 1 && this.changes < 6 && !this.settled) { this.adapt = Math.min(1, Math.round((this.adapt + 0.15) * 100) / 100); this.cool = 8; this.changes++; this.rose = true; return true; }
    return false;
  };
  VP.Perf = Perf;
})();
