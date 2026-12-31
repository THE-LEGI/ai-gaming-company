// All tests, four at a time, reports into reports/; the time measurement afterwards and alone. node all.cjs
const { spawn } = require('child_process'), path = require('path'), fs = require('fs'); const dir = path.join(__dirname, 'reports'); fs.mkdirSync(dir, { recursive: true });
const LIST = ['reference', 'fuzz', 'preview', 'time', 'faults', 'logistics', 'compat', 'vault', 'unit', 'examples', 'defects'], codes = [];
const one = n => new Promise(done => { let o = ''; const p = spawn(process.execPath, [path.join(__dirname, n + '.cjs'), path.join(dir, n + '.json')]); p.stdout.on('data', d => { o += d; }); p.stderr.on('data', d => { o += d; }); p.on('close', c => { console.log(o.trim()); codes.push(c); done(); }); });
const lane = async () => { while (LIST.length) await one(LIST.shift()); };
Promise.all([lane(), lane(), lane(), lane()]).then(() => one('performance')).then(() => { const bad = codes.filter(c => c !== 0).length; console.log(bad ? bad + ' FAILED' : 'all passed'); process.exitCode = bad ? 1 : 0; });
