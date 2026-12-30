// The furnace by machine count (ALPHA 08A): names of the stages, the chimney height and the parts. Data only; see world/progress.js.
'use strict';
(function (root) {
  const P = root.EFProgress || (typeof require !== 'undefined' && require('../progress.js'));
  P.define('furnace', {
    stages: [
      { de: 'Feldsteinofen', en: 'field stone furnace', what: { de: 'Mauern aus Feldstein, Schindeldach, kurzer Kamin', en: 'field stone walls, shingle roof, short chimney' } },
      { de: 'Ziegelofen', en: 'brick furnace', what: { de: 'Verstärkte Ziegelmauern mit Ankern, höherer Kamin', en: 'reinforced brick walls with ties, higher chimney' } },
      { de: 'Ofenhalle mit Stahlrahmen', en: 'steel framed furnace hall', what: { de: 'Stahlrahmen, Blechdach mit Lüfter, Gasleitung', en: 'steel frame, sheet roof with vent, gas line' } },
      { de: 'Hitzeschutz und Abgasanlage', en: 'heat shields and exhaust plant', what: { de: 'Hitzeschilde am Ofenmund, Abgasrohr mit Filter, Wartungsbühne', en: 'heat shields at the mouth, exhaust duct with filter, service platform' } },
      { de: 'Modernes Schmelzwerk', en: 'modern smelting plant', what: { de: 'Metallfassade, isolierter Kamin mit Bühnen, Industrietore', en: 'metal facade, insulated chimney with platforms, industrial doors' } }
    ],
    shape: [{ stack: 4.5 }, { stack: 4.9 }, { stack: 5.3 }, { stack: 5.45 }, { stack: 5.6 }],
    parts: []
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
