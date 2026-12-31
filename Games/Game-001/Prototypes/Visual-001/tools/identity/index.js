// The module's entry for Node: const Id = require('.../tools/identity');
module.exports = Object.assign({}, require('./src/registry.js'), { Names: require('./src/names.js'), Person: require('./src/person.js'), Calendar: require('./src/calendar.js') });
