// node preview/build.cjs: one offline file from the sources
const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const js = ['../src/rng.js', '../src/calendar.js', '../src/names.js', '../src/person.js', '../src/registry.js', 'ui.js'].map(read).join('\n');
fs.writeFileSync(path.join(__dirname, 'EF-Identity.html'), read('page.html').replace('/*SCRIPTS*/', () => js));
console.log('preview/EF-Identity.html');
