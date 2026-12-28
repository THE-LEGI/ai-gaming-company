// Endless Factory - Visual Prototype 001. Small shared helpers. Everything lives in one object: VP.
// The prototype stores nothing on the device and never touches the save of the published game.
'use strict';
var VP = globalThis.VP = globalThis.VP || {};
(function () {
  VP.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  VP.lerp = (a, b, t) => a + (b - a) * t;
  VP.smooth = t => t * t * (3 - 2 * t);
  // A random number source that gives the same numbers for the same seed: what something looks like depends on its
  // seed only, never on the frame it is drawn in.
  VP.rng = seed => { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  VP.hash = n => { let t = (n * 0x9E3779B1) >>> 0; t ^= t >>> 15; t = Math.imul(t, 0x85EBCA6B); t ^= t >>> 13; return (t >>> 0) / 4294967296; };
  const rgb = hex => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
  VP.rgb = rgb;
  VP.mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return '#' + [0, 1, 2].map(i => Math.round(x[i] + (y[i] - x[i]) * t).toString(16).padStart(2, '0')).join(''); };
  VP.shade = (hex, f) => f >= 1 ? VP.mix(hex, '#ffffff', Math.min(1, f - 1)) : VP.mix('#000000', hex, Math.max(0, f));
  VP.rgba = (hex, a) => { const c = rgb(hex); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
  VP.canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  VP.STAGES = [1, 20, 40, 60, 80];
  VP.stageOf = level => { let s = 0; for (let i = 0; i < VP.STAGES.length; i++) if (level >= VP.STAGES[i]) s = i; return s; };
  VP.fmt = n => Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
})();
