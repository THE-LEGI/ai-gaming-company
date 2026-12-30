// The furnace by machine count (ALPHA 08A): names of the stages, the chimney height and the parts. Data only; see world/progress.js.
// The picture (shell/furnace.js) takes every measure of a part from its box here, so the two cannot drift apart.
'use strict';
(function (root) {
  const P = root.EFProgress || (typeof require !== 'undefined' && require('../progress.js'));
  // [id, from, until, layer, box, on, further fields, de, en, purpose de, purpose en]
  const list = [
    // ---- 1 to 19: field stone
    ['shutters', 1, 20, 'near', [[10.5, 4.7, 1.4], [11.7, 4.75, 1.96]], 'furnace house', { cut: 'near' }, 'Fensterläden', 'window shutters', 'Halten nachts Kälte und Regen draußen.', 'Keep cold and rain out at night.'],
    ['gutter', 5, null, 'roof', [[7.76, 4.7, 0.1], [11.94, 4.94, 2.47]], 'furnace roof', { cut: 'roof' }, 'Regenrinne', 'rain gutter', 'Fängt das Regenwasser vom Dach auf, damit es nicht in den heißen Ofenmund läuft.', 'Catches the rain from the roof so that it does not run into the hot mouth.'],
    ['water_barrel', 5, 45, 'outside', [[10.16, 4.92, 0], [10.44, 5.2, 0.98]], null, { solid: true, shadow: true }, 'Wasserfass', 'water barrel', 'Sammelt Regenwasser zum Abkühlen der Zangen.', 'Collects rain water to cool the tongs.'],
    ['hatch_iron', 10, null, 'roof', [[8.1, 3.35, 3], [8.6, 3.85, 3.64]], 'furnace roof', { cut: 'roof' }, 'Eiserne Einfüllluke', 'iron charging hatch', 'Hält Funken und Schläge der Erzbrocken aus.', 'Withstands sparks and the blows of the ore.'],
    ['tool_rack', 10, 60, 'near', [[9.86, 4.7, 0.3], [10.15, 4.8, 1.25]], 'furnace house', { cut: 'near' }, 'Werkzeughalter', 'tool rack', 'Hält Stangen und Zangen für den Abstich griffbereit.', 'Keeps bars and tongs for tapping at hand.'],
    ['stone_buttress', 15, 20, 'near', [[7.84, 4.7, 0], [8.2, 5.02, 1.75]], null, { cut: 'near', solid: true }, 'Stützpfeiler', 'buttress', 'Stützt die Hausecke neben dem heißen Ofenmund.', 'Supports the corner of the house beside the hot mouth.'],
    // ---- 20 to 39: brick
    ['corner_buttress', 20, 40, 'near', [[7.84, 4.7, 0], [8.2, 5.02, 1.95]], null, { cut: 'near', solid: true }, 'Eckpfeiler', 'corner buttress', 'Stützt die Hausecke unter der Einfüllluke; ersetzt den Pfeiler aus Feldstein.', 'Supports the corner below the charging hatch; replaces the field stone pier.'],
    ['buttresses', 20, 40, 'near', [[10.94, 4.7, 0], [11.86, 5, 1.95]], null, { cut: 'near', solid: true }, 'Gemauerte Strebepfeiler', 'brick buttresses', 'Fangen den Druck der höheren Ofenmauern auf.', 'Take up the thrust of the higher furnace walls.'],
    ['wall_ties', 20, 40, 'near', [[7.9, 1.3, 2.08], [11.84, 4.75, 2.86]], 'furnace house', { cut: 'near' }, 'Maueranker', 'wall ties', 'Eisenstangen halten gegenüberliegende Mauern zusammen.', 'Iron rods hold opposite walls together.'],
    ['spark_arrester', 25, 40, 'top', [[9.57, 2.47, 4.9], [10.33, 3.23, 5.24]], 'chimney', {}, 'Funkenfänger', 'spark arrester', 'Hält glühende Funken im Kamin zurück.', 'Keeps glowing sparks inside the chimney.'],
    ['gauge_board', 30, 60, 'near', [[9.82, 4.7, 1.3], [10.12, 4.77, 1.88]], 'furnace house', { cut: 'near' }, 'Ofenthermometer', 'furnace thermometer', 'Zeigt, wie heiß der Ofen ist.', 'Shows how hot the furnace is.'],
    ['air_fan_2', 35, null, 'near', [[11.8, 1.42, 1.45], [12.1, 4.7, 2.1]], 'furnace house', { cut: 'near' }, 'Zweites Gebläse', 'second air fan', 'Bläst mehr Luft ins Feuer, damit das Erz schneller schmilzt.', 'Blows more air into the fire so that the ore melts faster.'],
    // ---- 40 to 59: steel frame
    ['ridge_vent', 40, 80, 'top', [[8.05, 2.7, 3.3], [11.45, 3.3, 3.88]], 'furnace roof', { cut: 'roof' }, 'Dachlüfter', 'ridge vent', 'Lässt die heiße Luft oben aus der Halle.', 'Lets the hot air out at the top of the hall.'],
    ['gas_line', 40, null, 'near', [[9.7, 4.7, 0.84], [11.86, 4.86, 2.3]], 'furnace house', { cut: 'near' }, 'Gasleitung', 'gas line', 'Versorgt die Brenner am Ofenmund mit Gas.', 'Supplies the burners at the mouth with gas.'],
    ['chimney_ladder', 40, 80, 'top', [[9.76, 3.18, 3.35], [10.14, 3.48, 5.3]], 'chimney', {}, 'Kaminleiter mit Korb', 'chimney ladder with cage', 'Sicherer Aufstieg zum Prüfen des Kamins.', 'Safe way up to inspect the chimney.'],
    ['cooling_pipe', 45, 60, 'near', [[7.95, 4.7, 0], [9.8, 4.9, 2.3]], null, { cut: 'near' }, 'Kühlwasserleitung', 'cooling water pipe', 'Kühlt den Rahmen des Ofenmundes; ersetzt das Wasserfass.', 'Cools the frame of the mouth; replaces the water barrel.'],
    ['roof_walkway', 50, null, 'top', [[8.98, 3.6, 2.95], [11.72, 3.88, 3.52]], 'furnace roof', { cut: 'roof' }, 'Laufsteg auf dem Dach', 'roof walkway', 'Fester Weg zu Einfüllluke und Kamin.', 'Firm way to the charging hatch and the chimney.'],
    ['roof_ladder', 50, 60, 'top', [[10.96, 3.84, 0], [11.18, 5, 3.1]], null, { cut: 'roof', solid: true }, 'Dachleiter', 'roof ladder', 'Führt vom Hof auf das Dach zum Laufsteg.', 'Leads from the yard up to the roof walkway.'],
    ['pit_light', 55, null, 'outside', [[9.96, 4.7, 2.12], [10.08, 5.18, 2.36]], 'furnace house', { cut: 'near', light: [10.02, 5.12, 2.16] }, 'Arbeitslampe', 'work light', 'Beleuchtet Ofenmund und Gießrinne bei Nacht.', 'Lights the mouth and the casting runner at night.'],
    // ---- 60 to 79: heat shields and exhaust plant
    ['heat_shield_left', 60, null, 'outside', [[7.92, 4.88, 0], [8.28, 4.98, 2.12]], null, { cut: 'near', solid: true }, 'Hitzeschild links', 'heat shield, left', 'Wassergekühltes Blech schützt Mauer und Arbeiter vor der Hitze; ersetzt die Kühlwasserleitung.', 'Water cooled plate protects wall and workers from the heat; replaces the cooling water pipe.'],
    ['heat_shield_right', 60, null, 'outside', [[9.72, 4.88, 0], [10.18, 4.98, 2.12]], null, { cut: 'near', solid: true }, 'Hitzeschild rechts', 'heat shield, right', 'Wassergekühltes Blech schützt Wand und Leitungen vor der Hitze.', 'Water cooled plate protects wall and pipes from the heat.'],
    ['hood', 60, null, 'outside', [[8.2, 4.72, 2.14], [9.8, 5.04, 2.72]], 'furnace house', { cut: 'near' }, 'Abzugshaube', 'exhaust hood', 'Fängt Rauch und Hitze über dem Ofenmund ein.', 'Catches smoke and heat above the mouth.'],
    ['temp_display', 60, null, 'outside', [[8.62, 5.04, 2.18], [9.38, 5.07, 2.31]], 'furnace.hood', { cut: 'near' }, 'Temperaturanzeige', 'temperature display', 'Zeigt die Ofentemperatur weithin sichtbar; ersetzt das Thermometer.', 'Shows the furnace temperature from afar; replaces the thermometer.'],
    ['exhaust_duct', 60, null, 'outside', [[8.86, 2.5, 2.44], [12.52, 5.02, 3.14]], 'furnace.hood', { cut: 'roof' }, 'Abgasrohr', 'exhaust duct', 'Leitet den Rauch von der Haube zum Filter.', 'Leads the smoke from the hood to the filter.'],
    ['filter', 60, null, 'outside', [[12.13, 1.86, 0], [12.64, 2.92, 3.4]], null, { solid: true, shadow: true }, 'Abgasfilter mit Ventilator', 'exhaust filter with fan', 'Saugt den Rauch an und hält den Staub zurück.', 'Draws in the smoke and holds back the dust.'],
    ['gallery', 60, 80, 'outside', [[10.28, 4.84, 0], [11.84, 5.6, 2.86]], null, { cut: 'near', solid: true }, 'Wartungsbühne mit Treppe', 'service platform with stair', 'Zugang zu Haube, Abgasrohr und Dach.', 'Access to the hood, the exhaust duct and the roof.'],
    ['duct_bridge', 60, 80, 'outside', [[10.44, 3.84, 2.36], [10.74, 4.92, 3.66]], 'furnace.gallery', { cut: 'roof' }, 'Überstieg', 'step-over', 'Führt von der Bühne über das Abgasrohr zum Laufsteg; ersetzt die Dachleiter.', 'Leads from the platform over the exhaust duct to the walkway; replaces the roof ladder.'],
    ['filter_2', 65, null, 'outside', [[12.13, 2.96, 0], [12.64, 3.66, 2.86]], null, { solid: true, shadow: true }, 'Zweite Filterkammer', 'second filter chamber', 'Reinigt mehr Rauch; eine Kammer arbeitet, während die andere entleert wird.', 'Cleans more smoke; one chamber works while the other is emptied.'],
    ['heat_curtain', 70, null, 'outside', [[8.28, 4.9, 0.62], [9.72, 4.99, 2.16]], 'furnace.hood', { cut: 'near' }, 'Hitzevorhang', 'heat curtain', 'Bleibt offen, solange der Ofen läuft; in Pausen hält er die Hitze zurück.', 'Stays open while the furnace runs; during breaks it holds back the heat.'],
    ['sensor_mast', 75, null, 'top', [[11.48, 2.86, 3.45], [11.8, 3.14, 4.75]], 'furnace roof', { cut: 'roof' }, 'Messmast', 'sensor mast', 'Misst Wind und Abgas über dem Dach.', 'Measures wind and exhaust gas above the roof.'],
    // ---- from 80: modern smelting plant
    ['roof_monitor', 80, null, 'top', [[7.98, 2.52, 3.2], [11.32, 3.48, 4.06]], 'furnace roof', { cut: 'roof' }, 'Lichtband mit Entlüftung', 'roof monitor with glass band', 'Bringt Tageslicht in die Halle und lässt Hitze entweichen; ersetzt den Dachlüfter.', 'Brings daylight into the hall and lets heat escape; replaces the ridge vent.'],
    ['roof_hatch', 80, null, 'top', [[8.62, 3.54, 2.9], [8.96, 3.92, 3.6]], 'furnace roof', { cut: 'roof' }, 'Dachausstieg', 'roof hatch', 'Führt aus der Halle zum Laufsteg; ersetzt den Überstieg.', 'Leads from the hall to the roof walkway; replaces the step-over.'],
    ['stack_platforms', 80, null, 'top', [[9.38, 2.28, 4.02], [10.52, 3.42, 5.52]], 'chimney', {}, 'Kaminbühnen', 'chimney platforms', 'Feste Plätze für Messungen am Kamin; ersetzen die Kaminleiter.', 'Firm places for measuring at the chimney; replace the ladder.'],
    ['warning_light', 80, null, 'top', [[9.6, 2.5, 5.6], [10.3, 3.2, 5.76]], 'chimney', {}, 'Warnleuchten', 'warning lights', 'Machen den hohen Kamin bei Nacht für Flugzeuge sichtbar.', 'Make the high chimney visible to aircraft at night.'],
    ['big_door', 80, null, 'near', [[10.42, 4.7, 0.05], [11.72, 4.8, 2.06]], 'furnace plinth', { cut: 'near' }, 'Großes Industrietor', 'large industrial door', 'Lässt Stapler mit neuen Ofensteinen in die Halle; ersetzt Bühne und Treppe.', 'Lets fork lifts with new furnace bricks into the hall; replaces platform and stair.'],
    ['status_lights', 80, null, 'outside', [[8.27, 4.86, 2.3], [8.41, 5, 2.84]], 'furnace.hood', { cut: 'near' }, 'Statusleuchte', 'status light', 'Zeigt: grün bereit, gelb schmilzt, rot Abstich läuft.', 'Shows: green ready, yellow melting, red tapping.'],
    ['cable_tray', 90, null, 'near', [[10.27, 4.7, 0.7], [11.8, 4.9, 2.19]], 'furnace house', { cut: 'near' }, 'Kabeltrasse mit Schaltkasten', 'cable tray with switch box', 'Bringt Strom zum Tor und sammelt die Messwerte des Ofens.', 'Carries power to the door and collects the readings of the furnace.'],
    ['control_room', 100, null, 'outside', [[10.34, 4.72, 0], [11.84, 5.5, 3.36]], null, { cut: 'near', solid: true, light: [11.1, 5.2, 3], inside: true }, 'Leitstand', 'control room', 'Von hier wird der Ofen mit Blick auf die Gießrinne gesteuert.', 'The furnace is controlled from here with a view of the casting line.']
  ];
  P.define('furnace', {
    stages: [
      { de: 'Feldsteinofen', en: 'field stone furnace', what: { de: 'Mauern aus Feldstein, Schindeldach, kurzer Kamin', en: 'field stone walls, shingle roof, short chimney' } },
      { de: 'Ziegelofen', en: 'brick furnace', what: { de: 'Verstärkte Ziegelmauern mit Ankern, höherer Kamin', en: 'reinforced brick walls with ties, higher chimney' } },
      { de: 'Ofenhalle mit Stahlrahmen', en: 'steel framed furnace hall', what: { de: 'Stahlrahmen, Blechdach mit Lüfter, Gasleitung', en: 'steel frame, sheet roof with vent, gas line' } },
      { de: 'Hitzeschutz und Abgasanlage', en: 'heat shields and exhaust plant', what: { de: 'Hitzeschilde am Ofenmund, Abgasrohr mit Filter, Wartungsbühne', en: 'heat shields at the mouth, exhaust duct with filter, service platform' } },
      { de: 'Modernes Schmelzwerk', en: 'modern smelting plant', what: { de: 'Metallfassade, isolierter Kamin mit Bühnen, Industrietor', en: 'metal facade, insulated chimney with platforms, industrial door' } }
    ],
    shape: [{ stack: 4.5 }, { stack: 4.9 }, { stack: 5.3 }, { stack: 5.45 }, { stack: 5.6 }],
    parts: list.map(([id, from, until, layer, box, on, more, de, en, ude, uen]) => Object.assign({ id: 'furnace.' + id, de, en, use: { de: ude, en: uen }, from }, until ? { until } : {}, { box, layer }, on ? { on } : {}, more))
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
