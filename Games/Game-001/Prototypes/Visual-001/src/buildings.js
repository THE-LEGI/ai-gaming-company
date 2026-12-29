// The three buildings in five development stages each (levels 1, 20, 40, 60, 80). All of it is drawn by code:
// TEMPORARY ART. It fixes sizes, connection points and moving parts; painted pictures can replace each stage later
// (docs/ASSET-MANIFEST.md) without a change to the rest.
// Every building is drawn around the corner of its plot. The connection points never move, so the production line
// stays connected whatever stage each building has.
'use strict';
(function () {
  // Plots in the world and the fixed points where goods pass from one building to the next.
  VP.LAYOUT = {
    mine: { x: 1.2, y: 2.2 }, furnace: { x: 7.4, y: 1.3 }, depot: { x: 12.1, y: 4.3 },
    beltFrom: [5.1, 4.3, 0.55], beltTo: [7.25, 4.3, 0.95],        // hopper of the mine -> intake of the furnace
    mould: [9.6, 6.15, 0.3],                                        // where steel is cast in front of the furnace mouth
    bedFrom: [9.95, 6.45, 0.32], bedTo: [12.6, 6.45, 0.32],         // cooling bed -> into the warehouse
    pallet: [14.3, 9.2, 0],                                         // in front of the warehouse, where goods are handed over
    truckStop: [13.3, 10.5, 0], roadY: 10.5, railY: 12.1
  };
  const BOX = [-125, -165, 135, 120];
  const steel = '#3f6f9a', yellow = '#e0a52a', iron = '#4a4f57';

  function legs(p, cx, cy, half, top, color, lattice) {
    const c = [[cx - half, cy - half], [cx + half, cy - half], [cx + half, cy + half], [cx - half, cy + half]], k = 0.45;
    const at = (i, t) => [cx + (c[i][0] - cx) * (1 - t * (1 - k)), cy + (c[i][1] - cy) * (1 - t * (1 - k)), top * t];
    [0, 1, 3, 2].forEach(i => p.line(at(i, 0), at(i, 1), i === 0 ? VP.shade(color, 0.6) : color, lattice ? 2.2 : 2.6));
    const n = lattice ? Math.round(top / 0.8) : 2;
    for (let j = 1; j <= n; j++) {
      const t0 = (j - 1) / n, t1 = j / n;
      [[3, 2], [2, 1]].forEach(e => { p.line(at(e[0], t1), at(e[1], t1), color, 1.4); if (lattice) { p.line(at(e[0], t0), at(e[1], t1), VP.shade(color, 0.85), 1); p.line(at(e[1], t0), at(e[0], t1), VP.shade(color, 0.85), 1); } });
    }
  }
  function rail(p, x, y, z, w, d, color) {
    [[x, y + d], [x + w, y + d], [x + w, y]].forEach(q => p.line([q[0], q[1], z], [q[0], q[1], z + 0.35], color, 1));
    p.line([x, y + d, z + 0.35], [x + w, y + d, z + 0.35], color, 1.2); p.line([x + w, y + d, z + 0.35], [x + w, y, z + 0.35], color, 1.2);
    p.line([x, y + d, z + 0.18], [x + w, y + d, z + 0.18], color, 0.8); p.line([x + w, y + d, z + 0.18], [x + w, y, z + 0.18], color, 0.8);
  }
  function boulders(p, g, list) {
    list.forEach(b => {
      const r = VP.rng(Math.round(b[0] * 131 + b[1] * 71 + b[3] * 17)), c = p.pt(b[0], b[1], 0), s = p.s, w = b[2] * 20 * s, h = b[3] * VP.ZH * s, n = 9, top = [], pts = [];
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = 0.8 + r() * 0.35; pts.push([c[0] + Math.cos(a) * w * k, c[1] - h * 0.45 + Math.sin(a) * (h * 0.55 + w * 0.25) * k]); }
      g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath();
      const grad = g.createLinearGradient(c[0] - w, c[1] - h, c[0] + w, c[1]); grad.addColorStop(0, '#a9a49a'); grad.addColorStop(0.5, '#7d7972'); grad.addColorStop(1, '#4f4c4a');
      g.fillStyle = grad; g.fill(); g.strokeStyle = 'rgba(25,22,28,.45)'; g.lineWidth = 0.5 * s; g.stroke();
      for (let i = 0; i < 3; i++) { g.beginPath(); const a = [c[0] + (r() - 0.5) * w, c[1] - h * (0.2 + r() * 0.6)]; g.moveTo(a[0], a[1]); g.lineTo(a[0] + (r() - 0.3) * w * 0.6, a[1] + r() * h * 0.4); g.strokeStyle = 'rgba(30,26,30,.35)'; g.stroke(); }
      g.fillStyle = 'rgba(90,120,60,.35)'; g.beginPath(); g.ellipse(c[0] - w * 0.2, c[1] - h * 0.85, w * 0.5, h * 0.12, -0.2, 0, 7); g.fill();
    });
  }

  // ---- Mine. Shaft at (1.5, 2.6), entrance in the rock behind it, hopper at the fixed start of the belt.
  function mine(stage) {
    const top = [2.3, 3.3, 3.8, 4.2, 4.8][stage], r = [0.42, 0.66, 0.7, 0.7, 0.78][stage], cx = 1.5, cy = 2.6, half = stage ? 0.62 : 0.5;
    const dyn = { shaft: [cx, cy], top: top, r: r, wheels: stage >= 3 ? 2 : 1, wheelColor: stage ? yellow : '#7a5a36', winch: stage >= 2 ? [0.55, 3.75, 0.9] : [0.35, 3.6, 0.25], dust: [3.55, 2.1, 0.9], foot: [0.1, 0.2, 3.95, 4.3] };   // foot: the ground all its parts stand on
    const draw = (p, g) => {
      boulders(p, g, [[0.2, 0.9, 1.5, 1.5], [1.3, 0.5, 1.6, 1.9], [2.4, 0.9, 1.2, 1.3], [0.1, 1.9, 0.9, 0.8]]);
      if (stage === 0) {   // timber-framed entrance
        p.arch('L', 0.9, 1.75, 0, 0.9, 1.0, 'lampglow', '#120d0a');
        p.box(0.82, 1.7, 0, 0.1, 0.1, 1.05, 'darkwood'); p.box(1.78, 1.7, 0, 0.1, 0.1, 1.05, 'darkwood'); p.box(0.78, 1.7, 1.0, 1.14, 0.12, 0.12, 'darkwood');
      } else {             // stone arch
        p.box(0.6, 1.3, 0, 1.6, 0.5, 1.35 + stage * 0.05, 'stone');
        p.arch('L', 0.85, 1.8, 0, 1.1, 1.15, 'lampglow', '#120d0a');
        p.lamp(0.8, 1.82, 0.9); p.lamp(2.0, 1.82, 0.9);
      }
      if (stage >= 2) { p.house(0.1, 3.3, 0, 1.25, 1.0, 0.9, 0.5, 'x', 'brick', 'slate'); p.window('L', 0.1, 4.3, 0.35, 0.35, 0.4, 0.38); }
      else { p.box(0.2, 3.45, 0, 0.3, 0.3, 0.25, 'darkwood'); p.cyl(0.35, 3.6, 0.25, 0.12, 0.12, '#6b4a2a'); }                     // hand winch
      if (stage >= 3) { p.house(2.3, 0.2, 0, 1.5, 1.3, 1.5 + (stage - 3) * 0.4, 0.45, 'y', 'metal', 'metal'); p.window('L', 2.3, 1.5, 0.3, 0.8, 0.35, 0.35); p.window('L', 2.3, 1.5, 0.9, 0.8, 0.35, 0.35); }
      legs(p, cx, cy, half, top, stage ? steel : '#8a5c33', stage > 0);
      const k = 0.45, hw = half * k + 0.12;
      p.box(cx - hw, cy - hw, top, hw * 2, hw * 2, 0.08, stage ? iron : 'darkwood');                                                // platform
      if (stage >= 1) rail(p, cx - hw, cy - hw, top + 0.08, hw * 2, hw * 2, yellow);
      if (stage >= 4) { p.box(cx - hw, cy - hw, top + 0.08, hw * 2, hw * 2, 0.75, 'steelblue'); p.lamp(cx + hw, cy + hw, top + 0.3); p.lamp(cx - hw, cy + hw, top + 0.3); }
      // Chute from the shaft to the hopper, and the hopper over the start of the belt.
      p.line([cx + half * 0.6, cy - 0.1, top * 0.5], [3.3, 2.1, 1.0], stage ? iron : '#6b4a2a', 3);
      const hm = stage ? 'metal' : 'planks';
      [[3.15, 1.8], [3.85, 1.8], [3.15, 2.4], [3.85, 2.4]].forEach(q => p.line([q[0], q[1], 0], [q[0], q[1], 0.55], stage ? iron : '#5e3c22', 1.6));
      p.box(3.1, 1.75, 0.55, 0.85, 0.7, 0.45 + stage * 0.06, hm);
      if (stage >= 2) p.lamp(3.1, 2.45, 1.2);
    };
    return { draw: draw, dyn: dyn };
  }

  // ---- Smelting furnace. Intake at the left wall (x = 0), mouth in the front wall at x 1.7 to 2.7.
  function furnace(stage) {
    const dyn = { stacks: [], mouth: [2.2, 4.4, 0.5], sparks: [2.2, 4.6, 0.6], foot: stage ? [[0, 0.7, 0.45, 0.4, 0.3][stage], stage >= 3 ? 0.5 : [0, 1.9, 1.3][stage], stage >= 3 ? 4.5 : [0, 3.5, 3.7][stage], 4.4] : [0.9, 2.3, 3.3, 4.5] };   // foot: the ground the house stands on (stage 1: its four posts; from level 60 with the annex)
    const draw = (p, g) => {
      const hood = () => { p.box(-0.35, 2.6, 0.55, 0.75, 0.8, 0.75, stage ? 'metal' : 'planks'); };
      if (stage === 0) {
        p.box(0.3, 2.75, 0.55, 1.0, 0.5, 0.3, 'planks');                                 // wooden trough from the belt
        p.box(1.2, 2.5, 0, 1.9, 1.9, 1.5, 'stone'); p.box(1.6, 2.9, 1.5, 1.1, 1.1, 0.7, 'stone'); p.box(1.85, 3.15, 2.2, 0.6, 0.6, 0.9, 'brick');
        dyn.stacks.push([2.15, 3.45, 3.1, 0.6]);
        p.arch('L', 1.7, 4.4, 0, 1.0, 1.0, 'fire');
        [[0.9, 2.3], [3.3, 2.3], [3.3, 4.5], [0.9, 4.5]].forEach(q => p.line([q[0], q[1], 0], [q[0], q[1], 1.9], '#5e3c22', 1.8));
        p.face([0.8, 2.2, 2.2], [2.6, 0, 0], [0, 1.0, -0.2], 'thatch', 0.8);
        hood();
        return;
      }
      const big = stage >= 4, x0 = [0, 0.7, 0.45, 0.4, 0.3][stage], x1 = [0, 3.5, 3.7, 3.7, 4.3][stage], y0 = [0, 1.9, 1.3, 1.2, 0.6][stage], h = [0, 1.6, 1.95, 2.0, 1.25][stage];
      if (stage >= 3) { p.cyl(0.25, 0.6, 0, 0.42, 2.3, '#8d5a44'); p.cyl(1.25, 0.25, 0, 0.42, 2.3, '#8d5a44'); p.line([0.25, 0.6, 2.4], [1.25, 0.25, 2.4], '#6b6f76', 2.4); }
      if (stage >= 2) { p.cyl(-0.15, 1.5, 0, 0.3, 1.2, '#7b8088'); p.cyl(-0.2, 2.15, 0, 0.24, 0.9, '#8a7a5a'); }
      if (stage >= 3) { p.house(3.5, 0.5, 0, 1.0, 1.9, 1.3, 0.45, 'y', 'brick', 'slate'); p.window('L', 3.5, 2.4, 0.3, 0.5, 0.4, 0.45); }
      if (big) {
        p.box(x0, y0, 0, x1 - x0, 4.4 - y0, h, 'brick');
        p.house(x0, y0, h, x1 - x0, 4.4 - y0, 1.35, 0.8, 'x', 'metal', 'metal', 0.1);
        for (let i = 0; i < 4; i++) p.window('L', x0, 4.4, 0.35 + i * 0.95, h + 0.4, 0.5, 0.6);
        for (let i = 0; i < 3; i++) p.window('R', x1, 4.4, 0.5 + i * 1.1, h + 0.4, 0.5, 0.6);
      } else {
        p.house(x0, y0, 0, x1 - x0, 4.4 - y0, h, 0.85, 'x', 'brick', 'slate');
        for (let i = 0; i < (stage >= 2 ? 3 : 2); i++) p.window('R', x1, 4.4, 0.45 + i * 0.85, h - 0.75, 0.4, 0.5);
        p.window('L', x0, 4.4, 0.25, h - 0.75, 0.38, 0.5); if (stage >= 2) p.window('L', x0, 4.4, x1 - x0 - 0.65, h - 0.75, 0.38, 0.5);
      }
      p.arch('L', 1.7, 4.4, 0, 1.0, big ? 1.05 : 1.15, 'fire');
      p.lamp(1.55, 4.42, 1.35); p.lamp(2.85, 4.42, 1.35);
      // Chimneys: brick ones first, from stage 60 a tall round stack as well.
      const stacks = [[2.75, 2.6, 3.5], [1.2, 2.2, 3.2], [3.6, 1.4, 4.0]].slice(0, stage >= 4 ? 3 : stage >= 2 ? 2 : 1);
      stacks.forEach(c => { const zb = big ? h + 1.5 : h + 0.5; p.box(c[0], c[1], zb, 0.5, 0.5, c[2] - zb + (big ? 1.4 : 0), 'brick'); p.box(c[0] - 0.05, c[1] - 0.05, c[2] + (big ? 1.4 : 0), 0.6, 0.6, 0.12, '#5a2f24'); dyn.stacks.push([c[0] + 0.25, c[1] + 0.25, c[2] + (big ? 1.5 : 0.1), 0.5]); });
      if (stage >= 3) { p.cyl(0.9, 1.6, big ? h + 1.6 : 0, 0.26, big ? 4.2 : 5.4, '#6f7379', '#2a2a2e'); dyn.stacks.push([0.9, 1.6, big ? h + 5.8 : 5.4, 0.8]); }
      if (stage >= 2) { p.line([-0.15, 1.5, 1.2], [x0, 1.9, 1.5], '#7b8088', 2.2); p.line([x0, 3.0, h + 0.2], [x0, 3.0, 0.9], '#7b8088', 1.8); }
      hood();
    };
    return { draw: draw, dyn: dyn };
  }

  // ---- Warehouse. Goods come in from the left (cooling bed), the open front looks to the yard.
  // Two pictures: what lies behind the stored steel, and what lies in front of it.
  function depot(stage) {
    const x0 = [0.6, 0.4, 0.3, 0.2, 0.1][stage], x1 = [3.2, 3.6, 3.7, 4.0, 4.4][stage], y0 = [1.3, 1.0, 0.8, 0.6, 0.4][stage], y1 = [3.6, 4.0, 4.2, 4.3, 4.4][stage];
    const h = [1.25, 1.5, 1.6, 1.9, 2.2][stage], rise = [0.55, 0.8, 0.85, 0.6, 0.55][stage];
    const wall = ['planks', 'planks', 'planks', 'metal', 'metal'][stage], post = stage >= 3 ? 'steelblue' : 'darkwood', roof = ['thatch', 'slate', 'slate', 'metal', 'metal'][stage];
    const dyn = { foot: [x0, y0, x1, y1], area: [x0 + 0.5, y0 + 0.45, x1 - 0.35, y1 - 0.5], h: h, lamps: [], door: stage >= 2 ? { x0: x0 + 0.15, x1: x1 - 0.15, y: y1, h: h - 0.3 } : null, cap: [6, 12, 20, 30, 42][stage] };
    const back = (p) => {
      p.poly([[x0, y0, 0.02], [x1, y0, 0.02], [x1, y1, 0.02], [x0, y1, 0.02]], stage >= 2 ? '#6d6a64' : '#5b4a38', 'rgba(20,18,26,.3)');     // floor
      if (stage >= 1) { p.face([x0, y0, h], [x1 - x0, 0, 0], [0, 0, -h], wall, 0.7); }                                                      // inner back wall
      if (stage >= 1) p.face([x0, y0, h], [0, y1 - y0, 0], [0, 0, -h * (stage >= 2 ? 1 : 0.45)], wall, 0.5);                                // inner left wall (above the way in)
    };
    const front = (p) => {
      const posts = stage >= 4 ? 4 : 3;
      if (stage === 0) [[x0, y0], [x1 - 0.12, y0]].forEach(q => p.box(q[0], q[1], 0, 0.12, 0.12, h, post));
      p.face([x1, y1, h], [0, -(y1 - y0), 0], [0, 0, -h], stage === 0 ? null : wall, 0.62);                                                 // right wall
      if (stage === 0) { p.box(x1 - 0.12, y1 - 0.12, 0, 0.12, 0.12, h, post); }
      for (let i = 0; i < posts; i++) { const px = x0 + (x1 - x0 - 0.14) * i / (posts - 1); p.box(px, y1 - 0.14, 0, 0.14, 0.14, h, post); }
      p.face([x0, y1, h], [x1 - x0, 0, 0], [0, 0, -0.3], stage >= 3 ? 'steelblue' : 'darkwood', 1.05);                                      // beam over the opening
      p.poly([[x1, y1, h], [x1, y0, h], [x1, (y0 + y1) / 2, h + rise]], p.wallColor(wall, 0.62), 'rgba(20,18,26,.35)');
      p.face([x0 - 0.15, (y0 + y1) / 2, h + rise], [x1 - x0 + 0.3, 0, 0], [0, -(y1 - y0) / 2 - 0.15, -rise - 0.1], roof, 0.8);
      p.face([x0 - 0.15, (y0 + y1) / 2, h + rise], [x1 - x0 + 0.3, 0, 0], [0, (y1 - y0) / 2 + 0.15, -rise - 0.1], roof, 1.12);
      if (stage >= 1) { p.window('R', x1, y1, 0.5, h * 0.45, 0.4, 0.4); p.window('R', x1, y1, y1 - y0 - 0.9, h * 0.45, 0.4, 0.4); }
      if (stage >= 2) { p.lamp(x0 + 0.5, y1 + 0.02, h - 0.2); p.lamp(x1 - 0.5, y1 + 0.02, h - 0.2); }
      if (stage >= 4) for (let i = 0; i < 3; i++) p.face([x0 + 0.6 + i * 1.3, (y0 + y1) / 2 + 0.3, h + rise * 0.75], [0.7, 0, 0], [0, 0.6, -rise * 0.32], '#9db4c4', 1.1);   // skylights
    };
    // A null material means: no wall there (the open shed of stage 1).
    return { back: back, front: front, dyn: dyn };
  }

  VP.buildings = { mine: mine, furnace: furnace, depot: depot };
  // Pictures of a building in a stage, cached by size. s: real pixels per design pixel.
  const cache = {};
  VP.buildingSprites = function (name, stage, s) {
    const key = name + stage + '@' + s;
    if (cache[key]) return cache[key];
    const b = VP.buildings[name](stage), out = { dyn: null };
    if (name === 'depot') { out.back = VP.sprite(s, BOX, p => b.back(p)); out.front = VP.sprite(s, BOX, p => b.front(p)); }
    else out.front = VP.sprite(s, BOX, (p, g) => b.draw(p, g));
    out.dyn = b.dyn;
    return (cache[key] = out);
  };
  VP.dropSprites = function () { for (const k in cache) delete cache[k]; };
})();
