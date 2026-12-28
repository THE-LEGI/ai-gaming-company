// Packs the prototype into one file that needs nothing else: node tools/build.js
'use strict';
const fs = require('node:fs'), path = require('node:path');
const src = path.join(__dirname, '../src'), read = f => fs.readFileSync(path.join(src, f), 'utf8');
let html = read('index.html');
html = html.replace('<link rel="stylesheet" href="style.css">', () => '<style>\n' + read('style.css') + '</style>');
html = html.replace(/<script src="([a-z]+\.js)"><\/script>/g, (m, f) => '<script>\n' + read(f).replace(/<\/script/g, '<\\/script') + '</script>');
if (/<script src=|<link rel="stylesheet"|https?:\/\//.test(html.replace(/http:\/\/www\.w3\.org\/[0-9a-z/]+/g, ''))) throw new Error('The page still needs other files or addresses.');
const out = path.join(__dirname, '../dist/EndlessFactory-Visual-001.html');
fs.writeFileSync(out, html);
console.log(out, Math.round(html.length / 1024) + ' KB');
