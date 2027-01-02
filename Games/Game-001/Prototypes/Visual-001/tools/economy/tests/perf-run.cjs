// The running economy and saving on comparable saved games (measurement, not a suite), Node on this machine.   node perf-run.cjs
'use strict'
const { stages, T0 } = require('../../../alpha10/tests/stages.cjs'), { fresh, G } = require('../../../alpha10/tests/kit.cjs')
const ms = (n, f) => { const t = process.hrtime.bigint(); for (let i = 0; i < n; i++) f(i); return Number(process.hrtime.bigint() - t) / 1e6 / n }
for (const s of stages('alpine', 6, [7200, 36000])) {
  const open = () => { const f = fresh(T0), raw = JSON.parse(s.text), state = G.deserialize ? G.deserialize(s.text, T0) : null; if (state) f.game = require('../../../alpha10/game.js')(G, state.state || state, require('../../../alpha10/tests/kit.cjs').libs); const got = f.game.load(raw); return { f, got } }
  const { f, got } = open(), g = f.game, eco = g.eco
  console.log('after', s.t / 3600, 'h: loaded', got && got.ok, 'save', Math.round(s.text.length / 1024), 'KB')
  console.log('  one quarter-second step', ms(2000, () => eco.advance(0.25)).toFixed(3), 'ms    writing the save', ms(200, () => g.save()).toFixed(3), 'ms')
  console.log('  catching up 8 hours away', ms(1, () => eco.absence(T0 + 8 * 3600e3)).toFixed(1), 'ms')
}
// the same in pieces of ten village-minutes, as a host would do it between pictures
{ const [s] = stages('alpine', 6, [7200]), f = fresh(T0); f.game.load(JSON.parse(s.text)); const c = f.game.eco.catching(T0 + 8 * 3600e3); let most = 0, n = 0, r = null; while (!r) { const t = process.hrtime.bigint(); r = c.step(600); most = Math.max(most, Number(process.hrtime.bigint() - t) / 1e6); n++ } console.log('8 hours away in', n, 'pieces, longest', most.toFixed(1), 'ms') }
