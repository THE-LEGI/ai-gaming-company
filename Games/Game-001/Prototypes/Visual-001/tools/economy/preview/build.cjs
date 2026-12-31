// Puts the preview into one file. node build.cjs   ->   EF-Economy-Preview.html
const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const FILES = ['../src/catalog.js', '../src/ledger.js', '../src/stores.js', '../src/production.js', '../src/transport.js', '../src/projects.js', '../src/distribution.js', '../src/world.js', '../src/insight.js', '../src/economy.js', '../src/progression.js', '../src/save.js', 'ui.js', 'dev.js'];
const js = FILES.map(src).join('\n'); if (/<\/script/i.test(js)) throw new Error('script end inside a source');
const out = src('page.html').replace('/*SCRIPTS*/', () => js); if (process.argv[2] === '--check') { if (src('EF-Economy-Preview.html') !== out) { console.log('preview is not up to date'); process.exit(1); } console.log('preview is up to date'); } else { fs.writeFileSync(path.join(__dirname, 'EF-Economy-Preview.html'), out); console.log(out.length); }
