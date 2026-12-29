// Writes the mechanical design of the level-40 mine (stage index 2) as JSON for the Blender scripts.
// Run:  node tools/blender/design_dump.js [out file]      (default: handover/3d/mine_s3/design.json)
'use strict';
const fs = require('fs'), path = require('path');
const DS = require('../handover/mech/design.js');
const out = process.argv[2] || path.join(__dirname, '../../handover/3d/mine_s3/design.json');
fs.writeFileSync(out, JSON.stringify(DS.design(2, 2, 2), null, 1) + '\n');
console.log('wrote', out);
