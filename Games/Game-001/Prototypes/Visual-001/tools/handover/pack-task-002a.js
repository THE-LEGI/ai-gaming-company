// Packs the review ZIP of TASK-002a: node tools/handover/pack-task-002a.js   (run both build scripts, the tests with --report, the evidence and the video tool first)
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), H = path.join(ROOT, 'handover'), NAME = 'EndlessFactory-Task-002a-Loading';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ef2z-')), D = path.join(tmp, NAME), cp = (from, to) => fs.cpSync(from, path.join(D, to), { recursive: true });
fs.mkdirSync(D);
cp(path.join(ROOT, 'docs', 'HANDOVER_TASK_002A.md'), 'START_HERE.md');
cp(path.join(H, 'world-preview.html'), 'EndlessFactory-World-Task-002a.html');
cp(path.join(ROOT, 'dist', 'EndlessFactory-Visual-001.html'), 'EndlessFactory-Visual-001.html');
for (const f of fs.readdirSync(path.join(ROOT, 'docs'))) if (/^(DEVELOPMENT_WORKFLOW|MASTER_BACKLOG|CURRENT_TASK|TASK_001_CAMERA|DESIGN_DECISIONS|QUALITY_STANDARDS|KNOWN_ISSUES|CHANGELOG|HANDOVER_TASK_002|HANDOVER_TASK_002A|DEVICE_TEST_TASK_001)\.md$/.test(f)) cp(path.join(ROOT, 'docs', f), 'docs/' + f);
for (const f of fs.readdirSync(H)) if (/^demo-task-002a-.*\.mp4$/.test(f)) cp(path.join(H, f), 'evidence/' + f);
cp(path.join(H, 'diagnostics', 'task-002a'), 'evidence/task-002a'); cp(path.join(ROOT, 'docs', 'TASK_002A_FINDINGS_DE.md'), 'BEFUNDE_DE.md'); cp(path.join(ROOT, 'docs', 'TASK_002A_CHECKLIST.md'), 'CHECKLIST.md');
// the full prototype: sources, tools, tests, assets, reference and the generated handover material (earlier videos and diagnostics stay in the repository)
for (const f of ['README.md', 'src', 'tools', 'tests', 'assets', 'reference']) if (fs.existsSync(path.join(ROOT, f))) cp(path.join(ROOT, f), 'prototype/' + f);
for (const f of fs.readdirSync(H)) if (!/\.(mp4|zip)$/.test(f) && f !== 'diagnostics') cp(path.join(H, f), 'prototype/handover/' + f);
cp(path.join(ROOT, 'docs'), 'prototype/docs'); for (const f of fs.readdirSync(path.join(D, 'prototype', 'docs'))) if (fs.statSync(path.join(D, 'prototype', 'docs', f)).isDirectory()) fs.rmSync(path.join(D, 'prototype', 'docs', f), { recursive: true });
fs.mkdirSync(path.join(D, 'prototype', 'dist')); cp(path.join(ROOT, 'dist', 'EndlessFactory-Visual-001.html'), 'prototype/dist/EndlessFactory-Visual-001.html');
const out = path.join(ROOT, 'dist', NAME + '.zip'); fs.rmSync(out, { force: true });
execFileSync('zip', ['-r', '-q', '-X', out, NAME], { cwd: tmp }); fs.rmSync(tmp, { recursive: true });
console.log(out, (fs.statSync(out).size / 1048576).toFixed(1) + ' MB');
