// Endless Factory - economy: everything for Node. In a page load the files of src/ in the order of preview/build.cjs.
const s = f => require('./src/' + f + '.js');
module.exports = { catalog: s('catalog'), ledger: s('ledger'), stores: s('stores'), production: s('production'), transport: s('transport'), projects: s('projects'), distribution: s('distribution'), world: s('world'), insight: s('insight'), progression: s('progression'), save: s('save'), vault: s('vault'), coreAdapter: s('core-adapter'), make: s('economy').make };
