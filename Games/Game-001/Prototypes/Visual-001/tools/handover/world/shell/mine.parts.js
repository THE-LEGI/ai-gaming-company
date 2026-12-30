// The mine by machine count (ALPHA 08A): names of the stages and the parts that come between them. Data only; see world/progress.js.
'use strict';
(function (root) {
  const P = root.EFProgress || (typeof require !== 'undefined' && require('../progress.js'));
  P.define('mine', {
    stages: [
      { de: 'Holzgerüst', en: 'timber headframe', what: { de: 'Fördergerüst und Maschinenhaus aus Holz auf Feldsteinen', en: 'headframe and engine house of timber on field stones' } },
      { de: 'Verstärktes Gerüst', en: 'braced headframe', what: { de: 'Holz mit Stahlbändern und Streben, gemauerte Fundamente', en: 'timber with steel straps and braces, masonry foundations' } },
      { de: 'Stahlgerüst', en: 'steel headframe', what: { de: 'Genietetes Stahlgerüst, Bühnen mit Geländer, Ziegelhaus', en: 'riveted steel headframe, platforms with railings, brick house' } },
      { de: 'Geschützte Anlage', en: 'guarded plant', what: { de: 'Schutzhauben über den Antrieben, verkleidete Leitungen, hellere Leuchten', en: 'guards over the drives, cased lines, brighter lamps' } },
      { de: 'Moderne Schachtanlage', en: 'modern shaft plant', what: { de: 'Kastenträger, Blechfassade, Leitstand und LED-Licht', en: 'box girders, sheet facade, control room and LED light' } }
    ],
    parts: []
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
