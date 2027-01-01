// ALPHA 12 G5: real exploration areas for the mist. The host gives claude2's geography (world-expansion/src/geography.js: squares of
// `size` tiles, counted from the world's origin, with their real neighbours) with the exploration state of each, and the rectangles
// of land that is built on. Nothing is kept here and nothing is decided: it turns states into a clear-land shape, hidden places and ways.
(function (root) {
  'use strict';
  const key = (i, j) => i + ':' + j;
  // geo: { size, home, areas: [{ id, x, y, links, state }] }; settled: [[x0, y0, x1, y1]] tiles that are known because something of the player's stands there
  function land(geo, settled) {
    const S = geo.size, open = new Set(geo.areas.filter(a => a.state !== 'unknown').map(a => key(a.x, a.y))), boxes = settled || [], index = new Map(geo.areas.map(a => [a.id, a]));
    // exact: what may be shown. The soft border of the mist never decides this.
    const known = (x, y) => open.has(key(Math.floor(x / S), Math.floor(y / S))) || boxes.some(b => x >= b[0] && x < b[2] && y >= b[1] && y < b[3]);
    const signature = [...open].sort().join() + '|' + JSON.stringify(boxes);
    // the shortest way over real neighbours, from home to an area, through the middles of the squares; null: there is no way
    function route(target) {
      const from = new Map([[geo.home, null]]); for (const q = [geo.home]; q.length;) { const id = q.shift(); if (id === target) break; for (const l of index.get(id).links) if (index.has(l) && !from.has(l)) { from.set(l, id); q.push(l); } }
      if (!from.has(target)) return null; const out = []; for (let id = target; id; id = from.get(id)) { const a = index.get(id); out.unshift([(a.x + 0.5) * S, (a.y + 0.5) * S]); } return out;
    }
    return { known, route, shape: { land: signature, at: known } };
  }
  const api = { land }; root.EFMistCells = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
