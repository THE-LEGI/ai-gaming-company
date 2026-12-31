// What is derived from the world seed and a resident's id: personality, interests, talents and appearance. Nothing here is stored.
// The tables belong to generation 1. A resident keeps the look and character of its generation: changing a table's content or order
// needs a new generation, never an edit here (tests/check.cjs holds a sample that notices it).
(function (root) {
  const R = typeof module !== 'undefined' && module.exports ? require('./rng.js') : root.EFIdRng;
  const GEN = 1, YEAR = 360;                                          // days of a settlement year: 12 months of 30
  const TRAITS = ['curious', 'cautious', 'adventurous', 'creative', 'sociable', 'helpful', 'nature_loving', 'ambitious', 'home_loving', 'dreamy', 'patient', 'independent'];
  const CLASH = [['cautious', 'adventurous'], ['adventurous', 'home_loving'], ['ambitious', 'dreamy'], ['sociable', 'independent']];
  const INTERESTS = { reading: ['curious', 'dreamy'], gardening: ['nature_loving', 'patient'], cooking: ['home_loving', 'helpful'], music: ['creative', 'sociable'], woodwork: ['creative', 'patient'],
    hiking: ['adventurous', 'nature_loving'], stargazing: ['dreamy', 'curious'], fishing: ['patient', 'independent'], games: ['sociable'], animals: ['nature_loving', 'helpful'], maps: ['curious', 'adventurous'], mending: ['cautious', 'ambitious'] };
  const JOBS = { farmer: ['patient', 'nature_loving'], forester: ['nature_loving', 'independent'], sawyer: ['patient', 'ambitious'], stonemason: ['creative', 'patient'], builder: ['helpful', 'ambitious'],
    miner: ['cautious', 'independent'], smelter: ['ambitious', 'cautious'], fisher: ['patient', 'dreamy'], carrier: ['sociable', 'helpful'], scout: ['curious', 'adventurous'] };
  const WISHES = { garden: ['nature_loving', 'home_loving'], bigger_home: ['home_loving', 'ambitious'], see_far: ['adventurous', 'curious'], bench_by_water: ['dreamy', 'patient'], workshop: ['creative', 'independent'], village_feast: ['sociable', 'helpful'] };
  const SKIN = ['#f1d3bc', '#e0b696', '#cea486', '#b48763', '#966c50', '#6e4b36'];
  const HAIR = ['#2b1f18', '#5c3e28', '#8a5a32', '#b08448', '#d8b878', '#9a4a2a'], GREY = ['#8d8a84', '#c9c6bf'];
  const STYLES = ['short', 'cropped', 'medium', 'long', 'braid', 'bun', 'curls'];
  const CLOTH = { spring: ['#6f8f5a', '#b5794a', '#5d7d92'], summer: ['#c9a24e', '#a3b58a', '#c2705c'], autumn: ['#8c5a3c', '#7a6b42', '#6b4a5e'], winter: ['#4a5a6e', '#5a4636', '#70413a'] };
  const WORK = { farmer: 'apron', forester: 'felling_jacket', sawyer: 'leather_apron', stonemason: 'dust_apron', builder: 'tool_belt', miner: 'helmet', smelter: 'heat_apron', fisher: 'oilskin', carrier: 'shoulder_strap', scout: 'satchel' };
  const EXTRAS = ['none', 'scarf', 'hat', 'cap', 'glasses', 'kerchief', 'satchel', 'ribbon'];
  const METRE_ADULT = [1.60, 1.90], BASE = 1.76;                      // the approved physical scale (early-industry/src/scale-spec.js)

  const fits = (set, t) => !CLASH.some(([a, b]) => (a === t && set.includes(b)) || (b === t && set.includes(a)));
  const like = traits => tags => 1 + 3 * tags.filter(t => traits.includes(t)).length;
  function several(rnd, keys, n, weight) { const left = keys.slice(), out = []; while (out.length < n && left.length) { const k = rnd.weighted(left, weight); left.splice(left.indexOf(k), 1); out.push(k); } return out; }

  function character(seed, id) {
    const rt = R.stream(seed, id, 'traits'), n = rt.int(2, 4), traits = [];
    while (traits.length < n) { const t = rt.pick(TRAITS); if (!traits.includes(t) && fits(traits, t)) traits.push(t); }
    const w = like(traits), ri = R.stream(seed, id, 'interests'), interests = several(ri, Object.keys(INTERESTS), ri.int(2, 3), k => w(INTERESTS[k]));
    const talents = several(R.stream(seed, id, 'talents'), Object.keys(JOBS), 2, k => w(JOBS[k]));
    const rp = R.stream(seed, id, 'prefers'), likes = rp.weighted(Object.keys(JOBS), k => w(JOBS[k])), dislikes = rp.pick(Object.keys(JOBS).filter(k => k !== likes && !talents.includes(k)));
    const rw = R.stream(seed, id, 'wish'), wish = rw() < 0.6 ? rw.weighted(Object.keys(WISHES), k => w(WISHES[k])) : null;
    return { traits, interests, talents, likes, dislikes, wish };
  }
  const ageGroup = a => a < 13 ? 'child' : a < 18 ? 'youth' : a < 65 ? 'adult' : 'elder';
  // share of the adult height at an age: design values, provisional
  const grown = a => a >= 18 ? 1 : [0.30, 0.43, 0.50, 0.55, 0.59, 0.62, 0.66, 0.70, 0.73, 0.76, 0.79, 0.82, 0.85, 0.89, 0.93, 0.96, 0.98, 0.99][Math.max(0, a)];
  function appearance(seed, p, o) {
    const age = o.age, season = CLOTH[o.season] ? o.season : 'spring', r = R.stream(seed, p.id, 'body'), adult = METRE_ADULT[0] + (METRE_ADULT[1] - METRE_ADULT[0]) * (r() + r()) / 2;
    const build = Math.round((0.9 + 0.2 * r()) * 100) / 100, skin = r.pick(SKIN), hair = r.pick(HAIR), style = r.pick(STYLES), greyAt = r.int(45, 70), extra = r.pick(EXTRAS), height = Math.round(adult * grown(age) * (age >= 70 ? 0.98 : 1) * 100) / 100;
    return { ageGroup: ageGroup(age), height, heightTiles: Math.round(height / 2 * 1000) / 1000, heightFactor: Math.round(height / BASE * 1000) / 1000, headsTall: age >= 18 ? 5.75 : Math.round((4 + 1.75 * age / 18) * 100) / 100,
      build, skin, hair: { color: age >= greyAt ? GREY[r.int(0, 1)] : hair, style }, clothing: { color: R.stream(seed, p.id, 'cloth', season).pick(CLOTH[season]), layer: season === 'winter' ? 'coat' : season === 'summer' ? 'light' : 'jacket', work: p.job && age >= 16 ? WORK[p.job] : null }, accessory: extra, season };
  }
  const api = { GEN, YEAR, TRAITS, CLASH, INTERESTS: Object.keys(INTERESTS), JOBS: Object.keys(JOBS), WISHES: Object.keys(WISHES), character, appearance, ageGroup };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFIdPerson = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
