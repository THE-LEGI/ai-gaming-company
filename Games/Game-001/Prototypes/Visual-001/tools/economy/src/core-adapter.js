// Endless Factory - economy: the border to GameCore 8.1. The only file that touches a GameCore state, and only through this list:
//   step, updateCompany, offlineCap, steelPrice (public functions of GameCore) and the fields money, totalEarned, steel, company.steelMade (read only), lastSeen.
// GameCore stays the owner of money, ore and steel. A unit of steel belongs to the economy only after take() has removed it from GameCore.
//
// One second is one transaction with three parts, always called together by economy.js:
//   open()    GameCore makes, holds back for contracts and sells. Achievements are NOT looked at yet.
//   take()    steel for buildings: first what the depot left, then units it was about to sell. The sale is worked out again from the figures before
//             the second, as if these units had never reached the depot. Money that was never earned is therefore never seen by anybody.
//   commit()  only now GameCore looks at stages and achievements.
// Nothing of an open second is left after commit(). Between two seconds take() gives only what lies in the stock, which is part of the save. So the same
// committed state always gives the same answer, before and after loading.
(function (root) {
  'use strict';
  const MAX = 1e300;
  function make(G, state) { let s = state, day = null;
    const held = () => { const c = s.contracts; return c.active && c.active.good === 'steel' ? c.held : 0; };
    return {
      owns: ['money', 'ore', 'steel'], state: () => s, use(next) { s = next; day = null; }, clone: () => make(G, JSON.parse(JSON.stringify(s))),
      money: () => s.money, stock: r => Math.floor(s[r] || 0),
      made: r => r === 'steel' ? Math.floor(s.company.steelMade + 1e-9) : 0,       // whole units ever made; GameCore only ever counts it up. Reads only
      open() { const a = s.steel, m = s.company.steelMade, h = held(), money = s.money, total = s.totalEarned; G.step(s, 1); const made = s.company.steelMade - m; day = { money, total, sold: Math.max(0, a + made - (held() - h) - s.steel) }; return made; },
      free(r) { return r === 'steel' ? Math.floor(s.steel + (day ? day.sold : 0) + 1e-9) : 0; },
      take(r, n) { if (r !== 'steel' || !Number.isSafeInteger(n) || n < 1 || n > this.free(r)) return 0; const rest = Math.min(n, s.steel), from = n - rest; s.steel -= rest; if (from > 0) { day.sold = Math.max(0, day.sold - from); const earned = day.sold * G.steelPrice(s); s.money = Math.min(MAX, day.money + earned); s.totalEarned = Math.min(MAX, day.total + earned); } return n; },
      close() { day = null; },                                    // from here on money may come and go for other reasons
      commit() { day = null; G.updateCompany(s); },
      give(r, n) { if (r !== 'steel') throw new Error('adapter: GameCore takes no ' + r); s.steel += n; },
      pay(n) { if (day) throw new Error('adapter: a second is open'); if (s.money < n) return false; s.money -= n; return true; },
      earn(n, why) { if (day) throw new Error('adapter: a second is open'); s.money += n; if (why !== 'refund') s.totalEarned += n; },           // a refund is no income
      away: () => ({ since: s.lastSeen, cap: G.offlineCap(s) }),
      seen(now) { s.lastSeen = now; }
    }; }
  const api = { make };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFEcoCoreAdapter = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
