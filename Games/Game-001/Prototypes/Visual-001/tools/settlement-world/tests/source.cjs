// The world of the game for the tests and the review page. Nothing of it is copied into this folder: it is read from the accepted commit of Alpha 08C
// (or from the folder in EF_WORLD, or from this checkout once it holds the generator). node source.cjs prints where it is read from.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process'), COMMIT = 'ad2a4aa37a1927d02f3f897ddedc8103f8f6ed98', ROOT = 'Games/Game-001/Prototypes/Visual-001';
const here = path.join(__dirname, '../../..'), has = d => fs.existsSync(path.join(d, 'tools/handover/world/procgen/renderer-adapter.js'));
let found = null;
function where() { if (found) return found; if (process.env.EF_WORLD) { if (!has(process.env.EF_WORLD)) throw new Error('EF_WORLD holds no world with the generator: ' + process.env.EF_WORLD); return found = { dir: process.env.EF_WORLD, from: 'EF_WORLD' }; } if (has(here)) return found = { dir: here, from: 'this checkout' };
  const box = path.join(os.tmpdir(), 'ef-world-' + COMMIT.slice(0, 12)), dir = path.join(box, ROOT); if (!has(dir)) { const git = a => execFileSync('git', a, { cwd: here, maxBuffer: 1 << 30, stdio: ['ignore', 'pipe', 'pipe'] }), top = git(['rev-parse', '--show-toplevel']).toString().trim(); let tar; try { tar = execFileSync('git', ['archive', COMMIT, ROOT + '/tools', ROOT + '/handover', ROOT + '/registry'], { cwd: top, maxBuffer: 1 << 30, stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { throw new Error('commit ' + COMMIT + ' is not here. Fetch it first: git fetch origin feature/alpha08c-integration'); }
    const tmp = box + '-' + process.pid; fs.mkdirSync(tmp, { recursive: true }); execFileSync('tar', ['-x', '-C', tmp], { input: tar }); try { fs.renameSync(tmp, box); } catch (e) { fs.rmSync(tmp, { recursive: true }); if (!has(dir)) throw e; } }
  return found = { dir, from: 'commit ' + COMMIT }; }
// everything the adapter gets from the game, as the page has it
let kept = null; function game() { if (kept) return kept; const h = path.join(where().dir, 'tools/handover'), w = f => require(path.join(h, 'world', f)); w('land.js'); const Site = w('site.js'), Gen = w('procgen/procgen.js'), Adapter = w('procgen/renderer-adapter.js'), Sim = require(path.join(h, 'mech/sim.js')), D = Sim.create({ stages: [2, 2, 2], trucks: true, ore: true, seed: 7 }).D;
  return kept = { Site, Gen, Adapter, Catalog: w('procgen/catalog.js'), D, base: () => Site.create(D, { biome: 'alpine', seed: 1000, land: true }) }; }
const record = (biome, seed) => biome === 'original' ? null : { schema: 1, generator: 2, layout: 'alpha07/1', biome, seed };
// { site, record, ok }: the country of a record exactly as the renderer gets it. ok false: the generator refused this seed (the game then shows the original country)
let base = null; function country(biome, seed) { const G = game(); base = base || G.base(); if (biome === 'original') return { site: base, record: null, ok: true }; const rec = record(biome, seed), r = G.Gen.tryGenerate(G.Gen.config({ schema: rec.schema, generator: rec.generator, biome, seed })), c = G.Adapter.choose(r, base); return { site: c.site, record: rec, ok: c.generated, reason: c.reason, plan: r.plan }; }
module.exports = { where, game, country, record, COMMIT };
if (require.main === module) console.log(where());
