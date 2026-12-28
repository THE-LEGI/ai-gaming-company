// Endless Factory - screen, input, saving. The rules live in game-core.js.
(function () {
  'use strict';
  var G = window.GameCore, Art = window.Art;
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
  var TABS = [['factory', 'Fabrik'], ['research', 'Forschung'], ['contracts', 'Aufträge'], ['company', 'Unternehmen']];
  // The introduction: where it happens, what it points at, what it says. It never asks for a purchase.
  // Texts are made when a step is shown, so they are also true for a player who looks at it again later.
  var INTRO = [
    { tab: 'factory', at: 'plant', title: 'Alles läuft von allein',
      text: function () { return 'Dein Bergwerk fördert Erz, ohne dass du etwas tun musst. Auch wenn die App zu ist, arbeitet die Fabrik bis zu ' + G.offlineCap(state) / 3600 + ' Stunden weiter.'; } },
    { tab: 'factory', at: 'station-smelter', title: 'Aus Erz wird Stahl',
      text: function () { return 'Der Schmelzofen macht aus ' + G.ORE_PER_STEEL + ' Erz 1 Stahl.'; } },
    { tab: 'factory', at: 'station-depot', title: 'Aus Stahl wird Geld',
      text: function () { return 'Das Verkaufslager verkauft den Stahl: 1 Stahl bringt ' + fmt(G.steelPrice(state)) + ' Geld. Dein Geld steht immer ganz oben.'; } },
    { tab: 'factory', at: 'bottleneck', title: 'Der Engpass',
      text: function () { return 'Die langsamste Maschinenart bremst alle anderen. Hier steht, welche es gerade ist. Sie schneller zu machen bringt am meisten.'; } },
    { tab: 'factory', at: 'buy-mine', title: 'Maschinen kaufen',
      text: function () { return 'Mit „Noch eins kaufen“ wächst deine Fabrik. Der Preis steht im Knopf. Du musst jetzt nichts kaufen.'; } },
    { tab: 'research', at: function () { var next = nextResearch(); return next ? 'tech-' + next : 'research-title'; }, title: 'Forschung',
      text: function () {
        if (!G.hasResearch(state, 'R00')) return 'Spare ' + fmt(G.RESEARCH.R00.cost) + ' Geld für das Forschungslabor. Es öffnet weitere Forschungen und die Aufträge.';
        return nextResearch() ? 'Das Forschungslabor hast du schon. Weitere Forschungen öffnen sich, sobald ihre Voraussetzung erforscht ist.' : 'Du hast schon alles erforscht.';
      } }
  ];
  // The first research the player could buy next (its requirements are met), or undefined when all is done.
  function nextResearch() {
    return G.RESEARCH_IDS.filter(function (id) { var s = G.researchStatus(state, id); return s === 'available' || s === 'poor'; })[0];
  }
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
  var state, lastTick, cards = {}, techs = {}, stages = {}, stations = {};
  var tab = 'factory', places = {}, tabButtons = {}, introStep = -1, toastTimer, shownStage = -1;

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

  // A page that touches its storage in its first moments can be given an empty one that also forgets whatever is saved:
  // Chromium, the browser inside the app, does this when the page asks before the browser itself has finished opening
  // the page. The page cannot notice it later. An answer from the browser to any question shows that it has finished,
  // so the game asks two harmless ones and touches its storage after the first answer.
  // Measurements: ../../Game-Design/Experience-v0.8/README.md
  var STORAGE_SETTLE_MS = 100, STORAGE_LIMIT_MS = 3000;
  // then(answer): answer names what the game waited for: 'lock list', 'database', 'nobody to ask' or 'no answer'.
  function whenStorageIsReady(then) {
    var went = false, pending = 0;
    function go(answer) { if (!went) { went = true; then(answer); } }
    // Nobody could be asked: the first moments are over a little after the page has loaded.
    function afterLoad() {
      function soon() { setTimeout(function () { go('nobody to ask'); }, STORAGE_SETTLE_MS); }
      if (document.readyState === 'complete') soon(); else window.addEventListener('load', soon);
    }
    function ask(name, question) {
      var counted = false;
      function no() { if (!counted) { counted = true; if (--pending === 0) afterLoad(); } }
      pending++;
      try { question(function () { go(name); }, no); } catch (e) { no(); }
    }
    pending++;   // keeps a quick "no" from counting as the last one while the second question is not asked yet
    ask('lock list', function (yes, no) { window.navigator.locks.query().then(yes, no); });
    ask('database', function (yes, no) {
      var request = window.indexedDB.deleteDatabase('endless-factory-ready');   // it never exists: only the answer counts
      request.onsuccess = yes;
      request.onerror = request.onblocked = no;
    });
    if (--pending === 0) afterLoad();
    setTimeout(function () { go('no answer'); }, STORAGE_LIMIT_MS);   // a browser that answers nothing does not keep the player out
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

  // Settings of this phone, apart from the save: calm (true, false or null = like the phone) and
  // intro: 'offer' (a new player is asked), 'news' (a player from before 0.8 is told about the new screen) or 'done'.
  var SETTINGS_KEY = 'endless-factory-settings', settings = { calm: null, intro: 'done' };
  var systemCalm = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function loadSettings() {
    try {
      var raw = JSON.parse(stored(SETTINGS_KEY)) || {};
      if (typeof raw.calm === 'boolean') settings.calm = raw.calm;
      if (raw.intro === 'offer' || raw.intro === 'news') settings.intro = raw.intro;
    } catch (e) { /* damaged settings: the normal ones */ }
  }
  function saveSettings() { try { window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) { /* no storage */ } }
  function isCalm() { return settings.calm === null ? systemCalm.matches : settings.calm; }
  // Movement runs only when it is wanted and can be seen: not in the background, not in another section,
  // and not while the picture is scrolled out of sight.
  var sceneInSight = true;
  function applyMotion() {
    $('calm').checked = isCalm();
    document.body.classList.toggle('moves', !isCalm());
    $('scene').classList.toggle('moving', !isCalm() && !document.hidden && tab === 'factory' && sceneInSight);
  }
  function watchScene() {
    if (!window.IntersectionObserver) return;
    new window.IntersectionObserver(function (entries) {
      sceneInSight = entries[entries.length - 1].isIntersecting;
      applyMotion();
    }).observe($('scene'));
  }

  // A short line above the section buttons. It blocks nothing and goes away by itself.
  function say(text, kind) {
    var t = $('toast');
    t.textContent = text;
    t.className = 'toast show ' + kind;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = 'toast ' + kind; }, kind === 'no' ? 3500 : 2200);
  }
  // Marks for a moment what has just changed. restart: the small movement of a card begins again.
  function mark(el, restart) {
    if (restart) { el.classList.remove('fresh'); void el.offsetWidth; }
    el.classList.add('fresh');
    clearTimeout(el.freshTimer);
    el.freshTimer = setTimeout(function () { el.classList.remove('fresh'); }, 900);
  }
  function block(button, blocked) { button.setAttribute('aria-disabled', String(blocked)); }
  function tooLittle(cost) {
    var missing = cost - state.money, perSecond = G.flows(state).moneyPerSecond, wait = missing / perSecond;
    say('Dir fehlen noch ' + fmt(Math.ceil(missing)) + ' Geld.' + (perSecond > 0 && wait < 360000 ? ' Das dauert etwa ' + duration(Math.max(1, Math.ceil(wait))) : ''), 'no');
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
    G.MACHINE_IDS.forEach(function (id) {
      var card = el('article', 'machine'), name = TEXT[id].name;
      card.id = 'machine-' + id;
      card.innerHTML =
        '<div class="machine-top">' + Art.machine(id) + '<div class="machine-info"><div class="machine-head"><h3></h3><span class="owned"></span></div>' +
        '<p class="does"></p><p class="status"></p></div></div>' +
        '<div class="actions">' +
        '<button type="button" class="buy" id="buy-' + id + '"><span>Noch eins kaufen</span><small></small></button>' +
        '<button type="button" class="up" id="up-' + id + '"><span>Doppelt so schnell</span><small></small></button>' +
        '</div>';
      card.querySelector('h3').textContent = name;
      card.querySelector('.buy').onclick = function () {
        if (!G.buy(state, id)) return tooLittle(G.buyCost(state, id));
        done(card, name + ' gekauft. Du hast jetzt ' + state.machines[id].count + '.');
      };
      card.querySelector('.up').onclick = function () {
        if (!G.upgrade(state, id)) return tooLittle(G.upgradeCost(state, id));
        done(card, name + ' arbeitet jetzt doppelt so schnell.');
      };
      $('chain').appendChild(card);
      cards[id] = {
        owned: card.querySelector('.owned'), does: card.querySelector('.does'), status: card.querySelector('.status'),
        buy: card.querySelector('.buy'), buyCost: card.querySelector('.buy small'),
        up: card.querySelector('.up'), upCost: card.querySelector('.up small')
      };
      var s = el('div', 'station');
      s.id = 'station-' + id;
      s.innerHTML = '<b></b><span class="count-of"></span><span class="flow"></span>';
      $('stations').appendChild(s);
      stations[id] = { box: s, name: s.querySelector('b'), count: s.querySelector('.count-of'), flow: s.querySelector('.flow') };
    });
    $('money-icon').innerHTML = $('coin').innerHTML = Art.good('money');
    G.CONTRACT_GOODS.forEach(function (good) {
      $(good + '-icon').innerHTML = Art.good(good);
      $('belt-' + good).firstChild.innerHTML = Art.strip(good);
    });
    $('wheel').innerHTML = Art.wheel();
  }

  // After every successful purchase: refresh, save, show where it happened and say it once.
  function done(card, text) { render(); save(); mark(card, true); say(text, 'good'); }

  function buildTabs() {
    TABS.forEach(function (t) {
      var b = el('button');
      b.type = 'button';
      b.id = 'tab-' + t[0];
      b.innerHTML = Art.icon(Art.nav[t[0]]) + '<span></span><i class="lock" hidden>' + Art.icon(Art.nav.lock) + '</i><i class="mark" hidden>!</i>';
      b.querySelector('span').textContent = t[1];
      b.onclick = function () { stopIntro(); show(t[0]); };
      $('tabs').appendChild(b);
      tabButtons[t[0]] = { button: b, name: t[1], lock: b.querySelector('.lock'), mark: b.querySelector('.mark') };
    });
    $('to-research').onclick = function () { show('research'); };
  }

  // Opens a section. Each one remembers how far it was scrolled.
  function show(next) {
    places[tab] = $('scroll').scrollTop;
    tab = next;
    TABS.forEach(function (t) {
      $('view-' + t[0]).hidden = t[0] !== tab;
      if (t[0] === tab) tabButtons[t[0]].button.setAttribute('aria-current', 'page');
      else tabButtons[t[0]].button.removeAttribute('aria-current');
    });
    applyMotion();
    render();
    $('scroll').scrollTop = places[tab] || 0;
  }

  function renderTabs() {
    var c = state.contracts, note = function (id, text, locked) {
      var t = tabButtons[id];
      t.lock.hidden = !locked;
      t.mark.hidden = !text;
      t.button.setAttribute('aria-label', t.name + (locked ? ', gesperrt' : text ? ', ' + text : ''));
    };
    note('research', G.RESEARCH_IDS.some(function (id) { return G.researchStatus(state, id) === 'available'; }) ? 'Forschung verfügbar' : '');
    note('contracts', c.active && G.contractDone(state) ? 'Auftrag fertig' : '', !G.contractsOpen(state));
  }

  // ---------- introduction ----------
  function introShow(step) {
    var old = document.querySelector('.pointed'), i = INTRO[step];
    if (old) old.classList.remove('pointed');
    introStep = step;
    $('intro').hidden = false;
    $('intro-offer').hidden = true;
    if (tab !== i.tab) show(i.tab);
    setText($('intro-count'), 'Schritt ' + (step + 1) + ' von ' + INTRO.length);
    setText($('intro-title'), i.title);
    setText($('intro-text'), i.text());
    setText($('intro-next'), step === INTRO.length - 1 ? 'Fertig' : 'Weiter');
    var target = $(typeof i.at === 'function' ? i.at() : i.at), box = $('scroll');
    target.classList.add('pointed');
    var gap = target.getBoundingClientRect().top - box.getBoundingClientRect().top;
    box.scrollTop += gap - Math.max(12, (box.clientHeight - target.offsetHeight) / 2);
  }
  function endOffer() { settings.intro = 'done'; saveSettings(); $('intro-offer').hidden = true; }
  function stopIntro() {
    if (introStep < 0) return;
    var old = document.querySelector('.pointed');
    if (old) old.classList.remove('pointed');
    introStep = -1;
    $('intro').hidden = true;
  }
  function buildIntro() {
    $('intro-yes').onclick = $('intro-again').onclick = function () { $('menu').hidden = true; endOffer(); introShow(0); };
    $('intro-no').onclick = endOffer;
    $('intro-skip').onclick = stopIntro;
    $('intro-next').onclick = function () {
      if (introStep < INTRO.length - 1) return introShow(introStep + 1);
      stopIntro();
      show('factory');
    };
  }

  function buildMenu() {
    $('menu-open').onclick = function () { $('menu').hidden = false; $('menu-close').focus(); };
    $('menu-close').onclick = function () { $('menu').hidden = true; $('menu-open').focus(); };
    $('menu').onclick = function (e) { if (e.target === $('menu')) $('menu').hidden = true; };
    $('calm').onchange = function () { settings.calm = $('calm').checked; saveSettings(); applyMotion(); };
    if (systemCalm.addEventListener) systemCalm.addEventListener('change', applyMotion);
    else if (systemCalm.addListener) systemCalm.addListener(applyMotion);   // older phones
    $('menu-icon').innerHTML = Art.icon(Art.nav.menu);
    watchScene();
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
        stages[def.stage] = { part: part, requires: def.requires, hint: part.querySelector('.hint'), list: part.querySelector('.research-list') };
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
      card.querySelector('button').onclick = function () {
        if (G.buyResearch(state, id)) return done(card, text.name + ' ist erforscht.');
        var open = def.requires.filter(function (r) { return !G.hasResearch(state, r); });
        if (open.length) say('Erforsche zuerst: ' + open.map(function (r) { return RESEARCH_TEXT[r].name; }).join(', '), 'no');
        else if (!G.hasResearch(state, id)) tooLittle(def.cost);
      };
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

  function change(ok, text) { if (ok) { render(); save(); if (text) { mark($('active'), true); say(text, 'good'); } } }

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
        if (Date.now() - completedAt > 600) change(G.acceptContract(state, shownGood, size), 'Auftrag angenommen. Er läuft ohne Zeitlimit.');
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
    $('deliver').onclick = function () {
      var a = state.contracts.active, amount = $('deliver').getAttribute('aria-disabled') === 'true' ? 0 : G.deliver(state);
      if (!(amount > 0)) return say('Es ist noch kein ' + GOOD_TEXT[a.good] + ' zum Liefern da.', 'no');
      change(true, G.contractDone(state) ? 'Alles geliefert. Hol dir jetzt deine Belohnung.' : fmt(Math.floor(amount)) + ' ' + GOOD_TEXT[a.good] + ' geliefert.');
    };
    $('complete').onclick = function () {
      var a = state.contracts.active;
      completedAt = Date.now();
      if (!G.completeContract(state)) return;
      change(true);
      $('scroll').scrollTop = 0;
      say('Auftrag abgeschlossen: +' + fmt(a.reward) + ' Geld', 'good');
    };
    $('cancel').onclick = function () {
      dialog('Auftrag abbrechen?', 'Alles, was du geliefert oder reserviert hast, kommt zurück ins Lager. Es kostet dich nichts.', 'Auftrag abbrechen',
        function () { change(G.cancelContract(state)); say('Auftrag abgebrochen. Du hast alles zurück.', 'good'); }, true);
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
    block($('deliver'), available < 1 && !covered);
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
      item.innerHTML = Art.stage(stageItems.length);
      item.appendChild(el('span', '', COMPANY_TEXT[c.id].name.replace('Industrieunter', 'Industrie\u00adunter')));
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
    $('notice-ok').onclick = function () { G.stageSeen(state); render(); save(); };
  }

  function renderCompany() {
    var c = state.company, now = COMPANY_TEXT[G.COMPANY[c.stage].id], needs = G.stageNeeds(state), next = needs && COMPANY_TEXT[G.COMPANY[c.stage + 1].id];
    setText($('company-name'), now.name);
    if ($('company-picture').stage !== c.stage) { $('company-picture').stage = c.stage; $('company-picture').innerHTML = Art.stage(c.stage); }
    setText($('company-about'), now.about);
    stageItems.forEach(function (item, i) {
      item.className = i === c.stage ? 'done now' : i < c.stage ? 'done' : '';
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
  }

  function setText(el, text) { if (el.textContent !== text) el.textContent = text; }

  // What the stock on top does right now, in words.
  function trend(good, f) {
    var perSecond = good === 'ore' ? f.oreMade - f.steelMade * G.ORE_PER_STEEL : f.steelMade - f.steelSold;
    var most = good === 'ore' ? f.oreMade : Math.max(f.steelMade, f.steelSold);
    if (perSecond > most * 1e-9) return '▲ ' + fmt(perSecond) + '/s';
    if (perSecond < -most * 1e-9) return good === 'ore' ? '▼ in den Ofen' : '▼ wird verkauft';
    return G.owned(state, good).total >= 1 ? '● bleibt gleich' : good === 'ore' ? '● in den Ofen' : '● wird verkauft';
  }

  function render() {
    var f = G.flows(state);
    setText($('money'), fmt(Math.floor(state.money)));
    setText($('income'), fmt(f.moneyPerSecond));
    G.CONTRACT_GOODS.forEach(function (good) {
      var have = G.owned(state, good);
      setText($(good), fmt(Math.floor(have.total)));
      setText($(good + '-trend'), trend(good, f));
    });
    var a = state.contracts.active, set = a ? G.owned(state, a.good).inContract : 0;
    $('held').hidden = !(set >= 1);
    if (set >= 1) setText($('held'), 'Davon für deinen Auftrag: ' + fmt(Math.floor(set)) + ' ' + GOOD_TEXT[a.good]);
    var c = state.company;
    $('notice').hidden = c.seen >= c.stage;
    setText($('notice-text'), 'Glückwunsch! Deine Firma ist jetzt: ' + COMPANY_TEXT[G.COMPANY[c.stage].id].name);
    renderTabs();
    // Only the section that can be seen.
    ({ factory: renderFactory, research: renderResearch, contracts: renderContracts, company: renderCompany })[tab](f);
  }

  // The picture shows the state and never changes it.
  function renderFactory(f) {
    var slow = G.bottleneck(state), c = state.contracts, a = c.active;
    var flow = { mine: [f.oreMade, ' Erz'], smelter: [f.steelMade, ' Stahl'], depot: [f.moneyPerSecond, ' Geld'] };
    var status = {
      mine: ['Läuft', false],
      smelter: f.smelterWaits ? ['Wartet auf Erz', true] : ['Läuft', false],
      depot: f.steelPilesUp ? ['Zu langsam, Stahl staut sich', true] : f.depotWaits ? ['Wartet auf Stahl', true] : ['Läuft', false]
    };
    G.MACHINE_IDS.forEach(function (id) {
      var card = cards[id], m = state.machines[id], s = stations[id], buyCost = G.buyCost(state, id), upCost = G.upgradeCost(state, id);
      setText(card.owned, m.count + ' Stück · Stufe ' + (m.level + 1));
      setText(card.does, TEXT[id].does(G.rate(state, id)));
      setText(card.status, (status[id][1] ? '⚠ ' : '✓ ') + status[id][0]);
      card.status.classList.toggle('wait', status[id][1]);
      setText(card.buyCost, fmt(buyCost) + ' Geld');
      setText(card.upCost, fmt(upCost) + ' Geld');
      block(card.buy, state.money < buyCost);
      block(card.up, state.money < upCost);
      s.box.classList.toggle('is-slow', slow.indexOf(id) !== -1);
      setText(s.name, TEXT[id].name);
      setText(s.count, (slow.indexOf(id) !== -1 ? '⚠ ' : '') + '× ' + m.count.toLocaleString('de-DE'));
      setText(s.flow, fmt(flow[id][0]) + flow[id][1] + '/s');
    });
    setText($('bottleneck'), slow.length ? '⚠ Engpass: ' + slow.map(function (id) { return TEXT[id].name; }).join(' und ')
      : '✓ Kein Engpass: alle gleich schnell');
    $('scene-held').hidden = !(a && c.reserve);
    if (a && c.reserve) setText($('scene-held'), 'Reserviert: ' + fmt(Math.floor(c.held)) + ' ' + GOOD_TEXT[a.good]);
    var level = function (n) { return n < 5 ? '2.4s' : n < 1000 ? '1.5s' : '0.9s'; };
    [['ore', f.steelMade * G.ORE_PER_STEEL], ['steel', f.steelSold]].forEach(function (b) {
      var belt = $('belt-' + b[0]), beat = level(b[1]);
      belt.classList.toggle('stopped', !(b[1] > 0));
      if (belt.beat !== beat) { belt.beat = beat; belt.style.setProperty('--beat', beat); }
    });
    $('scene').classList.toggle('melting', f.steelMade > 0);
    $('scene').classList.toggle('selling', f.steelSold > 0);
    if (shownStage !== state.company.stage) {
      shownStage = state.company.stage;
      $('scenery').innerHTML = Art.factory(shownStage);
      $('scene').setAttribute('data-stage', shownStage);
      setText($('scene-stage'), COMPANY_TEXT[G.COMPANY[shownStage].id].name);
    }
  }

  function renderResearch() {
    G.RESEARCH_IDS.forEach(function (id) {
      var t = techs[id], status = G.researchStatus(state, id);
      setText(t.badge, STATUS_TEXT[status]);
      t.badge.className = 'badge ' + status;
      ['locked', 'available', 'poor', 'done'].forEach(function (s) { t.card.classList.toggle(s, s === status); });
      t.button.hidden = status === 'done';
      block(t.button, status !== 'available');
    });
    Object.keys(stages).forEach(function (n) {
      var open = stages[n].requires.every(function (r) { return G.hasResearch(state, r); });
      stages[n].hint.hidden = open;
      stages[n].list.hidden = !open;
      // Finished stages move to the end, so the next step is always on top.
      stages[n].part.classList.toggle('finished', G.RESEARCH_IDS.every(function (id) { return G.RESEARCH[id].stage !== +n || G.hasResearch(state, id); }));
    });
    setText($('offline'), 'Ohne dich arbeitet die Fabrik bis zu ' + G.offlineCap(state) / 3600 + ' Stunden weiter.');
    setText($('research-progress'), state.research.length + '/' + G.RESEARCH_IDS.length + ' erforscht');
  }

  function canUpdate() { return !!(window.AndroidApp && window.AndroidApp.checkForUpdate); }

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
    loadSettings();
    // Settings exist since 0.8. Without them this is the first start with the new screen: new players are offered the
    // introduction, players with a game from before are told once what has moved. Nobody has to look at it.
    if (!stored(SETTINGS_KEY)) { settings.intro = loaded ? 'news' : 'offer'; saveSettings(); }
    buildTabs();
    buildIntro();
    buildMenu();
    $('intro-offer').hidden = settings.intro === 'done';
    setText($('intro-offer-text'), settings.intro !== 'news' ? 'Neu hier? In ' + INTRO.length + ' kurzen Schritten siehst du, wie deine Fabrik läuft.'
      : 'Neue Ansicht: Unten wechselst du zwischen Fabrik, Forschung, Aufträgen und Unternehmen. ' +
        (canUpdate() ? 'Die Suche nach Updates ist jetzt im Menü oben rechts.' : 'Das Menü ist jetzt oben rechts.') + ' Soll ich dir alles in ' + INTRO.length + ' kurzen Schritten zeigen?');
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
    show('factory');
    setInterval(tick, 200);
    setInterval(save, AUTOSAVE_MS);
    document.addEventListener('visibilitychange', function () { applyMotion(); if (document.hidden) save(); else tick(); });
    window.addEventListener('pagehide', save);

    $('tap').onclick = function () { G.mineByHand(state); render(); mark($('ore-stock')); };   // shows where the ore went
    $('brand').textContent = document.title = 'Endless Factory ' + G.VERSION.replace(/^0\./, '');   // 0.5 is "Endless Factory 5"
    // App versions up to 0.4 let the page run under the phone's own bars. Newer ones keep it clear of them.
    if (window.AndroidApp && window.innerHeight >= window.screen.height - 1) document.body.classList.add('under-bars');
    $('reset').onclick = function () {
      $('menu').hidden = true;
      stopIntro();
      dialog('Wirklich neu anfangen?', 'Dein ganzer Fortschritt wird gelöscht. Das lässt sich nicht rückgängig machen.', 'Alles löschen', function () {
        state = G.newState(Date.now());
        places = {};
        show('factory');
        save();
      }, true);
    };
    // Only the Android app can update itself; it shows the answer in its own window.
    if (canUpdate()) {
      $('update').hidden = false;
      $('update').onclick = function () { $('menu').hidden = true; save(); window.AndroidApp.checkForUpdate(); };
    }
    if (window.performance && window.performance.mark) window.performance.mark('game-started');
    // Tells the Android app that this version works; otherwise it goes back to the built-in one.
    if (window.AndroidApp && window.AndroidApp.started) window.AndroidApp.started();
  }

  // Inside a Claude page a new version reloads the page; this hands the running game over to it.
  var hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(function () { return state ? { save: G.serialize(state) } : {}; });
  whenStorageIsReady(function (answer) {
    // Until the start is over the page shows nothing, so nobody sees or taps a screen that is not ready. It is shown
    // also when the start fails half way, as before 0.8; the Android app then never hears that this version works.
    function begin(data) { try { start(data); } finally { document.body.classList.remove('starting'); } }
    if (hot && hot.ready) hot.ready(begin); else begin(hot && hot.data);
    // One line in the phone's log for whoever looks into a problem: how long the start took and what the game waited for.
    var took = window.performance && window.performance.now ? Math.round(window.performance.now()) : '?';
    if (window.console && window.console.info) window.console.info('Endless Factory ' + G.VERSION + ' started after ' + took + ' ms (the browser answered: ' + answer + ')');
  });
})();
