// Endless Factory - settlements: everything for Node. In a page load the files in the order of preview/build.cjs.
const s = f => require('./src/' + f + '.js');
module.exports = Object.assign({ content: s('content'), parcels: s('parcels'), land: s('land'), people: s('people'), auto: s('auto'), text: s('text'), economy: require('../economy/index.js') }, s('settlements'));
