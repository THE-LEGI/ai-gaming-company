// What the generator may put into a world (ALPHA 08B): footprint [x0, y0, x1, y1] around the origin and height of every object type, for the
// axis 'x' ('y' swaps the sides). Types with a drawing in world/landart use that drawing's own box; tests/plan.check.cjs compares the two.
'use strict';
(function (root) {
  const T = {
    house: { box: [-1.25, -0.9, 1.32, 1.49], h: 2.55, solid: true, building: true }, church: { box: [-2.1, -1.22, 2.25, 1.26], h: 5.5, solid: true, building: true },
    barn: { box: [-1.68, -1.24, 1.8, 1.3], h: 2.2, solid: true, building: true }, windmill: { box: [-0.98, -0.98, 0.98, 1.06], h: 5.65, solid: true, building: true, round: true },
    cabin: { box: [-1.28, -0.95, 1.15, 1.0], h: 2.3, solid: true, building: true }, lookout: { box: [-0.8, -0.8, 0.8, 0.9], h: 5.4, solid: true, building: true, round: true },
    well: { box: [-0.53, -0.53, 0.53, 0.53], h: 1.3, solid: true, round: true }, tractor: { box: [-0.75, -0.75, 0.75, 0.75], h: 1, solid: true, round: true }, campfire: { box: [-0.85, -0.85, 0.85, 0.75], h: 0.42, solid: true, round: true },
    bench: { box: [-0.46, -0.16, 0.46, 0.17], h: 0.52 }, streetLamp: { box: [-0.1, -0.1, 0.1, 0.1], h: 1.33, round: true }, signpost: { box: [-0.5, -0.5, 0.5, 0.5], h: 1.12, round: true, post: true }, mailbox: { box: [-0.16, -0.16, 0.16, 0.16], h: 0.64, round: true },
    haybale: { box: [-0.32, -0.32, 0.32, 0.32], h: 0.64, round: true }, scarecrow: { box: [-0.2, -0.2, 0.2, 0.2], h: 1, round: true }, bush: { box: [-0.42, -0.42, 0.42, 0.42], h: 0.5, round: true },
    oak: { box: [-0.3, -0.3, 0.3, 0.3], h: 2.6, round: true }, birch: { box: [-0.12, -0.12, 0.12, 0.12], h: 1.7, round: true }, boulders: { box: [-0.9, -0.9, 0.9, 0.9], h: 0.7, round: true }, fallenTree: { box: [-1.02, -0.84, 1.02, 0.84], h: 0.58, round: true },
    sheep: { box: [-0.37, -0.37, 0.37, 0.37], h: 0.45, round: true, animal: true }, deer: { box: [-0.51, -0.51, 0.51, 0.51], h: 1.06, round: true, animal: true }, duck: { box: [-0.69, -0.48, 0.69, 0.48], h: 0.18, round: true, animal: true, afloat: true },
    fence: { box: null, h: 0.5, line: true }, jetty: { box: null, h: 0.46, line: true, afloat: true }, rowboat: { box: [-0.66, -0.66, 0.66, 0.66], h: 0.3, round: true, afloat: true }, fisher: { box: [-0.37, -0.37, 0.37, 0.37], h: 0.75, round: true, afloat: true } };
  // the footprint of an object in the world
  function box(o) { const t = T[o.type], b = t.box; if (!b) { const p = o.pts || [o.a, o.b]; return [Math.min(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[0])), Math.max(...p.map(q => q[1]))]; }
    if (o.type === 'boulders') { const r = o.r || 0.5; return [o.x - r, o.y - r, o.x + r, o.y + r]; }
    return !t.round && (o.axis || o.face) === 'y' ? [o.x + b[1], o.y + b[0], o.x + b[3], o.y + b[2]] : [o.x + b[0], o.y + b[1], o.x + b[2], o.y + b[3]]; }
  // Subjects of discoveries. art: a type of this table that shows it today; standIn: shown instead until a drawing of its own exists.
  const FINDS = {
    abandoned: { alpine: ['mine_adit', 'ore_cart', 'winch_frame'], lowland: ['steam_boiler', 'pump_house', 'field_railway'], arid: ['ore_cart', 'stamp_mill', 'dry_pump'] },
    geology: { alpine: ['erratic_boulder', 'rock_needle', 'folded_strata'], lowland: ['erratic_boulder', 'gravel_terrace', 'fossil_bank'], arid: ['balanced_rock', 'red_strata', 'fossil_bed'] },
    unusual_tree: { alpine: ['old_oak', 'split_oak', 'lightning_oak'], lowland: ['old_oak', 'split_oak', 'lightning_oak'], arid: ['old_olive', 'umbrella_acacia', 'lightning_tree'] },
    rare_feature: { alpine: ['spring', 'flower_meadow', 'moss_hollow'], lowland: ['flower_meadow', 'old_river_arm', 'orchid_meadow'], arid: ['oasis', 'salt_crust', 'desert_bloom'] } };
  const api = { T, box, FINDS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFProcGenCatalog = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
