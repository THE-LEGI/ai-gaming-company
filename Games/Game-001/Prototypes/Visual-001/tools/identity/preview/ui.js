(function () {
  const Id = window.EFIdentity, N = window.EFIdNames, $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
  const DE = { curious: 'neugierig', cautious: 'vorsichtig', adventurous: 'abenteuerlustig', creative: 'kreativ', sociable: 'gesellig', helpful: 'hilfsbereit', nature_loving: 'naturverbunden', ambitious: 'ehrgeizig', home_loving: 'häuslich', dreamy: 'verträumt', patient: 'geduldig', independent: 'selbstständig',
    reading: 'Lesen', gardening: 'Gärtnern', cooking: 'Kochen', music: 'Musik', woodwork: 'Schnitzen', hiking: 'Wandern', stargazing: 'Sterne ansehen', fishing: 'Angeln', games: 'Spiele', animals: 'Tiere', maps: 'Karten', mending: 'Reparieren',
    farmer: 'Landwirtschaft', forester: 'Forstarbeit', sawyer: 'Sägewerk', stonemason: 'Steinmetz', builder: 'Bau', miner: 'Bergbau', smelter: 'Schmelze', fisher: 'Fischerei', carrier: 'Transport', scout: 'Erkundung',
    garden: 'ein eigener Garten', bigger_home: 'ein größeres Haus', see_far: 'die Ferne sehen', bench_by_water: 'eine Bank am Wasser', workshop: 'eine Werkstatt', village_feast: 'ein Dorffest',
    f: 'weiblich', m: 'männlich', x: 'divers', child: 'Kind', youth: 'jugendlich', adult: 'erwachsen', elder: 'älter', short: 'kurz', cropped: 'sehr kurz', medium: 'mittellang', long: 'lang', braid: 'Zopf', bun: 'Dutt', curls: 'Locken',
    coat: 'Mantel', jacket: 'Jacke', light: 'leichte Kleidung', none: 'nichts', scarf: 'Schal', hat: 'Hut', cap: 'Mütze', glasses: 'Brille', kerchief: 'Halstuch', satchel: 'Umhängetasche', ribbon: 'Band',
    apron: 'Schürze', felling_jacket: 'Forstjacke', leather_apron: 'Lederschürze', dust_apron: 'Staubschürze', tool_belt: 'Werkzeuggürtel', helmet: 'Helm', heat_apron: 'Hitzeschürze', oilskin: 'Ölzeug', shoulder_strap: 'Tragegurt',
    spring: 'Frühling', summer: 'Sommer', autumn: 'Herbst', winter: 'Winter', settlement: 'Siedlung', river: 'Fluss', lake: 'See', forest: 'Wald', mountain: 'Berg', valley: 'Tal', region: 'Region', ruin: 'Ruine', discovery: 'Entdeckung' };
  const MEM = { moved_in: 'In die Siedlung gezogen', relocated: 'In ein neues Zuhause gezogen', departed: 'Aus dem Haushalt ausgezogen', built: 'Beim Bau geholfen', expedition: 'Auf Erkundung gewesen', discovery: 'Etwas entdeckt', career: 'Beruflicher Schritt', family: 'Familienereignis', wish: 'Ein Wunsch ging in Erfüllung' };
  const t = k => DE[k] || k; let R, open = null;
  function make() {
    R = Id.create($('seed').value.trim() || 'Morgental', { culture: $('culture').value }); open = null;
    R.place('settlement', 's1'), list = [4, 2, 1, 5, 3].map((size, i) => ({ key: 'haus' + i, size, home: 'haus.' + (i + 1) }));
    R.populate(list, { day: 0, birthplace: 'settlement:s1' });
    const ids = R.ids(), grown = ids.filter(i => R.age(i, 0) >= 18); grown.forEach((id, i) => R.setJob(id, window.EFIdPerson.JOBS[i % window.EFIdPerson.JOBS.length], 0));
    R.relate('friend', grown[0], grown[grown.length - 1]); R.remember('built', 'sawmill', 30, grown.slice(0, 3)); R.remember('expedition', 'north', 75, grown.slice(1, 3)); R.fulfilWish(ids.find(i => R.view(i).wish) || ids[0], 90);
    for (const k of N.KINDS) if (k !== 'settlement') R.place(k, k + '1'); R.likePlace(ids[0], 'lake:lake1'); draw();
  }
  const link = id => `<button data-open="${id}">${esc(R.fullName(id))}</button>`;
  const rel = (label, ids) => ids.length ? `<p>${label}: <span class="row">${ids.map(link).join('')}</span></p>` : '';
  function draw() {
    const season = $('season').value;
    $('list').innerHTML = R.ids().map(id => { const v = R.view(id, { season }); if (v.left !== null) return ''; return `<button class="who" data-open="${id}"><span class="dot" style="background:${v.appearance.skin}"></span><span class="dot" style="background:${v.appearance.clothing.color}"></span>${v.favorite ? '★ ' : ''}${esc(v.name)} <span class="m">${v.age} J. · Haus ${esc(v.home.split('.')[1])}</span></button>`; }).join('');
    $('places').innerHTML = Object.entries(R.data.places).map(([id, p]) => `<div class="card row"><span class="m">${t(p.kind)}</span> <b>${esc(p.custom || p.name)}</b> <button data-place="${id}">Umbenennen</button></div>`).join('');
    if (!open) { $('detail').innerHTML = ''; return; }
    const v = R.view(open, { season }), a = v.appearance, born = v.birthDate, year = born.year;
    $('detail').innerHTML = `<div class="card"><h2>${esc(v.name)}</h2><p class="m">${t(v.gender)} · ${v.age} Jahre (${t(a.ageGroup)}) · geboren am ${born.day}. Tag im ${t(born.season)}, Jahr ${year} · aus ${esc(R.place('settlement', 's1'))}</p>
      <p>Wesen: ${v.traits.map(t).join(', ')}</p><p>Interessen: ${v.interests.map(t).join(', ')}</p><p>Begabt für: ${v.talents.map(t).join(', ')}</p><p>Arbeit: ${v.job ? t(v.job) : 'keine'}</p>
      <p>Wunsch: ${v.wish ? t(v.wish) + (v.wishFulfilled === null ? '' : ' (erfüllt)') : 'keiner'}</p>
      <p>Aussehen: ${a.height.toFixed(2).replace('.', ',')} m, Haare ${t(a.hair.style)} <span class="dot" style="background:${a.hair.color}"></span>, ${t(a.clothing.layer)}${a.clothing.work ? ', ' + t(a.clothing.work) : ''}, Zubehör: ${t(a.accessory)}</p>
      ${rel('Eltern', v.parents)}${rel('Partnerschaft', v.partner ? [v.partner] : [])}${rel('Kinder', v.children)}${rel('Geschwister', v.siblings)}${rel('Freunde', v.friends)}
      ${v.favoritePlaces.length ? '<p>Lieblingsort: ' + v.favoritePlaces.map(p => esc(R.place(...p.split(':')))).join(', ') + '</p>' : ''}
      <p>Erinnerungen:</p>${v.memories.map(m => `<p class="m">Tag ${m.day}: ${MEM[m.type]}</p>`).join('')}
      <div class="row"><button data-fav="1">${v.favorite ? '★ Liebling' : '☆ Als Liebling merken'}</button><button data-name="1">Umbenennen</button><button data-close="1">Schließen</button></div></div>`;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (b.id === 'new') return make();
    if (d.open) { open = d.open; draw(); return $('detail').scrollIntoView(); }
    if (d.close) open = null; if (d.fav) R.favorite(open, !R.person(open).favorite);
    if (d.name) { const s = window.prompt('Vor- und Nachname', R.fullName(open)); const parts = (s || '').trim().split(/\s+/); if (parts.length > 1) R.rename(open, parts[0], parts.slice(1).join(' ')); }
    if (d.place) { const [kind, id] = d.place.split(':'), s = window.prompt('Neuer Name', R.place(kind, id)); if (s) R.renamePlace(kind, id, s); }
    draw();
  });
  $('culture').innerHTML = N.list().map(c => `<option value="${c.id}">${esc(c.label)}</option>`).join('');
  $('season').innerHTML = ['spring', 'summer', 'autumn', 'winter'].map(s => `<option value="${s}">${t(s)}</option>`).join(''); $('season').addEventListener('change', draw);
  make(); window.EF_IDENTITY_PAGE = { registry: () => R };
})();
