// ALPHA 10G.2 (K-129): "sell what nobody waits for, to save for a delivery" in the game joined with GameCore. node rule.cjs
'use strict';
const path = require('path'), { regionOf, fresh } = require('../../../alpha10/tests/kit.cjs'), SP = require('../../settlements/tests/player.cjs'), Di = require('../../economy/src/distribution.js'), kit = require('../../economy/tests/kit.cjs');
const api = { progression: require('../../economy/src/progression.js'), insight: require('../../economy/src/insight.js'), content: require('../../settlements/src/content.js'), land: require('../../settlements/src/land.js') };
const t = kit.runner('trade rule'), eq = (a, b) => ({ ok: JSON.stringify(a) === JSON.stringify(b), detail: JSON.stringify(a) + ' / ' + JSON.stringify(b) });
const w = regionOf('arid', 5), start = () => { const f = fresh(0); f.game.start({ record: w.record, region: w.region, first: false, now: 0 }); return f; };
const none = { process: { n: 0 }, build: { n: 0 }, contract: { n: 0 } };
// the rule asked directly, on a state where something to buy is waited for
const ask = (change, res) => { const f = start(), e = f.game.eco, C = e.catalog, S = JSON.parse(JSON.stringify(e.state())); S.projects.px = { id: 'px', type: 'house', status: 'active', auto: true, priority: 1, needs: { logs: 20 }, claims: [], built: {} };
  const X = { money: () => f.s.money }, want = JSON.parse(JSON.stringify(none)); f.s.money = 0; if (change) change({ S, X, want, f }); const r = C.extension.shares(S, C, res || 'stone', want, X); return r && r.sell === 100 ? 'sell' : 'keep'; };
t.test('short of money for a delivery: spare stone is sold, with GameCore', () => eq([start().game.eco.state().connected, ask()], [true, 'sell']));
t.test('the money is GameCore\'s: enough there, nothing is sold; the player\'s reserve counts on top', () => eq([ask(o => { o.f.s.money = 100000; }), ask(o => { o.f.s.money = 100000; o.S.ext.trade.keep = 200000; })], ['keep', 'sell']));
t.test('switched off, or wanted by a site, a works or a contract: kept', () => eq([ask(o => { o.S.ext.trade.auto = false; }), ask(o => { o.want.build.n = 3; }), ask(o => { o.want.process.n = 3; }), ask(o => { o.want.contract.n = 3; })], ['keep', 'keep', 'keep', 'keep']));
t.test('what a plan of the player needs is kept', () => eq(ask(o => { o.S.projects.py = { id: 'py', type: 'house', status: 'blueprint', auto: true, priority: 2, needs: { stone: 10 }, claims: [], built: {} }; }), 'keep'));
t.test('what is to be bought, what GameCore keeps and what has no price is never sold', () => eq([ask(null, 'logs'), ask(null, 'steel'), ask(null, 'ore')], ['keep', 'keep', 'keep']));
t.test('played to the first steel: books right, every sale paid once, every order once', () => { const f = start(), e = f.game.eco, r = SP.play(api, e, SP.PLAYERS.geschickt, 3 * 3600), S = e.state(), T = S.ext.trade, orders = T.history.filter(h => h.what === 'order').map(h => h.order);
  const booked = {}; for (const h of T.history) if (h.what === 'sold') booked[h.res] = (booked[h.res] || 0) + h.n; const over = Object.keys(booked).filter(k => booked[k] > ((S.flow['out:sold'] || {})[k] || 0));
  return eq([r.steel !== null, e.audit(), new Set(orders).size === orders.length, over, Object.keys(S.purse).length, f.s.money >= 0], [true, [], true, [], 0, true]); });
t.test('saved and loaded in the middle gives the same game', () => { const run = split => { const f = start(); let e = f.game.eco; SP.play(api, e, SP.PLAYERS.geschickt, 600); if (split) { const keep = JSON.parse(JSON.stringify(f.game.save())), s = JSON.parse(JSON.stringify(f.s)), g = fresh(0); Object.assign(g.s, s); g.game.load(keep); f.game = g.game; f.s = g.s; e = f.game.eco; } for (let i = 0; i < 600; i++) e.advance(1); return [e.state().flow, f.s.money]; }; return eq(run(true), run(false)); });
t.end();
