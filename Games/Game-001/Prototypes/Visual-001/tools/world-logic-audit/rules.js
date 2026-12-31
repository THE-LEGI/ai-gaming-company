// The planting rules that follow from the audit, as pure functions (same input, same output). The study page shows them; the
// generators stay untouched - taking them over is the owner's of those files (see RECOMMENDATIONS.md).
(function (root) {
  'use strict';
  const inField = (f, x, y, m) => { const c = Math.cos(-(f.a || 0)), s = Math.sin(-(f.a || 0)), dx = x - f.x, dy = y - f.y, u = dx * c - dy * s, v = dx * s + dy * c; return u > -m && v > -m && u < f.w + m && v < f.d + m; };
  // height of the overland wire as landview.js draws it, at the share u of a span
  const wireZ = u => 1.78 - 0.22 * Math.sin(Math.PI * u);
  const underWire = (t, poles, z) => { for (let i = 1; i < poles.length; i++) { const a = poles[i - 1], b = poles[i], dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy; if (l > 144) continue; const u = Math.max(0, Math.min(1, ((t.x - a[0]) * dx + (t.y - a[1]) * dy) / l)); if (Math.hypot(t.x - a[0] - u * dx, t.y - a[1] - u * dy) < 0.55 && z + t.h > wireZ(u) - 0.1) return true; } return false; };
  // trees and bushes that may stay: none in a cultivated field, none that reaches into the overland wire
  function keepGreen(list, fields, poles, height) { return list.filter(t => !fields.some(f => inField(f, t.x, t.y, 0.25)) && !underWire(t, poles, t.z !== undefined ? t.z : height(t.x, t.y))); }
  const api = { inField, wireZ, underWire, keepGreen };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.VSRules = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
