// Builds one self-contained preview page of a generated country: the existing world page (tools/handover/build.js --world), unchanged, with the
// generator put in front of its own start script.   node page.cjs <biome> <seed> <file.html>     or require: page(plan) -> html, base() -> html of the page
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process'), here = __dirname, dir = path.join(here, '..'), root = path.join(here, '../../../../..');
const FILES = ['core', 'catalog', 'biomes', 'factory-contract', 'generator', 'validate', 'procgen', 'renderer-adapter'];
let kept = null;
function base() { if (kept) return kept; const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ef-procgen-')), f = path.join(tmp, 'world.html'); execFileSync(process.execPath, [path.join(root, 'tools/handover/build.js'), '--world', f], { cwd: root }); kept = fs.readFileSync(f, 'utf8'); fs.rmSync(tmp, { recursive: true }); return kept; }
const START = '</script>\n<script>\n';
// config: the page generates the world itself, in the browser. Without it: the world of Alpha 07.
// start: other code to run in place of the usual one (tests).
function page(config, start) { const html = base(); if (!config) return html; if (html.split(START).length !== 2) throw new Error('the world page has changed: its start script was not found once'); const code = FILES.map(f => fs.readFileSync(path.join(dir, f + '.js'), 'utf8')).join('\n');
  const go = start || 'window.EFResult = EFProcGen.tryGenerate(EFProcGen.config(' + JSON.stringify(config) + ')); if (EFResult.ok) { window.EFPlan = EFResult.plan; EFProcGenAdapter.install(window.EFPlan); }'; return html.split(START).join('</script>\n<script>' + code + '</script>\n<script>' + go + '</script>\n<script>\n'); }
module.exports = { page, base, FILES };
if (require.main === module) { const [biome, seed, out] = process.argv.slice(2); if (!out) { console.error('node page.cjs <biome> <seed> <file.html>'); process.exit(2); } fs.writeFileSync(out, page({ biome, seed: +seed })); console.log(out); }
