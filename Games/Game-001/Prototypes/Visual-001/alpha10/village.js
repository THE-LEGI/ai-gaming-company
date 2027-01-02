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
  let focus = null
  // ALPHA 12 I5: the screen of the expeditions, in "Land" and, with news, on "Dorf"
  let side = 'plots'          // "Land" has two sides: the plots and the expeditions
  const trips = game.explore && alphaExpeditionView({ game, say, save, refresh: () => o.refresh(), redraw: () => render(), map: o.map, show: o.show, row, card, button, esc })

  // ---- ALPHA 11D.1: five areas, one at a time. An area is made of blocks; only a block whose content changed is replaced.
  const ICON = { home: 'M3 11 12 3 21 11M5 10V21H19V10M10 21V14H14V21', build: 'M3 21 13 11M7 5 10 2 22 14 19 17 14 12 12 14 8 10 10 8Z', works: 'M3 21V4H7V12L14 8V12L21 8V21ZM7 16h1M12 16h1M17 16h1',
    land: 'M3 6 9 3 15 6 21 3V18L15 21 9 18 3 21ZM9 3V18M15 6V21', trade: 'M3 7H20L16 3M21 17H4L8 21' }
  const TABS = [['home', 'Dorf'], ['build', 'Bauen'], ['works', 'Betriebe'], ['land', 'Land'], ['trade', 'Handel']]
  const blocks = new Map()
  let tab = 'home', holding = 0, wanted = ''      // wanted: the area the next step needs
  const early = id => (id === 'land' || id === 'trade') && wanted !== id && !game.steelworks() && !lib.Progression.CHAPTERS.flatMap(c => c.steps).some(game.finished)
  const LATER = '<p class="note">Das wird nach dem Sägewerk wichtig, oder wenn dir etwas fehlt.</p>'
  function bar() {
    const el = $('vnav')
    if (!el.innerHTML) el.innerHTML = TABS.map(([id, name]) => '<button data-tab="' + id + '"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="' + ICON[id] + '"/></svg><span>' + name + '</span></button>').join('')
    // all five stand there from the start; land and trade stand back until there is something to do there
    for (const b of el.querySelectorAll ? el.querySelectorAll('button') : []) {
      const id = b.dataset.tab
      b.classList.toggle('quiet', early(id))
      if (b.getAttribute('aria-pressed') !== String(id === tab)) b.setAttribute('aria-pressed', String(id === tab))
    }
  }
  function paint(list) {
    const el = $('village'), keep = list.filter(b => b[1])
    for (const [k, b] of blocks) if (!keep.some(q => q[0] === k)) { b.el.remove(); blocks.delete(k) }
    let at = el.firstChild
    for (const [k, html] of keep) {
      let b = blocks.get(k)
      if (!b) { b = { el: document.createElement('div'), html: '' }; b.el.dataset.b = k; blocks.set(k, b) }
      if (b.html !== html) {
        b.html = html; b.el.innerHTML = html
        for (const d of b.el.querySelectorAll('details')) d.ontoggle = () => { if (!!open[d.dataset.d] !== d.open) { open[d.dataset.d] = d.open; render() } }
      }
      if (b.el !== at) el.insertBefore(b.el, at); else at = at.nextSibling
    }
  }
  function select(id) { if (!TABS.some(t => t[0] === id)) return; tab = id; side = 'plots'; focus = null; $('village').scrollTop = 0; render() }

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

  // ---- ALPHA 11D.1: the one goal. It names the next thing and carries the button that does it; something that stands still names why and what helps.
  const BENEFIT = { sawmill: 'Macht Bauholz für deine erste Brücke.', bridge_wood: 'Verbindet dein Dorf mit dem anderen Ufer.', quarry: 'Liefert Baustein für die Straße.', road_stone: 'So kommen schwere Wagen zum Eisenwerk.', iron_mine: 'Damit läuft das Eisenwerk wieder.' }
  const ordered = res => (game.trade().orders || []).some(q => q.res === res)
  const facility = id => game.view().facilities.find(f => f.id === id)
  const titleOf = p => BUILD[p.type] || p.name
  // why a building site stands still, and what helps: { text, act, label } (act empty: only waiting helps), null when it gets on
  function trouble(p) {
    if (p.status === 'paused') return { text: 'Der Bau ist angehalten.', act: 'resume:' + p.id, label: 'Weiterbauen' }
    const reasons = lib.Insight.why(game.eco, p.id)
    if (!reasons.length) return null
    const first = code => reasons.find(r => r.code === code)
    let r
    if ((r = first('paused')) && r.facility) return { text: (facility(r.facility) || { name: 'Ein Betrieb' }).name + ' ist ausgeschaltet. Ohne ihn kommt kein Material.', act: 'on:' + r.facility, label: 'Einschalten' }
    if (r = first('no_maker')) {
      if (ordered(r.res)) return { text: (NAME[r.res] || r.res) + ' ist mit dem Wagen unterwegs.' }
      if (r.res === 'wood') return { text: 'Niemand macht Bauholz. Ein Sägewerk hilft.', act: 'go:build', label: 'Zum Bauen' }
      if (r.res === 'stone') return { text: 'Niemand bricht Stein. Bestelle ihn oder baue einen Steinbruch.', act: 'go:trade', label: 'Zum Handel' }
      return { text: (NAME[r.res] || r.res) + ' wird hier nicht hergestellt. Du kannst es kaufen.', act: 'go:trade', label: 'Zum Handel' }
    }
    if (r = first('needs_building')) { const b = game.view().blueprints.find(b => b.type === r.type); return { text: 'Zuerst braucht es: ' + (BUILD[r.type] || b && b.name || r.type) + '.', act: 'go:build', label: 'Zum Bauen' } }
    if (first('money')) return { text: 'Es fehlt Geld. Deine Betriebe verkaufen, was übrig ist.', act: 'go:works', label: 'Betriebe' }
    if (first('ready')) return { text: 'Alles ist bereit.', act: 'begin:' + p.id, label: 'Bau beginnen' }
    if ((r = first('workers')) && r.facility) return { text: (facility(r.facility) || { name: 'Ein Betrieb' }).name + ': Es fehlen Leute. Ein weiteres Haus hilft.', act: 'go:build', label: 'Zum Bauen' }
    r = first('roads') || first('nature') || first('vehicles') || reasons[0]
    return { text: { roads: 'Die Wege sind gesperrt. Warte, bis sie wieder frei sind.', nature: 'Der Wald wächst nach. Es geht gleich weiter.', vehicles: 'Alle Wagen sind unterwegs. Es geht gleich weiter.' }[r.code] || WAIT[r.code] || 'Die Bauleute arbeiten.' }
  }
  // the button the village advice already knows, in one or two words
  const advised = d => !d ? null : { facility: ['on:' + d.id, 'Einschalten'], resume: ['resume:' + d.id, 'Weiterbauen'], work: ['staff:' + d.id, 'Besetzen'], upgrade: ['upgrade:' + d.id, 'Ausbauen'], planbegin: ['build:' + d.type, d.type === 'timber_house' ? 'Haus bauen' : 'Bauen'], improve: ['improve:' + d.id, 'Wagen kaufen'], show: ['go:land', 'Zum Land'], roads: ['roads', 'Wege freigeben'] }[d.act] || null
  function goal() {
    const next = step(); wanted = next.need || ''
    return next
  }
  function step() {
    const eco = game.eco, now = lib.Progression.now(eco), v = game.settlement()
    if (game.steelworks()) return { title: 'Das Eisenwerk läuft', text: 'Baue dein Dorf und die Stahlproduktion weiter aus.', p: 1 }
    const done = lib.Progression.CHAPTERS.flatMap(c => c.steps), k = done.filter(game.finished).length
    const view = game.view(), hint = v && lib.Text.hint(v, now), open = view.projects.filter(p => !['done', 'gone'].includes(p.status))
    const say = (title, text, action, p, need) => ({ title, text, p: p === undefined ? k / done.length : p, act: action && action[0] || '', label: action && action[1] || '', need: need || (action && action[0].startsWith('go:') ? action[0].slice(3) : '') })
    const of = t => t && t.act ? [t.act, t.label] : null
    // urgent: food, or something that has stopped
    if (hint && hint.level <= 2) {
      if (hint.do) return say(hint.title, hint.text, advised(hint.do))
      const stuck = open.map(p => [p, p.status === 'active' && trouble(p)]).find(q => q[1] && q[1].act)
      return stuck ? say(titleOf(stuck[0]) + ' steht still', stuck[1].text, of(stuck[1])) : say(hint.title, hint.text, ['go:works', 'Betriebe'])
    }
    // a building site that only the player can get going
    for (const p of open) {
      if (p.status === 'blueprint') continue
      const t = trouble(p)
      if (t && t.act) return say(titleOf(p) + ' steht still', t.text, of(t), (k + p.percent / 100) / done.length)
    }
    if (hint && hint.level <= 3 && hint.do) return say(hint.title, hint.text, advised(hint.do))
    if (!now) return say('Weiter so', 'Alle Schritte bis zum Stahl sind geschafft.', null, 1)
    const type = now.step, b = view.blueprints.find(x => x.type === type), project = open.find(p => p.type === type), ground = needed(type, v)
    const name = BUILD[type] || b.name + ' bauen'
    if (ground) return say(name, 'Dafür brauchst du das Gebiet „' + ground.name + '“. ' + lib.Text.plot(ground) + '.',
      ground.needs.ok && ground.access.ok && view.money >= ground.price ? ['claim:' + ground.key, ground.price ? 'Kaufen · ' + ground.price : 'Nehmen'] : ['go:land', 'Zum Land'], undefined, 'land')
    if (project) {
      const t = trouble(project), title = titleOf(project) + ': ' + project.percent + ' %', part = (k + project.percent / 100) / done.length
      if (project.status === 'blueprint') return say(titleOf(project), t ? t.text : 'Geplant.', of(t) || ['begin:' + project.id, 'Bau beginnen'], part)
      return say(title, t ? t.text : BENEFIT[type] || 'Die Wagen liefern das Material von selbst.', ['show:' + project.id, 'Ansehen'], part)
    }
    const needs = Object.entries(b.needs).map(([r, q]) => q + ' ' + (NAME[r] || r)).join(', ')
    return say(name, (BENEFIT[type] || '') + ' Braucht ' + needs + '.', ['build:' + type, 'Bauen'])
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
    return list.map(line).join('')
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
    return '<p class="note">Kaufen ist teurer als verkaufen.</p>' +
      T.goods.map(g => row(g.name + (g.missing ? ' · fehlt' : ''), g.local ? 'Du stellst es selbst her.' : '10 Stück für ' + g.buy * T.load + ' Geld', button('import:' + g.res, 'Bestellen', g.missing ? 'can' : ''))).join('') +
      row('Selbst einkaufen', T.auto ? 'Das Fehlende wird von selbst bestellt.' : 'Du bestellst selbst.', button('auto', T.auto ? 'Ausschalten' : 'Einschalten')) +
      (T.orders.length ? '<p class="sub">Unterwegs: ' + esc(T.orders.map(q => q.n + ' ' + NAME[q.res]).join(', ')) + '</p>' : '')
  }
  function people(v, view) {
    if (!v) return ''
    if (!open.people) return ''
    return row(v.town.name || 'Dorf', v.employed + ' von ' + v.workforce + ' arbeiten · Zufriedenheit ' + Math.round(v.satisfaction === undefined ? v.mood.value || 0 : v.satisfaction) + ' · ' + lib.Text.reserves(v), '') +
      '<p class="sub">' + esc(lib.Text.why(v, null)) + '</p>' +
      row('Spielweise', v.assistant.on ? 'Gemütlich: Häuser und Essen plant ein Helfer mit.' : 'Normal: Du entscheidest selbst.', button('cozy', 'Gemütlich', v.assistant.on ? 'can' : '') + button('normal', 'Normal', v.assistant.on ? '' : 'can')) + residents(view)
  }
  // a heading that opens; its content is built only while it is open
  const folded = (id, title, body) => '<div class="card"><details data-d="' + id + '"' + (open[id] ? ' open' : '') + '><summary>' + esc(title) + '</summary>' + body + '</details></div>'

  function areaBlocks(view, v) {
    if (tab === 'build') return [['sites', card('Baustellen', projects(view))], ['offers', card('Bauen', offers(view)) || card('Bauen', '<p class="note">Zurzeit gibt es keine neuen Baupläne.</p>')]]
    if (tab === 'works') return [['works', card('Betriebe', works(view))]]
    if (tab === 'land') {
      const sides = trips ? '<div class="vchips">' + [['plots', 'Grundstücke'], ['explore', 'Erkunden']].map(([id, name]) => '<button data-v="side:' + id + '" aria-pressed="' + (side === id) + '">' + name + '</button>').join('') + '</div>' : ''
      if (trips && side === 'explore') return [['side', sides], ['ex', trips.land()]]
      return [['side', sides], ['later', early('land') ? card('Noch nicht nötig', LATER) : ''], ['land', card('Land', areas(v) + land() || '<p class="note">Noch keine freien Grundstücke entdeckt.</p>')]]
    }
    if (tab === 'trade') return [['later', early('trade') ? card('Noch nicht nötig', LATER) : ''], ['trade', card('Handel', trade() || '<p class="note">Noch kein Handel möglich.</p>')]]
    return [['news', trips ? trips.news() : ''], ['sites', card('Baustellen', projects(view))],
      ['people', v ? folded('people', 'Bewohner · ' + v.people + ' von ' + v.capacity + ' Plätzen', people(v, view)) : ''],
      ['stock', folded('stock', 'Vorräte', stocks(view, v))]]
  }
  function render() {
    if (!game.ready() || holding && performance.now() - holding < 5000) return
    bar()
    paint(areaBlocks(game.view(), game.settlement()))
    mark()
  }
  function mark() {
    const v = $('village')
    for (const el of v.querySelectorAll ? v.querySelectorAll('.picked') : []) if (el.dataset.key !== focus) el.classList.remove('picked')
    const el = focus && v.querySelector && v.querySelector('[data-key="' + focus + '"]')
    if (el) el.classList.add('picked')
  }

  // ---- buttons
  function run(name, args, good) {
    const r = game.run(name, args)
    say(r.ok ? good || 'Erledigt.' : why(r.error) + (r.error === 'no_land' ? ' Unter „Land“ kannst du es kaufen.' : ''))
    if (r.ok) save()
    o.refresh()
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
    if (where) game.places[p.project] = where.axis ? [where.x, where.y, where.axis] : [where.x, where.y]
    const b = game.run('begin', { project: p.project })
    say(b.ok ? 'Der Bau beginnt.' : 'Geplant. ' + why(b.error))
    save(); o.refresh(); o.show(p.project)
  }
  function press(act) {
    const [a, ...rest] = act.split(':'), v = rest.join(':')
    if (a === 'ex') { if (v !== 'open') return trips.press(act); select('land'); side = 'explore'; return render() }
    if (a === 'side') { side = v; $('village').scrollTop = 0; return render() }
    if (a === 'build') return build(v)
    if (a === 'begin') return run('begin', { project: v }, 'Der Bau beginnt.')
    if (a === 'pause' || a === 'resume') return run(a, { project: v })
    if (a === 'cancel') return o.dialog('Bau abbrechen?', 'Ein Teil des verbauten Materials geht verloren.', { no: ['Weiterbauen'], yes: ['Abbrechen', () => { run('cancel', { project: v }, 'Abgebrochen.') }] })
    if (a === 'upgrade') return run('upgrade', { facility: v }, 'Ausgebaut.')
    if (a === 'on' || a === 'off') return run('facility', { id: v, paused: a === 'off' })
    if (a === 'show') return o.show(v)
    if (a === 'go') return select(v)
    if (a === 'staff') return run('work', { job: v, fixed: null }, 'Wieder besetzt.')
    if (a === 'improve') return run('improve', { what: v }, 'Gekauft.')
    if (a === 'roads') return run('roads', { open: true }, 'Die Wege sind frei.')
    if (a === 'house' || a === 'person') {
      if (a === 'house') { house = house === v ? null : v; person = null } else person = person === v ? null : v
      return render()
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
  $('vnav').onclick = e => { const b = e.target.closest && e.target.closest('button[data-tab]'); if (b) select(b.dataset.tab) }
  // nothing is replaced under a finger
  $('village').addEventListener && $('village').addEventListener('pointerdown', () => { holding = performance.now() })
  if (typeof addEventListener === 'function') for (const type of ['pointerup', 'pointercancel', 'blur']) addEventListener(type, () => { holding = 0 })

  // a building that was tapped in the picture: its area and its card
  function pick(key) {
    const project = game.view().projects.find(p => p.id === key), home = game.households().find(h => h.home === key)
    focus = key
    if (home) { open.people = true; house = home.id; person = null; focus = 'house:' + home.id; tab = 'home' }
    else if (key.startsWith('well:') || key.startsWith('forest:') || key.startsWith('earth:')) { focus = key.replace(/^(well|forest|earth):/, ''); tab = 'land'; side = 'plots' }
    else if (project && project.type === 'timber_house' && project.status === 'done') { open.people = true; tab = 'home' }
    else if (project && project.status !== 'done') tab = 'build'
    else tab = 'works'
    render()
    const el = $('village').querySelector && $('village').querySelector('[data-key="' + focus + '"]')
    if (el) el.scrollIntoView({ block: 'nearest' })
  }
  return { render, goal, press, pick, select, trips, reset: () => { focus = null; tab = 'home'; side = 'plots'; house = person = null; if (trips) trips.reset(); $('village').scrollTop = 0 } }
}
