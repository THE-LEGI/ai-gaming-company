// The warehouse by machine count (ALPHA 08A): names of the stages and the parts. Data only; see world/progress.js.
'use strict';
(function (root) {
  const P = root.EFProgress || (typeof require !== 'undefined' && require('../progress.js'));
  P.define('depot', {
    stages: [
      { de: 'Holzschuppen', en: 'timber shed', what: { de: 'Bretterwände auf Steinsockel, Schindeldach', en: 'board walls on a stone base, shingle roof' } },
      { de: 'Ziegellager', en: 'brick warehouse', what: { de: 'Gemauerte Wände, verstärkte Fundamente, festes Tor', en: 'masonry walls, reinforced foundations, solid door' } },
      { de: 'Stahlhalle', en: 'steel hall', what: { de: 'Stahlträger, Blechdach, Verladekante', en: 'steel beams, sheet roof, loading edge' } },
      { de: 'Lichtdachhalle', en: 'skylight hall', what: { de: 'Paneelwände, Lichtbänder im Dach, Sicherheitsmarkierung, Flutlicht', en: 'panel walls, roof lights, safety markings, floodlights' } },
      { de: 'Modernes Stahllager', en: 'modern steel store', what: { de: 'Metallfassade, Sektionaltor, Leitstand am Kran, helle Beleuchtung', en: 'metal facade, sectional door, crane control stand, bright lighting' } }
    ],
    parts: []
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
