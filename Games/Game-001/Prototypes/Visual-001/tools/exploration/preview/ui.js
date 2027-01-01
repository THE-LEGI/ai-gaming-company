(function () {
  const Ex = window.EFExploration, Id = window.EFIdentity, $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'), H = 3600;
  const DE = { meadow: 'Wiese', forest: 'Wald', hills: 'Hügel', mountain: 'Gebirge', marsh: 'Moor', dry: 'Trockenland', water: 'Gewässer', unknown: 'unbekannt', discovered: 'entdeckt', accessible: 'zugänglich', owned: 'eigen',
    rope: 'Seil', warm_clothes: 'warme Kleidung', boots: 'Stiefel', water_skins: 'Wasserschläuche', boat: 'Boot', outbound: 'auf dem Hinweg', waiting: 'wartet auf dich', searching: 'sieht sich um', returning: 'auf dem Heimweg', done: 'zurück',
    explored: 'Gebiet erschlossen', hungry: 'Proviant reichte nicht, sicher umgekehrt', unequipped: 'Ausrüstung fehlte, sicher umgekehrt', frightened: 'Etwas Unheimliches, sicher umgekehrt', recalled: 'zurückgerufen',
    strange_lights: 'seltsame Lichter', strange_noises: 'unheimliche Geräusche', old_bones: 'alte Knochen', dark_cave: 'eine dunkle Höhle', rockfall: 'Steinschlag', thick_fog: 'dichter Nebel', sand_storm: 'Sandsturm', dark_shape: 'ein dunkler Schatten im Wasser',
    herbs: 'Kräuter', old_path: 'ein alter Pfad', berries: 'Beeren', animal_tracks: 'Tierspuren', clay_bank: 'Lehm', viewpoint: 'ein Aussichtspunkt', spring: 'eine Quelle', reeds: 'Schilf', old_well: 'ein alter Brunnen', shells: 'Muscheln', driftwood: 'Treibholz',
    stone_circle: 'Steinkreis', ancient_oak: 'uralte Eiche', ruined_mill: 'verfallene Mühle', crystal_cave: 'Kristallhöhle', sunken_bell: 'versunkene Glocke', painted_rock: 'bemalter Fels', old_wreck: 'altes Wrack', bad_weather: 'schlechtes Wetter', foraging: 'ohne Proviant, sammelnd', detour: 'auf dem langen Umweg' };
  const t = k => DE[k] || k, note = n => n.startsWith('find:') ? 'Fund: ' + t(n.slice(5)) : n.startsWith('rare:') ? '★ Seltene Entdeckung: ' + t(n.slice(5)) : t(n);
  let people, game, now = 0, sel = null; const chosen = new Set(), items = new Set(); let food = 12;
  const name = id => people.fullName(id);
  function make() {
    people = Id.create('Morgental'); people.populate([{ key: 'one', size: 6, workers: 6, home: 'haus.1' }]); game = Ex.create('Morgental', window.EFExMap.demo('Morgental', 5), { people });
    // two examples so that there is something to read: one well prepared, one without food enough
    const who = people.ids(); let targets = game.targets(); game.start(targets[0], who.slice(0, 2), { food: 40, items: Ex.EQUIPMENT }, now); game.start(targets[1], who.slice(2, 4), { food: 1, items: [] }, now);
    wait(48); sel = game.targets()[0];
  }
  function wait(hours) { now += hours * H; game.advance(now); }
  function draw() {
    $('clock').textContent = 'Stunde ' + Math.round(now / H); $('mode').textContent = game.data.mode === 'cozy' ? 'Modus: Gemütlich' : 'Modus: Normal';
    $('map').innerHTML = Object.keys(game.data.areas).map(id => { const v = game.view(id); return `<button class="${v.state} ${id === sel ? 'sel' : ''}" data-area="${id}">${id === game.data.home ? 'Dorf' : v.terrain ? t(v.terrain) : '?'}</button>`; }).join('');
    const busy = new Set(game.away()), free = people.ids().filter(i => !busy.has(i) && people.view(i).age >= 18 && people.view(i).age < 65), v = sel && game.view(sel);
    let html = '<p class="m">Wähle ein Gebiet neben zugänglichem Land.</p>';
    if (v) {
      html = `<b>${v.terrain ? t(v.terrain) : 'Unbekannt'}</b> <span class="m">(${t(v.state)})</span>${v.finds.length ? '<p>Gefunden: ' + v.finds.map(t).join(', ') + '</p>' : ''}`;
      if (game.targets().includes(sel)) {
        const q = chosen.size ? game.plan(sel, [...chosen], { food, items: [...items] }, now) : null;
        html += `<div>${free.map(i => `<label><input type="checkbox" data-who="${i}" ${chosen.has(i) ? 'checked' : ''}>${esc(name(i))}</label>`).join('')}</div><label>Proviant <input type="number" id="food" min="0" max="999" value="${food}"></label>
          <div>${Ex.EQUIPMENT.map(i => `<label><input type="checkbox" data-item="${i}" ${items.has(i) ? 'checked' : ''}>${t(i)}</label>`).join('')}</div>
          <p class="m">${q && q.ok ? `Nötig: ${q.food} Proviant, Hinweg ${(q.travel / H).toFixed(1).replace('.', ',')} h.${q.missing.length ? ' Fehlt: ' + q.missing.map(t).join(', ') + '.' : ''}${q.forage ? ' Proviant reicht nicht: sie sammeln unterwegs, das dauert länger.' : ''}${q.detour ? ' Der lange Umweg ist bekannt.' : ''}` : 'Wähle bis zu vier Personen.'}</p>
          <button class="go" data-go="1" ${q && q.ok ? '' : 'disabled'}>Losschicken</button>`;
      } else if (v.state === 'accessible') html += '<p><button data-claim="1">In Besitz nehmen</button></p>';
    }
    $('prep').innerHTML = html;
    const es = game.expeditions().filter(e => e.phase !== 'done'), news = game.notices();
    $('news').innerHTML = news.map(n => `<div class="card row"><span>${n.type === 'decision' ? 'Eine Gruppe braucht eine Entscheidung' : n.type === 'rare' ? '★ Rückkehr mit seltener Entdeckung' : 'Eine Gruppe ist zurück'}</span><button data-seen="${n.n}">Gelesen</button></div>`).join('');
    $('away').innerHTML = es.length ? es.map(e => `<div class="card">${e.party.map(i => esc(name(i))).join(', ')} – ${t(e.phase)}${e.fright ? ': ' + t(e.fright) : ''}<div class="row">${game.options(e.id).map(o => `<button data-do="${e.id}:${o.id}">${o.id === 'fund' ? 'Zusatzgeld ' + o.money : o.id === 'return' ? 'Sicher umkehren' : 'Mutig weiter'}</button>`).join('')}${e.phase !== 'returning' && e.phase !== 'waiting' ? `<button data-recall="${e.id}">Zurückrufen</button>` : ''}</div></div>`).join('') : '<p class="m">Niemand ist unterwegs.</p>';
    $('reports').innerHTML = game.data.history.slice().reverse().map(h => `<div class="card"><b>${t(h.outcome)}</b> <span class="m">${t(game.view(h.area).terrain || 'unknown')} · Stunde ${Math.round(h.back / H)}</span><p class="m">${h.party.map(i => esc(name(i))).join(', ')}</p>${h.notes.map(n => `<p>${note(n)}</p>`).join('')}${h.funded ? '<p>Zusatzgeld bezahlt: ' + h.funded + '</p>' : ''}</div>`).join('');
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.area) sel = d.area; else if (d.wait) wait(+d.wait); else if (b.id === 'mode') game.setMode(game.data.mode === 'cozy' ? 'normal' : 'cozy');
    else if (d.go) { game.start(sel, [...chosen], { food, items: [...items] }, now); chosen.clear(); }
    else if (d.do) { const [id, c] = d.do.split(':'); game.decide(id, c, now); } else if (d.recall) game.recall(d.recall, now); else if (d.claim) game.claim(sel); else if (d.seen) game.acknowledge(+d.seen); else return;
    draw();
  });
  document.addEventListener('change', e => { const d = e.target.dataset; if (d.who) e.target.checked && chosen.size < 4 ? chosen.add(d.who) : chosen.delete(d.who); else if (d.item) e.target.checked ? items.add(d.item) : items.delete(d.item); else if (e.target.id === 'food') food = Math.max(0, Math.floor(+e.target.value || 0)); draw(); });
  make(); draw(); window.EF_EXPLORATION_PAGE = { game: () => game };
})();
