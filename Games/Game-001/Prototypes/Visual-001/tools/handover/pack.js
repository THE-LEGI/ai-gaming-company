// Packs the handover ZIP for ChatGPT: node tools/handover/pack.js   (run tools/handover/build.js first)
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), H = path.join(ROOT, 'handover'), NAME = 'EndlessFactory-Visual-005-Handover';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'efh-')), D = path.join(tmp, NAME);
const cp = (from, to) => fs.cpSync(from, path.join(D, to), { recursive: true });
fs.mkdirSync(D);
for (const f of fs.readdirSync(H)) if (!/\.zip$/.test(f) && f !== 'tools') cp(path.join(H, f), f);
cp(path.join(H, 'tools'), 'tools');
for (const f of ['geometry.js', 'build.js', 'pack.js', 'mech', 'world']) cp(path.join(__dirname, f), 'tools/' + f);
for (const f of ['physics.check.js', 'mechanism.check.js', 'world.check.js']) cp(path.join(ROOT, 'tests', f), 'tools/' + f);
cp(path.join(ROOT, 'tools', 'blender'), 'tools/blender');
cp(path.join(ROOT, 'docs', 'PROTOTYPE-003.md'), 'REPORT_003.md'); cp(path.join(ROOT, 'docs', 'PROTOTYPE-004.md'), 'REPORT_004.md'); cp(path.join(ROOT, 'docs', 'PROTOTYPE-005.md'), 'REPORT_005.md'); cp(path.join(ROOT, 'dist', 'EndlessFactory-Visual-001.html'), 'EndlessFactory-Prototype-005.html');
cp(path.join(ROOT, 'assets', 'source', 'S3-v2'), 'current-assets/S3-v2');
const shots = path.join(ROOT, 'docs', 'screenshots', 'v3'); fs.mkdirSync(path.join(D, 'screenshots'));
for (const f of ['day-painted', 'day-procedural', 'before-after-day', 'sunset-painted', 'night-painted', 'rain-night-painted', 'snow-painted', 'congested', 'stopped', 'warehouse-full', 'mixed-20-40-60', 'ports', 'close-mine-to-belt', 'close-belt-to-furnace', 'close-casting', 'close-bed-to-warehouse', 'close-pulleys', 'screen-360x640'])
  cp(path.join(shots, f + '.jpg'), 'screenshots/' + f + '.jpg');
const out = path.join(ROOT, 'dist', NAME + '.zip'); fs.rmSync(out, { force: true });
execFileSync('zip', ['-r', '-q', '-X', out, NAME], { cwd: tmp }); fs.rmSync(tmp, { recursive: true });
console.log(out, (fs.statSync(out).size / 1048576).toFixed(1) + ' MB');
