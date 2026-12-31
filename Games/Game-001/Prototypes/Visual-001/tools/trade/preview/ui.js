// The page: shows the trade view of the real game and sends the real commands. It decides nothing itself.
(function () {
  'use strict';
  const Tr = globalThis.EFTrade, $ = id => document.getElementById(id), api = { progression: EFEcoProgression, insight: EFEcoInsight, land: EFSetLand, content: EFSetContent };
  const NAME = { logs: 'Rundholz', wood: 'Bauholz', stone: 'Baustein', money: 'Geld', vegetables: 'Gemüse', timber: 'Stammholz', ore: 'Erz', steel: 'Stahl', iron: 'Eisen', fish: 'Fisch', grain: 'Getreide', bread: 'Brot', flour: 'Mehl' };
  const KIND = { home: 'Bauland', wood: 'Wald', stone: 'Felsen', farm: 'Ackerland', fish: 'Fischgrund' }, WORKS = { wood: 'forestry', stone: 'quarry' };
  const WHY = { no_money: 'Nicht genug Geld.', no_truck: 'Beide Lieferwagen sind unterwegs.', reserve: 'Die Geldreserve würde angegriffen.', auto_off: 'Der automatische Einkauf ist aus.', store_full: 'Das Lager ist voll, die Ladung wartet.', roads_closed: 'Die Straßen sind gesperrt.', own_production: 'Der eigene Betrieb liefert es.', next_second: 'Wird gleich bestellt.',
    no_site: 'Dafür fehlt ein eigenes Vorkommen.', not_discovered: 'Noch nicht entdeckt.', not_accessible: 'Erst einen Weg bauen.', no_land: 'Das Grundstück wird zuerst erschlossen. Bitte noch einmal tippen.', no_area: 'Auf dem Grundstück ist kein Platz.', locked: 'Dafür fehlt noch ein früherer Bauschritt.', too_few: 'Mindestmenge nicht erreicht.' };
  const why = c => WHY[c] || 'Geht gerade nicht (' + c + ').';
  let id, e, speed = 10, helper = true, message = '', rev = 0, last = 0;
  const key = () => 'ef-trade-preview-10e2-' + id, entry = () => EF_REGIONS.find(r => r.id === id);
  function save() { try { localStorage.setItem(key(), JSON.stringify({ at: Date.now(), helper, game: Tr.write(e.state(), ++rev) })); } catch (x) { message = 'Speichern ist in diesem Browser nicht möglich.'; } }
  function open(to, fresh) { id = to; message = ''; let old = null; try { old = fresh ? null : JSON.parse(localStorage.getItem(key())); } catch (x) { old = null; }
    const r = old && Tr.read(old.game); if (r && r.ok) { e = Tr.make({ state: r.state }); rev = r.revision; helper = old.helper; const away = Math.min(8 * 3600, Math.floor((Date.now() - old.at) / 1000)); if (away > 1) { e.advance(away); message = 'Während du weg warst: ' + time(away) + ' weitergerechnet.'; save(); } }
    else { if (old) message = 'Der gespeicherte Stand ließ sich nicht laden. Er bleibt erhalten, bis du „Neu“ tippst.'; e = Tr.make({ start: 'fresh', now: 0, region: entry().region }); rev = 0; if (!old) save(); }
    draw(); }
  const time = s => s >= 3600 ? Math.floor(s / 3600) + ' h ' + Math.floor(s % 3600 / 60) + ' min' : s >= 60 ? Math.floor(s / 60) + ' min ' + s % 60 + ' s' : s + ' s';
  function seconds(n) { for (let i = 0; i < n; i++) { if (helper && e.state().t % 10 === 0 && e.state().t > 0) { EFOldPlayer.look(api, e, EFVillagePlayer.PLAYERS.geschickt); EFVillagePlayer.care(api, e, EFVillagePlayer.PLAYERS.geschickt); } e.advance(1); } }
  const run = (name, args, ok) => { const r = e.run(name, args); message = r.ok ? ok || '' : why(r.error); save(); draw(); return r; };
  function build(type) { const p = e.run('plan', { type }); if (!p.ok) { message = why(p.error); return draw(); } const b = e.run('begin', { project: p.project }); if (b.ok) message = 'Der Bau beginnt.'; else { message = why(b.error); if (b.error === 'no_land') e.run('claim', { plot: b.plot }); e.run('cancel', { project: p.project }); } save(); draw(); }
  const button = (label, act, data, on, go) => '<button data-act="' + act + '" data-v="' + (data === undefined ? '' : data) + '"' + (go ? ' class="go"' : '') + (on === false ? ' disabled' : on === 'pressed' ? ' aria-pressed="true"' : '') + '>' + label + '</button>';
  function map(region) { const c = $('map'); if (!c) return; const G = entry().region.grid, seen = new Set(entry().region.cells), x = c.getContext('2d'); c.width = G.nx * 8; c.height = G.ny * 8;
    x.fillStyle = '#061d1f'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#3f6b4a'; for (const k of seen) x.fillRect(k % G.nx * 8, Math.floor(k / G.nx) * 8, 8, 8);
    const colour = { home: '#fff1d5', wood: '#77dfb2', stone: '#b9c3c9', farm: '#f5b640', fish: '#63b7e6' }; region.sites.forEach(s => { if (!s.discovered) return; const cells = entry().region.sites.find(q => q.id === s.id).cells; x.fillStyle = colour[s.kind]; x.globalAlpha = s.owned ? 1 : 0.45; for (const k of cells) x.fillRect(k % G.nx * 8 + 1, Math.floor(k / G.nx) * 8 + 1, 6, 6); x.globalAlpha = 1; }); }
  function draw() { const v = e.view(), T = e.trade(), S = e.state(), now = api.progression.now(e), steel = now.step ? '' : 'Der erste Stahl ist erreicht.';
    $('money').textContent = v.money + ' €'; $('clock').textContent = time(S.t);
    $('speed').innerHTML = [[0, 'Pause'], [1, '1×'], [10, '10×'], [60, '60×']].map(([n, l]) => button(l, 'speed', n, speed === n ? 'pressed' : true)).join(' ');
    let h = message ? '<p class="card warn">' + message + '</p>' : '';
    h += '<h2>Ziel</h2><div class="card"><h3>' + (steel || 'Nächster Schritt: ' + now.title) + '</h3><p class="m">Der Aufbauhelfer baut nach dem Spielplan und erschließt dafür Grundstücke. Er ist nur für diese Vorschau da.</p><div class="acts">' + button('Aufbauhelfer ' + (helper ? 'an' : 'aus'), 'helper', '', helper ? 'pressed' : true) + (steel ? '' : button('Selbst bauen: ' + now.title, 'build', now.step, !now.project, true)) + button('Neu beginnen', 'new') + '</div></div>';
    h += '<h2>Handel</h2><div class="card"><table><tr><th>Ware</th><th>Lager</th><th>eigen/min</th><th>Einkauf</th><th>Verkauf</th><th>fehlt</th></tr>' + T.goods.map(g => '<tr><td>' + g.name + '</td><td>' + T.supply[g.res].stock + '</td><td>' + T.supply[g.res].perMinute + '</td><td>' + g.buy + ' €</td><td>' + g.sell + ' €</td><td' + (g.missing ? ' class="warn"' : '') + '>' + g.missing + '</td></tr>').join('') + '</table>';
    h += T.goods.map(g => '<div class="row"><span>' + g.name + '</span><span>' + [5, T.load].map(n => button(n + ' für ' + n * g.buy + ' €', 'buy', g.res + ':' + n, v.money >= n * g.buy && T.orders.length < T.trucks)).join(' ') + '</span></div>').join('');
    h += '<p class="m">Verkauft wird wie bisher automatisch aus dem Überschuss.</p><div class="acts">' + button('Automatisch einkaufen: ' + (T.auto ? 'an' : 'aus'), 'auto', '', T.auto ? 'pressed' : true) + '</div><div class="row"><span>Geldreserve: <b>' + T.keep + ' €</b></span><span>' + button('−20', 'keep', -20, T.keep > 0) + ' ' + button('+20', 'keep', 20) + '</span></div></div>';
    if (T.blocked.length) h += '<h2>Warum etwas wartet</h2><div class="card">' + T.blocked.map(b => '<p>' + (b.res ? NAME[b.res] + ': ' : '') + why(b.code) + '</p>').join('') + '</div>';
    h += '<h2>Unterwegs (höchstens ' + T.trucks + ')</h2><div class="card">' + (T.orders.map(o => '<div class="row"><span>' + o.n + ' ' + NAME[o.res] + ' – ' + (o.left > 0 ? 'noch ' + time(o.left) : 'wartet vor dem Lager') + '</span>' + (o.left > 0 ? button('Stornieren', 'cancel', o.id) : '') + '</div>').join('') || '<p class="m">Keine Lieferung.</p>') + '</div>';
    if (T.region) { h += '<h2>Gebiet</h2><div class="card"><canvas id="map" role="img" aria-label="Karte: entdecktes Land und Vorkommen"></canvas><p class="m">Grün: entdeckt (rund ein Viertel des Landes). Kräftige Farbe gehört dir, blasse ist nur entdeckt. Weiß Bauland, hellgrün Wald, grau Fels, gelb Acker, blau Fisch.</p>';
      const rest = T.region.sites.filter(s => !s.owned && s.kind !== 'home'), mine = T.region.sites.filter(s => s.owned); h += '<p>Dein Land: ' + mine.map(s => KIND[s.kind]).join(', ') + '</p>';
      h += rest.map(s => '<div class="row"><span>' + KIND[s.kind] + (s.discovered ? '' : ' (unentdeckt)') + '</span><span>' + (!s.discovered ? button('Erkunden (Test)', 'see', s.id) : !s.accessible ? button('Weg bauen ' + s.access + ' €', 'way', s.id, v.money >= s.access) : button('Land kaufen ' + s.price + ' €', 'land', s.id, v.money >= s.price)) + '</span></div>').join('');
      h += '<div class="acts">' + ['wood', 'stone'].filter(k => mine.some(s => s.kind === k) && !T.supply[k === 'wood' ? 'logs' : 'stone'].works).map(k => button(k === 'wood' ? 'Forstbetrieb bauen' : 'Steinbruch bauen', 'build', WORKS[k], true, true)).join('') + '</div></div>'; }
    const WHAT = { bought: 'bestellt', arrived: 'geliefert', sold: 'verkauft', cancelled: 'storniert', way: 'Weg gebaut', land: 'Land gekauft' };
    h += '<h2>Verlauf</h2><div class="card">' + (T.history.slice(-10).reverse().map(x => '<p class="m">' + time(x.t) + ': ' + (x.n ? x.n + ' ' + NAME[x.res] + ' ' : '') + (WHAT[x.what] || x.what) + (x.money ? ' (' + (x.money > 0 ? '+' : '') + x.money + ' €)' : '') + '</p>').join('') || '<p class="m">Noch nichts.</p>') + '</div>';
    $('main').innerHTML = h; if (T.region) map(T.region); }
  document.addEventListener('click', ev => { const b = ev.target.closest('button[data-act]'); if (!b || b.disabled) return; const act = b.dataset.act, v = b.dataset.v;
    if (act === 'speed') { speed = +v; return draw(); } else if (act === 'helper') { helper = !helper; save(); } else if (act === 'new') return open(id, true); else if (act === 'build') return build(v);
    else if (act === 'buy') { const [res, n] = v.split(':'); return run('import', { res, n: +n }, 'Bestellt.'); } else if (act === 'auto') return run('trade_set', { auto: !e.trade().auto }); else if (act === 'keep') return run('trade_set', { keep: Math.max(0, e.trade().keep + +v) });
    else if (act === 'cancel') return run('cancel_import', { order: v }, 'Storniert.'); else if (act === 'see') return run('region_discover', { site: v }, 'Entdeckt.'); else if (act === 'way') return run('region_access', { site: v }, 'Der Weg steht.'); else if (act === 'land') return run('region_acquire', { site: v }, 'Das Land gehört dir.');
    message = ''; draw(); });
  $('country').innerHTML = EF_REGIONS.map(r => '<option value="' + r.id + '">' + r.name + '</option>').join('');
  $('country').addEventListener('change', ev => open(ev.target.value));
  // not redrawn while a finger is down, or the tap would be lost
  let held = false; document.addEventListener('pointerdown', () => { held = true; }); for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, () => setTimeout(() => { held = false; }, 50));
  setInterval(() => { if (document.hidden || !speed) return; seconds(speed); if (++last % 5 === 0) save(); if (!held) draw(); }, 1000);
  globalThis.EF_TRADE_PAGE = { game: () => e, step: n => { seconds(n); save(); draw(); } };
  open(EF_REGIONS[0].id);
})();
