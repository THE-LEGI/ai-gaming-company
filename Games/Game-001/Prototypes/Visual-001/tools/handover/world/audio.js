// Sound of the works, synthesised with WebAudio (no files): ambience (wind, river, rain, birds by day) and machinery (drive hum,
// impacts, spray, furnace roar, carrier engine). Starts only after a touch, is silent while the page is in the background.
'use strict';
(function (root) {
  function create() {
    let ac = null, master, amb, mach, nodes = null; const vol = { master: 0.6, ambience: 0.7, machinery: 0.7 }, A = { on: false, vol, started: false, events: 0 };
    const noiseBuf = () => { const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); let s = 12345; for (let i = 0; i < d.length; i++) { s = (s * 1664525 + 1013904223) >>> 0; d[i] = s / 2147483648 - 1; } return b; };
    const noise = (buf, type, f, q, dest) => { const src = ac.createBufferSource(); src.buffer = buf; src.loop = true; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const gn = ac.createGain(); gn.gain.value = 0; src.connect(fl); fl.connect(gn); gn.connect(dest); src.start(); return { gn, fl }; };
    const tone = (type, f, dest) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; const gn = ac.createGain(); gn.gain.value = 0; o.connect(gn); gn.connect(dest); o.start(); return { o, gn }; };
    A.start = () => { if (A.started) { if (ac.state === 'suspended' && A.on) ac.resume(); return; } const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return; ac = new AC(); master = ac.createGain(); master.connect(ac.destination); amb = ac.createGain(); amb.connect(master); mach = ac.createGain(); mach.connect(master); const nb = noiseBuf();
      nodes = { wind: noise(nb, 'bandpass', 380, 0.6, amb), river: noise(nb, 'bandpass', 1500, 0.4, amb), rain: noise(nb, 'highpass', 3800, 0.3, amb), hum: tone('sawtooth', 52, mach), belt: noise(nb, 'bandpass', 220, 1.6, mach), roar: noise(nb, 'lowpass', 160, 0.5, mach), spray: noise(nb, 'highpass', 5200, 0.4, mach), engine: tone('square', 38, mach), nb }; A.started = true; A.apply(); };
    A.apply = () => { if (!A.started) return; master.gain.value = A.on ? vol.master : 0; amb.gain.value = vol.ambience; mach.gain.value = vol.machinery; };
    A.set = on => { A.on = on; if (on) A.start(); A.apply(); if (A.started) { if (on && !document.hidden) ac.resume(); else ac.suspend(); } };
    const blip = (f, dur, g0, dest, type) => { const o = ac.createOscillator(), gn = ac.createGain(); o.type = type || 'triangle'; o.frequency.value = f; gn.gain.setValueAtTime(g0, ac.currentTime); gn.gain.exponentialRampToValueAtTime(0.0008, ac.currentTime + dur); o.connect(gn); gn.connect(dest); o.start(); o.stop(ac.currentTime + dur + 0.02); A.events++; };
    // one call per frame with the same snapshot the picture uses
    A.update = (S, env, tSec) => { if (!A.started || !A.on || ac.state !== 'running') return; const t = ac.currentTime, to = (n, v) => n.gn.gain.setTargetAtTime(v, t, 0.25), D = S.D;
      to(nodes.wind, 0.03 + 0.1 * env.wind.speed + 0.25 * (env.hazard.phase === 'event' ? env.hazard.strength : 0)); to(nodes.river, 0.05); to(nodes.rain, env.precip.type === 'rain' ? 0.16 * env.precip.rate : 0);
      const run = Math.abs(S.belt.v) / (D.belt.speed[1] || 1); to(nodes.belt, 0.05 * Math.min(1.5, run)); to(nodes.hum, 0.012 * Math.min(1, Math.abs(S.mine.zV) * 2 + run * 0.4)); nodes.hum.o.frequency.setTargetAtTime(46 + 24 * Math.min(1, Math.abs(S.mine.zV)), t, 0.2);
      to(nodes.roar, 0.12 * S.fur.heat); to(nodes.spray, 0.05 * S.cast_.spray); const tr = S.truck, v = Math.abs(tr.speed || 0); to(nodes.engine, tr.state === 'away' ? 0 : 0.012 + 0.012 * Math.min(1, v / 2)); nodes.engine.o.frequency.setTargetAtTime(34 + 26 * Math.min(1, v / 2.5), t, 0.2);
      let n = 0; for (const ev of (S.frameEv || S.ev)) { if (n > 2) break; if (ev.type === 'impact' && ev.j > 0.9) { blip(ev.hot ? 320 : 150 + 60 * Math.random(), 0.08, Math.min(0.12, 0.03 * ev.j), mach); n++; } else if (ev.type === 'contact' || ev.type === 'supportContact') { blip(520, 0.12, 0.05, mach, 'square'); n++; } }
      if (env.daylight > 0.5 && env.precip.rate < 0.1 && Math.floor(tSec * 2) % 23 === 0 && Math.floor(tSec * 60) % 30 === 0) blip(2400 + 900 * Math.random(), 0.09, 0.02, amb, 'sine'); };
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (A.started) { if (document.hidden) ac.suspend(); else if (A.on) ac.resume(); } });
    return A;
  }
  const api = { create };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFAudio = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
