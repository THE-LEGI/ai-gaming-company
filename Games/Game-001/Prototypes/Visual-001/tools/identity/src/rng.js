// Deterministic numbers from text. One stream per purpose, so that a new purpose never shifts an old one.
(function (root) {
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; };
  function stream(...key) {
    let a = hash(key.join('/'));
    const next = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    next.int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
    next.pick = list => list[Math.floor(next() * list.length)];
    next.weighted = (list, weight) => { const w = list.map(weight), sum = w.reduce((x, y) => x + y, 0); let r = next() * sum; for (let i = 0; i < list.length; i++) if ((r -= w[i]) < 0) return list[i]; return list[list.length - 1]; };
    return next;
  }
  const api = { hash, stream };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFIdRng = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
