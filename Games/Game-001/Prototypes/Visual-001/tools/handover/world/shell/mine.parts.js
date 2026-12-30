// The mine by machine count (ALPHA 08A): names of the stages and the parts that come between them. Data only; see world/progress.js.
// Places are chosen beside the walking routes of world/site.js (to the shaft at 3.8 / 5.95, on to the winding engine at 2.35 / 5.1, along
// the belt at 6.1 / 5.3; only the cover plates of the air duct lie across one, 3 cm high) and clear of the view into the cage.
// The buildings of the stages themselves: tools/blender/mine_looks.py.
'use strict';
(function (root) {
  const P = root.EFProgress || (typeof require !== 'undefined' && require('../progress.js'));
  const part = (id, from, until, de, en, useDe, useEn, box, layer, more) => Object.assign({ id: 'mine.' + id, de, en, use: { de: useDe, en: useEn }, from, box, layer }, until ? { until } : {}, more);
  P.define('mine', {
    stages: [
      { de: 'Holzgerüst', en: 'timber headframe', what: { de: 'Fördergerüst und Maschinenhaus aus Holz auf Feldsteinen', en: 'headframe and engine house of timber on field stones' } },
      { de: 'Verstärktes Gerüst', en: 'braced headframe', what: { de: 'Holz mit Stahlbändern und Streben, gemauerte Fundamente', en: 'timber with steel straps and braces, masonry foundations' } },
      { de: 'Stahlgerüst', en: 'steel headframe', what: { de: 'Genietetes Stahlgerüst auf Beton, Bühnen mit Geländer, Stahltreppe', en: 'riveted steel headframe on concrete, platforms with railings, steel stairs' } },
      { de: 'Geschützte Anlage', en: 'guarded plant', what: { de: 'Schutzhauben über den Antrieben, verkleidete Leitungen, hellere Leuchten', en: 'guards over the drives, cased lines, brighter lamps' } },
      { de: 'Moderne Schachtanlage', en: 'modern shaft plant', what: { de: 'Kastenträger, Blechfassade, Leitstand und LED-Licht', en: 'box girders, sheet facade, control room and LED light' } }
    ],
    parts: [
      part('drain', 5, 0, 'Abflussrinne', 'drain channel', 'Führt Regen- und Grubenwasser von der Schachtplatte ab.', 'Carries rain and pit water off the shaft slab.', [[1.2, 5.74, 0], [5.4, 5.86, 0.02]], 'ground'),
      part('fire_buckets', 10, 45, 'Löscheimer', 'fire buckets', 'Sand und Wasser stehen bereit, um ein Feuer schnell zu löschen.', 'Sand and water stand ready to put out a fire quickly.', [[1.28, 5.5, 0], [1.76, 5.66, 0.8]], 'near', { solid: true, shadow: true }),
      part('sign', 15, 0, 'Warnschild', 'warning sign', 'Warnt vor dem offenen Schacht.', 'Warns of the open shaft.', [[3.95, 5.54, 0.53], [4.23, 5.575, 0.81]], 'near', { on: 'headframe' }),
      part('bell', 15, 0, 'Signalglocke', 'signal bell', 'Meldet dem Maschinisten, wann der Korb fahren darf.', 'Tells the engine man when the cage may move.', [[2.2, 5.27, 2.5], [2.4, 5.56, 2.86]], 'near', { on: 'headframe' }),
      part('lube', 25, 0, 'Schmierstelle', 'lubrication point', 'Fettfass mit Handpumpe für Trommel- und Seilscheibenlager.', 'Grease barrel with hand pump for drum and sheave bearings.', [[1.7, 5.9, 0], [2.1, 6.2, 0.66]], 'near', { solid: true, shadow: true }),
      part('fan', 30, 75, 'Grubenlüfter', 'pit fan', 'Drückt frische Luft in den Schacht.', 'Pushes fresh air into the shaft.', [[2.95, 6.7, 0], [3.65, 7.45, 0.78]], 'near', { solid: true, shadow: true }),
      part('fan_duct', 30, 0, 'Luftkanal', 'air duct', 'Führt die Luft vom Lüfter unter dem Weg zum Schacht.', 'Leads the air from the fan under the way to the shaft.', [[3.06, 5.2, 0], [3.54, 6.7, 0.03]], 'ground'),
      part('belt_guard', 35, 0, 'Schutzgitter am Förderband', 'belt guard', 'Hält Hände von den unteren Bandrollen fern.', 'Keeps hands off the lower belt rollers.', [[5.3, 4.6, 0.3], [6.95, 4.65, 1.06]], 'near', { on: 'conveyor' }),
      part('fire_point', 45, 0, 'Feuerlöscher', 'fire extinguisher', 'Ersetzt die Löscheimer: löscht auch Fett- und Kabelbrände.', 'Replaces the buckets: also puts out grease and cable fires.', [[1.3, 5.5, 0], [1.68, 5.64, 0.98]], 'near', { solid: true, shadow: true }),
      part('lightning', 50, 0, 'Blitzableiter', 'lightning rod', 'Leitet Blitze außen am Gerüst in den Boden.', 'Leads lightning down the outside of the frame into the ground.', [[2.3, 5.2, 0.22], [4.12, 5.66, 5.25]], 'top', { on: 'headframe' }),
      part('spray', 55, 80, 'Sprühdüsen am Bunker', 'spray bar at the hopper', 'Feiner Wassernebel bindet den Staub beim Kippen.', 'A fine mist binds the dust while tipping.', [[3.96, 3.74, 1.46], [5.2, 4.97, 1.72]], 'near', { on: 'mine hopper' }),
      part('belt_walk', 65, 0, 'Laufroste am Förderband', 'walkway at the belt', 'Sicherer, trockener Weg zur Wartung des Bandes.', 'Safe, dry way for the upkeep of the belt.', [[5.45, 4.8, 0], [7.25, 5.1, 0.05]], 'ground'),
      part('level', 70, 0, 'Füllstandsanzeige', 'level indicator', 'Zeigt, wie viel Erz im Bunker liegt.', 'Shows how much ore lies in the hopper.', [[5.2, 4.84, 0.5], [5.34, 4.98, 1.36]], 'near', { on: 'mine hopper' }),
      part('fan_silent', 75, 0, 'Lüfter mit Schalldämpfer', 'silenced pit fan', 'Mehr Luft für den Schacht und weniger Lärm auf dem Hof.', 'More air for the shaft and less noise in the yard.', [[2.85, 6.65, 0], [3.75, 7.7, 0.94]], 'near', { solid: true, shadow: true }),
      part('belt_scale', 90, 0, 'Bandwaage', 'belt scale', 'Misst, wie viel Erz über das Band läuft.', 'Measures how much ore runs over the belt.', [[5.72, 4.66, 0], [6.02, 4.79, 0.72]], 'near', { solid: true, shadow: true }),
      part('camera', 100, 0, 'Kamera am Kipper', 'camera at the tippler', 'Der Leitstand sieht, ob der Wagen leer ist.', 'The control room sees whether the tub is empty.', [[4.8, 3.86, 2.42], [5.06, 4.02, 2.84]], 'top', { on: 'mine hopper' })
    ]
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
