// Packs the review ZIP of TASK-003a: node tools/handover/pack-task-003a.js   (run both build scripts, the tests and the clips first)
// The archive must stay below 30,000,000 bytes. What is left out is written to OMITTED.txt.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), H = path.join(ROOT, 'handover'), DOC = path.join(ROOT, 'docs'), NAME = 'EndlessFactory-Task-003a-Audit', LIMIT = 30000000;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ef3a-zip-')), D = path.join(tmp, NAME), cp = (from, to) => fs.cpSync(from, path.join(D, to), { recursive: true });
fs.mkdirSync(D);
cp(path.join(DOC, 'HANDOVER_TASK_003A.md'), 'START_HERE.md'); cp(path.join(DOC, 'AUDIT_REPORT.md'), 'AUDIT_REPORT.md'); cp(path.join(DOC, 'AUDIT_MATRIX_TASK_003a.csv'), 'audit-matrix.csv');
cp(path.join(DOC, 'QUESTIONS_FOR_CHATGPT.md'), 'QUESTIONS_FOR_CHATGPT.md'); cp(path.join(DOC, 'TASK_003A_FINDINGS_DE.md'), 'BEFUNDE_DE.md');
cp(path.join(H, 'world-preview.html'), 'EndlessFactory-World-Task-003a.html'); cp(path.join(ROOT, 'dist', 'EndlessFactory-Visual-001.html'), 'EndlessFactory-Visual-001.html');
cp(path.join(H, 'diagnostics', 'task-003a'), 'evidence');
for (const f of ['README.md', 'src', 'tools', 'tests', 'assets', 'reference', 'registry']) cp(path.join(ROOT, f), 'prototype/' + f);
for (const f of fs.readdirSync(H)) if (!/\.(mp4|zip)$/.test(f) && f !== 'diagnostics') cp(path.join(H, f), 'prototype/handover/' + f);
const omitted = []; (function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (/\.png$/.test(f)) { omitted.push(p); fs.rmSync(p); } } })(path.join(D, 'prototype', 'handover', 'templates'));
cp(DOC, 'prototype/docs'); for (const f of fs.readdirSync(path.join(D, 'prototype', 'docs'))) { const p = path.join(D, 'prototype', 'docs', f); if (fs.statSync(p).isDirectory() || /\.mp4$/.test(f)) fs.rmSync(p, { recursive: true }); }
for (const f of ['handover/3d/mine_s3/reference', 'assets/source/S3-v2/preview']) for (const q of fs.existsSync(path.join(D, 'prototype', f)) ? fs.readdirSync(path.join(D, 'prototype', f)) : []) if (/\.png$/.test(q)) fs.rmSync(path.join(D, 'prototype', f, q));
fs.writeFileSync(path.join(D, 'OMITTED.txt'), 'Left out of this archive to stay below 30,000,000 bytes. Everything named here is in the repository, unchanged or regenerable:\n- videos (handover/demo-*.mp4, docs/*.mp4) and diagnostics of tasks 001 to 003 (handover/diagnostics/ other than task-003a)\n- docs/screenshots and docs/audit (earlier prototypes)\n- ' + omitted.length + ' construction templates as PNG under prototype/handover/templates (regenerate: node tools/handover/build.js; the SVG templates are included)\n- prototype/dist (the app page is in the root of this archive; regenerate: node tools/build.js)\n- the four reference sheets of the mine as PNG, prototype/handover/3d/mine_s3/reference/*.png (regenerate: tools/blender/reference_sheets.py; the numbered and the clean sheets of the same parts are in evidence/registry-sheets)\n- two preview pictures of the earlier painted pack, prototype/assets/source/S3-v2/preview/*.png\n- earlier review ZIPs in dist/\nThe clips in evidence/ were joined side by side (before | after) from two recordings of the same events.\n');
let files = 0, bytes = 0; (function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f), st = fs.statSync(p); if (st.isDirectory()) walk(p); else { files++; bytes += st.size; } } })(D);
const out = path.join(ROOT, 'dist', NAME + '.zip'); fs.rmSync(out, { force: true });
execFileSync('zip', ['-r', '-q', '-X', '-9', out, NAME], { cwd: tmp }); fs.rmSync(tmp, { recursive: true });
const size = fs.statSync(out).size, sha = crypto.createHash('sha256').update(fs.readFileSync(out)).digest('hex');
fs.writeFileSync(out + '.sha256', sha + '  ' + NAME + '.zip\n');
console.log(out + '\n' + size + ' bytes (limit ' + LIMIT + '), ' + files + ' files, ' + bytes + ' bytes unpacked\nsha256 ' + sha);
if (size >= LIMIT) { console.error('ARCHIVE TOO LARGE'); process.exit(1); }
