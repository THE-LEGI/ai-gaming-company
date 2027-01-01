// node preview/build.cjs: one offline file from the sources
const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const js = ['rng', 'calendar', 'names', 'person', 'registry'].map(n => '../../identity/src/' + n + '.js').concat('../src/map.js', '../src/exploration.js', 'ui.js').map(read).join('\n');
fs.writeFileSync(path.join(__dirname, 'EF-Exploration.html'), read('page.html').replace('/*SCRIPTS*/', () => js));
console.log('preview/EF-Exploration.html');
