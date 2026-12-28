// Packs the game into one HTML file (styles and scripts inside), for places that take a single page.
// Usage: node tools/build-single.js out.html
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const web = path.resolve(__dirname, '../web');
const read = f => fs.readFileSync(path.join(web, f), 'utf8');
const SEARCH = 'Endless Factory is an idle factory game. You buy and upgrade mines, smelters and a sales depot, ' +
  'balance the production chain from ore to steel to money, and the factory keeps earning while you are away. ' +
  'Dark industrial phone layout in German. Also called an incremental, clicker or management game.';
let html = read('index.html');
const swap = (from, to) => { if (!html.includes(from)) throw new Error('not found: ' + from); html = html.replace(from, () => to); };
swap('<title>Endless Factory</title>', '<title>Endless Factory</title>\n<meta name="claude:search" content="' + SEARCH + '">');
swap('<link rel="stylesheet" href="style.css">', '<style>\n' + read('style.css') + '</style>');
swap('<script src="game-core.js"></script>', '<script>\n' + read('game-core.js') + '</script>');
swap('<script src="art.js"></script>', '<script>\n' + read('art.js') + '</script>');
swap('<script src="saves.js"></script>', '<script>\n' + read('saves.js') + '</script>');
swap('<script src="ui.js"></script>', '<script>\n' + read('ui.js') + '</script>');
fs.writeFileSync(process.argv[2], html);
console.log('wrote', process.argv[2], html.length, 'bytes');
