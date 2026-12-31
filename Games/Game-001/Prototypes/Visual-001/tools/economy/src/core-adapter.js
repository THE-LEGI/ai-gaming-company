// Endless Factory - economy: the border to GameCore 8.1. The only file that touches a GameCore state, and only through this list:
//   simulate, offlineCap, steelPrice (functions of GameCore) and the fields money, totalEarned, steel, lastSeen.
// GameCore stays the owner of money, ore and steel. A unit of steel belongs to the economy only after take() has removed it from GameCore.
// GameCore sells its steel in the same second in which it is made, so there is rarely any in stock. take() therefore also takes back what was sold
// in the second just gone, for exactly the money it brought. The result is the same as if the depot had not sold it (tests/compat.cjs shows it).
// When GameCore gets its own "hold back for construction" (INTEGRATION.md), only this file changes.
(function (root) {
  'use strict';
  function make(G, state) { let s = state, sold = 0; const has = n => s.money >= n;
    return {
      owns: ['money', 'ore', 'steel'], state: () => s, use(next) { s = next; sold = 0; },
      money: () => s.money, stock: r => Math.floor(s[r] || 0),
      // one second of the existing game. Returns the steel that was made.
      second() { const c = s.contracts, a = s.steel, m = s.company.steelMade, h = c.active && c.active.good === 'steel' ? c.held : 0; G.simulate(s, 1); const made = s.company.steelMade - m, held = c.active && c.active.good === 'steel' ? c.held - h : 0; sold = Math.max(0, a + made - held - s.steel); return made; },
      free(r) { return r === 'steel' ? Math.floor(s.steel + Math.min(sold, s.money / G.steelPrice(s)) + 1e-9) : 0; },
      take(r, n) { if (r !== 'steel' || !Number.isSafeInteger(n) || n < 1 || n > this.free(r)) return 0; const stock = Math.min(n, s.steel), back = n - stock, pay = back * G.steelPrice(s); s.steel -= stock; if (back > 0) { sold = Math.max(0, sold - back); s.money = Math.max(0, s.money - pay); s.totalEarned = Math.max(0, s.totalEarned - pay); } return n; },
      give(r, n) { if (r !== 'steel') throw new Error('adapter: GameCore takes no ' + r); s.steel += n; },
      pay(n) { if (!has(n)) return false; s.money -= n; return true; },
      earn(n, why) { s.money += n; if (why !== 'refund') s.totalEarned += n; },           // a refund is no income
      away(now) { const away = Math.max(0, (now - s.lastSeen) / 1000), cap = G.offlineCap(s); return { away, counted: Math.min(away, cap), cap }; },
      seen(now) { s.lastSeen = now; }
    }; }
  const api = { make };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFEcoCoreAdapter = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
