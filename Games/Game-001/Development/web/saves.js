// Endless Factory - the save and its backup copy. No screen access here, so the same file runs in the app and in the tests.
// What it protects against and what it cannot do: ../../Game-Design/Save-Reliability-v8.1/README.md
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Saves = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var FORMAT = 1;            // of a record in the backup store; the save inside it has its own format number
  var MAX_TEXT = 200000;     // a save has well under two thousand characters; a text far beyond that is not one
  var DATABASE = 'endless-factory-backup', STORE = 'saves', KEY = 'game';
  var VISIT_LIMIT_MS = 10000;                        // a visit to the backup store that takes longer is given up
  var FIRST_PAUSE_MS = 5000, MAX_PAUSE_MS = 300000;  // after visits that failed one after the other the store is left alone for a while

  // A fingerprint of a text (FNV-1a, 32 bits, with the length in front). It shows that a text that comes out of the
  // backup store is the text that went in.
  function checksum(text) {
    var h = 0x811c9dc5;
    for (var i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return text.length.toString(36) + '-' + (h >>> 0).toString(16);
  }

  var whole = function (v) { return typeof v === 'number' && isFinite(v) && v >= 0 && v % 1 === 0; };

  // The revision a save carries, or null (saves from before version 8.1 carry none):
  //   game: a random name. A new game gets a new one.
  //   generation: 0, or the time of the last "Neu anfangen". A later generation always wins.
  //   number: counts the saves of this game.
  function revisionOf(text) {
    var raw;
    try { raw = JSON.parse(text); } catch (e) { return null; }
    var r = raw && raw.revision;
    if (!r || typeof r.game !== 'string' || !r.game || r.game.length > 64 || !whole(r.generation) || !whole(r.number)) return null;
    return { game: r.game, generation: r.generation, number: r.number };
  }

  // Writes a revision into a save. Versions from before 8.1 read such a save as well: they pass over what they do not know.
  function stamp(text, revision) {
    var save = JSON.parse(text);
    save.revision = { game: revision.game, generation: revision.generation, number: revision.number };
    return JSON.stringify(save);
  }

  function newGame() { return Math.random().toString(36).slice(2, 12) + '-' + Date.now().toString(36); }
  // A new game. generation: the last reset this phone knows of, or nothing.
  function first(generation) { return { game: newGame(), generation: generation || 0, number: 0 }; }
  // After "Neu anfangen": a new game of a later generation than the one before, so nothing from before the reset wins against it.
  function afterReset(generation, now) { return { game: newGame(), generation: Math.max(Math.floor(now), generation + 1), number: 0 }; }

  // Which of two usable saves is the newer one: above 0 the first, below 0 the second.
  // A later generation wins; inside one game the higher number wins. Where the revisions say nothing - a save from
  // before 8.1 has none, and two games of one generation never followed each other - the one with more progress wins:
  // a game that has only just begun does not push a played one aside.
  function order(a, b, progress) {
    if (a.revision && b.revision) {
      if (a.revision.generation !== b.revision.generation) return a.revision.generation - b.revision.generation;
      if (a.revision.game === b.revision.game) return a.revision.number - b.revision.number;
    }
    return progress(a.text) - progress(b.text);
  }

  // check: { usable(text): the game can read it; damaged(text): it would have to replace a value; progress(text): a number }
  function intact(text, check) {
    try { return typeof text === 'string' && !!check.usable(text) && !check.damaged(text); } catch (e) { return false; }
  }

  function record(text, settings) {
    return { format: FORMAT, text: text, sum: checksum(text), settings: typeof settings === 'string' ? settings : '' };
  }

  // Checks what came out of the backup store. Gives the copy, or null: a record that is incomplete, whose text is not
  // the text that was stored, or whose text is not a complete and undamaged save is never used.
  function open(stored, check) {
    try {
      if (!stored || stored.format !== FORMAT || typeof stored.text !== 'string' || stored.text.length > MAX_TEXT) return null;
      if (stored.sum !== checksum(stored.text)) return null;
      var revision = revisionOf(stored.text);
      if (!revision || !intact(stored.text, check)) return null;
      return { text: stored.text, revision: revision, settings: typeof stored.settings === 'string' ? stored.settings : '' };
    } catch (e) { return null; }
  }

  // Decides which save the game goes on with. primary: the text of the save, or nothing. copy: an opened copy, or null.
  // Gives { from: 'primary' }, { from: 'copy', why } or { from: null } when neither can be used.
  // why: 'missing', 'unreadable' or 'damaged' (the save), 'other' (the save is another game with less progress),
  //      'reset' (the save is from before a reset) or 'newer' (the copy is a later save of the same game).
  function choose(primary, copy, check) {
    var there = typeof primary === 'string' && primary !== '', usable = false;
    try { usable = there && !!check.usable(primary); } catch (e) { usable = false; }
    if (!copy) return { from: usable ? 'primary' : null };
    if (!there) return { from: 'copy', why: 'missing' };
    if (!usable) return { from: 'copy', why: 'unreadable' };
    if (!intact(primary, check)) return { from: 'copy', why: 'damaged' };
    var mine = { text: primary, revision: revisionOf(primary) };
    if (order(mine, copy, check.progress) >= 0) return { from: 'primary' };
    if (!mine.revision || (mine.revision.generation === copy.revision.generation && mine.revision.game !== copy.revision.game)) return { from: 'copy', why: 'other' };
    return { from: 'copy', why: mine.revision.generation < copy.revision.generation ? 'reset' : 'newer' };
  }

  // The backup store: one record in a database of the browser (IndexedDB). On the phone that is another place than the
  // storage the save itself lies in. factory() gives the browser's indexedDB; where there is none it may throw.
  // A store that fails is asked again, but less and less often: twice at once, then after 5, 10, 20 ... seconds, in the
  // end every 5 minutes. A visit in between fails at once. So a browser whose database is broken is not kept busy.
  function store(factory) {
    var db = null, waiting = null, failures = 0, pausedUntil = 0;
    function connect(then) {
      if (db) return then(db);
      if (waiting) { waiting.push(then); return; }   // the browser has been asked for the database: one question is enough
      waiting = [then];
      var all = function (found) { var w = waiting || []; waiting = null; db = found; w.forEach(function (f) { f(found); }); };
      try {
        var request = factory().open(DATABASE, 1);
        request.onupgradeneeded = function (e) { e.target.result.createObjectStore(STORE); };
        request.onsuccess = function (e) {
          var found = e.target.result;
          found.onclose = found.onversionchange = function () { drop(found); };
          all(found);
        };
        request.onerror = function () { all(null); };
      } catch (e) { all(null); }
    }
    function drop(old) { try { old.close(); } catch (e) { /* closed already */ } if (db === old) db = null; }

    // One visit. decide(stored) gets the record that is there (or undefined) and returns the record to put in its
    // place, or nothing to leave it. done(how): 'written', 'kept' or 'failed'.
    // A visit is all or nothing: if it is cut off, the record of before stays. With look = true nothing is written.
    function visit(decide, done, look) {
      if (Date.now() < pausedUntil) return done('failed');
      var over = false, how = 'kept', used = null;
      // A store that stops answering does not hold the game up: the visit is given up. If the database was there and
      // went silent, the next visit asks for it anew; if the browser has not even answered the question for it, the
      // question stays the only one.
      var limit = setTimeout(function () {
        if (used) drop(used); else if (waiting) waiting = waiting.filter(function (f) { return f !== arrive; });
        end('failed');
      }, VISIT_LIMIT_MS);
      function end(result) {
        if (over) return;
        over = true;
        clearTimeout(limit);
        if (result !== 'failed') failures = 0;
        else if (++failures > 1) pausedUntil = Date.now() + Math.min(MAX_PAUSE_MS, FIRST_PAUSE_MS * Math.pow(2, failures - 2));
        done(result);
      }
      connect(arrive);
      function arrive(d) {
        if (over) return;
        if (!d) return end('failed');
        used = d;
        try {
          var visitOf = d.transaction(STORE, look ? 'readonly' : 'readwrite'), records = visitOf.objectStore(STORE);
          records.get(KEY).onsuccess = function (e) {
            var next = decide(e.target.result);
            if (next && !look) { records.put(next, KEY); how = 'written'; }
          };
          visitOf.oncomplete = function () { end(how); };
          visitOf.onabort = visitOf.onerror = function () { end('failed'); };
        } catch (e) { drop(d); end('failed'); }
      }
    }
    return { visit: visit };
  }

  return {
    DATABASE: DATABASE, STORE: STORE, KEY: KEY, FORMAT: FORMAT,
    checksum: checksum, revisionOf: revisionOf, stamp: stamp, first: first, afterReset: afterReset,
    order: order, intact: intact, record: record, open: open, choose: choose, store: store
  };
});
