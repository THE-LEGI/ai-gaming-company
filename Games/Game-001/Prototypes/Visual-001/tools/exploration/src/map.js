// An example country for tests and the preview: a square of areas with terrain from the seed. In the game the host supplies the
// areas itself; exploration only needs { id, terrain, x, y } and the ids that are known at the start.
(function (root) {
  const R = typeof module !== 'undefined' && module.exports ? require('../../identity/src/rng.js') : root.EFIdRng;
  function demo(seed, n) {
    n = n || 5; const mid = Math.floor(n / 2), areas = [], start = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const id = 'a' + x + '_' + y, r = R.stream(seed, 'terrain', id), near = Math.abs(x - mid) + Math.abs(y - mid);
      const terrain = near === 0 ? 'meadow' : near === 1 ? r.pick(['meadow', 'forest', 'hills']) : r.pick(['meadow', 'forest', 'forest', 'hills', 'hills', 'mountain', 'marsh', 'dry', 'water']);
      areas.push({ id, x, y, terrain }); if (near <= 1) start.push(id);
    }
    return { areas, start, home: 'a' + mid + '_' + mid };
  }
  const api = { demo };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFExMap = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
