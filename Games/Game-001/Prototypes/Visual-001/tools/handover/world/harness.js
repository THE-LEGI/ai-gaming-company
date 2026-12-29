// Builds handover/screens-harness.html: the four screens of the published game (read from Development/web, never written),
// running unchanged on an in-memory storage so that nothing in the harness can reach a real save.   Called by tools/handover/build.js
'use strict';
const fs = require('fs'), path = require('path');
module.exports = function (outFile) {
  const web = path.join(__dirname, '..', '..', '..', '..', '..', 'Development', 'web'), rd = f => fs.readFileSync(path.join(web, f), 'utf8');
  // in the review archive the published game is not included: the page built in the repository is kept as it is
  if (!fs.existsSync(path.join(web, 'index.html')) && fs.existsSync(outFile)) { console.log('Development/web not here: ' + path.basename(outFile) + ' kept as delivered'); return; }
  const shim = `(function () { var mem = {}, st = { getItem: function (k) { return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; }, setItem: function (k, v) { mem[k] = String(v); }, removeItem: function (k) { delete mem[k]; }, clear: function () { mem = {}; }, key: function (i) { return Object.keys(mem)[i] || null; } };
  Object.defineProperty(st, 'length', { get: function () { return Object.keys(mem).length; } });
  Object.defineProperty(window, 'localStorage', { value: st, configurable: false }); Object.defineProperty(window, 'indexedDB', { value: undefined, configurable: false }); Object.defineProperty(window, 'AndroidApp', { value: undefined, configurable: false, writable: false });
  window.EF_HARNESS = { storage: st, note: 'in-memory only' }; })();`;
  let html = rd('index.html');
  html = html.replace('<link rel="stylesheet" href="style.css">', () => '<style>' + rd('style.css') + '</style>');
  let first = true; html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, f) => { const s = (first ? '<script>' + shim + '</script>\n' : '') + '<script>' + rd(f).replace(/<\/script/g, '<\\/script') + '</script>'; first = false; return s; });
  html = html.replace('</body>', () => '<a href="world-preview.html" style="position:fixed;right:8px;top:calc(8px + env(safe-area-inset-top));z-index:99999;min-height:48px;min-width:48px;display:flex;align-items:center;padding:0 12px;border-radius:10px;background:#7a2a18;color:#fff;font:600 13px system-ui;text-decoration:none" aria-label="Zur Welt-Vorschau">Testseite · Welt</a></body>');
  if (first) throw new Error('harness: no script tags found'); fs.writeFileSync(outFile, html); return html.length;
};
