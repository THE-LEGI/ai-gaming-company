// Naming cultures. A culture is chosen for a world or a household, never derived from the biome. Names that were given are stored
// with their owner, so a culture's lists may grow without renaming anybody.
(function (root) {
  const R = typeof module !== 'undefined' && module.exports ? require('./rng.js') : root.EFIdRng;
  const KINDS = ['settlement', 'river', 'lake', 'forest', 'mountain', 'valley', 'region', 'ruin', 'discovery'];
  const words = s => s.split(' ');
  const cultures = {};
  // places: kind -> patterns; {r} is a root word of the culture. Every pattern is grammatical with every root.
  function add(def) {
    const bad = !def || !/^[a-z][a-z_]{1,20}$/.test(def.id || '') || cultures[def.id] || !def.label || !def.first || !['f', 'm', 'x'].every(g => def.first[g] && def.first[g].length) ||
      !(def.family && def.family.length) || !(def.roots && def.roots.length) || !def.places || !KINDS.every(k => def.places[k] && def.places[k].length);
    if (bad) throw new Error('identity: incomplete or duplicate naming culture');
    cultures[def.id] = def; return def.id;
  }
  const places = {
    settlement: ['{r}dorf', '{r}hausen', '{r}bach', '{r}feld', '{r}heim', '{r}rode', '{r}stedt'],
    river: ['{r}bach', '{r}ach', '{r}fluss'], lake: ['{r}see', '{r}weiher', '{r}teich'], forest: ['{r}wald', '{r}forst', '{r}holz'],
    mountain: ['{r}berg', '{r}kopf', '{r}stein', '{r}horn'], valley: ['{r}tal', '{r}grund'], region: ['{r}land', '{r}gau', '{r}mark'],
    ruin: ['Ruine {r}burg', 'Alte {r}mühle', 'Turm von {r}eck'], discovery: ['{r}quelle', '{r}höhle', '{r}eiche', '{r}fels'],
  };
  add({ id: 'de', label: 'Deutsch (Mitteleuropa)', places,
    first: { f: words('Anna Clara Emma Greta Hanna Ida Johanna Lena Lotte Marie Martha Frieda Paula Sophie Elsa Katharina Lina Mathilda Nele Ronja Theresa Jule Amelie Helene'),
      m: words('Anton Ben Carl Emil Felix Georg Hannes Jakob Johann Jonas Karl Leon Lukas Moritz Oskar Paul Theo Till Valentin Friedrich Henri Matthis Julius Konrad'),
      x: words('Alex Charlie Kim Luca Mika Noa Robin Sam Toni Jona Kai Sascha') },
    family: words('Albers Bauer Becker Berger Brandt Busch Ebert Fischer Förster Fuchs Gärtner Hartmann Hoffmann Huber Kaiser Keller Koch Köhler Krause Lange Lehmann Maurer Meyer Müller Neumann Richter Sander Schäfer Schmidt Schneider Schreiner Schubert Seiler Sommer Stein Vogel Wagner Weber Winter Wolff Ziegler Zimmermann'),
    roots: words('Ahorn Birken Buchen Eichen Erlen Eschen Tannen Linden Weiden Hasel Rosen Stein Sand Kiesel Fuchs Hirsch Raben Falken Adler Wolfs Bären Reh Sonnen Mond Nebel Morgen Sommer Herbst Silber Kupfer Schwarz Weiß Rot Grün Klar Kalt Lang Hohen Ober Unter Mühl Korn Heide Moor') });
  add({ id: 'de_alpine', label: 'Deutsch (Alpenraum)',
    places: Object.assign({}, places, { settlement: ['{r}dorf', '{r}egg', '{r}au', '{r}berg', '{r}hofen', '{r}wang'], mountain: ['{r}spitze', '{r}horn', '{r}kogel', '{r}joch'], lake: ['{r}see', '{r}lacke'] }),
    first: { f: words('Vroni Resi Leni Moni Kathi Franziska Magdalena Rosina Annelie Burgi Traudl Zita Agnes Walburga Heidi Christl'),
      m: words('Sepp Xaver Vinzenz Korbinian Florian Alois Luis Hias Ferdl Gregor Ignaz Quirin Severin Wastl Loisl Andreas'),
      x: words('Alex Kim Luca Mika Noa Toni Sam Kai') },
    family: words('Gruber Huber Pichler Steiner Moser Hofer Leitner Egger Brunner Auer Wimmer Eder Lechner Wieser Haas Reiter Aigner Riedl Holzer Kofler Oberhofer Zangerl'),
    roots: words('Alm Zirben Lärchen Arven Enzian Gams Murmel Adler Firn Gletscher Schnee Stein Fels Sonn Schatten Ober Nieder Hinter Vorder Ross Kuh Geiß Wetter Föhn Tannen Birken') });

  const get = id => cultures[id] || null, list = () => Object.values(cultures).map(c => ({ id: c.id, label: c.label }));
  const need = id => { const c = cultures[id]; if (!c) throw new Error('identity: unknown naming culture ' + id); return c; };
  const first = (culture, gender, rnd) => rnd.pick(need(culture).first[gender]);
  const family = (culture, rnd) => rnd.pick(need(culture).family);
  // the same world, kind, place and try give the same name
  function place(culture, kind, seed, id, attempt) {
    const c = need(culture); if (!KINDS.includes(kind)) throw new Error('identity: unknown place kind ' + kind);
    const rnd = R.stream(seed, 'place', culture, kind, id, attempt || 0), pattern = rnd.pick(c.places[kind]), word = rnd.pick(c.roots);
    return pattern.replace('{r}', word);
  }
  const api = { KINDS, add, get, list, first, family, place };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFIdNames = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
