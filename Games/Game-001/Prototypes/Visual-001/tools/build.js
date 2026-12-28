// Packs the prototype into one file that needs nothing else: node tools/build.js
'use strict';
const fs = require('node:fs'), path = require('node:path');
const src = path.join(__dirname, '../src'), read = f => fs.readFileSync(path.join(src, f), 'utf8');
let html = read('index.html');
html = html.replace('<link rel="stylesheet" href="style.css">', () => '<style>\n' + read('style.css') + '</style>');
// The delivered pictures go into the page itself, so it still needs no other file.
const artDir = path.join(__dirname, '../assets/painted'), art = {};
for (const f of fs.readdirSync(artDir).sort()) if (f.endsWith('.webp')) art[f.replace('.webp', '')] = 'data:image/webp;base64,' + fs.readFileSync(path.join(artDir, f)).toString('base64');
// The mechanism preview is a page of its own (handover/mechanism-preview.html); it is carried along as text.
const mechFile = path.join(__dirname, '../handover/mechanism-preview.html'), mech = fs.existsSync(mechFile) ? fs.readFileSync(mechFile, 'utf8') : '';
const worldFile = path.join(__dirname, '../handover/world-preview.html'), world = fs.existsSync(worldFile) ? fs.readFileSync(worldFile, 'utf8') : '';
html = html.replace(/<script src="([a-z]+\.js)"><\/script>/g, (m, f) => (f === 'painted.js' ? '<script>\nVP.ART_SRC = ' + JSON.stringify(art) + ';\nVP.MECH_SRC = ' + JSON.stringify(mech).replace(/<\/script/g, '<\\/script') + ';\nVP.WORLD_SRC = ' + JSON.stringify(world).replace(/<\/script/g, '<\\/script') + ';\n</script>\n' : '') + '<script>\n' + read(f).replace(/<\/script/g, '<\\/script') + '</script>');
if (/<script src=|<link rel="stylesheet"|https?:\/\//.test(html.replace(/http:\/\/www\.w3\.org\/[0-9a-z/]+/g, ''))) throw new Error('The page still needs other files or addresses.');
const out = path.join(__dirname, '../dist/EndlessFactory-Visual-001.html');
fs.writeFileSync(out, html);
console.log(out, Math.round(html.length / 1024) + ' KB');
