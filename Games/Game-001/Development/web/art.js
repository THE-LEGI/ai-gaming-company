// Endless Factory - all pictures: machines, resources and the four company appearances, drawn as SVG in code.
// Machines and goods look the same at every company stage; only the buildings in the background change.
(function () {
  'use strict';
  var C = { line: '#5a6b87', dark: '#141a24', body: '#3b4960', light: '#6d7f9e', ore: '#c98a5a', oreDark: '#8f5c38', steel: '#8fc1e3', steelDark: '#5b8bad', hot: '#f28c28', glow: '#ffd27a', far: '#263145', near: '#2f3c53', lit: '#c9a45c' };
  var p = function (d, fill, more) { return '<path d="' + d + '" fill="' + fill + '"' + (more || '') + '/>'; };
  var line = function (d, color, w) { return '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>'; };
  var box = function (x, y, w, h, fill) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + fill + '"/>'; };
  var svg = function (w, h, inner, cls) { return '<svg class="' + (cls || 'icon') + '" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true" focusable="false">' + inner + '</svg>'; };

  // Goods, 16 x 16: ore is a jagged rock, steel a bar, money a coin. They differ in shape, not only in color.
  var ORE = p('M2 11 4 5 9 2 14 6 14 12 9 14 4 14Z', C.ore) + p('M9 2 14 6 14 12 10 9Z', C.oreDark) + p('M4 5 9 2 10 9 5 8Z', '#e0a87c');
  var STEEL = p('M4 5H14L12 9H2Z', '#c4e0f2') + p('M2 9H12V13H2Z', C.steel) + p('M12 9 14 5V9L12 13Z', C.steelDark);
  var COIN = '<circle cx="8" cy="8" r="6.5" fill="' + C.hot + '"/><circle cx="8" cy="8" r="4.6" fill="none" stroke="#7a3f08" stroke-width="1.2"/><path d="M8 5.6V10.4" stroke="#7a3f08" stroke-width="1.6" stroke-linecap="round"/>';
  var GOODS = { ore: ORE, steel: STEEL, money: COIN };

  // Machines, 80 x 80, standing on y = 80.
  var WHEEL = '<circle cx="10" cy="10" r="8" fill="' + C.dark + '" stroke="' + C.light + '" stroke-width="2.4"/>' + line('M10 3V17M3 10H17M5 5 15 15M15 5 5 15', C.light, 1.2);
  var MACHINES = {
    mine: p('M2 80 8 66 18 60 28 66 34 80Z', C.oreDark) + p('M8 66 18 60 22 70 12 74Z', C.ore) +
      line('M30 80 42 20M66 80 50 20M34 62H61M38 42H56M33 80 60 58M64 80 36 58', C.light, 3) + line('M46 20V62', C.line, 1.6) +
      box(38, 60, 18, 20, C.body) + box(43, 66, 8, 14, C.dark) + p('M36 60 47 52 58 60Z', C.line) + box(40, 17, 12, 5, C.light),
    smelter: box(56, 14, 10, 40, C.line) + box(54, 12, 14, 4, C.light) + p('M14 80 20 34H50L56 80Z', C.body) + p('M20 34 25 22H45L50 34Z', C.line) + box(23, 18, 24, 5, C.light) +
      line('M18 50H52M16 64H54', C.dark, 2) + box(54, 50, 20, 30, C.line) + box(58, 56, 12, 6, C.lit) + p('M26 80V68A9 9 0 0 1 44 68V80Z', C.dark) + p('M29 80V69A6 6 0 0 1 41 69V80Z', C.hot) + p('M32 80V72A3 3 0 0 1 38 72V80Z', C.glow),
    depot: p('M4 80V42L40 24 76 42V80Z', C.body) + p('M1 44 40 24 79 44 76 48 40 30 4 48Z', C.light) + box(14, 54, 32, 26, C.dark) + line('M14 59H46M14 64H46', C.line, 1.6) +
      '<g transform="translate(17 67) scale(.8)">' + STEEL + '</g><g transform="translate(29 67) scale(.8)">' + STEEL + '</g><g transform="translate(23 60) scale(.8)">' + STEEL + '</g>' +
      box(53, 58, 14, 22, C.line) + '<circle cx="64" cy="70" r="1.4" fill="' + C.glow + '"/><g transform="translate(32 34)">' + COIN + '</g>'
  };

  // Buildings behind the machines, 360 x 138, ground at y = 128. Flat and dim on purpose: they are scenery, not machines.
  var windows = function (x, y, cols, rows, lit) {
    var out = '';
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) out += box(x + c * 9, y + r * 10, 5, 5, (r * 3 + c * 5) % 4 < lit ? C.lit : C.far);
    return out;
  };
  var saw = function (x, y, n, fill) { var d = 'M' + x + ' 128V' + y; for (var i = 0; i < n; i++) d += 'L' + (x + i * 24) + ' ' + (y - 14) + 'L' + (x + i * 24 + 24) + ' ' + y; return p(d + 'V128Z', fill); };
  var chimney = function (x, y, fill) { return p('M' + x + ' 128 ' + (x + 2) + ' ' + y + 'H' + (x + 10) + 'L' + (x + 12) + ' 128Z', fill) + box(x + 1, y + 6, 10, 4, C.line); };
  var hills = p('M0 128V104Q60 78 130 100T260 94T360 102V128Z', '#1d2533');
  var SCENES = [
    hills + p('M108 128V104L128 92 148 104V128Z', C.near) + windows(118, 108, 2, 1, 4) + line('M228 128V100M222 106H234M340 128V96M334 102H346', C.near, 3) + p('M216 100 228 82 240 100ZM328 98 340 78 352 98Z', '#22303a'),
    hills + chimney(222, 58, C.near) + saw(96, 84, 5, C.near) + windows(104, 96, 12, 2, 2),
    p('M0 128V100Q90 84 180 96T360 92V128Z', '#1d2533') + box(18, 74, 46, 54, C.far) + chimney(100, 40, C.near) + chimney(118, 50, C.near) + saw(134, 70, 5, C.near) + box(262, 58, 40, 70, C.near) + windows(140, 84, 12, 3, 2) + windows(266, 66, 4, 5, 2) +
      p('M314 128V76A14 8 0 0 1 342 76V128Z', C.far) + line('M314 90H342M314 104H342', C.near, 2),
    box(6, 50, 34, 78, C.far) + box(46, 30, 28, 98, C.far) + box(300, 26, 30, 102, C.far) + box(334, 54, 26, 74, C.far) + windows(49, 38, 3, 8, 1) + windows(303, 34, 3, 8, 1) +
      chimney(84, 26, C.near) + chimney(102, 34, C.near) + chimney(252, 22, C.near) + chimney(270, 34, C.near) + saw(118, 62, 5, C.near) + windows(124, 74, 12, 4, 3) + box(238, 66, 60, 62, C.near) + windows(243, 74, 6, 4, 3) +
      line('M160 48V16M130 20H216M160 16 130 20M160 16 200 20M206 20V34', C.line, 2) + box(201, 34, 10, 6, C.line) + p('M10 50 23 38 40 50Z', C.near)
  ];
  var sky = ['#1b2331', '#1e2838', '#232c40', '#2a2f45'];
  function scenery(stage) {
    return box(0, 0, 360, 150, sky[stage]) + (stage > 1 ? '<ellipse cx="180" cy="128" rx="190" ry="' + (22 + stage * 12) + '" fill="' + C.hot + '" opacity="' + (stage - 1) * 0.05 + '"/>' : '') +
      SCENES[stage] + box(0, 128, 360, 22, '#10151e') + box(0, 128, 360, 2, C.line);
  }

  window.Art = {
    good: function (id) { return svg(16, 16, GOODS[id]); },
    machine: function (id) { return svg(80, 80, MACHINES[id] + (id === 'mine' ? '<g transform="translate(36 6)">' + WHEEL + '</g>' : ''), 'machine-icon'); },
    wheel: function () { return svg(20, 20, WHEEL, 'fill'); },
    // The picture of a company stage alone.
    stage: function (stage) { return svg(360, 138, scenery(stage), 'stage-picture'); },
    // The factory: scenery, belts and the three machines. Moving parts lie above it as elements of their own.
    factory: function (stage) {
      var belt = function (x) { return box(x, 119, 56, 5, C.line) + box(x, 119, 56, 1.5, C.light) + '<circle cx="' + (x + 6) + '" cy="125" r="3" fill="' + C.line + '"/><circle cx="' + (x + 28) + '" cy="125" r="3" fill="' + C.line + '"/><circle cx="' + (x + 50) + '" cy="125" r="3" fill="' + C.line + '"/>'; };
      var at = function (x, id) { return '<g transform="translate(' + x + ' 58) scale(.875)">' + MACHINES[id] + '</g>'; };
      return svg(360, 138, scenery(stage) + belt(92) + belt(212) + at(25, 'mine') + at(145, 'smelter') + at(265, 'depot'), 'fill');
    },
    // Three pieces of a good in a row, one third longer than the belt, so the row can repeat without a gap.
    strip: function (id) { return svg(84, 14, [0, 28, 56].map(function (x) { return '<g transform="translate(' + x + ' 0) scale(.85)">' + GOODS[id] + '</g>'; }).join(''), 'fill'); },
    nav: {
      factory: line('M3 20V10L8 13V10L13 13V6L16 4V20ZM19 20V9M3 20H21', 'currentColor', 1.8),
      research: line('M9 3H15M10 3V9L4.5 18.5A1.6 1.6 0 0 0 6 21H18A1.6 1.6 0 0 0 19.5 18.5L14 9V3M7.5 15H16.5', 'currentColor', 1.8),
      contracts: line('M6 4H18V21H6ZM9 4V2.8H15V4M9 10H15M9 14H15M9 18H12', 'currentColor', 1.8),
      company: line('M4 21V8H12V21M12 21V3H20V21M2.5 21H21.5M7 12H9M7 16H9M15 7H17M15 11H17M15 15H17', 'currentColor', 1.8),
      lock: line('M7 11V8A5 5 0 0 1 17 8V11M5 11H19V21H5ZM12 15V17', 'currentColor', 2),
      menu: line('M4 7H20M4 12H20M4 17H20', 'currentColor', 2.4)
    },
    icon: function (inner) { return svg(24, 24, inner); }
  };
})();
