// Endless Factory - screen, input, saving. The rules live in game-core.js.
(function () {
  'use strict';
  var G = window.GameCore;
  var SAVE_KEY = 'endless-factory-save';
  var AUTOSAVE_MS = 5000;

  var TEXT = {
    mine:    { name: 'Bergwerk',     does: function (r) { return 'fördert ' + fmt(r) + ' Erz pro Sekunde'; } },
    smelter: { name: 'Schmelzofen',  does: function (r) { return 'macht aus ' + fmt(r * G.ORE_PER_STEEL) + ' Erz ' + fmt(r) + ' Stahl pro Sekunde'; } },
    depot:   { name: 'Verkaufslager', does: function (r) { return 'verkauft ' + fmt(r) + ' Stahl pro Sekunde für je ' + G.STEEL_PRICE + ' Geld'; } }
  };

  var $ = function (id) { return document.getElementById(id); };
  var state, lastTick, cards = {};

  // 1234 -> "1.234", 1500000 -> "1,5 Mio."
  function fmt(n) {
    var units = [[1e15, ' Brd.'], [1e12, ' Bio.'], [1e9, ' Mrd.'], [1e6, ' Mio.']];
    for (var i = 0; i < units.length; i++) {
      if (n >= units[i][0]) return (n / units[i][0]).toLocaleString('de-DE', { maximumFractionDigits: 2 }) + units[i][1];
    }
    return n.toLocaleString('de-DE', { maximumFractionDigits: n < 100 && n % 1 !== 0 ? 1 : 0 });
  }

  function duration(seconds) {
    var h = Math.floor(seconds / 3600), m = Math.floor((seconds % 3600) / 60);
    if (h > 0) return h + ' Std. ' + m + ' Min.';
    if (m > 0) return m + ' Min.';
    return Math.floor(seconds) + ' Sek.';
  }

  // Storage can be missing or blocked. The game then still runs, it just cannot keep the progress.
  function readSave() { try { return window.localStorage.getItem(SAVE_KEY); } catch (e) { return null; } }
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

  function setText(el, text) { if (el.textContent !== text) el.textContent = text; }

  function render() {
    var f = G.flows(state);
    setText($('money'), fmt(Math.floor(state.money)));
    setText($('income'), fmt(f.moneyPerSecond));
    setText($('ore'), fmt(Math.floor(state.ore)));
    setText($('steel'), fmt(Math.floor(state.steel)));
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
  }

  function tick() {
    var now = Date.now();
    var dt = (now - lastTick) / 1000;
    lastTick = now;
    // A long gap means the app was in the background: that time is handled like offline time (with the 8-hour cap).
    if (dt > 5) { state.lastSeen = now - dt * 1000; G.applyOffline(state, now); }
    else if (dt > 0) G.simulate(state, dt);
    render();
  }

  function start(hot) {
    var now = Date.now();
    var text = hot && hot.save ? hot.save : readSave();
    var loaded = text ? G.deserialize(text, now) : null;
    state = loaded || G.newState(now);
    buildCards();
    if (loaded) {
      var r = G.applyOffline(state, now);
      if (r.countedSeconds >= 60) {
        dialog('Willkommen zurück',
          'Deine Fabrik hat ' + duration(r.countedSeconds) + ' ohne dich gearbeitet und ' + fmt(Math.floor(r.earned)) + ' Geld verdient.' +
          (r.capped ? ' Mehr als 8 Stunden am Stück zählen nicht.' : ''), 'Weiter');
      }
    }
    lastTick = now;
    render();
    setInterval(tick, 200);
    setInterval(save, AUTOSAVE_MS);
    document.addEventListener('visibilitychange', function () { if (document.hidden) save(); else tick(); });
    window.addEventListener('pagehide', save);

    $('tap').onclick = function () { G.mineByHand(state); render(); };
    $('version').textContent = 'v' + G.VERSION;
    $('reset').onclick = function () {
      dialog('Wirklich neu anfangen?', 'Dein ganzer Fortschritt wird gelöscht. Das lässt sich nicht rückgängig machen.', 'Alles löschen', function () {
        state = G.newState(Date.now());
        render();
        save();
      }, true);
    };
  }

  // Inside a Claude page a new version reloads the page; this hands the running game over to it.
  var hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(function () { return state ? { save: G.serialize(state) } : {}; });
  if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
})();
