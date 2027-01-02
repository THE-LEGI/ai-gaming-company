// ALPHA 12 I5: the screen of the expeditions. In "Land": who is on the way, where one can go, what was reported. On "Dorf": what is new.
//   alphaExpeditionView({ game, say, save, refresh, redraw, dialog, map() -> Promise(areas), show(key), row, card, button, esc })
function alphaExpeditionView(o) {
  const { game, say, save, row, card, button, esc } = o
  const LAND = { meadow: 'Wiese', forest: 'Wald', hills: 'Hügel', mountain: 'Gebirge', marsh: 'Moor', dry: 'Trockenland', water: 'Gewässer' }
  const ITEM = { rope: 'Seil', warm_clothes: 'warme Kleidung', boots: 'Stiefel', water_skins: 'Wasserschläuche', boat: 'Boot' }
  const PHASE = { outbound: 'auf dem Hinweg', waiting: 'wartet auf dich', searching: 'sieht sich um', returning: 'auf dem Heimweg' }
  const OUTCOME = { explored: 'Gebiet erschlossen', unequipped: 'Ausrüstung fehlte, sicher umgekehrt', frightened: 'Etwas Unheimliches, sicher umgekehrt', recalled: 'Zurückgerufen' }
  const FRIGHT = { strange_lights: 'Sie sehen seltsame Lichter.', strange_noises: 'Sie hören unheimliche Geräusche.', old_bones: 'Sie finden alte Knochen.', dark_cave: 'Sie stehen vor einer dunklen Höhle.', rockfall: 'Steine sind vor ihnen abgerutscht.', thick_fog: 'Dichter Nebel zieht auf.', sand_storm: 'Ein Sandsturm zieht auf.', dark_shape: 'Im Wasser liegt ein dunkler Schatten.' }
  const FOUND = { herbs: 'Kräuter', old_path: 'ein alter Pfad', berries: 'Beeren', animal_tracks: 'Tierspuren', clay_bank: 'Lehm', viewpoint: 'ein Aussichtspunkt', spring: 'eine Quelle', reeds: 'Schilf', old_well: 'ein alter Brunnen', shells: 'Muscheln', driftwood: 'Treibholz',
    stone_circle: 'ein Steinkreis', ancient_oak: 'eine uralte Eiche', ruined_mill: 'eine verfallene Mühle', crystal_cave: 'eine Kristallhöhle', sunken_bell: 'eine versunkene Glocke', painted_rock: 'ein bemalter Fels', old_wreck: 'ein altes Wrack' }
  const ERR = { party_size: 'Wähle eine bis vier Personen.', not_of_age: 'Nur Erwachsene unter 65 können gehen.', already_away: 'Diese Person ist schon unterwegs.', child_alone: 'So bliebe ein Kind allein. Ein Erwachsener der Familie muss hier bleiben.', not_reachable: 'Dorthin führt gerade kein Weg.', not_enough_food: 'Im Lager ist nicht genug Proviant. Schalte den Proviant aus.', no_money: 'Es fehlt Geld.', not_possible: 'Das geht jetzt nicht mehr.', nothing_to_decide: 'Es ist nichts mehr zu entscheiden.' }
  const NEWS = { decision: 'Eine Gruppe wartet auf deine Entscheidung.', returned: 'Eine Gruppe ist zurück.', rare: 'Eine Gruppe ist zurück – mit einer seltenen Entdeckung!' }
  const why = r => ERR[r.error] || 'Das geht gerade nicht (' + r.error + ').'
  const span = s => { const m = Math.max(1, Math.round(s / 60)), h = Math.floor(m / 60); return h ? h + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '') : m + ' min' }
  // where it lies on the screen, seen from home: the picture shows the map turned by 45 degrees
  const WAY = ['rechts', 'rechts unten', 'unten', 'links unten', 'links', 'links oben', 'oben', 'rechts oben']
  const toward = a => { const h = game.explore.home(), dx = a.x - h.x, dy = a.y - h.y; return WAY[(Math.round(Math.atan2(dx + dy, dx - dy) / (Math.PI / 4)) + 8) % 8] }
  let picked = null, food = true, all = false, asking = false, failed = false
  const who = new Set()
  const reset = () => { picked = null; who.clear(); food = true; all = false; failed = false }

  // the map of the country is worked out the first time somebody looks, then it lies in the save
  function ask() {
    if (asking || failed) return
    asking = true
    o.map().then(areas => { asking = false; const r = game.explore.open(areas); if (r.ok) save(); else failed = true; o.redraw() })
      .catch(() => { asking = false; failed = true; o.redraw() })
  }
  const names = list => list.join(', ')
  function away() {
    return game.explore.expeditions().map(e => {
      const options = game.explore.options(e.id)
      const note = PHASE[e.phase] + ' · seit ' + span(e.since) + (e.terrain ? ' · ' + LAND[e.terrain] : '') + (e.fright ? '. ' + FRIGHT[e.fright] : '')
      const act = options.length ? options.map(q => button('ex:do:' + e.id + ':' + q.id, q.id === 'return' ? 'Sicher umkehren' : q.id === 'fund' ? 'Zusatzgeld · ' + q.money : 'Mutig weiter', q.id === 'return' ? '' : 'can')).join('')
        : e.phase !== 'returning' ? button('ex:recall:' + e.id, 'Zurückrufen') : ''
      return row(names(e.names), note, act, 'ex:' + e.id)
    }).join('')
  }
  function chosen(a) {
    const X = game.explore, free = X.residents()
    for (const id of who) if (!free.some(p => p.id === id)) who.delete(id)
    const chips = free.map(p => '<button data-v="ex:who:' + esc(p.id) + '" aria-pressed="' + who.has(p.id) + '">' + esc(p.name) + ' · ' + p.age + '</button>').join('')
    const q = who.size ? X.plan(a.id, [...who], food) : null
    let info = '<p class="sub">Wähle bis zu vier Erwachsene.</p>', shop = '', go = ''
    if (q && !q.ok) info = '<p class="sub">' + esc(why(q)) + '</p>'
    else if (q) {
      shop = q.buy.map(b => row(ITEM[b.item] + ' fehlt', 'Gehört danach dem Dorf. Ohne kehren sie um.', button('ex:buy:' + b.item, 'Kaufen · ' + b.price, 'can'))).join('')
      info = '<p class="sub">Hin und zurück etwa ' + span(2 * q.travel + q.search) + '. ' + (!food || q.forage ? 'Ohne Proviant sammeln sie unterwegs, das dauert länger.' : q.stores ? q.food + ' Rationen aus dem Lager.' : 'Für ' + q.food + ' Rationen reicht das Lager nicht.') + '</p>'
      go = button('ex:go', 'Losschicken', 'can')
    }
    return '<div class="vchips">' + chips + '</div>' + '<div class="vchips"><button data-v="ex:food" aria-pressed="' + food + '">Proviant mitnehmen</button></div>' + shop + info + (go ? '<div class="vchips">' + go + '</div>' : '')
  }
  function places() {
    const list = game.explore.targets(), shown = all ? list : list.slice(0, 5)
    if (picked && !list.some(a => a.id === picked)) picked = null
    const pick = picked && list.find(a => a.id === picked)
    if (pick && !shown.includes(pick)) shown.push(pick)
    return shown.map(a => {
      const note = a.distance + (a.distance === 1 ? ' Wegstück' : ' Wegstücke') + (a.needs.length ? ' · braucht ' + a.needs.map(i => ITEM[i]).join(' und ') : '')
      return row(LAND[a.terrain] + ', ' + toward(a), note, button('ex:show:' + a.id, 'Zeigen') + button('ex:pick:' + a.id, a.id === picked ? 'Schließen' : 'Wählen', a.id === picked ? '' : 'can'), 'ex:' + a.id) + (a.id === picked ? chosen(a) : '')
    }).join('') + (list.length > 5 ? '<div class="vchips">' + button('ex:all', all ? 'Nur die nächsten' : 'Alle ' + list.length + ' Orte') + '</div>' : '')
  }
  const found = notes => notes.filter(n => /^(find|rare):/.test(n)).map(n => FOUND[n.slice(5)] || n.slice(5))
  function reports() {
    return game.explore.reports().map(r => row(OUTCOME[r.outcome] || r.outcome, names(r.names) + (r.outcome === 'explored' ? ' · ' + LAND[r.terrain] : '') + (found(r.notes).length ? ' · gefunden: ' + found(r.notes).join(', ') : '') + (r.funded ? ' · Zusatzgeld ' + r.funded : ''), '')).join('')
  }
  function land() {
    const X = game.explore
    if (X.problem()) return card('Erkundung', '<p class="note">' + (X.problem() === 'newer_save' ? 'Die Erkundungen stammen aus einer neueren Version.' : 'Die Erkundungen lassen sich nicht lesen.') + ' Sie bleiben unverändert gespeichert.</p>')
    if (!X.ready()) {
      ask()
      return card('Erkundung', failed ? '<p class="note">Die Karte ließ sich nicht vorbereiten.</p>' + '<div class="vchips">' + button('ex:retry', 'Noch einmal') + '</div>' : '<p class="note">Die Karte wird vorbereitet …</p>')
    }
    const gone = away(), told = reports()
    return (gone ? card('Unterwegs', gone) : '') + card('Erkunden', places() || '<p class="note">Zurzeit führt nirgends ein neuer Weg hin.</p>') + (told ? card('Berichte', told) : '')
  }
  function news() {
    const X = game.explore
    return card('Neuigkeiten', X.notices().slice(0, 3).map(n => row(NEWS[n.type] || 'Neues von unterwegs.', '', button('ex:open', 'Ansehen') + (n.type === 'decision' ? '' : button('ex:seen:' + n.n, 'Gelesen', 'can')), 'ex:news:' + n.n)).join(''))
  }
  // said once when something new arrives while the game is open
  let heard = null
  function fresh() {
    const list = game.explore && game.explore.ready() ? game.explore.notices() : [], top = list.length ? list[list.length - 1].n : 0
    const news = heard !== null && top > heard ? NEWS[list[list.length - 1].type] : ''
    heard = game.explore && game.explore.ready() ? Math.max(top, heard || 0) : null
    return news
  }
  // for the summary after time away
  const summary = () => game.explore ? game.explore.notices().slice(0, 3).map(n => NEWS[n.type]).join('\n') : ''

  function press(act) {
    const X = game.explore, [, a, ...rest] = act.split(':'), v = rest.join(':')
    const done = (r, good) => { say(r.ok ? good : why(r)); if (r.ok) save(); o.refresh(); return r }
    if (a === 'pick') { picked = picked === v ? null : v; who.clear(); food = true }
    else if (a === 'who') { if (who.has(v)) who.delete(v); else if (who.size < 4) who.add(v); else say(ERR.party_size) }
    else if (a === 'food') food = !food
    else if (a === 'all') all = !all
    else if (a === 'retry') failed = false
    else if (a === 'show') return o.show('area:' + v)
    else if (a === 'buy') return done(X.buy(v), ITEM[v] + ' gekauft.')
    else if (a === 'go') { const r = X.start(picked, [...who], food); if (r.ok) { picked = null; who.clear() } return done(r, 'Die Gruppe ist unterwegs.') }
    else if (a === 'recall') return done(X.recall(v), 'Sie kehren um.')
    else if (a === 'do') { const [id, choice] = v.split(':'); return done(X.decide(id, choice), choice === 'return' ? 'Sie kehren um.' : 'Sie gehen weiter.') }
    else if (a === 'seen') return done(X.acknowledge(+v), 'Gelesen.')
    o.redraw()
  }
  return { land, news, fresh, press, reset, summary }
}
if (typeof module !== 'undefined') module.exports = alphaExpeditionView
