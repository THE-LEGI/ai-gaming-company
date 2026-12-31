// EFLODAuto (ALPHA 09B): the profile AUTO. Lowers the picture in small steps when it has been slow for a while, and gives back one step at a time. Never started by itself.
//   const a = EFLODAuto.create({ target: 16.7 });  a.push(interval, work, now) once per frame -> step 0..5
// interval: time from frame to frame. work: time the page itself needed; only it can show that there is room again, because the interval never gets shorter than the display allows.
'use strict';
(function (root) {
  const pct = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
  // what each step takes away, in the order in which it is least missed. Later steps include the earlier ones. Factory, interface and inspected things are not in the list.
  const STEPS = [{}, { particles: 0.6 }, { particles: 0.6, vegetation: 0.8, sway: 0.6 }, { particles: 0.5, vegetation: 0.72, sway: 0.3, decorHz: 0.5 }, { particles: 0.4, vegetation: 0.72, sway: 0.3, decorHz: 0.5, reflections: 0.5, shadows: 0.6 }, { particles: 0.4, vegetation: 0.65, sway: 0, decorHz: 0.5, reflections: 0.5, shadows: 0.6, background: 0.8 }];
  function create(o) { o = o || {}; const target = o.target || 16.7, N = o.window || 120, wait = o.cooldown || 4000, room = o.room || 10000, log = []; let step = 0, I = [], W = [], changed = -1e9, good = 0, back = room, raised = -1e9;
    const set = (s, now, why, v) => { log.push({ at: now, from: step, to: s, why, value: +v.toFixed(1) }); if (log.length > 50) log.shift(); step = s; changed = now; I = []; W = []; good = now; };
    return { push(interval, work, now) { if (interval > 250) return step;       // the page was asleep: says nothing about its speed
        I.push(interval); W.push(work); if (I.length > N) { I.shift(); W.shift(); } if (!good) good = now; if (I.length < N * 0.75) return step; const slow = pct(I, 0.8), busy = pct(W, 0.95);       // one slow frame in five or more: that is not a single hiccup
        if (slow > target * 1.3) { good = now; if (step < STEPS.length - 1 && now - changed > wait && pct(I.slice(-20), 0.5) > target * 1.3) {       /* slow at this moment too: the window still remembers a bad time that is over */ if (now - raised < room * 2) back = Math.min(back * 2, 120000); set(step + 1, now, 'slow', slow); } }
        else if (busy > target * 0.62) good = now; else if (step > 0 && now - good > back && now - changed > back) { set(step - 1, now, 'room', busy); raised = now; }       // enough room for a long while. If the step has to be taken again soon, the next try waits twice as long.
        return step; }, get step() { return step; }, get limits() { return STEPS[step]; }, log, reset() { step = 0; I = []; W = []; good = 0; back = room; changed = raised = -1e9; } }; }
  const api = { create, STEPS, percentile: pct }; if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFLODAuto = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
