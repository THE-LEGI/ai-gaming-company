// ALPHA 10G: the screen part "Dorf" - people, stores, building, land and trade. It only shows the views of the economy and presses its commands.
//   alphaVillage({ $, game, say, dialog, save, spot(type), show(key), refresh, lib: { Text, Progression, Insight, Parcels } })
function alphaVillage(o) {
  const { $, game, say, save, lib } = o
  const WORKS = ['forestry', 'quarry', 'farm', 'fishing_hut', 'grain_field']
  const NAME = { logs: 'Rundholz', wood: 'Bauholz', stone: 'Baustein', steel: 'Stahl', ore: 'Eisenerz', money: 'Geld', vegetables: 'Gemüse', grain: 'Getreide', flour: 'Mehl', bread: 'Brot', fish: 'Fisch' }
  const BUILD = { iron_mine: 'Altes Eisenbergwerk öffnen', bridge_wood: 'Holzbrücke', road_stone: 'Steinstraße' }
  const WAIT = { project_paused: 'Pausiert.', needs_building: 'Zuerst fehlt ein anderes Bauwerk.', money: 'Es fehlt Geld.', ready: 'Kann beginnen.', clearing: 'Der Platz wird geräumt.', crew: 'Die Bauleute sind noch woanders.', roads: 'Die Wege sind gesperrt.', on_the_way: 'Material ist unterwegs.', arrived: 'Material ist da.', by_hand: 'Stahl muss von Hand bestellt werden.', no_maker: 'Niemand stellt das her.', steel_share: 'Wartet auf Stahl.', share: 'Die Verteilung schickt nichts zur Baustelle.', paused: 'Der Betrieb ist ausgeschaltet.', vehicles: 'Alle Wagen sind unterwegs.', nature: 'Der Wald wächst nach.', input: 'Dem Betrieb fehlt Nachschub.', goes_elsewhere: 'Die Ware geht gerade woandershin.', rate: 'Die Herstellung läuft.' }
  const STATUS = { working: 'arbeitet', no_input: 'wartet auf Nachschub', no_room: 'Lager voll', paused: 'ausgeschaltet', no_workers: 'niemand frei' }
  const SITE = { wood: 'Waldstück', stone: 'Steinvorkommen', farm: 'Ackerland', fish: 'Fischgrund', home: 'Bauland' }
  const METHOD = { pit: 'Tiefbruch', irrigated_forest: 'Bewässerter Forst', well_forest: 'Brunnenforst', well_farm: 'Brunnenfeld' }
  const ERR = { no_truck: 'Beide Lieferwagen sind unterwegs.', reserve: 'Die Geldreserve würde angegriffen.', no_site: 'Dafür fehlt ein eigenes, erschlossenes Vorkommen.', not_discovered: 'Noch nicht entdeckt.', not_accessible: 'Erst einen Weg bauen.', not_owned: 'Das Land gehört dir noch nicht.', no_water: 'Zuerst braucht es Wasser: bohre den Brunnen.', no_place: 'Dafür ist kein freier Bauplatz da.', unknown_site: 'Dieses Grundstück gibt es nicht.' }
  const why = code => lib.Text.ERR[code] || ERR[code] || 'Das geht gerade nicht (' + code + ').'
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  const n = v => Math.floor(v).toLocaleString('de-DE')
  const button = (act, label, cls) => '<button data-v="' + esc(act) + '"' + (cls ? ' class="' + cls + '"' : '') + '>' + esc(label) + '</button>'
  const row = (title, note, buttons, key) => '<div class="vrow"' + (key ? ' data-key="' + esc(key) + '"' : '') + '><div><b>' + esc(title) + '</b>' + (note ? '<div class="sub">' + esc(note) + '</div>' : '') + '</div><div class="vact">' + buttons + '</div></div>'
  const card = (title, body) => body ? '<div class="card"><h2>' + esc(title) + '</h2>' + body + '</div>' : ''
  const open = {}
  const more = (id, title, body) => body ? '<details data-d="' + id + '"' + (open[id] ? ' open' : '') + '><summary>' + esc(title) + '</summary>' + body + '</details>' : ''
  let shown = '', focus = null

  // ---- ALPHA 11D: households and residents (tools/identity). Nothing is changed from here; it only shows what is known of each person.
  const SEASON = { spring: 'Frühling', summer: 'Sommer', autumn: 'Herbst', winter: 'Winter' }
  const TRAIT = { curious: 'neugierig', cautious: 'vorsichtig', adventurous: 'abenteuerlustig', creative: 'kreativ', sociable: 'gesellig', helpful: 'hilfsbereit', nature_loving: 'naturverbunden', ambitious: 'ehrgeizig', home_loving: 'häuslich', dreamy: 'verträumt', patient: 'geduldig', independent: 'eigenständig' }
  const INTEREST = { reading: 'Lesen', gardening: 'Gärtnern', cooking: 'Kochen', music: 'Musik', woodwork: 'Holzarbeit', hiking: 'Wandern', stargazing: 'Sterne', fishing: 'Angeln', games: 'Spiele', animals: 'Tiere', maps: 'Karten', mending: 'Reparieren' }
  const CRAFT = { farmer: 'Landwirtschaft', forester: 'Forstarbeit', sawyer: 'Sägewerk', stonemason: 'Steinarbeit', builder: 'Bauen', miner: 'Bergbau', smelter: 'Schmelzen', fisher: 'Fischen', carrier: 'Transport', scout: 'Erkunden' }
  const WISH = { garden: 'ein eigener Garten', bigger_home: 'ein größeres Haus', see_far: 'einmal weit ins Land sehen', bench_by_water: 'eine Bank am Wasser', workshop: 'eine eigene Werkstatt', village_feast: 'ein Dorffest' }
  let house = null, person = null       // what is opened
  const day = d => { const c = lib.Calendar.date(d); return 'Tag ' + c.day + ' im ' + SEASON[c.season] + (c.year ? ', Jahr ' + (c.year + 1) : '') }
  const birthday = (born, today) => { const b = lib.Clock.birthday(born, today), left = b.day - today
    return left === 0 ? 'heute' : 'in ' + left + (left === 1 ? ' Tag' : ' Tagen') + ' (' + SEASON[b.season] + ', Tag ' + b.dayOfSeason + ')' }
  function memory(m, R, view) {
    if (m.type === 'built') { const p = view.projects.find(q => q.id === m.key); return 'Beim Bau dabei' + (p ? ': ' + (BUILD[p.type] || p.name) : '') }
    return { moved_in: 'Eingezogen', relocated: 'Umgezogen', departed: 'Weggezogen' }[m.type] || 'Erlebtes'
  }
  function about(id, R, view, today) {
    const p = R.view(id, { day: today }), names = list => list.map(i => R.fullName(i)).join(', '), words = (list, table) => list.map(k => table[k] || k).join(', ')
    const lines = [['Geburtstag', birthday(R.person(id).born, today)], ['Wesen', words(p.traits, TRAIT)], ['Mag', words(p.interests, INTEREST)], ['Begabt für', words(p.talents, CRAFT)],
      ['Wunsch', p.wish && p.wishFulfilled === null ? WISH[p.wish] : ''], ['Paar mit', p.partner ? R.fullName(p.partner) : ''], ['Eltern', names(p.parents)], ['Kinder', names(p.children)], ['Geschwister', names(p.siblings)], ['Befreundet mit', names(p.friends)],
      ['Erinnerungen', p.memories.slice(-6).map(m => memory(m, R, view) + ' (' + day(m.day) + ')').join('; ')]]
    return '<div class="vperson">' + lines.filter(l => l[1]).map(l => '<div class="sub"><b>' + l[0] + ':</b> ' + esc(l[1]) + '</div>').join('') + '</div>'
  }
  function residents(view) {
    const problem = game.residentsProblem()
    if (problem) return '<p class="note">' + (problem === 'newer_save' ? 'Die Bewohner stammen aus einer neueren Version.' : 'Die Bewohner lassen sich nicht lesen.') + ' Sie bleiben unverändert gespeichert.</p>'
    const R = game.residents()
    if (!R) return ''
    const now = game.calendar(), today = now.day, homes = game.households()
    let next = null
    for (const h of homes) for (const id of h.members) { const at = lib.Clock.birthday(R.person(id).born, today).day; if (!next || at < next.day) next = { day: at, id } }
    const list = homes.map((h, i) => {
      const families = [...new Set(h.members.map(id => R.person(id).family))], opened = house === h.id
      const head = row('Familie ' + families.join(', ').replace(/, ([^,]*)$/, ' und $1'), 'Haushalt ' + (i + 1) + ' · ' + h.size + (h.size === 1 ? ' Person' : ' Personen') + ' · ' + h.workers + ' arbeiten' + (h.home ? '' : ' · ohne eigenes Haus'),
        button('house:' + h.id, opened ? 'Schließen' : 'Ansehen') + (opened && h.home ? button('show:' + h.home, 'Zeigen') : ''), 'house:' + h.id)
      if (!opened) return head
      return head + h.members.map(id => {
        const p = R.view(id, { day: today }), full = person === id
        return row(p.name, p.age + (p.age === 1 ? ' Jahr' : ' Jahre'), button('person:' + id, full ? 'Weniger' : 'Mehr'), 'who:' + id) + (full ? about(id, R, view, today) : '')
      }).join('')
    }).join('')
    return '<p class="sub">Heute: Tag ' + now.dayOfSeason + ' im ' + SEASON[now.season] + ', Jahr ' + (now.year + 1) + '.' + (next ? ' Nächster Geburtstag: ' + esc(R.fullName(next.id)) + ', ' + birthday(R.person(next.id).born, today) + '.' : '') + '</p>' + list
  }

  // ---- the next step of the way to steel, in words
  function goal() {
    const eco = game.eco, step = lib.Progression.now(eco), v = game.settlement()
    if (game.steelworks()) return { title: 'Das Eisenwerk läuft', text: 'Baue dein Dorf und die Stahlproduktion weiter aus.', p: 1 }
    const done = lib.Progression.CHAPTERS.flatMap(c => c.steps), k = done.filter(game.finished).length
    const hint = v && lib.Text.hint(v, step)
    // stone that nothing in the country breaks yet: said first, the general word "nobody makes it" would leave the player without a way
    const starved = step && !game.view().facilities.some(f => f.def === 'quarry' && !f.paused) && game.view().projects.find(p => p.status === 'active' && p.res.stone && p.res.stone.missing > 0 && !p.res.stone.transit)
    const ordered = (game.trade().orders || []).some(q => q.res === 'stone')
    if (starved && !ordered) return { title: (BUILD[starved.type] || starved.name) + ': Baustein fehlt', text: 'Bestelle ihn unter „Handel“ – oder erschließe ein Steinvorkommen unter „Land“ und baue einen Steinbruch.', p: k / done.length, type: step.step }
    if (hint && hint.level <= 3) return { title: hint.title, text: hint.text, p: k / done.length }
    if (!step) return { title: 'Weiter so', text: '', p: 1 }
    const ground = needed(step.step, v)
    const view = game.view(), type = step.step, b = view.blueprints.find(x => x.type === type), project = view.projects.find(p => p.type === type && !['done', 'gone'].includes(p.status))
    const name = BUILD[type] || b.name + ' bauen'
    if (ground) return { title: 'Nächster Schritt: ' + name, text: 'Zuerst brauchst du das Gebiet „' + ground.name + '“. ' + lib.Text.plot(ground) + '. Du findest es unter „Land“.', p: k / done.length, type, plot: ground.key }
    if (project) {
      const reasons = lib.Insight.why(eco, project.id), r = reasons[0]
      let text = r ? (WAIT[r.code] || '') + (r.res ? ' (' + (NAME[r.res] || r.res) + ')' : '') : 'Die Bauleute arbeiten.'
      if (r && r.code === 'money') text = 'Es fehlt Geld. Deine Betriebe verkaufen, was übrig ist.'
      return { title: name + ': ' + project.percent + ' %', text, p: (k + project.percent / 100) / done.length, type }
    }
    const needs = Object.entries(b.needs).map(([r, q]) => q + ' ' + (NAME[r] || r)).join(', ')
    return { title: 'Nächster Schritt: ' + name, text: 'Braucht ' + needs + '. Tippe unter „Bauen“ auf den Knopf; das Material wird geliefert, sobald es da ist.', p: k / done.length, type }
  }

  // the area of the village a step stands on, as long as it is not the player's
  function needed(type, v) {
    const land = v && lib.Content.LAND[type]
    if (!land) return null
    if (v.plots.some(p => p.owned && lib.Land.PLOTS[p.key].kinds[0] === land[0])) return null
    return v.plots.find(p => !p.owned && lib.Land.PLOTS[p.key].kinds[0] === land[0]) || null
  }
  // the areas of the village around the works, bought as a whole
  function areas(v) {
    if (!v) return ''
    const next = lib.Progression.now(game.eco)
    return v.plots.filter(p => !p.owned && p.key !== 'home' && (p.free || p.access && p.access.near || next && needed(next.step, v) === p)).map(p => {
      const open = p.needs.ok && p.access.ok
      const note = lib.Text.plot(p) + (p.needs.ok ? '.' : '. Es fehlt: ' + lib.Text.needs(p.needs).filter(q => !q.ok).map(q => q.text).join(', ') + '.')
      return row('Gebiet ' + p.name, note, open ? button('claim:' + p.key, p.price ? 'Kaufen · ' + p.price : 'Nehmen', 'can') : '', p.key)
    }).join('')
  }
  function stocks(view, v) {
    const items = ['logs', 'wood', 'stone', 'vegetables', 'steel'].filter(r => view.res[r] && (view.res[r].stock || r !== 'steel' && r !== 'stone'))
    return '<div class="vstock">' + items.map(r => '<span><b>' + n(view.res[r].stock) + '</b><small>' + NAME[r] + '</small></span>').join('') +
      (v ? '<span><b>' + v.people + ' / ' + v.capacity + '</b><small>Bewohner</small></span>' : '') + '</div>'
  }
  function projects(view) {
    return view.projects.filter(p => !['done', 'gone'].includes(p.status)).map(p => {
      const reasons = lib.Insight.why(game.eco, p.id), missing = Object.entries(p.res).filter(([, q]) => q.missing > 0).map(([r, q]) => n(q.missing) + ' ' + (NAME[r] || r)).join(', ')
      const note = (p.status === 'blueprint' ? 'Geplant. ' : p.percent + ' % · ' + p.phaseName + '. ') + (reasons.length ? WAIT[reasons[0].code] || '' : '') + (missing ? ' Fehlt: ' + missing + '.' : '')
      const act = p.status === 'blueprint' ? button('begin:' + p.id, 'Bau beginnen', 'can') : p.status === 'active' ? button('pause:' + p.id, 'Pause') : p.status === 'paused' ? button('resume:' + p.id, 'Weiter', 'can') : ''
      return row(BUILD[p.type] || p.name, note, act + (['blueprint', 'active', 'paused'].includes(p.status) ? button('cancel:' + p.id, 'Abbrechen') : ''), p.id) + (p.status === 'blueprint' ? '' : '<progress max="100" value="' + p.percent + '"></progress>')
    }).join('')
  }
  // what can be planned now: unlocked, not yet there (or may be built again), nothing that the next steps would hide
  function offers(view) {
    const have = new Set(view.projects.filter(p => !['done', 'gone'].includes(p.status)).map(p => p.type))
    const step = lib.Progression.now(game.eco)
    const list = view.blueprints.filter(b => b.unlocked && !b.exists && !have.has(b.type) && !(b.type === 'iron_mine' && game.steelworks()))
    list.sort((a, b) => (step && b.type === step.step ? 1 : 0) - (step && a.type === step.step ? 1 : 0))
    const line = b => row(BUILD[b.type] || b.name, Object.entries(b.needs).map(([r, q]) => q + ' ' + (NAME[r] || r)).join(' · '), button('build:' + b.type, 'Bauen', step && b.type === step.step ? 'can' : ''), 'offer:' + b.type)
    return list.slice(0, 3).map(line).join('') + more('allbuild', 'Weitere Bauwerke (' + Math.max(0, list.length - 3) + ')', list.slice(3).map(line).join(''))
  }
  function works(view) {
    return view.facilities.filter(f => !['mine', 'smelter'].includes(f.def)).map(f => row(f.name + (f.level ? ' · Stufe ' + f.level : ''), STATUS[f.status] || f.status,
      (f.upgrade ? button('upgrade:' + f.id, 'Ausbauen ' + n(f.upgrade), view.money >= f.upgrade ? 'can' : '') : '') + button((f.paused ? 'on:' : 'off:') + f.id, f.paused ? 'Einschalten' : 'Aus') + button('show:' + f.id, 'Zeigen'), f.id)).join('')
  }
  function land() {
    const t = game.state().t, list = game.parcels().filter(p => p.discovered && p.kind !== 'home' && !p.legacy)
    const label = p => (METHOD[p.method] || SITE[p.kind]) + (p.owned ? ' (dein Land)' : '')
    return list.map(p => {
      const w = p.water && p.water.source === 'well' ? p.water : null
      let note = '', act = ''
      if (!p.accessible) { note = 'Entdeckt. Ein Weg kostet ' + p.access + ' Geld.'; act = button('access:' + p.id, 'Weg bauen') }
      else if (!p.owned) { note = 'Erreichbar. Das Land kostet ' + p.price + ' Geld.'; act = button('acquire:' + p.id, 'Kaufen') }
      else if (w && w.readyAt === null) { note = 'Braucht einen ' + (o.game.deep(w) ? 'tiefen ' : '') + 'Brunnen.'; act = button('well:' + p.id, 'Brunnen · ' + w.cost + ' Geld', 'can') }
      else if (w && t < w.readyAt) note = 'Der Brunnen wird gebohrt.'
      else if (p.develop && p.readyAt === null) { note = 'Muss erst angelegt werden.'; act = button('develop:' + p.id, 'Anlegen · ' + p.develop + ' Geld', 'can') }
      else if (p.develop && t < p.readyAt) note = 'Fertig in ' + lib.Text.span(p.readyAt - t) + '.'
      else { const used = Object.keys(p.works).length; note = used ? 'Wird genutzt.' : 'Bereit für ' + ({ wood: 'einen Forstbetrieb', stone: 'einen Steinbruch', farm: 'einen Hof', fish: 'eine Fischerhütte' }[p.kind]) + '.' }
      return row(label(p), note, act, p.id)
    }).join('')
  }
  function trade() {
    const T = game.trade()
    if (!T || !T.region) return ''
    return '<p class="note">Was dein Land gerade nicht liefert, kommt mit dem Lieferwagen. Kaufen ist teurer als verkaufen.</p>' +
      T.goods.map(g => row(g.name + (g.missing ? ' · fehlt' : ''), g.local ? 'Du stellst es selbst her.' : '10 Stück für ' + g.buy * T.load + ' Geld', button('import:' + g.res, 'Bestellen', g.missing ? 'can' : ''))).join('') +
      row('Selbst einkaufen', T.auto ? 'Das Fehlende wird von selbst bestellt.' : 'Du bestellst selbst.', button('auto', T.auto ? 'Ausschalten' : 'Einschalten')) +
      (T.orders.length ? '<p class="sub">Unterwegs: ' + esc(T.orders.map(q => q.n + ' ' + NAME[q.res]).join(', ')) + '</p>' : '')
  }
  function people(v, view) {
    if (!v) return ''
    return row(v.town.name || 'Dorf', v.employed + ' von ' + v.workforce + ' arbeiten · Zufriedenheit ' + Math.round(v.satisfaction === undefined ? v.mood.value || 0 : v.satisfaction) + ' · ' + lib.Text.reserves(v), '') +
      '<p class="sub">' + esc(lib.Text.why(v, null)) + '</p>' +
      row('Spielweise', v.assistant.on ? 'Gemütlich: Häuser und Essen plant ein Helfer mit.' : 'Normal: Du entscheidest selbst.', button('cozy', 'Gemütlich', v.assistant.on ? 'can' : '') + button('normal', 'Normal', v.assistant.on ? '' : 'can')) + residents(view)
  }

  function render() {
    if (!game.ready()) return
    const view = game.view(), v = game.settlement()
    const html = stocks(view, v) + card('Baustellen', projects(view)) + card('Bauen', offers(view)) + card('Betriebe', works(view)) +
      '<div class="card">' + more('people', 'Bewohner', people(v, view)) + more('land', 'Land', areas(v) + land()) + more('trade', 'Handel', trade()) + '</div>'
    if (html === shown) return
    shown = html
    const el = $('village')
    el.innerHTML = html
    for (const d of el.querySelectorAll ? el.querySelectorAll('details') : []) d.ontoggle = () => { open[d.dataset.d] = d.open }
    mark()
  }
  function mark() {
    const el = focus && $('village').querySelector && $('village').querySelector('[data-key="' + focus + '"]')
    if (el) el.classList.add('picked')
  }

  // ---- buttons
  function run(name, args, good) {
    const r = game.run(name, args)
    say(r.ok ? good || 'Erledigt.' : why(r.error) + (r.error === 'no_land' ? ' Unter „Land“ kannst du es kaufen.' : ''))
    if (r.ok) save()
    shown = ''; o.refresh()
    return r
  }
  let seeking = false
  async function build(type) {
    if (seeking) return
    seeking = true
    let where = null
    if (!WORKS.includes(type)) { say('Ein Bauplatz wird gesucht …'); where = await o.spot(type) }
    seeking = false
    const p = game.run('plan', where ? { type, at: { x: where.x, y: where.y, ref: type } } : { type })
    if (!p.ok) return say(why(p.error))
    if (where) game.places[p.project] = [where.x, where.y]
    const b = game.run('begin', { project: p.project })
    say(b.ok ? 'Der Bau beginnt.' : 'Geplant. ' + why(b.error))
    save(); shown = ''; o.refresh(); o.show(p.project)
  }
  function press(act) {
    const [a, ...rest] = act.split(':'), v = rest.join(':')
    if (a === 'build') return build(v)
    if (a === 'begin') return run('begin', { project: v }, 'Der Bau beginnt.')
    if (a === 'pause' || a === 'resume') return run(a, { project: v })
    if (a === 'cancel') return o.dialog('Bau abbrechen?', 'Ein Teil des verbauten Materials geht verloren.', { no: ['Weiterbauen'], yes: ['Abbrechen', () => { run('cancel', { project: v }, 'Abgebrochen.') }] })
    if (a === 'upgrade') return run('upgrade', { facility: v }, 'Ausgebaut.')
    if (a === 'on' || a === 'off') return run('facility', { id: v, paused: a === 'off' })
    if (a === 'show') return o.show(v)
    if (a === 'house' || a === 'person') {
      if (a === 'house') { house = house === v ? null : v; person = null } else person = person === v ? null : v
      shown = ''; return render()
    }
    if (a === 'claim') return run('claim', { plot: v }, 'Das Gebiet gehört dir.')
    if (a === 'access') return run('region_access', { site: v }, 'Der Weg ist gebaut.')
    if (a === 'acquire') return run('region_acquire', { site: v }, 'Das Land gehört dir.')
    if (a === 'develop') return run('region_develop', { site: v }, 'Die Arbeiten beginnen.')
    if (a === 'well') return run('region_well', { site: v }, 'Der Brunnen wird gebohrt.')
    if (a === 'import') return run('import', { res: v, n: 10 }, 'Bestellt.')
    if (a === 'auto') return run('trade_set', { auto: !game.trade().auto })
    if (a === 'cozy' || a === 'normal') return run('assist', { mode: a }, a === 'cozy' ? 'Gemütlich.' : 'Normal.')
  }
  $('village').onclick = e => { const b = e.target.closest && e.target.closest('button[data-v]'); if (b) press(b.dataset.v) }

  // a building that was tapped in the picture: its card
  function pick(key) {
    focus = key
    const project = game.view().projects.find(p => p.id === key)
    if (project && project.type === 'timber_house') open.people = true
    const home = game.households().find(h => h.home === key)
    if (home) { open.people = true; house = home.id; person = null; focus = 'house:' + home.id; key = focus }
    if (key.startsWith('well:') || key.startsWith('forest:') || key.startsWith('earth:')) open.land = true
    shown = ''; render()
    const el = $('village').querySelector && $('village').querySelector('[data-key="' + key + '"], [data-key="' + key.replace(/^(well|forest|earth):/, '') + '"]')
    if (el) { el.classList.add('picked'); el.scrollIntoView({ block: 'nearest' }) }
  }
  return { render, goal, press, pick, reset: () => { shown = ''; focus = null } }
}
