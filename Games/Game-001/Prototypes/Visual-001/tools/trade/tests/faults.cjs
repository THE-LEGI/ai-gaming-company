// The checks must notice planted faults. node faults.cjs [report.json]
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const T = 'src/trade.js', FAULTS = [
  ['buying is free', T, "if (!X.pay(cost)) return null;", "if (!X.pay(0)) return null;"],
  ['delivery at once', T, "left: TRADE.seconds, total", "left: 0, total"],
  ['closed roads do not matter', T, "if (!S.blocked) o.left--;", "o.left--;"],
  ['buying cheaper than selling', T, "logs: { buy: 5 }", "logs: { buy: 1 }"],
  ['refund in full and more', T, "refund: 80", "refund: 120"],
  ['the money set aside is spent', T, "money(X) - T.keep", "money(X)"],
  ['a delivery stays after unloading', T, "o.n -= n;", ""],
  ['no truck limit', T, "if (T.orders.length >= TRADE.trucks) return no('no_truck');", ""],
  ['forest where there is none', T, "if (!land.wood) {", "if (false) {"],
  ['what the land lacks can be built', T, "return { error: 'not_in_this_land'", "return null && { error: 'not_in_this_land'"],
  ['the stone step never counts', T, "S.given.push('quarry')", "0"],
  ['a double order passes the check', T, "new Set(T.orders.map(o => o.id)).size !== T.orders.length ||", ""],
  ['seen counts as owned', T, "s.kind === kind && s.owned).length", "s.kind === kind && s.discovered).length", 'region'],
  ['a site carries any number of works', T, ">= owns(T, NEEDS[type])) return", "< 0) return", 'region'],
  ['a stopped quarry still counts', T, "&& !f.closing && !f.paused &&", "&& !f.closing &&", 'region'],
  ['an owned site counts as production', T, "res === 'stone' ? running(S, 'quarry').length > 0", "res === 'stone' ? owns(of(S), 'stone') > 0", 'region'],
  ['own production does not end the import', T, "if (!local(S, 'stone')) {", "if (true) {", 'region'],
  ['land without a way', T, "if (!s.accessible) return no('not_accessible');", "", 'region'],
  ['the way is free', T, "if (!X.pay(s.access)) return", "if (!X.pay(0)) return", 'region'],
  ['an old game is joined whatever stands', T, "if (n > free.length) return no('ambiguous'", "if (false) return no('ambiguous'", 'region'],
  ['the lucky roll is not kept apart from the first world', T, "if (first !== false) return origin;", "if (first === null) return origin;", 'land'],
  ['an unready pit counts', T, "Pa.usable(p, S.t)).length; const T = of(S);", "p.owned).length; const T = of(S);", 'land'],
  ['developing is free', T, "if (!X.pay(p.develop)) return", "if (!X.pay(0)) return", 'land'],
  ['a waiting time that is over at once', T, "p.readyAt = S.t + p.seconds;", "p.readyAt = S.t;", 'land'],
  ['the delivery of an old save is lost', T, "Pa.sync(s, E); delete T.region.sites;", "Pa.sync(s, E); T.orders.length = 0; delete T.region.sites;", 'land'],
  ['a legacy plot gets a location', T, "works: {}, legacy: true });", "works: {} });", 'land'],
  ['planting without water', T, "if (!Pa.watered(p, S.t)) return no('no_water'); ", "", 'land'],
  ['the well is free', T, "if (!X.pay(p.water.cost)) return", "if (!X.pay(0)) return", 'land'],
  ['the well needs no time', T, "p.water.readyAt = S.t + p.water.seconds;", "p.water.readyAt = S.t;", 'land'],
  ['a damaged record brings bonuses', 'index.js', "const first = damaged || n === 0", "const first = !damaged && n === 0", 'land']
];
const out = FAULTS.map(([name, file, from, to, suite]) => { const r = spawnSync(process.execPath, [path.join(__dirname, (suite || 'check') + '.cjs')], { env: Object.assign({}, process.env, { EF_FAULT: JSON.stringify({ file, from, to }) }), encoding: 'utf8', timeout: 600000 }); const noticed = r.status !== 0 && !/fault text not found/.test(r.stderr); if (!noticed) console.log('NOT NOTICED: ' + name); return { name, noticed }; });
const n = out.filter(o => o.noticed).length; console.log('trade faults: ' + n + '/' + out.length); if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify({ noticed: n, total: out.length, faults: out }, null, 1)); process.exit(n === out.length ? 0 : 1);
