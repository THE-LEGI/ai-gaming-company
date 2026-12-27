// Endless Factory - screen, input, saving. The rules live in game-core.js.
(function () {
  'use strict';
  var G = window.GameCore;
  // Each save format has its own place. The save of an older version stays untouched in the old one, so
  // the older app version still finds it if it ever has to step in for a failed update.
  var SAVE_KEY = 'endless-factory-save-5';
  var OLD_SAVE_KEYS = ['endless-factory-save-4', 'endless-factory-save-3', 'endless-factory-save'];   // v0.6, v0.5, then v0.1 to v0.4
  var AUTOSAVE_MS = 5000;

  var TEXT = {
    mine:    { name: 'Bergwerk',     does: function (r) { return 'fördert ' + fmt(r) + ' Erz pro Sekunde'; } },
    smelter: { name: 'Schmelzofen',  does: function (r) { return 'macht aus ' + fmt(r * G.ORE_PER_STEEL) + ' Erz ' + fmt(r) + ' Stahl pro Sekunde'; } },
    depot:   { name: 'Verkaufslager', does: function (r) { return 'verkauft ' + fmt(r) + ' Stahl pro Sekunde für je ' + G.steelPrice(state) + ' Geld'; } }
  };

  var RESEARCH_TEXT = {
    R00: { name: 'Forschungslabor', about: 'Ein eigenes Labor für deine Fabrik.',
           effect: 'Schaltet Bergbau, Metallurgie, Handel und Produktionsaufträge frei. Ohne dich arbeitet die Fabrik bis zu 4 statt 2 Stunden weiter.' },
    R01: { name: 'Bergbau', about: 'Bessere Bohrer für alle Bergwerke.',
           effect: 'Bergwerke fördern 50 % mehr Erz. Abbau von Hand bleibt bei +1 Erz.' },
    R02: { name: 'Metallurgie', about: 'Heißere Öfen, die schneller schmelzen.',
           effect: 'Schmelzöfen arbeiten 50 % schneller. Es bleibt bei 2 Erz für 1 Stahl.' },
    R03: { name: 'Handel', about: 'Bessere Verträge mit deinen Kunden.',
           effect: '1 Stahl bringt 1 Geld mehr. Die Verkaufsmenge bleibt gleich.' },
    R04: { name: 'Industrialisierung', about: 'Fließbänder in der ganzen Fabrik.',
           effect: 'Alle Maschinen arbeiten 20 % schneller. Ohne dich arbeitet die Fabrik bis zu 6 Stunden weiter.' },
    R05: { name: 'Tiefbau', about: 'Tiefere Schächte mit mehr Erz.', effect: 'Bergwerke fördern 20 % mehr Erz.' },
    R06: { name: 'Hochofen', about: 'Große Öfen, die nie ausgehen.', effect: 'Schmelzöfen arbeiten 20 % schneller.' },
    R07: { name: 'Logistik', about: 'Eigene Züge für deinen Stahl.', effect: 'Verkaufslager arbeiten 20 % schneller.' },
    R08: { name: 'Edelstahl', about: 'Besserer Stahl für anspruchsvolle Kunden.', effect: '1 Stahl bringt 1 Geld mehr.' },
    R09: { name: 'Automatik', about: 'Die Fabrik steuert sich selbst.',
           effect: 'Alle Maschinen arbeiten 20 % schneller. Ohne dich arbeitet die Fabrik bis zu 8 Stunden weiter.' }
  };
  var GOOD_TEXT = { ore: 'Erz', steel: 'Stahl' };
  var SIZE_TEXT = { small: 'Kleiner Auftrag', medium: 'Mittlerer Auftrag', large: 'Großer Auftrag' };
  var SHARE_TEXT = { 0: 'Nichts', 0.5: 'Hälfte', 1: 'Alles' };
  var COMPANY_TEXT = {
    C01: { name: 'Kleinbetrieb', about: 'Der Anfang: ein paar Maschinen und viel vor dir.' },
    C02: { name: 'Fabrik', about: 'Dein Betrieb läuft und ist fest im Geschäft.' },
    C03: { name: 'Industrieunternehmen', about: 'Du produzierst im großen Stil.' },
    C04: { name: 'Industrieimperium', about: 'Kaum jemand macht so viel Stahl wie du.' }
  };
  var NEED_TEXT = {
    earned: function (n) { return 'Insgesamt ' + n + ' Geld verdienen'; },
    each: function (n) { return 'Von jeder Maschine ' + n + ' Stück besitzen'; },
    machines: function (n) { return 'Zusammen ' + n + ' Maschinen besitzen'; },
    flow: function (n) { return n + ' Stahl pro Sekunde schaffen (es zählt die langsamste Maschinenart)'; },
    research: function (n) { return n === '1' ? 'Das Forschungslabor erforschen' : n + ' Forschungen abschließen'; },
    steelMade: function (n) { return n + ' Stahl herstellen (gezählt seit Version 7)'; },
    contracts: function (n) { return n === '1' ? 'Einen Auftrag abschließen' : n + ' Aufträge abschließen'; },
    rank: function (n) { return 'Auftragsrang ' + n + ' erreichen'; }
  };
  var ACHIEVEMENT_TEXT = {
    F1: 'Erstes Geld', F2: 'Großverdiener', F3: 'Milliardär', P1: 'Maschinenpark', P2: 'Volle Kraft', P3: 'Stahlgigant',
    R1: 'Forschergeist', R2: 'Erste Stufe geschafft', R3: 'Alles erforscht', K1: 'Erster Kunde', K2: 'Stammlieferant', K3: 'Gefragter Partner'
  };
  var GROUP_TEXT = { finance: 'Geld', production: 'Produktion', research: 'Forschung', contracts: 'Aufträge' };
  var STATUS_TEXT = { locked: 'Gesperrt', available: 'Verfügbar', poor: 'Nicht genug Geld', done: 'Erforscht' };

  var $ = function (id) { return document.getElementById(id); };
  var shownGood = 'steel', completedAt = 0, offers = {}, shares = {};
  var state, lastTick, cards = {}, techs = {}, stages = {};

  // 1234 -> "1.234", 1500000 -> "1,5 Mio."
  function fmt(n) {
    var units = [[1e15, ' Brd.'], [1e12, ' Bio.'], [1e9, ' Mrd.'], [1e6, ' Mio.']];
    for (var i = 0; i < units.length; i++) {
      if (n >= units[i][0]) return (n / units[i][0]).toLocaleString('de-DE', { maximumFractionDigits: 2 }) + units[i][1];
    }
    return n.toLocaleString('de-DE', { maximumFractionDigits: n < 100 && n % 1 !== 0 ? 2 : 0 });
  }

  function duration(seconds) {
    var h = Math.floor(seconds / 3600), m = Math.floor((seconds % 3600) / 60);
    if (h > 0) return h + ' Std. ' + m + ' Min.';
    if (m > 0) return m + ' Min.';
    return Math.floor(seconds) + ' Sek.';
  }

  // Storage can be missing or blocked. The game then still runs, it just cannot keep the progress.
  function stored(key) { try { return window.localStorage.getItem(key); } catch (e) { return null; } }
  // Keeps a copy of a save this version cannot read (completely). Earlier copies stay.
  function setAside(text) {
    try {
      var key = 'endless-factory-save-unreadable';
      while (window.localStorage.getItem(key) !== null) { if (window.localStorage.getItem(key) === text) return; key += '+'; }
      window.localStorage.setItem(key, text);
    } catch (e) { /* no storage */ }
  }
  function load(texts, now) {
    for (var i = 0; i < texts.length; i++) {
      if (!texts[i]) continue;
      if (G.isDamaged(texts[i])) setAside(texts[i]);
      var found = G.deserialize(texts[i], now);
      if (found) return found;
    }
    return null;
  }
  function save() {
    state.lastSeen = Date.now();
    try {
      window.localStorage.setItem(SAVE_KEY, G.serialize(state));
      $('saved').textContent = 'Gespeichert um ' + new Date().toLocaleTimeString('de-DE');
    } catch (e) {
      $('saved').textContent = 'Speichern ist hier nicht möglich';
    }
  }

  function dialog(title, text, okLabel, onOk, withCancel) {
    $('dlg-title').textContent = title;
    $('dlg-text').textContent = text;
    $('dlg-ok').textContent = okLabel;
    $('dlg-cancel').hidden = !withCancel;
    $('overlay').hidden = false;
    $('dlg-ok').onclick = function () { $('overlay').hidden = true; if (onOk) onOk(); };
    $('dlg-cancel').onclick = function () { $('overlay').hidden = true; };
    $('dlg-ok').focus();
  }

  function buildCards() {
    var chain = $('chain');
    chain.textContent = '';
    G.MACHINE_IDS.forEach(function (id, i) {
      if (i > 0) {
        var arrow = document.createElement('p');
        arrow.className = 'arrow';
        arrow.textContent = i === 1 ? '▼ Erz' : '▼ Stahl';
        chain.appendChild(arrow);
      }
      var card = document.createElement('article');
      card.className = 'machine';
      card.innerHTML =
        '<div class="machine-head"><h3></h3><span class="owned"></span></div>' +
        '<p class="does"></p><span class="status"></span>' +
        '<div class="actions">' +
        '<button type="button" class="buy" id="buy-' + id + '"><span>Noch eins kaufen</span><small></small></button>' +
        '<button type="button" class="up" id="up-' + id + '"><span>Doppelt so schnell</span><small></small></button>' +
        '</div>';
      card.querySelector('h3').textContent = TEXT[id].name;
      card.querySelector('.buy').onclick = function () { if (G.buy(state, id)) { render(); save(); } };
      card.querySelector('.up').onclick = function () { if (G.upgrade(state, id)) { render(); save(); } };
      chain.appendChild(card);
      cards[id] = {
        owned: card.querySelector('.owned'), does: card.querySelector('.does'), status: card.querySelector('.status'),
        buy: card.querySelector('.buy'), buyCost: card.querySelector('.buy small'),
        up: card.querySelector('.up'), upCost: card.querySelector('.up small')
      };
    });
  }

  function buildResearch() {
    var list = $('research');
    list.textContent = '';
    G.RESEARCH_IDS.forEach(function (id) {
      var def = G.RESEARCH[id], text = RESEARCH_TEXT[id];
      if (!stages[def.stage]) {
        // The first research of a stage names what opens the whole stage.
        var part = document.createElement('section');
        part.className = 'stage';
        part.id = 'stage-' + def.stage;
        part.innerHTML = '<h3></h3><p class="hint"></p><div class="research-list"></div>';
        part.querySelector('h3').textContent = 'Stufe ' + def.stage;
        part.querySelector('.hint').textContent = 'Öffnet sich nach: ' + def.requires.map(function (r) { return RESEARCH_TEXT[r].name; }).join(', ');
        list.appendChild(part);
        stages[def.stage] = { requires: def.requires, hint: part.querySelector('.hint'), list: part.querySelector('.research-list') };
      }
      var needs = def.requires.map(function (r) { return RESEARCH_TEXT[r].name; });
      var card = document.createElement('article');
      card.className = 'tech';
      card.id = 'tech-' + id;
      card.innerHTML =
        '<div class="tech-head"><h3></h3><span class="badge"></span></div>' +
        '<p class="about"></p><p class="effect"></p>' +
        '<dl><dt>Preis</dt><dd class="price"></dd><dt>Voraussetzung</dt><dd class="needs"></dd></dl>' +
        '<button type="button" id="research-' + id + '">Erforschen</button>';
      card.querySelector('h3').textContent = text.name;
      card.querySelector('.about').textContent = text.about;
      card.querySelector('.effect').textContent = 'Wirkung: ' + text.effect;
      card.querySelector('.price').textContent = fmt(def.cost) + ' Geld';
      card.querySelector('.needs').textContent = needs.length === 0 ? 'Keine'
        : needs.length === 1 ? needs[0] : needs.slice(0, -1).join(', ') + ' und ' + needs[needs.length - 1];
      card.querySelector('button').onclick = function () { if (G.buyResearch(state, id)) { render(); save(); } };
      stages[def.stage].list.appendChild(card);
      techs[id] = { card: card, badge: card.querySelector('.badge'), button: card.querySelector('button') };
    });
  }

  function el(tag, className, text) {
    var e = document.createElement(tag);
    if (className) e.className = className;
    if (text) e.textContent = text;
    return e;
  }

  function change(done) { if (done) { render(); save(); } }

  function buildContracts() {
    G.CONTRACT_SIZES.forEach(function (size) {
      var card = el('article', 'tech offer');
      card.id = 'offer-' + size;
      card.innerHTML = '<div class="tech-head"><h3></h3><span class="badge available">Angebot</span></div>' +
        '<dl><dt>Gebraucht</dt><dd class="need"></dd><dt>Im Lager</dt><dd class="have"></dd><dt>Belohnung</dt><dd class="reward"></dd><dt>Normal verkauft</dt><dd class="usual"></dd></dl>' +
        '<button type="button" id="accept-' + size + '">Annehmen</button>';
      card.querySelector('h3').textContent = SIZE_TEXT[size];
      card.querySelector('button').onclick = function () {
        // The second tap of a double tap on "Abschließen" must not accept the next contract.
        if (Date.now() - completedAt > 600) change(G.acceptContract(state, shownGood, size));
      };
      $('offers').appendChild(card);
      offers[size] = { need: card.querySelector('.need'), have: card.querySelector('.have'), reward: card.querySelector('.reward'), usual: card.querySelector('.usual') };
    });
    G.CONTRACT_GOODS.forEach(function (good) {
      $('good-' + good).onclick = function () { shownGood = good; render(); };
    });
    G.RESERVE_SHARES.forEach(function (share) {
      var b = el('button', '', SHARE_TEXT[share]);
      b.type = 'button';
      b.id = 'reserve-' + share * 100;
      b.onclick = function () { change(G.setReserve(state, share)); };
      $('reserve').appendChild(b);
      shares[share] = b;
    });
    $('deliver').onclick = function () { change(G.deliver(state) > 0); };
    $('complete').onclick = function () { completedAt = Date.now(); change(G.completeContract(state)); };
    $('cancel').onclick = function () {
      dialog('Auftrag abbrechen?', 'Alles, was du geliefert oder reserviert hast, kommt zurück ins Lager. Es kostet dich nichts.', 'Auftrag abbrechen',
        function () { change(G.cancelContract(state)); }, true);
    };
  }

  function renderContracts() {
    var open = G.contractsOpen(state), c = state.contracts, a = c.active;
    $('contracts-locked').hidden = open;
    $('contracts-open').hidden = !open;
    if (!open) return;
    var rank = G.contractRank(state);
    setText($('contract-rank'), 'Rang ' + rank.rank);
    setText($('contract-points'), 'Noch ' + (rank.next - rank.points) + (rank.next - rank.points === 1 ? ' Punkt' : ' Punkte') + ' bis Rang ' + (rank.rank + 1) + '. Dein Rang bringt ' + Math.round(rank.bonus * 100) +
      ' % mehr Belohnung (höchstens ' + Math.round(G.CONTRACTS.maxRankBonus * 100) + ' %).');
    $('offer-area').hidden = !!a;
    $('active').hidden = !a;
    if (!a) {
      G.CONTRACT_GOODS.forEach(function (good) { $('good-' + good).setAttribute('aria-pressed', String(good === shownGood)); });
      G.CONTRACT_SIZES.forEach(function (size) {
        var o = G.contractOffer(state, shownGood, size), t = offers[size];
        setText(t.need, fmt(o.need) + ' ' + GOOD_TEXT[shownGood]);
        setText(t.have, fmt(Math.floor(state[shownGood])) + ' ' + GOOD_TEXT[shownGood]);
        setText(t.reward, fmt(o.reward) + ' Geld, ' + o.points + (o.points === 1 ? ' Punkt' : ' Punkte'));
        setText(t.usual, (shownGood === 'ore' ? 'als Stahl ' : '') + fmt(o.usual) + ' Geld');
      });
      return;
    }
    var good = GOOD_TEXT[a.good], available = G.contractAvailable(state), done = G.contractDone(state), left = a.need - a.delivered;
    var covered = available >= left;
    setText($('active-title'), SIZE_TEXT[a.size] + ': ' + good);
    setText($('active-status'), done ? 'Fertig' : covered ? 'Bereit zum Liefern' : 'Angenommen');
    $('active-status').className = 'badge ' + (done ? 'done' : covered ? 'available' : 'poor');
    setText($('active-need'), fmt(a.need) + ' ' + good);
    setText($('active-have'), fmt(Math.floor(available)) + ' ' + good + (c.held > 0 ? ', davon ' + fmt(Math.floor(c.held)) + ' reserviert' : ''));
    setText($('active-delivered'), fmt(Math.floor(a.delivered)) + ' ' + good);
    setText($('active-reward'), fmt(a.reward) + ' Geld');
    // Never shows 100 % before it is really done.
    var percent = done ? 100 : Math.min(99, Math.floor(100 * a.delivered / a.need));
    setText($('active-percent'), percent + ' % geliefert');
    $('active-bar').value = percent;
    $('reserve-area').hidden = done;
    G.RESERVE_SHARES.forEach(function (share) { shares[share].setAttribute('aria-pressed', String(share === c.reserve)); });
    setText($('reserve-text'), c.reserve === 0
      ? (a.good === 'ore' ? 'Reserviertes Erz wird nicht geschmolzen' : 'Reservierter Stahl wird nicht verkauft') + '. Das füllt den Auftrag schneller, bringt bis dahin aber weniger Geld.'
      : c.held >= left ? 'Es ist genug ' + good + ' reserviert. Alles Weitere läuft normal.'
      : (c.reserve === 1 ? (a.good === 'ore' ? 'Alles neue ' : 'Aller neue ') : 'Die Hälfte vom neuen ') + good + ' wird für den Auftrag zurückgelegt. Bis dahin verdienst du weniger.');
    $('deliver').hidden = done;
    $('deliver').disabled = available < 1 && !covered;
    setText($('deliver'), covered ? 'Alles liefern' : 'Liefern, was da ist');
    $('complete').hidden = !done;
    setText($('complete'), 'Abschließen: +' + fmt(a.reward) + ' Geld');
    $('cancel').hidden = done;
  }

  // One line with a goal, "now / goal" and a bar. Returns the function that refreshes it.
  function goalRow(parent, title, text, goal) {
    var row = el('li', 'goal'), head = el('div', 'goal-head'), count = el('span', 'count'), bar = el('progress');
    head.appendChild(el('span', title ? 'goal-title' : '', title || text));
    head.appendChild(count);
    row.appendChild(head);
    if (title) row.appendChild(el('p', 'hint', text));
    bar.max = 100;
    bar.setAttribute('aria-label', title || text);
    row.appendChild(bar);
    parent.appendChild(row);
    return function (now, done) {
      row.classList.toggle('done', done);
      setText(count, done ? '✓ Geschafft' : fmt(Math.floor(Math.min(now, goal))) + ' / ' + fmt(goal));
      bar.value = done ? 100 : Math.min(99, Math.floor(100 * now / goal));
      bar.hidden = done;
    };
  }

  var companyRows = null, achievementRows = {}, stageItems = [];
  function buildCompany() {
    G.COMPANY.forEach(function (c) {
      var item = el('li');
      item.appendChild(el('span', '', COMPANY_TEXT[c.id].name));
      item.appendChild(el('span', 'count'));
      $('company-stages').appendChild(item);
      stageItems.push(item);
    });
    G.ACHIEVEMENTS.forEach(function (a) {
      var list = $('achievements-' + a.group);
      if (!list) {
        $('achievements').appendChild(el('h3', '', GROUP_TEXT[a.group]));
        list = el('ul', 'goals');
        list.id = 'achievements-' + a.group;
        $('achievements').appendChild(list);
      }
      achievementRows[a.id] = goalRow(list, ACHIEVEMENT_TEXT[a.id], NEED_TEXT[a.measure](fmt(a.goal)), a.goal);
      list.lastChild.id = 'achievement-' + a.id;
    });
    $('company-open').onclick = function () { $('company').scrollIntoView(); };
    $('notice-ok').onclick = function () { G.stageSeen(state); render(); save(); };
  }

  function renderCompany() {
    var c = state.company, now = COMPANY_TEXT[G.COMPANY[c.stage].id], needs = G.stageNeeds(state), next = needs && COMPANY_TEXT[G.COMPANY[c.stage + 1].id];
    setText($('company-open'), now.name);
    setText($('company-name'), now.name);
    setText($('company-about'), now.about);
    stageItems.forEach(function (item, i) {
      item.className = i <= c.stage ? 'done' : '';
      setText(item.lastChild, i < c.stage ? '✓ Geschafft' : i === c.stage ? '✓ Jetzt' : 'Noch nicht');
    });
    setText($('company-next'), next ? 'Nächste Stufe: ' + next.name : 'Du hast die höchste Stufe erreicht.');
    if (!companyRows || companyRows.stage !== c.stage) {
      $('company-needs').textContent = '';
      companyRows = { stage: c.stage, rows: (needs || []).map(function (n) { return goalRow($('company-needs'), '', NEED_TEXT[n.measure](fmt(n.goal)), n.goal); }) };
    }
    (needs || []).forEach(function (n, i) { companyRows.rows[i](n.now, n.done); });
    G.ACHIEVEMENTS.forEach(function (a) { achievementRows[a.id](G.measure(state, a.measure), c.achievements.indexOf(a.id) !== -1); });
    setText($('achievement-count'), 'Erfolge: ' + c.achievements.length + ' von ' + G.ACHIEVEMENTS.length);
    $('notice').hidden = c.seen >= c.stage;
    setText($('notice-text'), 'Glückwunsch! Deine Firma ist jetzt: ' + now.name);
  }

  function setText(el, text) { if (el.textContent !== text) el.textContent = text; }

  function render() {
    var f = G.flows(state);
    setText($('money'), fmt(Math.floor(state.money)));
    setText($('income'), fmt(f.moneyPerSecond));
    // Reserved goods are still the player's: the stock on top counts them, so it keeps rising.
    G.CONTRACT_GOODS.forEach(function (good) {
      var c = state.contracts, held = c.active && c.active.good === good ? c.held : 0;
      setText($(good), fmt(Math.floor(state[good] + held)));
      $(good + '-held').hidden = !(held >= 1);
      setText($(good + '-held'), 'davon ' + fmt(Math.floor(held)) + ' reserviert');
    });
    var status = {
      mine: ['Läuft', false],
      smelter: f.smelterWaits ? ['Wartet auf Erz – mehr Bergwerke helfen', true] : ['Läuft', false],
      depot: f.steelPilesUp ? ['Zu langsam – Stahl staut sich', true]
        : f.depotWaits ? ['Wartet auf Stahl', true] : ['Läuft', false]
    };
    G.MACHINE_IDS.forEach(function (id) {
      var c = cards[id], m = state.machines[id];
      setText(c.owned, m.count + ' Stück · Stufe ' + (m.level + 1));
      setText(c.does, TEXT[id].does(G.rate(state, id)));
      setText(c.status, status[id][0]);
      c.status.classList.toggle('wait', status[id][1]);
      var buyCost = G.buyCost(state, id), upCost = G.upgradeCost(state, id);
      setText(c.buyCost, fmt(buyCost) + ' Geld');
      setText(c.upCost, fmt(upCost) + ' Geld');
      c.buy.disabled = state.money < buyCost;
      c.up.disabled = state.money < upCost;
    });
    G.RESEARCH_IDS.forEach(function (id) {
      var t = techs[id], status = G.researchStatus(state, id);
      setText(t.badge, STATUS_TEXT[status]);
      t.badge.className = 'badge ' + status;
      t.card.className = 'tech ' + status;
      t.button.hidden = status === 'done';
      t.button.disabled = status !== 'available';
    });
    renderContracts();
    renderCompany();
    Object.keys(stages).forEach(function (n) {
      var open = stages[n].requires.every(function (r) { return G.hasResearch(state, r); });
      stages[n].hint.hidden = open;
      stages[n].list.hidden = !open;
    });
    setText($('offline'), 'Ohne dich arbeitet die Fabrik bis zu ' + G.offlineCap(state) / 3600 + ' Stunden weiter.');
    setText($('research-progress'), state.research.length + '/' + G.RESEARCH_IDS.length + ' erforscht');
  }

  function tick() {
    var now = Date.now();
    var dt = (now - lastTick) / 1000;
    lastTick = now;
    // A long gap means the app was in the background: that time is handled like offline time (with the same limit).
    if (dt > 5) { state.lastSeen = now - dt * 1000; G.applyOffline(state, now); }
    else if (dt > 0) G.simulate(state, dt);
    render();
  }

  function start(hot) {
    var now = Date.now();
    var loaded = load([hot && hot.save, stored(SAVE_KEY)].concat(OLD_SAVE_KEYS.map(stored)), now);
    state = loaded || G.newState(now);
    buildCards();
    buildContracts();
    buildResearch();
    buildCompany();
    if (loaded) {
      var r = G.applyOffline(state, now);
      if (r.countedSeconds >= 60) {
        dialog('Willkommen zurück',
          'Deine Fabrik hat ' + duration(r.countedSeconds) + ' ohne dich gearbeitet und ' + fmt(Math.floor(r.earned)) + ' Geld verdient.' +
          (r.capped ? ' Länger als ' + r.capSeconds / 3600 + ' Stunden am Stück arbeitet sie nicht ohne dich.' : ''), 'Weiter');
      }
    }
    lastTick = now;
    render();
    setInterval(tick, 200);
    setInterval(save, AUTOSAVE_MS);
    document.addEventListener('visibilitychange', function () { if (document.hidden) save(); else tick(); });
    window.addEventListener('pagehide', save);

    $('tap').onclick = function () { G.mineByHand(state); render(); };
    $('brand').textContent = document.title = 'Endless Factory ' + G.VERSION.replace(/^0\./, '');   // 0.5 is "Endless Factory 5"
    // App versions up to 0.4 let the page run under the phone's own bars. Newer ones keep it clear of them.
    if (window.AndroidApp && window.innerHeight >= window.screen.height - 1) document.body.classList.add('under-bars');
    $('reset').onclick = function () {
      dialog('Wirklich neu anfangen?', 'Dein ganzer Fortschritt wird gelöscht. Das lässt sich nicht rückgängig machen.', 'Alles löschen', function () {
        state = G.newState(Date.now());
        render();
        save();
      }, true);
    };
    // Only the Android app can update itself; it shows the answer in its own window.
    if (window.AndroidApp && window.AndroidApp.checkForUpdate) {
      $('update').hidden = false;
      $('update').onclick = function () { save(); window.AndroidApp.checkForUpdate(); };
    }
    // Tells the Android app that this version works; otherwise it goes back to the built-in one.
    if (window.AndroidApp && window.AndroidApp.started) window.AndroidApp.started();
  }

  // Inside a Claude page a new version reloads the page; this hands the running game over to it.
  var hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(function () { return state ? { save: G.serialize(state) } : {}; });
  if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
})();
