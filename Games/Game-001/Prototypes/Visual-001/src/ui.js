// The controls around the picture, the test menu, and the loop that keeps everything running.
'use strict';
(function () {
  const $ = id => document.getElementById(id);
  const NAMES = { mine: 'Bergwerk', furnace: 'Schmelzofen', depot: 'Verkaufslager' };
  const STAGE_NAMES = { mine: ['Holzgerüst', 'Stahlgerüst', 'Fördermaschine', 'Brechanlage', 'Moderne Zeche'], furnace: ['Steinofen', 'Ziegelhütte', 'Hüttenwerk', 'Hochofenanlage', 'Stahlwerk'], depot: ['Offener Schuppen', 'Lagerscheune', 'Lager mit Kran', 'Lager mit Gleis', 'Logistikhalle'] };
  const STATE = { runs: ['', false], stopped: ['Steht still', true], empty: ['Kein Erz im Berg', true], blocked: ['Stau: Ofen zu langsam', true], waits: ['Wartet auf Erz', true], full: ['Lager voll', true] };
  const SHORT = { mine: 'Mine', furnace: 'Ofen', depot: 'Lager' };
  const TEMP = { day: 12, sunset: 9, night: 4 };
  VP.makeTextures();
  const sim = new VP.Sim(7), scene = new VP.Scene($('scene'), sim), perf = new VP.Perf();
  const ui = { qty: '1', simple: false, numbers: false, watch: false, warehouse: 'normal', levelAll: null };
  const t0 = performance.now();

  // ---- small pictures in the top line
  function icons() {
    let c = $('i-ore'), g = c.getContext('2d'); g.clearRect(0, 0, 64, 48);
    [[18, 30, 3], [34, 34, 77], [44, 26, 190], [28, 20, 411]].forEach(q => { const sp = VP.oreSprite(q[2] * 131, 2), w = sp.canvas.width * 0.95; g.drawImage(sp.canvas, q[0] - w / 2, q[1] - w / 2, w, w); });
    c = $('i-steel'); g = c.getContext('2d'); g.clearRect(0, 0, 64, 48); VP.drawIngot(g, 30, 30, 2, 0, 3, 1.5); VP.drawIngot(g, 40, 18, 2, 0, 8, 1.5);
    coins($('i-money'));
  }
  function coins(c) {
    const g = c.getContext('2d'), u = c.width / 64; g.clearRect(0, 0, c.width, c.height);
    [[24, 34], [24, 28], [42, 36], [42, 30], [42, 24], [33, 20]].forEach(q => { g.fillStyle = '#b9791a'; g.beginPath(); g.ellipse(q[0] * u, (q[1] + 3) * u, 12 * u, 5.5 * u, 0, 0, 7); g.fill(); g.fillStyle = '#f6c453'; g.beginPath(); g.ellipse(q[0] * u, q[1] * u, 12 * u, 5.5 * u, 0, 0, 7); g.fill(); g.strokeStyle = '#fbe29a'; g.lineWidth = 1.2 * u; g.beginPath(); g.ellipse(q[0] * u, q[1] * u, 8 * u, 3.4 * u, 0, 0, 7); g.stroke(); });
  }
  function weatherIcon() {
    const c = $('wicon'), g = c.getContext('2d'), o = scene.opt; g.clearRect(0, 0, 72, 56);
    if (o.light === 'night') { g.fillStyle = '#e8e4c8'; g.beginPath(); g.arc(26, 22, 13, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(32, 18, 12, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; }
    else { g.fillStyle = o.light === 'sunset' ? '#ff9a4a' : '#ffd24a'; g.beginPath(); g.arc(26, 22, 11, 0, 7); g.fill(); g.strokeStyle = g.fillStyle; g.lineWidth = 3; g.lineCap = 'round'; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(26 + Math.cos(a) * 15, 22 + Math.sin(a) * 15); g.lineTo(26 + Math.cos(a) * 20, 22 + Math.sin(a) * 20); g.stroke(); } }
    if (o.weather !== 'clear' || true) { g.fillStyle = o.weather === 'clear' ? '#eef2f4' : '#c3ccd4'; [[36, 36, 11], [48, 32, 13], [58, 38, 9], [44, 40, 10]].forEach(q => { g.beginPath(); g.arc(q[0], q[1], q[2] * (o.weather === 'clear' ? 0.85 : 1), 0, 7); g.fill(); }); }
    if (o.weather === 'rain') { g.strokeStyle = '#8fc4ee'; g.lineWidth = 2.6; [38, 47, 56].forEach(x => { g.beginPath(); g.moveTo(x, 47); g.lineTo(x - 3, 54); g.stroke(); }); }
    if (o.weather === 'snow') { g.fillStyle = '#fff'; [38, 47, 56].forEach((x, i) => { g.beginPath(); g.arc(x, 50 + (i % 2) * 3, 2.4, 0, 7); g.fill(); }); }
    if (o.weather === 'fog') { g.strokeStyle = '#dfe5ea'; g.lineWidth = 3; [46, 52].forEach(y => { g.beginPath(); g.moveTo(26, y); g.lineTo(64, y); g.stroke(); }); }
    $('temp').textContent = (TEMP[o.light] - (o.weather === 'snow' ? TEMP[o.light] + 3 : o.weather === 'rain' ? 4 : o.weather === 'fog' ? 6 : 0)) + ' °C';
  }

  // ---- the three machines
  const cards = {};
  function buildCards() {
    VP.SIM_NAMES.forEach(name => {
      const el = document.createElement('div'); el.className = 'card';
      el.innerHTML = '<canvas width="280" height="240"></canvas><div class="text"><h3></h3><div class="level"></div><div class="yield"></div><div class="income"></div><div class="state"></div></div><button class="buy" type="button"><span class="what">Kaufen</span><span class="price"><canvas width="44" height="32"></canvas><b></b></span><small></small></button>';
      $('cards').appendChild(el);
      const c = cards[name] = { el: el, pic: el.querySelector('canvas'), h: el.querySelector('h3'), level: el.querySelector('.level'), yield: el.querySelector('.yield'), income: el.querySelector('.income'), state: el.querySelector('.state'), buy: el.querySelector('.buy'), price: el.querySelector('.price b'), small: el.querySelector('small'), what: el.querySelector('.what'), shown: '' };
      coins(el.querySelector('.price canvas'));
      c.h.textContent = NAMES[name];
      el.addEventListener('click', e => { if (!e.target.closest('.buy')) choose(name); });
      c.buy.addEventListener('click', () => buy(name));
    });
  }
  const UNIT = { mine: 'Erz', furnace: 'Stahl', depot: 'Verkauf' };
  // Two different things, kept apart: what one machine could do alone (its capacity), and what the whole line earns.
  // The line is only as fast as its slowest machine, so raising a machine that is not the slowest adds no income.
  // These are the prototype's own stand-in numbers, not the economy of the published game.
  const VALUE = 10;
  const perSecond = (name, level) => (1 + level / 40) * (name === 'depot' ? 3 : 2);
  const line = levels => { let low = null; for (const n of VP.SIM_NAMES) if (!low || perSecond(n, levels[n]) < perSecond(low, levels[low])) low = n; return { rate: perSecond(low, levels[low]), slowest: low }; };
  const num = (v, d) => v.toFixed(d).replace('.', ',');
  function count(name) { if (ui.qty === '1') return 1; if (ui.qty === '10') return 10; let n = 0, money = sim.money, lv = sim.levels[name]; const keep = sim.levels[name]; while (lv + n < 99) { sim.levels[name] = lv + n; const p = sim.price(name); if (p > money) break; money -= p; n++; } sim.levels[name] = keep; return Math.max(1, n); }
  function cost(name, n) { const keep = sim.levels[name]; let sum = 0; for (let i = 0; i < n && keep + i < 99; i++) { sim.levels[name] = keep + i; sum += sim.price(name); } sim.levels[name] = keep; return sum; }
  function buy(name) {
    const n = Math.min(count(name), 99 - sim.levels[name]), price = cost(name, n);
    if (n <= 0) return toast(NAMES[name] + ' ist voll ausgebaut');
    if (price > sim.money) return toast('Es fehlen ' + VP.fmt(price - sim.money) + ' Geld');
    const before = sim.stage(name);
    sim.money -= price; sim.buy(name, n); choose(name);
    cards[name].el.animate([{ background: '#2a5a3a' }, { background: 'transparent' }], { duration: 500 });
    if (sim.stage(name) === before) toast(NAMES[name] + ': Stufe ' + sim.levels[name]);
  }
  function choose(name) {
    scene.selected = name;
    for (const k in cards) cards[k].el.classList.toggle('chosen', k === name);
    const box = $('chosen'); box.hidden = !name;
    if (name) { box.textContent = label(name); cards[name].el.scrollIntoView({ block: 'nearest' }); }
  }
  const label = name => NAMES[name] + ' · ' + STAGE_NAMES[name][sim.stage(name)] + ' · Stufe ' + sim.levels[name];
  function refresh() {
    const c = sim.counters(), narrow = window.innerWidth < 350;
    $('c-ore').textContent = VP.fmt(c.ore); $('c-steel').textContent = VP.fmt(c.steel); $('c-money').textContent = VP.fmt(c.money);
    if (scene.selected && cards[scene.selected]) { const text = label(scene.selected); if ($('chosen').textContent !== text) $('chosen').textContent = text; }   // the label follows the level however it changes
    VP.SIM_NAMES.forEach(name => {
      const card = cards[name], lv = sim.levels[name], stage = sim.stage(name), key = name + stage + ui.simple + VP.art.use(stage);
      if (card.shown !== key && !(sim.build && sim.build.name === name)) { card.shown = key; VP.miniature(card.pic, name, stage, ui.simple); }
      const n = Math.min(count(name), 99 - lv), price = cost(name, n), next = VP.STAGES.find(s => s > lv), st = STATE[sim.shown(name)];
      card.level.textContent = 'Stufe ' + lv + (sim.build && sim.build.name === name ? ' · wird ausgebaut' : next ? (narrow ? ' → ' : ' · Ausbau bei ') + next : '');
      card.yield.textContent = (narrow ? '' : 'Leistung ') + num(perSecond(name, lv), 2) + (lv < 99 ? ' → ' + num(perSecond(name, lv + n), 2) : '') + ' /s';
      const now = line(sim.levels), then = line(Object.assign({}, sim.levels, { [name]: Math.min(99, lv + n) })), gain = (then.rate - now.rate) * VALUE;
      card.income.textContent = lv >= 99 ? '' : gain > 0.004 ? 'Gewinn +' + num(gain, 2) + (narrow ? '/s' : ' Geld/s') : (narrow ? '' : 'Gewinn +0 · ') + 'Engpass: ' + SHORT[then.slowest];
      card.income.classList.toggle('none', gain <= 0.004);
      card.state.textContent = st[0]; card.state.hidden = !st[0];
      card.what.textContent = lv >= 99 ? 'Maximal' : n > 1 ? 'Kaufen ×' + n : 'Kaufen';
      card.price.textContent = lv >= 99 ? '–' : VP.fmt(price);
      const can = lv < 99 && price <= sim.money; card.buy.classList.toggle('can', can);
      card.small.textContent = can || lv >= 99 ? '' : 'fehlt ' + VP.fmt(price - sim.money);
    });
  }
  let toastTimer = 0;
  function toast(text) { const t = $('toast'); t.textContent = text; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2600); }

  // ---- test menu
  const groups = [];
  function group(title, options, get, set) {
    const el = document.createElement('div'); el.className = 'group'; el.innerHTML = '<h4></h4><div class="seg"></div>'; el.firstChild.textContent = title;
    const seg = el.lastChild, buttons = options.map(o => { const b = document.createElement('button'); b.type = 'button'; b.textContent = o[1]; b.addEventListener('click', () => { set(o[0]); mark(); }); seg.appendChild(b); return [o[0], b]; });
    $('menu-body').appendChild(el);
    groups.push(() => buttons.forEach(q => q[1].classList.toggle('on', get() === q[0])));
  }
  const mark = () => { groups.forEach(f => f()); weatherIcon(); };
  const set = {
    mode: v => { sim.mode = v; },
    warehouse: v => { ui.warehouse = v; sim.trucks = v !== 'full'; if (v === 'full') sim.stock = sim.cap(); if (v === 'empty') { sim.stock = 0; sim.bed.length = 0; } },
    light: v => { scene.opt.light = v; },
    art: v => { VP.art.on = v !== 'procedural'; VP.dropSprites(); scene.painted = null; },
    ports: v => { scene.opt.ports = v; }, weather: v => { scene.opt.weather = v; scene.jump = ui.jump; },
    quality: v => { scene.opt.quality = v; perf.adapt = 1; perf.reset(); ui.size = ''; layout(); },
    calm: v => { scene.opt.calm = v; }, simple: v => { ui.simple = v; }, numbers: v => { ui.numbers = v; $('perf').hidden = !v; },
    watch: v => { ui.watch = v; document.body.classList.toggle('watch', v); $('menu').hidden = true; $('back').hidden = !v; if (v) setTimeout(() => { $('back').hidden = true; }, 3500); layout(); },
    level: v => { ui.levelAll = v; VP.SIM_NAMES.forEach(n => sim.setLevel(n, v)); if (ui.jump) sim.build = null; }
  };
  function buildMenu() {
    const lv = VP.STAGES.map(s => [s, String(s)]);
    group('Ausbaustufe – alle Gebäude', lv, () => VP.SIM_NAMES.every(n => sim.levels[n] === sim.levels.mine) ? sim.levels.mine : null, set.level);
    VP.SIM_NAMES.forEach(n => group(NAMES[n] + ' einzeln', lv.concat([['+1', '+1'], ['-1', '−1']]), () => sim.levels[n], v => { sim.setLevel(n, v === '+1' ? sim.levels[n] + 1 : v === '-1' ? sim.levels[n] - 1 : v); }));
    group('Produktion', [['low', 'Niedrig'], ['medium', 'Mittel'], ['high', 'Hoch'], ['stopped', 'Gestoppt'], ['shortage', 'Erzmangel'], ['bottleneck', 'Engpass am Ofen']], () => sim.mode, set.mode);
    group('Lager', [['normal', 'Normal'], ['empty', 'Leer'], ['full', 'Voll (kein Abtransport)']], () => ui.warehouse, set.warehouse);
    group('Gebäudebilder (nur Stufe 40, vorläufig)', [['painted', 'Gemalt'], ['procedural', 'Vom Programm']], () => VP.art.on ? 'painted' : 'procedural', set.art);
    group('Tageszeit', [['day', 'Tag'], ['sunset', 'Abend'], ['night', 'Nacht']], () => scene.opt.light, set.light);
    group('Wetter', [['clear', 'Klar'], ['rain', 'Regen'], ['snow', 'Schnee'], ['fog', 'Nebel']], () => scene.opt.weather, set.weather);
    group('Grafik', [['low', 'Niedrig'], ['standard', 'Standard'], ['high', 'Hoch']], () => scene.opt.quality, set.quality);
    group('Weniger Bewegung', [[false, 'Aus'], [true, 'An']], () => scene.opt.calm, set.calm);
    group('Symbole in den Karten', [[false, 'Gebäudebild'], [true, 'Einfaches Symbol']], () => ui.simple, set.simple);
    group('Anschlusspunkte zeigen', [[false, 'Aus'], [true, 'An']], () => !!scene.opt.ports, set.ports);
    group('Messwerte im Bild', [[false, 'Aus'], [true, 'An']], () => ui.numbers, set.numbers);
    group('Bauplan (neu)', [['mech', 'Mechanik als Bauplan ansehen']], () => null, () => { $('menu').hidden = true; openMech(); });
    group('Sonstiges', [['watch', 'Beobachtungsmodus'], ['money', 'Geld +10.000'], ['reset', 'Alles zurücksetzen']], () => null, v => { if (v === 'watch') set.watch(true); if (v === 'money') sim.money += 10000; if (v === 'reset') location.reload(); });
    group('Welt 005 (neu)', [['world', 'Ganze Welt ansehen']], () => null, () => { $('menu').hidden = true; openMech(VP.WORLD_SRC, 'Welt 005'); });
    mark();
  }

  // ---- the mechanism preview: its own page, shown over the game (the game does not draw meanwhile)
  function openMech(src, title) {
    src = src || VP.MECH_SRC; if (!src || $('mech')) return;
    const box = document.createElement('div'); box.id = 'mech'; box.innerHTML = '<iframe title="Bauplan der Mechanik"></iframe><button type="button">Schließen</button>';
    // a hosted copy may keep the preview as a file of its own (window.EF_MECH_URL)
    const fr = box.querySelector('iframe'); if (window.EF_MECH_URL) fr.src = window.EF_MECH_URL; else fr.srcdoc = src; if (title) fr.title = title; box.querySelector('button').addEventListener('click', () => { box.remove(); ui.paused = false; last = 0; });
    document.body.appendChild(box); ui.paused = true;
  }
  // ---- size and loop
  function layout() {
    document.documentElement.style.setProperty('--app-h', Math.round(window.visualViewport ? window.visualViewport.height : window.innerHeight) + 'px');
    const box = $('stage').getBoundingClientRect(), q = scene.q(), ratio = Math.min(window.devicePixelRatio || 1, q.ratio) * perf.adapt;
    const key = [Math.round(box.width), Math.round(box.height), ratio].join();
    if (box.width < 2 || box.height < 2 || key === ui.size) return;
    ui.size = key; scene.resize(box.width, box.height, ratio);
    // Changing the size empties the canvas. It is drawn again at once, so an empty picture never reaches the screen.
    if (perf.started !== null) scene.frame(0);
  }
  let last = 0, lastDraw = 0, lastText = 0, running = true, raf = 0;
  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (ui.paused) return;
    const q = scene.q(), gap = 1000 / q.fps;
    if (now - lastDraw < gap - 3) return;                                   // the low profile draws thirty pictures a second
    const frameMs = last ? now - last : gap, dt = Math.min(0.1, frameMs / 1000);
    last = now; lastDraw = now;
    sim.step(dt);
    const a = performance.now(); scene.frame(dt); const drawMs = performance.now() - a;
    if (perf.started === null) perf.started = Math.round(performance.now() - t0);
    perf.add(frameMs, drawMs);
    if (!ui.fixed && perf.tune(dt, gap)) layout();   // a new resolution; layout() draws the picture again
    if (now - lastText > 250) { lastText = now; refresh(); if (ui.numbers || !$('menu').hidden) numbers(); }
  }
  function numbers() {
    const s = perf.stats(), text = `${s.fps.toFixed(0)} Bilder/s · Bild ${s.frameAvg.toFixed(1)} ms (95 %: ${s.frameP95.toFixed(1)})\nZeichnen ${s.drawAvg.toFixed(1)} ms (max ${s.drawMax.toFixed(1)}) · langsam ${s.slow.toFixed(1)} %\n${scene.w}×${scene.h} px · Auflösung ×${s.adapt} · Teilchen ${scene.stats.parts}` + (s.memory ? ` · ${s.memory} MB` : '') + `\nStart ${s.startup} ms · Bilder: ${VP.art.ready ? (VP.art.on ? 'gemalt' : 'Programm') : VP.art.failed ? 'nicht geladen' : 'laden'}`;
    $('perf').textContent = `${s.fps.toFixed(0)} Bilder/s · ${s.frameAvg.toFixed(0)} ms`; $('numbers').textContent = text;
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); running = false; } else if (!running) { running = true; last = 0; raf = requestAnimationFrame(loop); } });   // nothing is drawn while nobody looks
  window.addEventListener('resize', layout);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', layout);
  if (window.ResizeObserver) new ResizeObserver(layout).observe($('stage'));

  $('scene').addEventListener('click', e => {
    if (ui.watch) return set.watch(false);
    const box = $('scene').getBoundingClientRect(), k = scene.w / box.width;
    choose(scene.hit((e.clientX - box.left) * k, (e.clientY - box.top) * k));
  });
  $('watch').addEventListener('click', e => { e.stopPropagation(); set.watch(!ui.watch); });
  $('gear').addEventListener('click', () => { $('menu').hidden = false; mark(); numbers(); });
  $('menu-close').addEventListener('click', () => { $('menu').hidden = true; });
  $('qty').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; ui.qty = b.dataset.q; [...$('qty').children].forEach(x => x.classList.toggle('on', x === b)); refresh(); });
  [...$('nav').children].forEach((b, i) => b.addEventListener('click', () => { if (i) toast('„' + b.textContent.trim() + '“ gehört nicht zu diesem Prototyp'); }));
  scene.onEvent = e => {
    if (e.type === 'build') toast(NAMES[e.name] + ' wird ausgebaut …');
    if (e.type === 'built') { toast(NAMES[e.name] + ': ' + STAGE_NAMES[e.name][e.stage] + ' erreicht'); cards[e.name].el.animate([{ boxShadow: '0 0 0 2px #f6c453 inset' }, { boxShadow: '0 0 0 0 transparent inset' }], { duration: 900 }); if (scene.selected === e.name) choose(e.name); }
  };

  buildCards(); buildMenu(); icons(); weatherIcon();
  // For pictures and measurements: settings can be given behind a # in the address, like #light=night&weather=rain&level=40
  ui.jump = true;
  if (!/(^|[#&])(level|mine|furnace|depot)=/.test(location.hash)) set.level(40);   // open on the stage that has the delivered pictures
  new URLSearchParams(location.hash.slice(1)).forEach((v, k) => { const val = v === 'true' ? true : v === 'false' ? false : k === 'level' ? +v : v; if (k === 'fixed') ui.fixed = true; else if (VP.SIM_NAMES.includes(k)) sim.setLevel(k, +v); else if (set[k]) set[k](val); });
  // A device that asks for less motion gets the calm picture from the start, as in the world and blueprint pages. The switch in the test menu still works.
  if (!/(^|[#&])calm=/.test(location.hash) && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) set.calm(true);
  sim.build = null; ui.jump = false; mark();
  for (let i = 0; i < 900; i++) sim.step(1 / 30);   // the factory is already at work when the picture appears
  sim.events.length = 0;
  refresh(); layout();
  VP.art.load(() => { VP.dropSprites(); scene.painted = null; refresh(); });
  raf = requestAnimationFrame(loop);
  window.VPapp = { sim: sim, scene: scene, perf: perf, set: set, layout: layout };
})();
