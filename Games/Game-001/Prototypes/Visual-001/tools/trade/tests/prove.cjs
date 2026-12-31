// Is a village independent in wood and stone? Imports off, every store emptied of logs, wood and stone, then two houses one after the other, each
// built from what is extracted now. Success only if each round extracts, delivers and uses what it needs, and nothing is bought.
const L = require('../../economy/src/ledger.js');
const ROUND = 2 * 3600, GOODS = ['logs', 'wood', 'stone'];
function prove(e, o) { o = o || {}; const S = () => e.state(), made = r => (S().flow['in:made'] || {})[r] || 0, bought = () => GOODS.reduce((n, r) => n + ((S().flow['in:import'] || {})[r] || 0), 0);
  const step = () => { if (o.tamper) o.tamper(S()); e.advance(1); };
  e.run('trade_set', { auto: false }); for (const q of e.trade().orders.slice()) e.run('cancel_import', { order: q.id });
  for (let i = 0; i < ROUND && e.trade().orders.length; i++) step();
  if (e.trade().orders.length) return { ok: false, why: 'orders_still_open' };
  if (o.before) o.before(S());
  for (const id in S().stores) for (const r of GOODS) { const n = S().stores[id].qty[r]; if (n) L.post(S(), 'test_drain', r, n, 'store:' + id, 'out:test'); }
  const bought0 = bought(), rounds = [];
  for (let round = 1; round <= 2; round++) { const had = { logs: made('logs'), wood: made('wood'), stone: made('stone') }; let project = null, why = 'never_planned';
    for (let i = 0; i < ROUND; i++) {
      if (!project) { const p = e.run('plan', { type: 'house' }); if (p.ok) { const b = e.run('begin', { project: p.project }); if (b.ok) project = p.project; else { why = b.error; if (b.error === 'no_land') e.run('claim', { plot: b.plot }); e.run('cancel', { project: p.project }); } } else why = p.error; }
      else if (S().projects[project].status === 'done') break;
      step(); }
    const got = { logs: made('logs') - had.logs, wood: made('wood') - had.wood, stone: made('stone') - had.stone };
    if (!project) return { ok: false, why: 'round_' + round + '_' + why, rounds };
    const p = S().projects[project]; rounds.push(Object.assign(got, { status: p.status }));
    if (p.status !== 'done') return { ok: false, why: 'round_' + round + '_house_not_finished', missing: GOODS.filter(r => !got[r]), rounds };
    if (!got.logs || !got.wood || !got.stone) return { ok: false, why: 'round_' + round + '_not_extracted', missing: GOODS.filter(r => !got[r]), rounds };
    if (bought() !== bought0) return { ok: false, why: 'round_' + round + '_bought', rounds }; }
  return { ok: true, rounds, books: e.audit().length === 0 }; }
module.exports = { prove, ROUND };
